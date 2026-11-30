import { useEffect, useRef, useState } from 'react'
import { Bot, User, MapPin, Navigation, Keyboard, Mic, CheckCircle2, RotateCcw, ChevronRight, ExternalLink, Pencil, Info } from 'lucide-react'
import { CATEGORIES, card, btnP, btnS, field, catLabel, classify, genId } from '../lib/constants'
import { LangPicker, PageHeader, PrototypeNote, CatIcon } from './ui'
import VoiceBar from './VoiceBar'
import { AuthorityCard, LocationCard, ReviewCard, SubmissionLegend } from './Cards'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { findCityInText, resolveAuthority, submissionMethodFor, authoritySnapshot, SUBMISSION_METHODS, SUBMISSION_LABELS } from '../lib/authorities'
import {
  EMPTY_DATA, LISTEN_STAGES, STAGE_TRACK, STAGE_INDEX, SPEECH_ERRORS, prompts, authorityLine, summarySpeech,
  locationString, isYes, isNo, isSkip, extractStarted, extractPlace, nextStage,
} from '../lib/conversation'

const START_CHIPS = ['Today', 'A few days', 'About a week', 'More than a month']

function StageTrack({ stage }) {
  const idx = STAGE_INDEX[stage] ?? 0
  return (
    <ol className="mb-5 flex items-center gap-1.5" aria-label="Conversation progress">
      {STAGE_TRACK.map((l, i) => (
        <li key={l} className="flex flex-1 flex-col gap-1.5" aria-current={i === idx ? 'step' : undefined}>
          <span className={`h-1.5 rounded-full transition ${i < idx || stage === 'done' ? 'bg-blue-600' : i === idx ? 'bg-blue-400' : 'bg-slate-200'}`} />
          <span className={`hidden text-xs sm:block ${i === idx ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>{l}</span>
        </li>
      ))}
    </ol>
  )
}

function CategoryChips({ selected, onPick }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Choose a category">
      {CATEGORIES.map((c) => (
        <button key={c.id} onClick={() => onPick(c.id)} aria-pressed={selected === c.id}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-inset transition ${selected === c.id ? 'bg-blue-700 text-white ring-blue-700' : 'bg-white text-slate-600 ring-slate-200 hover:bg-blue-50'}`}>
          {c.name}
        </button>
      ))}
    </div>
  )
}

