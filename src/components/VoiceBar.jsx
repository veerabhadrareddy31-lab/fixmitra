import { Mic, MicOff, Check, Send, AlertTriangle, Volume2 } from 'lucide-react'
import { btnP, btnS, field } from '../lib/constants'

export default function VoiceBar({ sr, tts, draft, onDraft, onSend, onDone, onToggle, onSkipVoice, silenceSec, notice, errorMsg, placeholder, lang }) {
  return (
    <div>
      {tts.speaking && (
        <div role="status" className="mb-4 flex items-center justify-between rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <span className="flex items-center gap-3">
            <span aria-hidden="true" className="flex h-5 items-end gap-0.5">
              {[0, 1, 2, 3].map((i) => <span key={i} className="wave-bar h-5 w-1 rounded bg-blue-600" style={{ animationDelay: `${i * 0.15}s` }} />)}
            </span>
            <Volume2 size={16} /> FixMitra is speaking…
          </span>
          <button onClick={onSkipVoice} className="font-semibold underline">Skip voice</button>
        </div>
      )}

      <div className="flex flex-col items-center">
        <div className="relative flex h-32 w-32 items-center justify-center">
          {sr.listening && <><span className="absolute inset-0 animate-ping rounded-full bg-blue-400/30" /><span className="absolute inset-4 animate-pulse rounded-full bg-blue-400/30" /></>}
          <button onClick={onToggle} disabled={!sr.supported} aria-pressed={sr.listening} aria-label={sr.listening ? 'Stop listening' : 'Start listening'}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl transition hover:scale-105 focus-visible:outline-4 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none ${sr.listening ? 'bg-red-600 shadow-red-600/30' : 'bg-blue-700 shadow-blue-700/30'}`}>
            {sr.listening ? <MicOff size={30} /> : <Mic size={30} />}
          </button>
        </div>
        <p className="text-sm font-medium text-slate-600" aria-live="polite">
          {sr.listening ? `Listening… pauses of up to ${silenceSec} seconds are fine` : sr.supported ? 'Tap the microphone and answer naturally' : 'Voice input unavailable. Please type below.'}
        </p>
        {sr.listening && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
            <span aria-hidden="true" className="flex h-6 items-end gap-1">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className="wave-bar h-6 w-1.5 rounded bg-blue-500" style={{ animationDelay: `${i * 0.12}s` }} />)}
            </span>
            <button onClick={onDone} className={btnS}><Check size={16} /> Done speaking</button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div role="alert" className="mt-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" /><p>{errorMsg}</p>
        </div>
      )}
      {notice && !errorMsg && <p role="status" className="mt-4 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{notice}</p>}

      {sr.listening && (
        <p className="mt-4 rounded-xl bg-blue-50 px-4 py-3 text-sm italic text-blue-900" aria-live="off">
          <span className="not-italic font-semibold">Hearing: </span>{sr.interim || '…'}
        </p>
      )}

      <label htmlFor="answer" className="mt-4 block text-sm font-semibold text-slate-700">
        Your answer <span className="font-normal text-slate-400">(you can edit the text before sending)</span>
      </label>
      <textarea id="answer" rows={3} lang={lang} value={draft} onChange={(e) => onDraft(e.target.value)} placeholder={placeholder}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(draft) } }}
        className={`${field} mt-2 resize-none`} />
      <div className="mt-3 flex justify-end">
        <button className={btnP} disabled={!draft.trim()} onClick={() => onSend(draft)}><Send size={16} /> Send</button>
      </div>
    </div>
  )
}
