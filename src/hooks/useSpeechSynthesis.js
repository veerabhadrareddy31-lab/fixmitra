import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/**
 * Text-to-speech wrapper. speak() returns a promise that resolves when speech ends
 * (or immediately when speech is disabled / unavailable), so callers can wait before listening.
 */
export function useSpeechSynthesis(lang, enabled = true) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const speakingRef = useRef(false)
  const tokenRef = useRef(0)

  useEffect(() => {
    if (!supported) return undefined
    const synth = window.speechSynthesis
    const load = () => setVoices(synth.getVoices())
    load()
    synth.addEventListener('voiceschanged', load)
    return () => { synth.removeEventListener('voiceschanged', load); synth.cancel() }
  }, [supported])

  const voice = useMemo(() => {
    const full = lang.toLowerCase()
    const prefix = full.slice(0, 2)
    const norm = (v) => v.lang.replace('_', '-').toLowerCase()
    return voices.find((v) => norm(v) === full) || voices.find((v) => norm(v).startsWith(prefix)) || null
  }, [voices, lang])

  // Some browsers report no voices at all but still speak; only block when voices exist and none match.
  const canSpeak = enabled && supported && (voice || voices.length === 0)
  const note = !enabled ? '' : !supported
    ? 'Voice replies are not supported in this browser, so FixMitra will show text only.'
    : voices.length > 0 && !voice
      ? 'No voice for the selected language is installed on this device, so FixMitra will show text only.'
      : ''

  const cancel = useCallback(() => {
    tokenRef.current += 1
    if (supported) window.speechSynthesis.cancel()
    speakingRef.current = false
    setSpeaking(false)
  }, [supported])

  const speak = useCallback((text) => new Promise((resolve) => {
    if (!canSpeak) { resolve(false); return }
    try {
      window.speechSynthesis.cancel()
      const id = ++tokenRef.current
      const u = new SpeechSynthesisUtterance(text)
      u.lang = voice ? voice.lang : lang
      if (voice) u.voice = voice
      let done = false
      let guard = null
      const finish = () => {
        if (done) return
        done = true
        clearTimeout(guard)
        if (id === tokenRef.current) { speakingRef.current = false; setSpeaking(false) }
        resolve(true)
      }
      guard = setTimeout(finish, Math.max(8000, text.length * 130)) // onend can be missed by some browsers
      u.onend = finish
      u.onerror = finish
      speakingRef.current = true
      setSpeaking(true)
      window.speechSynthesis.speak(u)
    } catch { speakingRef.current = false; setSpeaking(false); resolve(false) }
  }), [canSpeak, voice, lang])

  return { supported, speaking, speakingRef, note, speak, cancel }
}
