import { useEffect, useRef, useState } from 'react'
import { Mic } from 'lucide-react'

// Relaxed wake phrase patterns — match many variations of "Hey DB Assistant"
const WAKE_PATTERNS = [
  /hey\s*d\.?b\.?\s*assistant/i,
  /hey\s*dee\s*bee\s*assistant/i,
  /hey\s*database\s*assistant/i,
  /hey\s*d\.?b/i,                   // short form "hey db" also works
  /hey\s*dee\s*bee/i,
  /he\s*d\.?b\s*assistant/i,        // phonetic "he db assistant"
  /hay\s*d\.?b/i,                   // "hay db"
  /hey\s*tb\s*assistant/i,          // common misrecognition
  /hey\s*tv\s*assistant/i,          // another misrecognition
  /a\s*d\.?b\s*assistant/i,
]

function matchesWakePhrase(text) {
  const normalized = text.toLowerCase().trim()
  return WAKE_PATTERNS.some(p => p.test(normalized))
}

export default function WakeWordListener({ enabled, onWakeWordDetected }) {
  const recognitionRef = useRef(null)
  const restartTimeoutRef = useRef(null)
  const [active, setActive] = useState(false)
  const [detected, setDetected] = useState(false)
  const enabledRef = useRef(enabled)

  useEffect(() => { enabledRef.current = enabled }, [enabled])

  useEffect(() => {
    if (!enabled) {
      clearTimeout(restartTimeoutRef.current)
      try { recognitionRef.current?.abort() } catch (_) {}
      setActive(false)
      setDetected(false)
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const startListening = () => {
      if (!enabledRef.current) return

      clearTimeout(restartTimeoutRef.current)
      try { recognitionRef.current?.abort() } catch (_) {}

      const recognition = new SpeechRecognition()
      // Use en-US for better recognition accuracy (works for all English accents)
      recognition.lang = 'en-US'
      recognition.interimResults = true
      recognition.continuous = true
      recognition.maxAlternatives = 5  // more alternatives = better wake word detection
      recognitionRef.current = recognition

      recognition.onstart = () => {
        setActive(true)
      }

      recognition.onresult = (event) => {
        for (let i = 0; i < event.results.length; i++) {
          for (let j = 0; j < event.results[i].length; j++) {
            const transcript = event.results[i][j].transcript
            const confidence = event.results[i][j].confidence

            if (matchesWakePhrase(transcript)) {
              // Accept with low confidence for interim, higher for final
              const minConfidence = event.results[i].isFinal ? 0.4 : 0.3
              if (confidence > minConfidence || confidence === 0) {
                // confidence=0 is common for interim results — still accept
                console.log('[WakeWord] Detected:', transcript, 'confidence:', confidence, 'final:', event.results[i].isFinal)
                setDetected(true)
                try { recognition.abort() } catch (_) {}
                setActive(false)
                setTimeout(() => {
                  if (enabledRef.current) onWakeWordDetected()
                  setDetected(false)
                }, 300)
                return
              }
            }
          }
        }
      }

      recognition.onend = () => {
        setActive(false)
        if (enabledRef.current) {
          restartTimeoutRef.current = setTimeout(() => startListening(), 300)
        }
      }

      recognition.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return
        if (e.error === 'not-allowed') {
          console.warn('[WakeWord] Mic access denied')
          setActive(false)
          return
        }
        console.warn('[WakeWord] Error:', e.error)
      }

      try {
        recognition.start()
      } catch (err) {
        console.error('[WakeWord] Start failed:', err)
        try { recognition.abort() } catch (_) {}
        if (enabledRef.current) {
          restartTimeoutRef.current = setTimeout(() => startListening(), 2000)
        }
      }
    }

    const initTimeout = setTimeout(() => startListening(), 1000)

    return () => {
      clearTimeout(initTimeout)
      clearTimeout(restartTimeoutRef.current)
      try { recognitionRef.current?.abort() } catch (_) {}
      setActive(false)
    }
  }, [enabled, onWakeWordDetected])

  if (!enabled) return null

  return (
    <div className="fixed bottom-6 left-6 z-40 flex items-center gap-2">
      <div className={`relative flex items-center justify-center w-10 h-10 rounded-full transition-all ${
        detected
          ? 'bg-gold-500/30 scale-110'
          : active
            ? 'bg-jewel-card/80 border border-jewel-border shadow-lg'
            : 'bg-jewel-card/50 border border-jewel-border/50'
      }`}>
        {active && !detected && (
          <div className="absolute inset-0 rounded-full border-2 border-emerald-500/30 animate-pulse" />
        )}
        {detected && (
          <div className="absolute inset-0 rounded-full bg-gold-500/20 animate-ping" />
        )}
        <Mic className={`w-4 h-4 relative z-10 ${
          detected ? 'text-gold-400' : active ? 'text-emerald-400' : 'text-jewel-muted/50'
        }`} />
      </div>
      <span className={`text-[10px] font-body px-2 py-1 rounded-full transition-all ${
        detected
          ? 'bg-gold-500/20 text-gold-400 font-medium'
          : 'bg-jewel-card/60 text-jewel-muted/60 border border-jewel-border/30'
      }`}>
        {detected ? 'Activating...' : 'Say "Hey DB"'}
      </span>
    </div>
  )
}
