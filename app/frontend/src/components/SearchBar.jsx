import { useState, useRef, useEffect, useCallback } from 'react'
import { Search, Camera, X, Upload, Sparkles, Mic, MicOff } from 'lucide-react'

const SUGGESTIONS = [
  'Diamond ring for engagement',
  'Gold necklace for wedding',
  'Diamond stud earrings daily wear',
  'Gold bracelet contemporary style',
  '22KT gold bangle traditional',
  'Solitaire pendant for gifting',
]

// Web Speech API setup
const SpeechRecognition = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null

export default function SearchBar({ onSearch, onImageSearch, initialQuery = '', loading, onVoiceActiveChange }) {
  const [mode, setMode] = useState('text') // 'text' | 'image' | 'voice'
  const [query, setQuery] = useState(initialQuery)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const fileInputRef = useRef(null)

  // Voice state
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [voiceSupported] = useState(!!SpeechRecognition)
  const recognitionRef = useRef(null)
  const voiceAutoSubmitRef = useRef(null)
  const voiceFinalRef = useRef('')
  const voiceStartTimerRef = useRef(null)
  const onVoiceActiveChangeRef = useRef(onVoiceActiveChange)

  const VOICE_PAUSE_MS = 1500 // auto-submit after 1.5s of silence
  // The app runs a global wake-word SpeechRecognition. Only one recognizer can
  // hold the mic at a time, so we tell the app to release it before we start,
  // and wait this long for it to actually stop.
  const MIC_HANDOFF_MS = 350

  useEffect(() => { onVoiceActiveChangeRef.current = onVoiceActiveChange }, [onVoiceActiveChange])

  // Notify the parent (enable/disable the global wake-word listener).
  const setVoiceActive = useCallback((active) => {
    onVoiceActiveChangeRef.current?.(active)
  }, [])

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      clearTimeout(voiceAutoSubmitRef.current)
      clearTimeout(voiceStartTimerRef.current)
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
      // Make sure we don't leave the wake-word listener disabled.
      onVoiceActiveChangeRef.current?.(false)
    }
  }, [])

  const autoSubmitVoice = useCallback(() => {
    if (voiceFinalRef.current.trim()) {
      const text = voiceFinalRef.current.trim()
      setQuery(text)
      setTranscript(text)
      onSearch(text)
      voiceFinalRef.current = ''
    }
  }, [onSearch])

  const startListening = useCallback(() => {
    if (!SpeechRecognition) return

    // Ask the app to release the mic (disable the global wake-word listener),
    // then start after a short hand-off delay so the two recognizers don't
    // collide (a collision makes the browser fire onend immediately → the mic
    // appears to switch off the instant you tap it).
    setVoiceActive(true)
    // Optimistically show the listening UI right away for responsiveness.
    setListening(true)
    setTranscript('')

    clearTimeout(voiceStartTimerRef.current)
    voiceStartTimerRef.current = setTimeout(() => {
      const recognition = new SpeechRecognition()
      recognition.lang = 'en-IN'
      recognition.interimResults = true
      recognition.continuous = true
      recognition.maxAlternatives = 1
      recognitionRef.current = recognition
      voiceFinalRef.current = ''

      recognition.onstart = () => {
        setListening(true)
        setTranscript('')
      }

      recognition.onresult = (event) => {
        let interim = ''
        let final = ''
        for (let i = 0; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript
          } else {
            interim += event.results[i][0].transcript
          }
        }

        if (final) {
          voiceFinalRef.current = final
          setTranscript(final)

          // Auto-submit after pause
          clearTimeout(voiceAutoSubmitRef.current)
          voiceAutoSubmitRef.current = setTimeout(() => {
            recognitionRef.current?.stop()
            setListening(false)
            autoSubmitVoice()
          }, VOICE_PAUSE_MS)
        } else {
          setTranscript(interim)
          // User still speaking — clear timer
          clearTimeout(voiceAutoSubmitRef.current)
        }
      }

      recognition.onend = () => {
        clearTimeout(voiceAutoSubmitRef.current)
        setListening(false)
        // Hand the mic back to the wake-word listener.
        setVoiceActive(false)
        autoSubmitVoice()
      }

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error)
        clearTimeout(voiceAutoSubmitRef.current)
        setListening(false)
        setVoiceActive(false)
        voiceFinalRef.current = ''
      }

      try {
        recognition.start()
      } catch (err) {
        // start() throws if a previous recognizer hasn't fully released yet.
        console.error('Speech recognition start failed:', err)
        setListening(false)
        setVoiceActive(false)
      }
    }, MIC_HANDOFF_MS)
  }, [autoSubmitVoice, setVoiceActive])

  const stopListening = useCallback(() => {
    clearTimeout(voiceAutoSubmitRef.current)
    clearTimeout(voiceStartTimerRef.current)
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    } else {
      // Was still in the hand-off delay — nothing started yet.
      setListening(false)
      setVoiceActive(false)
    }
  }, [setVoiceActive])

  // If the user leaves voice mode while it's still listening, stop cleanly and
  // hand the mic back to the wake-word listener.
  useEffect(() => {
    if (mode !== 'voice' && listening) {
      stopListening()
    }
  }, [mode, listening, stopListening])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (mode === 'text' && query.trim()) {
      onSearch(query.trim())
      setShowSuggestions(false)
    }
  }

  const handleSuggestion = (s) => {
    setQuery(s)
    setShowSuggestions(false)
    onSearch(s)
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    onImageSearch(file)
  }

  const handleClearImage = () => {
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Mode Toggle */}
      <div className="flex items-center gap-2 mb-3 justify-center flex-wrap">
        <button
          onClick={() => setMode('text')}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-body transition-all ${
            mode === 'text'
              ? 'bg-gold-600 text-jewel-bg font-semibold shadow-gold'
              : 'bg-jewel-card border border-jewel-border text-jewel-muted hover:border-gold-600/40'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          AI Text Search
        </button>
        {voiceSupported && (
          <button
            onClick={() => setMode('voice')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-body transition-all ${
              mode === 'voice'
                ? 'bg-gold-600 text-jewel-bg font-semibold shadow-gold'
                : 'bg-jewel-card border border-jewel-border text-jewel-muted hover:border-gold-600/40'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            Voice Search
          </button>
        )}
        <button
          onClick={() => setMode('image')}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-body transition-all ${
            mode === 'image'
              ? 'bg-gold-600 text-jewel-bg font-semibold shadow-gold'
              : 'bg-jewel-card border border-jewel-border text-jewel-muted hover:border-gold-600/40'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          Visual Search
        </button>
      </div>

      {/* Text Search */}
      {mode === 'text' && (
        <div className="relative">
          <form onSubmit={handleSubmit}>
            <div className="relative flex items-center search-glow rounded-xl border border-jewel-border bg-jewel-card transition-all">
              <Search className="absolute left-4 w-5 h-5 text-jewel-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setShowSuggestions(e.target.value.length === 0)
                }}
                onFocus={() => setShowSuggestions(query.length === 0)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search gold necklace, diamond earrings, bridal sets..."
                className="w-full bg-transparent pl-11 pr-28 py-4 text-jewel-text placeholder-jewel-muted/50 focus:outline-none font-body text-sm"
                disabled={loading}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-20 text-jewel-muted hover:text-gold-500 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                disabled={!query.trim() || loading}
                className="absolute right-2 px-4 py-2 gold-gradient text-jewel-bg rounded-lg text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-gold transition-all font-body"
              >
                {loading ? (
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 border-2 border-jewel-bg/50 border-t-jewel-bg rounded-full animate-spin" />
                    Searching
                  </span>
                ) : 'Search'}
              </button>
            </div>
          </form>

          {/* Suggestions */}
          {showSuggestions && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-jewel-card border border-jewel-border rounded-xl shadow-gold-lg z-50 overflow-hidden">
              <p className="px-4 pt-3 pb-1 text-xs text-jewel-muted tracking-wider uppercase">Popular Searches</p>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onMouseDown={() => handleSuggestion(s)}
                  className="w-full text-left px-4 py-2.5 text-sm text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 transition-colors flex items-center gap-2"
                >
                  <Sparkles className="w-3 h-3 text-gold-600/60 flex-shrink-0" />
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Voice Search */}
      {mode === 'voice' && (
        <div className="flex flex-col items-center gap-4 py-4">
          {/* Mic button with pulsing rings */}
          <div className="relative">
            {listening && (
              <>
                <div className="absolute inset-0 w-24 h-24 -m-4 rounded-full border-2 border-gold-500/30 animate-ping" />
                <div className="absolute inset-0 w-20 h-20 -m-2 rounded-full border border-gold-500/20 animate-pulse" />
              </>
            )}
            <button
              onClick={listening ? stopListening : startListening}
              disabled={loading}
              className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                listening
                  ? 'bg-red-500/90 shadow-lg shadow-red-500/30 hover:bg-red-600'
                  : 'gold-gradient shadow-gold hover:shadow-gold-lg'
              }`}
            >
              {listening
                ? <MicOff className="w-7 h-7 text-white" />
                : <Mic className="w-7 h-7 text-jewel-bg" />
              }
            </button>
          </div>

          {/* Status text */}
          <div className="text-center">
            {listening ? (
              <p className="text-gold-400 text-sm font-body animate-pulse">Listening... speak now</p>
            ) : transcript ? (
              <p className="text-jewel-muted text-sm font-body">Tap the mic to search again</p>
            ) : (
              <p className="text-jewel-muted text-sm font-body">Tap the microphone and describe the jewelry you're looking for</p>
            )}
          </div>

          {/* Live transcript */}
          {(transcript || listening) && (
            <div className="w-full max-w-md p-4 bg-jewel-card border border-jewel-border rounded-xl">
              <p className="text-xs text-jewel-muted uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Mic className="w-3 h-3" />
                {listening ? 'Hearing you...' : 'You said'}
              </p>
              <p className={`text-sm font-body leading-relaxed ${
                transcript ? 'text-jewel-text' : 'text-jewel-muted/50 italic'
              }`}>
                {transcript || 'Waiting for speech...'}
                {listening && <span className="inline-block w-0.5 h-4 bg-gold-500 ml-0.5 animate-pulse align-middle" />}
              </p>
            </div>
          )}

          {/* Manual edit + search after voice */}
          {transcript && !listening && (
            <div className="w-full max-w-md">
              <form onSubmit={(e) => { e.preventDefault(); if (transcript.trim()) { setQuery(transcript.trim()); onSearch(transcript.trim()) } }}>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    className="flex-1 bg-jewel-card border border-jewel-border rounded-lg px-4 py-2.5 text-jewel-text text-sm font-body focus:outline-none focus:border-gold-600/50"
                    placeholder="Edit your query..."
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2.5 gold-gradient text-jewel-bg rounded-lg text-sm font-semibold hover:shadow-gold transition-all font-body disabled:opacity-40"
                  >
                    Search
                  </button>
                </div>
              </form>
            </div>
          )}

          <p className="text-jewel-muted/40 text-xs">
            Try: "Show me diamond earrings for a wedding"
          </p>
        </div>
      )}

      {/* Image Search */}
      {mode === 'image' && (
        <div>
          {!previewUrl ? (
            <div className="space-y-3">
              {/* Upload from gallery */}
              <label className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-jewel-border rounded-xl cursor-pointer hover:border-gold-600/50 transition-all bg-jewel-card group">
                <div className="w-14 h-14 rounded-full bg-gold-600/10 flex items-center justify-center group-hover:bg-gold-600/20 transition-all">
                  <Upload className="w-6 h-6 text-gold-600" />
                </div>
                <div className="text-center">
                  <p className="text-jewel-text font-body text-sm font-medium">Upload jewelry image</p>
                  <p className="text-jewel-muted text-xs mt-1">PNG, JPG up to 10MB · AI will find similar pieces</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>

              {/* Camera capture - visible on mobile */}
              <label className="sm:hidden flex items-center justify-center gap-2 p-4 border border-gold-600/30 rounded-xl cursor-pointer hover:bg-gold-600/10 transition-all bg-jewel-card active:bg-gold-600/20">
                <Camera className="w-5 h-5 text-gold-500" />
                <span className="text-gold-500 font-body text-sm font-medium">Take a Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>
          ) : (
            <div className="relative flex items-center gap-4 p-4 bg-jewel-card border border-jewel-border rounded-xl">
              <img
                src={previewUrl}
                alt="Search image"
                className="w-16 h-16 object-cover rounded-lg border border-jewel-border"
              />
              <div className="flex-1">
                <p className="text-jewel-text text-sm font-medium">
                  {loading ? 'Analyzing image with AI...' : 'Image analyzed'}
                </p>
                <p className="text-jewel-muted text-xs mt-0.5">
                  {loading ? 'Finding similar jewelry pieces...' : 'Showing visually similar pieces'}
                </p>
              </div>
              <button
                onClick={handleClearImage}
                className="text-jewel-muted hover:text-gold-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
