import { useCallback, useEffect, useRef, useState } from 'react'

const FATAL = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported', 'bad-grammar'])
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim()

/**
 * Continuous speech recognition with:
 *  - configurable silence timeout (onSilence fires after `silenceMs` without new speech)
 *  - safe automatic restart when the browser ends a session unexpectedly
 *  - duplicate-segment protection
 *  - no listening while `canListen()` returns false (e.g. while FixMitra is speaking)
 * It never submits anything itself; it only reports text and silence to the caller.
 */
export function useSpeechRecognition({ lang, silenceMs = 4000, canListen, onSegment, onSilence }) {
  const Ctor = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')

  const recRef = useRef(null)
  const wantRef = useRef(false)
  const timerRef = useRef(null)
  const interimRef = useRef('')
  const lastRef = useRef({ text: '', at: 0 })
  const hadSpeechRef = useRef(false)
  const ignoreRef = useRef(false)
  const restartsRef = useRef([])
  const sessionRef = useRef(0)
  const beginRef = useRef(null)
  const cfg = useRef({})

  useEffect(() => { cfg.current = { lang, silenceMs, canListen, onSegment, onSilence } })

  const clearTimer = useCallback(() => { clearTimeout(timerRef.current); timerRef.current = null }, [])

  const armTimer = useCallback((ms) => {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      if (wantRef.current) cfg.current.onSilence?.(hadSpeechRef.current)
    }, ms)
  }, [])

  const detach = useCallback(() => {
    const r = recRef.current
    if (!r) return
    r.onstart = r.onresult = r.onerror = r.onend = null
    try { r.abort() } catch { /* already stopped */ }
    recRef.current = null
  }, [])

  const commit = useCallback((seg) => {
    const t = seg.trim()
    if (!t) return
    const n = norm(t)
    const now = Date.now()
    if (n === lastRef.current.text && now - lastRef.current.at < 2500) return // duplicate delivery
    lastRef.current = { text: n, at: now }
    cfg.current.onSegment?.(t)
  }, [])

  const begin = useCallback(() => {
    if (!Ctor) return
    detach() // never keep two recognizers (and two listener sets) alive
    const r = new Ctor()
    r.lang = cfg.current.lang
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 1
    const sid = ++sessionRef.current

    r.onstart = () => { if (sid === sessionRef.current) setListening(true) }
    r.onresult = (e) => {
      if (sid !== sessionRef.current || ignoreRef.current) return
      hadSpeechRef.current = true
      let live = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) commit(res[0].transcript)
        else live += res[0].transcript
      }
      interimRef.current = live.trim()
      setInterim(interimRef.current)
      armTimer(cfg.current.silenceMs)
    }
    r.onerror = (e) => {
      if (sid !== sessionRef.current) return
      if (FATAL.has(e.error) || e.error === 'network') {
        wantRef.current = false
        clearTimer()
        setError(e.error)
      } // 'no-speech' and 'aborted' are normal; onend decides whether to restart
    }
    r.onend = () => {
      if (sid !== sessionRef.current) return
      if (!wantRef.current || cfg.current.canListen?.() === false) {
        wantRef.current = false
        setListening(false)
        setInterim('')
        return
      }
      // Unexpected end while the user is still talking: restart safely, but give up if it loops.
      const now = Date.now()
      restartsRef.current = restartsRef.current.filter((t) => now - t < 10000)
      restartsRef.current.push(now)
      if (restartsRef.current.length > 5) {
        wantRef.current = false
        clearTimer()
        setListening(false)
        setError('unstable')
        return
      }
      setTimeout(() => {
        if (wantRef.current && cfg.current.canListen?.() !== false) beginRef.current?.()
      }, 300)
    }
    recRef.current = r
    try { r.start() } catch { /* start() throws if already started */ }
  }, [Ctor, armTimer, clearTimer, commit, detach])

  useEffect(() => { beginRef.current = begin }, [begin])

  const start = useCallback(() => {
    if (!Ctor) { setError('unsupported'); return false }
    if (cfg.current.canListen?.() === false) return false
    setError('')
    wantRef.current = true
    ignoreRef.current = false
    hadSpeechRef.current = false
    restartsRef.current = []
    interimRef.current = ''
    setInterim('')
    armTimer(Math.max(cfg.current.silenceMs * 3, 12000)) // generous wait for the first words
    begin()
    return true
  }, [Ctor, armTimer, begin])

  const stop = useCallback(() => {
    if (interimRef.current) commit(interimRef.current) // keep words that were not finalised yet
    interimRef.current = ''
    setInterim('')
    wantRef.current = false
    ignoreRef.current = true // late results after stop would duplicate what was just committed
    clearTimer()
    try { recRef.current?.stop() } catch { /* already stopped */ }
    setListening(false)
  }, [clearTimer, commit])

  useEffect(() => () => {
    wantRef.current = false
    clearTimeout(timerRef.current)
    detach()
  }, [detach])

  return { supported: !!Ctor, listening, interim, error, start, stop }
}