export default function ReportAssistant({ lang, setLang, settings, autoStart, onSave, go }) {
  const [messages, setMessages] = useState([])
  const [stage, setStage] = useState('problem')
  const [data, setData] = useState(EMPTY_DATA)
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState('')
  const [gps, setGps] = useState({ busy: false, err: '' })
  const [manual, setManual] = useState({ street: '', locality: '', city: '' })
  const [saved, setSaved] = useState(null)

  const dataRef = useRef(EMPTY_DATA)
  const stageRef = useRef('problem')
  const draftRef = useRef('')
  const micModeRef = useRef(autoStart)
  const tokenRef = useRef(0)
  const idRef = useRef(0)
  const silenceRef = useRef(() => {})
  const threadRef = useRef(null)

  const p = prompts(lang)
  const tts = useSpeechSynthesis(lang, settings.voice)

  const updateDraft = (v) => { draftRef.current = v; setDraft(v) }
  const appendDraft = (seg) => updateDraft(draftRef.current ? `${draftRef.current} ${seg}` : seg)
  const updateData = (patch) => { const n = { ...dataRef.current, ...patch }; dataRef.current = n; setData(n); return n }
  const pushMsg = (role, text) => setMessages((m) => [...m, { id: ++idRef.current, role, text }])

  const sr = useSpeechRecognition({
    lang,
    silenceMs: settings.silenceSec * 1000,
    canListen: () => !tts.speakingRef.current, // never listen while FixMitra is speaking
    onSegment: appendDraft,
    onSilence: (had) => silenceRef.current(had),
  })

  /* ----------------------------- bot output ----------------------------- */

  const botSay = async (text, display = true) => {
    if (display) pushMsg('bot', text)
    const token = ++tokenRef.current
    sr.stop()
    await tts.speak(text)
    if (token !== tokenRef.current) return
    if (micModeRef.current && settings.autoListen && LISTEN_STAGES.has(stageRef.current)) sr.start()
  }

  const resolveFor = (d) => resolveAuthority({ category: d.category, city: d.city, locality: d.area })

  const advance = (d) => {
    const next = nextStage(d)
    stageRef.current = next
    setStage(next)
    setNotice('')
    switch (next) {
      case 'catConfirm': return botSay(p.confirmCat(catLabel(d.category, lang)))
      case 'catClarify': return botSay(p.clarifyCat)
      case 'started': return botSay(p.started)
      case 'placeHint': return botSay(p.placeHint(d.placeHint))
      case 'locChoice': return botSay(p.locationAsk)
      case 'gpsConsent': return botSay(p.gpsConsent)
      case 'gpsConfirm': return botSay(p.gpsConfirm)
      case 'locText': return botSay(d.coords ? p.localityAskGps : p.localityAsk)
      case 'locManual': return botSay(p.manualAsk)
      case 'city': return botSay(p.cityAsk)
      case 'authority': return botSay(authorityLine(p, resolveFor(d)))
      case 'summary': return speakSummary(d, true)
      default: return null
    }
  }

  const speakSummary = async (d, withIntro) => {
    const res = resolveFor(d)
    if (withIntro) await botSay(p.summaryIntro)
    await botSay(summarySpeech(lang, d, res, submissionMethodFor(res)), false)
  }

  /* --------------------------- understanding input --------------------------- */

  const handleText = (t) => {
    const st = stageRef.current
    const d0 = dataRef.current
    let d = d0
    if (st === 'problem') {
      if (t.length < 6) { botSay(p.askMore); return }
      d = updateData({
        text: t, category: classify(t), catOk: false, clarifyTries: 0,
        startedAt: extractStarted(t, lang),
        placeHint: lang === 'en-IN' ? extractPlace(t) : '', // automatic place detection is English-only
        city: findCityInText(t),
      })
    } else if (st === 'catConfirm') {
      if (isNo(t)) d = updateData({ category: 'other', catOk: false, clarifyTries: 0 })
      else if (isYes(t)) d = updateData({ catOk: true })
      else {
        const c = classify(t)
        d = c !== 'other' ? updateData({ category: c, catOk: true }) : updateData({ text: `${d0.text} ${t}`, category: classify(`${d0.text} ${t}`), catOk: false })
      }
    } else if (st === 'catClarify') {
      const full = `${d0.text} ${t}`
      const c = classify(full)
      if (c !== 'other') d = updateData({ text: full, category: c, catOk: true })
      else if (d0.clarifyTries >= 1) d = updateData({ text: full, category: 'other', catOk: true })
      else { updateData({ text: full, clarifyTries: 1 }); botSay(p.clarifyStill); return }
    } else if (st === 'started') {
      d = updateData({ startedAt: isSkip(t) ? 'Not specified' : extractStarted(t, lang) || t.slice(0, 120) })
    } else if (st === 'placeHint') {
      d = isYes(t) ? updateData({ area: d0.placeHint, hintAsked: true, city: d0.city || findCityInText(d0.placeHint) })
        : isNo(t) ? updateData({ hintAsked: true, placeHint: '' })
          : updateData({ area: t.slice(0, 160), hintAsked: true, city: d0.city || findCityInText(t) })
    } else if (st === 'locText') {
      d = isSkip(t) && d0.coords
        ? updateData({ area: 'Coordinates only (no street or landmark given)' })
        : updateData({ area: t.slice(0, 160), city: d0.city || findCityInText(t) })
    } else if (st === 'city') {
      d = updateData({ city: findCityInText(t) || t.replace(/^(it is|it's|in|i am in)\s+/i, '').trim().slice(0, 60) })
    } else return
    advance(d)
  }

  const send = (raw) => {
    const t = raw.trim()
    if (!t || !LISTEN_STAGES.has(stageRef.current)) return
    tts.cancel()
    tokenRef.current += 1
    sr.stop()
    updateDraft('')
    setNotice('')
    pushMsg('user', t)
    handleText(t)
  }

  // Silence only ends the user's turn. It can send the answer for review-free stages,
  // but it can never save a complaint: saving requires pressing "Confirm and save".
  silenceRef.current = (had) => {
    sr.stop()
    const t = draftRef.current.trim()
    if (had && t && settings.autoSend) send(t)
    else if (had) setNotice('Paused. Edit your answer if needed, then press Send.')
    else setNotice('We did not hear anything. Tap the microphone to try again, or type your answer.')
  }

  const toggleMic = () => {
    if (sr.listening) { sr.stop(); return }
    tts.cancel()
    tokenRef.current += 1
    micModeRef.current = true
    setNotice('')
    sr.start()
  }
  const doneSpeaking = () => {
    sr.stop()
    if (draftRef.current.trim()) send(draftRef.current)
    else setNotice('Nothing to send yet. Tap the microphone and speak, or type your answer.')
  }
  const onDraft = (v) => { if (sr.listening) sr.stop(); updateDraft(v) }
  const skipVoice = () => tts.cancel()
  const changeLang = (l) => { sr.stop(); tts.cancel(); tokenRef.current += 1; setLang(l) }

  /* ------------------------------ button actions ------------------------------ */

  const chooseCategory = (id) => {
    tts.cancel(); sr.stop()
    pushMsg('user', catLabel(id, lang))
    advance(updateData({ category: id, catOk: true }))
  }
  const answerYes = (label = 'Yes') => { tts.cancel(); sr.stop(); pushMsg('user', label) }
  const pickStart = (label) => { tts.cancel(); sr.stop(); pushMsg('user', label); advance(updateData({ startedAt: label === 'Skip' ? 'Not specified' : label })) }
  const chooseLoc = (mode, label) => { pushMsg('user', label); advance(updateData({ locMode: mode })) }

  const requestGps = () => {
    if (!navigator.geolocation) { setGps({ busy: false, err: 'Location is not available in this browser. Please choose another option.' }); return }
    setGps({ busy: true, err: '' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ busy: false, err: '' })
        advance(updateData({ coords: { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: Math.round(pos.coords.accuracy) } }))
      },
      (err) => setGps({
        busy: false,
        err: err.code === 1 ? 'Location permission was denied. You can allow it in your browser settings, or choose another way to give the location.'
          : err.code === 3 ? 'Finding your location took too long. Try again, or choose another option.'
            : 'Your location could not be determined. Please choose another option.',
      }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }
  const gpsHere = () => { pushMsg('user', 'Yes, the problem is here'); advance(updateData({ gpsConfirmed: true })) }
  const gpsElsewhere = () => { pushMsg('user', 'No, it is somewhere else'); setGps({ busy: false, err: '' }); advance(updateData({ locMode: '', coords: null, gpsConfirmed: false })) }
  const gpsBack = () => { setGps({ busy: false, err: '' }); advance(updateData({ locMode: '', coords: null, gpsConfirmed: false })) }

  const submitManual = () => {
    const area = [manual.street, manual.locality].map((s) => s.trim()).filter(Boolean).join(', ')
    const city = manual.city.trim() || dataRef.current.city || findCityInText(area)
    pushMsg('user', [area, city].filter(Boolean).join(', '))
    advance(updateData({ area, city }))
  }
  const continueAuthority = () => { tts.cancel(); advance(updateData({ authorityShown: true })) }
  const editLocation = () => {
    tts.cancel()
    setGps({ busy: false, err: '' })
    advance(updateData({ area: '', city: '', coords: null, locMode: '', gpsConfirmed: false, hintAsked: true, authorityShown: false }))
  }

  const confirmSave = () => {
    const d = dataRef.current
    const res = resolveFor(d)
    const method = submissionMethodFor(res)
    const rec = {
      id: genId(), category: d.category, text: d.text, location: locationString(d), city: d.city,
      coords: d.coords, startedAt: d.startedAt, details: d.startedAt && d.startedAt !== 'Not specified' ? `Started: ${d.startedAt}` : '',
      authority: authoritySnapshot(res), submission: { method }, lang,
      createdAt: new Date().toISOString(), status: 'Saved Locally', demo: false,
    }
    onSave(rec)
    setSaved(rec)
    stageRef.current = 'done'
    setStage('done')
    botSay(method === SUBMISSION_METHODS.PREPARED ? p.savedPrepared(rec.id) : p.saved(rec.id))
  }

  const restart = () => {
    sr.stop(); tts.cancel(); tokenRef.current += 1
    dataRef.current = EMPTY_DATA; setData(EMPTY_DATA)
    stageRef.current = 'problem'; setStage('problem')
    setMessages([]); setSaved(null); updateDraft(''); setNotice(''); setGps({ busy: false, err: '' })
    setManual({ street: '', locality: '', city: '' })
    setTimeout(() => botSay(p.greet), 60)
  }

  /* -------------------------------- lifecycle -------------------------------- */

  useEffect(() => {
    const t = setTimeout(() => botSay(p.greet), 60)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: 'smooth' }) }, [messages])

  /* ---------------------------------- render ---------------------------------- */

  const res = resolveFor(data)
  const method = submissionMethodFor(res)
  const errorMsg = sr.error ? SPEECH_ERRORS[sr.error] || SPEECH_ERRORS.unsupported : ''
  const voiceBar = (placeholder) => (
    <VoiceBar sr={sr} tts={tts} draft={draft} onDraft={onDraft} onSend={send} onDone={doneSpeaking} onToggle={toggleMic}
      onSkipVoice={skipVoice} silenceSec={settings.silenceSec} notice={notice} errorMsg={errorMsg} placeholder={placeholder} lang={lang} />
  )

  return (
    <div className="fade-up mx-auto max-w-5xl">
      <PageHeader title="Report a Problem" subtitle="Talk to FixMitra. It asks one question at a time." action={<LangPicker lang={lang} setLang={changeLang} />} />
      <StageTrack stage={stage} />

      <div className="mb-5 space-y-3">
        {!sr.supported && <PrototypeNote>Voice input is not supported in this browser. Use Chrome or Edge for voice, or type your answers below.</PrototypeNote>}
        {tts.note && <PrototypeNote>{tts.note}</PrototypeNote>}
        <PrototypeNote>FixMitra uses simple keyword matching, not AI translation. If it misunderstands your language, choose the category yourself. Place detection from your first sentence works in English only; in Telugu and Hindi you will be asked for the place.</PrototypeNote>
      </div>

      <section className="mb-5 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/5" aria-label="Conversation">
        <div className="border-b border-slate-100 bg-gradient-to-r from-[#101f4e] to-[#244b91] px-5 py-4 text-white"><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-200">FixMitra assistant</p><p className="mt-1 text-sm font-semibold">Tell us what is happening in your neighbourhood</p></div><div ref={threadRef} className="min-h-48 max-h-96 space-y-5 overflow-y-auto bg-gradient-to-b from-white to-slate-50/70 p-5 sm:p-7" aria-live="polite">
          {messages.map((m) => (
            <div key={m.id} className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${m.role === 'user' ? 'bg-slate-200 text-slate-600' : 'bg-blue-700 text-white'}`}>
                {m.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </span>
              <p className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed shadow-sm ${m.role === 'user' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-800'}`}>{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`${card} relative overflow-hidden rounded-3xl p-5 shadow-xl shadow-slate-900/5 sm:p-7`} aria-label="Your reply">
        {stage === 'problem' && voiceBar('e.g. There is a large pothole near the bus stop…')}

        {stage === 'catConfirm' && (
          <>
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <CatIcon id={data.category} />
              <div><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Detected category</p><p className="font-semibold text-slate-900">{catLabel(data.category, 'en-IN')}</p></div>
              <button className={`${btnP} ml-auto`} onClick={() => { answerYes(); advance(updateData({ catOk: true })) }}>Yes, correct</button>
            </div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Not right? Choose another:</p>
            <CategoryChips selected={data.category} onPick={chooseCategory} />
            {voiceBar('Say or type yes, or describe the problem again')}
          </>
        )}

        {stage === 'catClarify' && (
          <>
            <CategoryChips selected="" onPick={chooseCategory} />
            {voiceBar('Describe the problem in a few more words')}
          </>
        )}

        {stage === 'started' && (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {[...START_CHIPS, 'Skip'].map((c) => <button key={c} className={btnS} onClick={() => pickStart(c)}>{c}</button>)}
            </div>
            {voiceBar('e.g. Since last Monday')}
          </>
        )}

        {stage === 'placeHint' && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
              <MapPin size={18} className="text-blue-700" /><span className="font-semibold text-slate-900">&ldquo;{data.placeHint}&rdquo;</span>
              <span className="ml-auto flex gap-2">
                <button className={btnP} onClick={() => { answerYes(); advance(updateData({ area: data.placeHint, hintAsked: true, city: data.city || findCityInText(data.placeHint) })) }}>Yes, that is the place</button>
                <button className={btnS} onClick={() => { pushMsg('user', 'No'); advance(updateData({ hintAsked: true, placeHint: '' })) }}>No</button>
              </span>
            </div>
            {voiceBar('Say yes or no, or tell me the place')}
          </>
        )}

        {stage === 'locChoice' && (
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['gps', Navigation, 'Use my current location', 'Only if the problem is where you are now'],
              ['speak', Mic, 'Tell you my area, street or landmark', 'Speak or type the place'],
              ['manual', Keyboard, 'Enter another location manually', 'Street, locality and city'],
            ].map(([mode, Icon, label, hint]) => (
              <button key={mode} onClick={() => chooseLoc(mode, label)} className="group rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50 p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-lg">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white"><Icon size={20} /></span>
                <p className="mt-3 text-sm font-semibold text-slate-900">{label}</p>
                <p className="mt-1 text-xs text-slate-500">{hint}</p>
              </button>
            ))}
          </div>
        )}

        {stage === 'gpsConsent' && (
          <div>
            <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900"><Info size={18} className="mt-0.5 shrink-0" />
              <p>Your browser will ask for permission. FixMitra uses your device location only if you allow it, and only for this complaint. It stays on this device.</p></div>
            {gps.err && <p role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{gps.err}</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              <button className={btnP} onClick={requestGps} disabled={gps.busy}><Navigation size={16} /> {gps.busy ? 'Finding location…' : 'Allow location access'}</button>
              <button className={btnS} onClick={gpsBack}>Choose another option</button>
            </div>
          </div>
        )}

        {stage === 'gpsConfirm' && data.coords && (
          <div>
            <LocationCard coords={data.coords} />
            <div className="mt-4 flex flex-wrap gap-3">
              <button className={btnP} onClick={gpsHere}><CheckCircle2 size={16} /> Yes, the problem is here</button>
              <button className={btnS} onClick={gpsElsewhere}>No, it is somewhere else</button>
            </div>
          </div>
        )}

        {stage === 'locText' && (
          <>
            {data.coords && <div className="mb-4"><LocationCard coords={data.coords} /></div>}
            {data.coords && <button className={`${btnS} mb-4`} onClick={() => { pushMsg('user', 'Skip'); advance(updateData({ area: 'Coordinates only (no street or landmark given)' })) }}>Skip, use coordinates only</button>}
            {voiceBar('e.g. Near Ganesh temple, Road No. 5')}
          </>
        )}

        {stage === 'locManual' && (
          <div className="space-y-3">
            {[['street', 'Street or road'], ['locality', 'Locality or landmark'], ['city', 'City or town']].map(([k, label]) => (
              <div key={k}>
                <label htmlFor={`m-${k}`} className="text-sm font-semibold text-slate-700">{label}</label>
                <input id={`m-${k}`} value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })} className={`${field} mt-1`} />
              </div>
            ))}
            <div className="flex flex-wrap gap-3 pt-1">
              <button className={btnP} disabled={!(manual.street.trim() || manual.locality.trim())} onClick={submitManual}>Use this location <ChevronRight size={16} /></button>
              <button className={btnS} onClick={gpsBack}>Back</button>
            </div>
          </div>
        )}

        {stage === 'city' && voiceBar('e.g. Hyderabad')}

        {stage === 'authority' && (
          <div>
            <AuthorityCard res={res} city={data.city} />
            <div className="mt-4 flex justify-end"><button className={btnP} onClick={continueAuthority}>Continue to summary <ChevronRight size={16} /></button></div>
          </div>
        )}

        {stage === 'summary' && (
          <div>
            <ReviewCard d={data} res={res} method={method} lang={lang} onSpeak={() => speakSummary(data, false)} />
            <div className="mt-4"><AuthorityCard res={res} city={data.city} /></div>
            <p className="mt-4 text-sm text-slate-600">Pressing the button below saves this complaint. {method === SUBMISSION_METHODS.PREPARED ? 'It will be prepared for the official portal but not submitted.' : 'It will be saved on this device only and not sent to any authority.'}</p>
            <div className="mt-4 flex flex-wrap justify-between gap-3">
              <span className="flex flex-wrap gap-2">
                <button className={btnS} onClick={editLocation}><Pencil size={16} /> Change location</button>
                <button className={btnS} onClick={restart}><RotateCcw size={16} /> Start over</button>
              </span>
              <button className={btnP} onClick={confirmSave}><CheckCircle2 size={16} /> Confirm and save complaint</button>
            </div>
          </div>
        )}

        {stage === 'done' && saved && (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={34} /></div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">Complaint saved</h2>
            <p className="mt-1 text-slate-500">Your complaint ID</p>
            <p className="mx-auto mt-2 inline-block rounded-xl bg-blue-50 px-5 py-2 font-mono text-lg font-bold text-blue-800">{saved.id}</p>
            <p className="mt-3 text-sm font-semibold text-slate-700">{SUBMISSION_LABELS[saved.submission.method]}</p>
            <div className="mx-auto mt-4 max-w-md rounded-xl bg-slate-50 p-4 text-left"><SubmissionLegend method={saved.submission.method} /></div>
            {saved.authority.portalUrl && (
              <a href={saved.authority.portalUrl} target="_blank" rel="noreferrer" className={`${btnS} mt-4`}>Open official portal to file it <ExternalLink size={16} /></a>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button className={btnP} onClick={() => go('complaints')}>View my complaints</button>
              <button className={btnS} onClick={restart}><RotateCcw size={16} /> Report another</button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
