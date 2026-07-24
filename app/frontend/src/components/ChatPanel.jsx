import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Send, Image, Mic, MicOff, Loader2, Sparkles, Trash2, Volume2, VolumeX, History, ArrowLeft, Clock, Phone, PhoneOff } from 'lucide-react'
import { sendChatMessage } from '../api.js'
import { useCart } from '../CartContext.jsx'
import ChatMessage from './ChatMessage.jsx'

const WELCOME_MESSAGE = {
  role: 'assistant',
  content: "Welcome to BrickJewels! I'm your personal jewelry consultant. Tell me what you're looking for — an occasion, a style, or even upload a photo of something you like. I can add items to your cart or wishlist, and help you manage them. Would you like me to read my responses aloud?",
  askTTS: true,
}

// Robust TTS with guaranteed callback — designed for voice-loop usage.
// Enforces a MINIMUM duration based on text length so the callback never fires
// before the speech could possibly have finished (prevents premature mic activation).
// ---- TTS Engine ----
// Keeps track of whether speechSynthesis has been "unlocked" by a user gesture.
// Chrome blocks speak() unless it was first called within a click/tap/key handler.
// ---- TTS Engine ----
// Chrome blocks speechSynthesis.speak() unless the VERY FIRST call happens
// inside a user gesture (click/tap). After that first call, all subsequent
// speak() calls work from any context (setTimeout, async callbacks, etc.)
//
// Strategy: on first user click anywhere on page, we call speak() with a
// near-silent utterance. This permanently unlocks the engine for the session.

let _ttsUnlocked = false

function unlockTTS() {
  if (_ttsUnlocked || !window.speechSynthesis) return
  _ttsUnlocked = true
  const u = new SpeechSynthesisUtterance('.')
  u.volume = 0.01
  u.lang = 'en-US'
  window.speechSynthesis.speak(u)
  // Let it "speak" for 80ms then cancel — enough to register as unlocked
  setTimeout(() => window.speechSynthesis.cancel(), 80)
  console.log('[TTS] Engine unlocked')
}

function speakText(text, onEnd = null) {
  if (!window.speechSynthesis) { onEnd?.(); return }

  // Cancel any current speech and wait briefly for it to clear
  const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending
  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-US'
  utterance.rate = 1.0
  utterance.pitch = 1.0
  const voices = window.speechSynthesis.getVoices()
  const preferred = voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('female'))
    || voices.find(v => v.lang.startsWith('en-US'))
    || voices.find(v => v.lang.startsWith('en'))
  if (preferred) utterance.voice = preferred

  // Chrome keep-alive for long utterances (they silently pause)
  let keepAliveId = null
  if (text.length > 80) {
    keepAliveId = setInterval(() => {
      if (!window.speechSynthesis.speaking) { clearInterval(keepAliveId); return }
      window.speechSynthesis.pause()
      window.speechSynthesis.resume()
    }, 5000)
  }

  const actualSpeak = () => {
    if (!onEnd) {
      window.speechSynthesis.speak(utterance)
      console.log('[TTS] speak() fire-and-forget')
      return
    }

    // ---- With callback: guaranteed to fire exactly once ----
    const wordCount = text.split(/\s+/).length
    const minDurationMs = Math.max(2000, (wordCount / 2.5) * 1000 + 800)
    const startTime = Date.now()
    let finished = false
    let pollId = null
    let safetyId = null

    console.log('[TTS] Speaking', wordCount, 'words, min ~' + Math.round(minDurationMs / 1000) + 's')

    const done = (reason) => {
      if (finished) return
      const elapsed = Date.now() - startTime
      if (elapsed < minDurationMs) {
        setTimeout(() => done(reason + '-waited'), minDurationMs - elapsed)
        return
      }
      finished = true
      clearInterval(pollId)
      clearInterval(keepAliveId)
      clearTimeout(safetyId)
      console.log('[TTS] Done:', reason, Math.round(elapsed) + 'ms')
      onEnd()
    }

    utterance.onend = () => done('onend')
    utterance.onerror = (e) => { console.warn('[TTS] Error:', e?.error); done('onerror') }

    let sawSpeaking = false
    pollId = setInterval(() => {
      if (window.speechSynthesis.speaking) sawSpeaking = true
      else if (sawSpeaking) done('poll')
    }, 200)

    safetyId = setTimeout(() => done('safety'), Math.max(15000, text.length * 100))

    window.speechSynthesis.speak(utterance)
    console.log('[TTS] speak() called')
  }

  // If we had to cancel active speech, wait 150ms for cancel to clear.
  // Otherwise speak immediately — no delay needed.
  if (wasBusy) {
    setTimeout(actualSpeak, 150)
  } else {
    actualSpeak()
  }
}

// Phrases/patterns that signal user wants to end the conversation
const STOP_PATTERNS = [
  /\bgoodbye\b/i,
  /\bbye\s*bye\b/i,
  /\bstop\s+(listening|assistant)\b/i,
  /\b(close|exit|end|quit)\s*(db\s*)?(assistant)?\b/i,
  /\bhey\s+db\s+stop\b/i,
  /\bi('?m| am)\s+done\b/i,
  /\bthat'?s?\s+(all|it)\b/i,
  /\bno\s+more\b/i,
  /\bnothing\s+(else|more)\b/i,
  /\bdon'?t\s+need\s+anything\b/i,
  /\bwe'?re?\s+done\b/i,
  /\ball\s+done\b/i,
  /\bthank\s*you.*that'?s?\s*(all|it)\b/i,
  /\bclose\s+the\s+(chat|window|panel)\b/i,
  /\bstop\b.*\bconversation\b/i,
]

function isStopPhrase(text) {
  const normalized = text.toLowerCase().trim()
  return STOP_PATTERNS.some(p => p.test(normalized))
}

export default function ChatPanel({ onClose, onProductClick, onCheckout, user, autoActivate, onConversationEnd }) {
  // When wake word triggers (autoActivate), skip the TTS choice prompt entirely —
  // start with speakAloud=true and no welcome message (greeting will replace it)
  const [messages, setMessages] = useState(autoActivate ? [] : [WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [speakAloud, setSpeakAloud] = useState(autoActivate ? true : null)
  const [showHistory, setShowHistory] = useState(false)
  const [chatSessions, setChatSessions] = useState([])
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [conversationMode, setConversationMode] = useState(false)
  const [convPhase, setConvPhase] = useState('idle') // idle | greeting | listening | processing | speaking
  const [liveText, setLiveText] = useState('')        // combined final+interim for prominent display
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)
  const recognitionRef = useRef(null)
  const voiceAutoSubmitRef = useRef(null)
  const voiceFinalRef = useRef('')
  const saveTimer = useRef(null)
  const conversationModeRef = useRef(false)
  const handleSendRef = useRef(null)
  const startListeningRef = useRef(null)
  const greetingTimeoutRef = useRef(null)
  const { addToCart, wishlist, toggleWishlist } = useCart()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => { scrollToBottom() }, [messages, loading])

  // Load voices (needed for Chrome)
  useEffect(() => {
    window.speechSynthesis?.getVoices()
    const handler = () => window.speechSynthesis?.getVoices()
    window.speechSynthesis?.addEventListener?.('voiceschanged', handler)
    return () => {
      window.speechSynthesis?.removeEventListener?.('voiceschanged', handler)
      window.speechSynthesis?.cancel()
    }
  }, [])

  // Auto-activate conversation mode when triggered by wake word
  const autoActivateHandled = useRef(false)
  useEffect(() => {
    if (autoActivate && !autoActivateHandled.current) {
      autoActivateHandled.current = true
      // Small delay to let component mount fully
      setTimeout(() => startConversation(), 400)
    }
  }, [autoActivate])

  // Speak welcome message if user chose TTS
  useEffect(() => {
    if (speakAloud === true) {
      speakText("Welcome to BrickJewels! I'm your personal jewelry consultant. Tell me what you're looking for and I'll help you find the perfect piece.")
    }
  }, [speakAloud])

  // Auto-save chat session (debounced)
  const saveChatSession = useCallback((msgs) => {
    if (!user || msgs.length <= 1) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      // Derive title from first user message
      const firstUserMsg = msgs.find(m => m.role === 'user')
      const title = firstUserMsg?.content?.slice(0, 60) || 'New Conversation'
      // Strip non-serializable fields for storage
      const cleanMsgs = msgs.filter(m => !m.askTTS).map(m => ({
        role: m.role, content: m.content,
        ...(m.products?.length ? { products: m.products } : {}),
        ...(m.action ? { action: m.action } : {}),
      }))
      fetch('/api/user/chat-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.user_id, session_id: currentSessionId, title, messages: cleanMsgs }),
      })
        .then(r => r.json())
        .then(d => { if (d.session_id && !currentSessionId) setCurrentSessionId(d.session_id) })
        .catch(err => console.error('Failed to save chat session:', err))
    }, 1500)
  }, [user, currentSessionId])

  // Save chat to backend whenever messages change
  useEffect(() => {
    if (messages.length > 1) saveChatSession(messages)
  }, [messages, saveChatSession])

  // Load chat history list
  const loadChatSessions = useCallback(async () => {
    if (!user) return
    setHistoryLoading(true)
    try {
      const resp = await fetch(`/api/user/${user.user_id}/chat-sessions`)
      const data = await resp.json()
      setChatSessions(data.sessions || [])
    } catch (err) {
      console.error('Failed to load chat sessions:', err)
    } finally {
      setHistoryLoading(false)
    }
  }, [user])

  // Load a specific session
  const loadSession = useCallback(async (sessionId) => {
    if (!user) return
    try {
      const resp = await fetch(`/api/user/${user.user_id}/chat-sessions/${sessionId}`)
      const data = await resp.json()
      if (data.messages) {
        setMessages(data.messages)
        setCurrentSessionId(sessionId)
        setShowHistory(false)
        setSpeakAloud(false) // don't auto-speak loaded history
      }
    } catch (err) {
      console.error('Failed to load session:', err)
    }
  }, [user])

  const handleTTSChoice = (choice) => {
    setSpeakAloud(choice)
    const confirmMsg = {
      role: 'assistant',
      content: choice
        ? "I'll read my responses aloud for you. Let's find something beautiful — what are you looking for today?"
        : "No problem! Just type or use the mic to tell me what you're looking for.",
    }
    setMessages(prev => [...prev, confirmMsg])
  }

  // Build API messages from chat history (strip products/imageUrl/askTTS for API)
  const buildApiMessages = (msgs) =>
    msgs.filter(m => m.content).map(m => ({ role: m.role, content: m.content }))

  // Speak an assistant message with context-aware logic
  const speakAssistantMessage = useCallback((text, hasProducts, action, onEnd = null) => {
    if (!speakAloud) { onEnd?.(); return }
    const clean = text.replace(/\*\*/g, '')
    if (action === 'add_to_cart') {
      speakText(clean, onEnd)
    } else if (hasProducts) {
      speakText(clean + " Here are a few items that could end your search for that perfect one.", onEnd)
    } else {
      speakText(clean, onEnd)
    }
  }, [speakAloud])

  const handleSend = useCallback(async (text, imageB64 = null, imageType = 'image/jpeg', imageUrl = null) => {
    if (!text.trim() && !imageB64) return

    const userMsg = { role: 'user', content: text.trim(), imageUrl }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)

    try {
      const apiMsgs = buildApiMessages(updatedMessages)
      const data = await sendChatMessage(apiMsgs, imageB64, imageType)

      let replyText = data.reply || "I couldn't process that. Could you try again?"
      const products = data.products || []
      const action = data.action || 'chat'
      let displayProducts = products
      const fmtPrice = (p) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(p.price_inr)

      // Handle add_to_cart action
      if (action === 'add_to_cart' && products.length > 0) {
        const p = products[0]
        addToCart(p)
        replyText = `Great choice! **${p.name}** has been added to your cart. It will cost you ${fmtPrice(p)}. Would you like to continue shopping or proceed to checkout?`
        displayProducts = []
      }

      // Handle add_to_wishlist action
      if (action === 'add_to_wishlist' && products.length > 0) {
        const p = products[0]
        const alreadyWishlisted = wishlist.some(w => w.product_id === p.product_id)
        if (!alreadyWishlisted) toggleWishlist(p)
        replyText = `**${p.name}** has been saved to your wishlist at ${fmtPrice(p)}. You can ask me to show your wishlist anytime, or move it to cart when you're ready!`
        displayProducts = []
      }

      // Handle show_wishlist action
      if (action === 'show_wishlist') {
        if (wishlist.length === 0) {
          replyText = "Your wishlist is empty right now. Would you like me to help you find some beautiful pieces to save?"
          displayProducts = []
        } else {
          replyText = `Here are the ${wishlist.length} item${wishlist.length > 1 ? 's' : ''} in your wishlist. You can tap any item to view it, or ask me to move one to your cart.`
          displayProducts = [...wishlist]
        }
      }

      // Handle wishlist_to_cart action
      if (action === 'wishlist_to_cart') {
        const query = (data.products?.[0]?.name || '').toLowerCase()
        // Try matching from the search result against wishlist items
        let matched = null
        if (products.length > 0) {
          // Find wishlist item that best matches the searched product
          matched = wishlist.find(w => w.product_id === products[0].product_id)
            || wishlist.find(w => w.name.toLowerCase().includes(query))
            || (wishlist.length > 0 ? wishlist[0] : null) // fallback to first wishlist item
        } else {
          // No search results — try name matching against wishlist
          const searchTerms = (data.reply || '').toLowerCase()
          matched = wishlist.find(w => searchTerms.includes(w.name.toLowerCase().split(' ').slice(0, 3).join(' ')))
            || (wishlist.length === 1 ? wishlist[0] : null)
        }

        if (matched) {
          addToCart(matched)
          toggleWishlist(matched) // remove from wishlist
          replyText = `Done! **${matched.name}** has been moved from your wishlist to your cart at ${fmtPrice(matched)}. Would you like to continue shopping or proceed to checkout?`
        } else {
          replyText = "I couldn't find that item in your wishlist. Could you tell me which one you'd like to move to cart? You can ask me to show your wishlist first."
        }
        displayProducts = []
      }

      // Handle checkout action
      if (action === 'checkout') {
        replyText = replyText || "Taking you to checkout now. Let's complete your purchase!"
        displayProducts = []
      }

      const assistantMsg = {
        role: 'assistant',
        content: replyText,
        products: displayProducts,
        action,
      }
      setMessages(prev => [...prev, assistantMsg])

      // TTS — in conversation mode, auto-listen after speaking
      if (conversationModeRef.current && action !== 'checkout') {
        setConvPhase('speaking')
        console.log('[ConvMode] Speaking response, will listen after...')
        speakAssistantMessage(replyText, action === 'search' && products.length > 0, action, () => {
          console.log('[ConvMode] TTS done — restarting listener')
          if (conversationModeRef.current) startListeningRef.current?.()
        })
      } else {
        speakAssistantMessage(replyText, action === 'search' && products.length > 0, action, null)
      }

      // Open checkout after a brief delay so user sees the message
      if (action === 'checkout') {
        // Inline stop conversation to avoid circular deps
        setConversationMode(false)
        conversationModeRef.current = false
        recognitionRef.current?.stop()
        window.speechSynthesis?.cancel()
        setListening(false)
        setTimeout(() => {
          onClose()
          onCheckout?.()
        }, 1200)
      }
    } catch (err) {
      const errMsg = "Sorry, I encountered an error. Please try again."
      setMessages(prev => [...prev, { role: 'assistant', content: errMsg }])
      if (conversationModeRef.current) {
        setConvPhase('speaking')
        speakAssistantMessage(errMsg, false, 'chat', () => {
          if (conversationModeRef.current) startListeningRef.current?.()
        })
      } else {
        speakAssistantMessage(errMsg, false, 'chat', null)
      }
    } finally {
      setLoading(false)
    }
  }, [messages, addToCart, speakAssistantMessage])

  // Keep ref in sync so startListening can call handleSend without circular deps
  handleSendRef.current = handleSend

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(input)
    }
  }

  // Image upload
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result
      const b64 = dataUrl.split(',')[1]
      const imageType = file.type || 'image/jpeg'
      handleSend(input || 'What can you tell me about this piece?', b64, imageType, dataUrl)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // Voice input with auto-submit on pause
  const VOICE_PAUSE_MS = 1500

  const toggleVoice = () => {
    if (listening) {
      clearTimeout(voiceAutoSubmitRef.current)
      recognitionRef.current?.stop()
      setListening(false)
      if (voiceFinalRef.current.trim()) {
        handleSend(voiceFinalRef.current)
        voiceFinalRef.current = ''
      }
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = true
    recognitionRef.current = recognition
    voiceFinalRef.current = ''

    recognition.onresult = (event) => {
      let finalTranscript = ''
      let interimTranscript = ''
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        } else {
          interimTranscript += event.results[i][0].transcript
        }
      }

      if (finalTranscript) {
        voiceFinalRef.current = finalTranscript
        setInput(finalTranscript)
        setTranscript('')

        clearTimeout(voiceAutoSubmitRef.current)
        voiceAutoSubmitRef.current = setTimeout(() => {
          recognitionRef.current?.stop()
          setListening(false)
          if (voiceFinalRef.current.trim()) {
            handleSend(voiceFinalRef.current)
            voiceFinalRef.current = ''
          }
        }, VOICE_PAUSE_MS)
      } else {
        setTranscript(interimTranscript)
        clearTimeout(voiceAutoSubmitRef.current)
      }
    }

    recognition.onend = () => {
      clearTimeout(voiceAutoSubmitRef.current)
      setListening(false)
      setTranscript('')
      if (voiceFinalRef.current.trim()) {
        handleSend(voiceFinalRef.current)
        voiceFinalRef.current = ''
      }
    }

    recognition.onerror = () => {
      clearTimeout(voiceAutoSubmitRef.current)
      setListening(false)
      setTranscript('')
      voiceFinalRef.current = ''
    }

    recognition.start()
    setListening(true)
  }

  // Product click: open product modal on top of chat (don't close chat)
  const handleProductClickFromChat = useCallback((product) => {
    onProductClick?.(product)
  }, [onProductClick])

  // Move a wishlist item to cart (called from ChatMessage's "To Cart" button)
  const handleMoveWishlistToCart = useCallback((product) => {
    addToCart(product)
    toggleWishlist(product) // remove from wishlist
    const price = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(product.price_inr)
    const confirmMsg = {
      role: 'assistant',
      content: `Done! **${product.name}** has been moved from your wishlist to your cart at ${price}. Would you like to continue shopping or proceed to checkout?`,
    }
    setMessages(prev => [...prev, confirmMsg])
    const afterSpeak = conversationModeRef.current ? () => startListeningRef.current?.() : null
    speakAssistantMessage(confirmMsg.content, false, 'wishlist_to_cart', afterSpeak)
  }, [addToCart, toggleWishlist, speakAssistantMessage])

  const clearChat = () => {
    stopConversation()
    window.speechSynthesis?.cancel()
    setSpeakAloud(null)
    setCurrentSessionId(null)
    setMessages([WELCOME_MESSAGE])
  }

  const openHistory = () => {
    loadChatSessions()
    setShowHistory(true)
  }

  const toggleTTS = () => {
    const next = !speakAloud
    setSpeakAloud(next)
    if (!next) window.speechSynthesis?.cancel()
  }

  // --- Conversational mode: hands-free voice loop ---
  // Tuned for natural conversation feel — like Google Assistant
  const VOICE_PAUSE_MS_CONV = 2500  // pause before auto-submit (longer = fewer cut-offs)
  const MIC_START_DELAY_MS = 1200   // gap after TTS to avoid mic picking up speaker echo

  const startListening = useCallback(() => {
    if (!conversationModeRef.current) return

    // Clean up any previous recognition instance fully
    clearTimeout(voiceAutoSubmitRef.current)
    const oldRec = recognitionRef.current
    recognitionRef.current = null
    if (oldRec) {
      try { oldRec.onend = null; oldRec.onerror = null; oldRec.onresult = null } catch (_) {}
      try { oldRec.abort() } catch (_) {}
    }

    setConvPhase('listening')
    setLiveText('')
    voiceFinalRef.current = ''
    setTranscript('')
    setInput('')

    // Brief delay after TTS to avoid mic picking up speaker output
    setTimeout(() => {
      if (!conversationModeRef.current) return

      // Do NOT call speechSynthesis.cancel() here — it kills the greeting if
      // the mic starts before TTS fully finishes. TTS should already be done
      // by the time we get here (enforced by speakText's minimum duration).

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SpeechRecognition) {
        setLiveText('Speech recognition not supported. Try Chrome.')
        return
      }

      console.log('[Conv] Starting mic...')
      const recognition = new SpeechRecognition()
      recognition.lang = 'en-US'
      recognition.interimResults = true
      recognition.continuous = true
      recognition.maxAlternatives = 1
      recognitionRef.current = recognition

      recognition.onstart = () => {
        console.log('[Conv] Mic active')
        setListening(true)
        setConvPhase('listening')
      }

      recognition.onresult = (event) => {
        if (!conversationModeRef.current) return

        let finalTranscript = ''
        let interimTranscript = ''
        for (let i = 0; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript
          } else {
            interimTranscript += event.results[i][0].transcript
          }
        }

        // Update live display
        const display = (finalTranscript || voiceFinalRef.current) + (interimTranscript ? ' ' + interimTranscript : '')
        if (display.trim()) setLiveText(display.trim())

        if (finalTranscript) {
          console.log('[Conv] Heard:', finalTranscript)
          voiceFinalRef.current = finalTranscript
          setInput(finalTranscript)
          setTranscript('')

          // Auto-submit after user pauses speaking
          clearTimeout(voiceAutoSubmitRef.current)
          voiceAutoSubmitRef.current = setTimeout(() => {
            if (!conversationModeRef.current) return
            const text = voiceFinalRef.current.trim()
            if (!text) return

            // Check stop phrases — farewell and auto-close
            if (isStopPhrase(text)) {
              console.log('[Conv] Stop phrase:', text)
              _submitCleanup()
              _handleFarewell()
              return
            }

            console.log('[Conv] Submitting:', text)
            _submitCleanup()
            setConvPhase('processing')
            handleSendRef.current?.(text)
          }, VOICE_PAUSE_MS_CONV)
        } else if (interimTranscript) {
          setTranscript(interimTranscript)
          // User is still talking — push back the auto-submit timer
          clearTimeout(voiceAutoSubmitRef.current)
        }
      }

      recognition.onend = () => {
        console.log('[Conv] Mic ended, pending:', voiceFinalRef.current)
        setListening(false)

        // If we have captured text, submit it
        clearTimeout(voiceAutoSubmitRef.current)
        if (voiceFinalRef.current.trim()) {
          const text = voiceFinalRef.current.trim()
          voiceFinalRef.current = ''
          setInput('')
          setLiveText('')
          setTranscript('')

          if (isStopPhrase(text)) {
            _handleFarewell()
            return
          }

          setConvPhase('processing')
          handleSendRef.current?.(text)
        } else if (conversationModeRef.current) {
          // Chrome killed recognition due to silence — just restart
          console.log('[Conv] Silence — restarting mic')
          setTimeout(() => startListeningRef.current?.(), 300)
        }
      }

      recognition.onerror = (e) => {
        console.warn('[Conv] Mic error:', e.error)
        clearTimeout(voiceAutoSubmitRef.current)

        if (e.error === 'no-speech') {
          // Normal silence — let onend handle restart
          return
        }
        if (e.error === 'aborted') {
          // We aborted it intentionally — ignore
          return
        }

        setListening(false)
        setTranscript('')
        voiceFinalRef.current = ''

        if (e.error === 'not-allowed') {
          setLiveText('Microphone access denied. Please allow mic permissions and reload.')
          setConvPhase('idle')
          return
        }

        // Other errors — retry
        if (conversationModeRef.current) {
          console.log('[Conv] Recovering from error, restarting...')
          setTimeout(() => startListeningRef.current?.(), 800)
        }
      }

      try {
        recognition.start()
      } catch (err) {
        console.error('[Conv] Failed to start mic:', err)
        try { recognition.abort() } catch (_) {}
        if (conversationModeRef.current) {
          setTimeout(() => startListeningRef.current?.(), 1000)
        }
      }
    }, MIC_START_DELAY_MS)
  }, [])

  // Farewell: speak thank-you, close chat panel
  const _handleFarewell = () => {
    const farewellMsg = { role: 'assistant', content: "Thank you for using **DB Assistant** on BrickJewels! Say **\"Hey DB Assistant\"** anytime to chat again." }
    setMessages(prev => [...prev, farewellMsg])
    setConvPhase('speaking')
    speakText("Thank you for using DB Assistant on BrickJewels! Say Hey DB Assistant anytime to chat again.", () => {
      stopConversation()
      onConversationEnd?.()
      // Auto-close the chat panel after farewell
      setTimeout(() => onClose(), 600)
    })
  }

  // Helper to clean up state before submitting or stopping
  const _submitCleanup = () => {
    voiceFinalRef.current = ''
    setInput('')
    setLiveText('')
    setTranscript('')
    clearTimeout(voiceAutoSubmitRef.current)
    try { recognitionRef.current?.stop() } catch (_) {}
    setListening(false)
  }

  // Keep ref in sync
  startListeningRef.current = startListening

  const startConversation = useCallback(() => {
    // Unlock TTS engine immediately (we're inside a click handler = user gesture)
    unlockTTS()

    clearTimeout(greetingTimeoutRef.current)
    try { recognitionRef.current?.abort() } catch (_) {}
    try { recognitionRef.current?.stop() } catch (_) {}

    setConversationMode(true)
    conversationModeRef.current = true
    setSpeakAloud(true)
    setConvPhase('greeting')
    setLiveText('')

    const greetingText = "Welcome to BrickJewels DB Assistant! I'm your personal jewelry consultant. Just speak naturally and I'll help you find the perfect jewelry. What are you looking for today?"

    const greetingMsg = { role: 'assistant', content: greetingText }
    setMessages(prev => {
      const filtered = prev.filter(m => !m.askTTS)
      return [...filtered, greetingMsg]
    })

    // Safety timeout — generous (greeting ~30 words ≈ 12s + buffer)
    greetingTimeoutRef.current = setTimeout(() => {
      if (conversationModeRef.current) {
        console.log('[Conv] Greeting safety timeout — starting listener')
        startListeningRef.current?.()
      }
    }, 18000)

    // Speak greeting — small delay to let unlockTTS finish first
    setTimeout(() => {
      speakText(greetingText, () => {
        clearTimeout(greetingTimeoutRef.current)
        console.log('[Conv] Greeting done — starting listener')
        if (conversationModeRef.current) {
          startListeningRef.current?.()
        }
      })
    }, 200)
  }, [])

  const stopConversation = useCallback(() => {
    setConversationMode(false)
    conversationModeRef.current = false
    setConvPhase('idle')
    setLiveText('')
    clearTimeout(voiceAutoSubmitRef.current)
    clearTimeout(greetingTimeoutRef.current)
    try { recognitionRef.current?.abort() } catch (_) {}
    try { recognitionRef.current?.stop() } catch (_) {}
    window.speechSynthesis?.cancel()
    setListening(false)
    setTranscript('')
    voiceFinalRef.current = ''
    onConversationEnd?.()
  }, [onConversationEnd])

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-jewel-bg/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-[420px] bg-jewel-card border-l border-jewel-border flex flex-col shadow-gold-lg animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-jewel-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full gold-gradient flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-jewel-bg" />
            </div>
            <div>
              <h2 className="font-display text-jewel-text text-base">Shopping Assistant</h2>
              <p className="text-[10px] text-jewel-muted">Powered by Databricks AI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Conversation mode toggle */}
            <button
              onClick={conversationMode ? stopConversation : startConversation}
              className={`h-7 flex items-center gap-1.5 px-2.5 rounded-full border text-[10px] font-body font-medium transition-all ${
                conversationMode
                  ? 'border-red-500 text-red-400 bg-red-500/10 animate-pulse'
                  : 'border-emerald-600/50 text-emerald-400 hover:bg-emerald-600/10'
              }`}
              title={conversationMode ? 'End conversation' : 'Start hands-free conversation'}
            >
              {conversationMode
                ? <><PhoneOff className="w-3 h-3" /> End</>
                : <><Phone className="w-3 h-3" /> Talk</>
              }
            </button>
            {/* History button — only for logged-in users */}
            {user && (
              <button
                onClick={openHistory}
                className="w-7 h-7 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
                title="Chat history"
              >
                <History className="w-3.5 h-3.5" />
              </button>
            )}
            {/* TTS toggle */}
            {speakAloud !== null && (
              <button
                onClick={toggleTTS}
                className={`w-7 h-7 flex items-center justify-center rounded-full border transition-colors ${
                  speakAloud
                    ? 'border-gold-600/50 text-gold-500'
                    : 'border-jewel-border text-jewel-muted hover:text-gold-500'
                }`}
                title={speakAloud ? 'Mute voice' : 'Enable voice'}
              >
                {speakAloud ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              onClick={clearChat}
              className="w-7 h-7 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
              title="Clear chat"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => { stopConversation(); onConversationEnd?.(); onClose() }}
              className="w-7 h-7 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* History Panel (overlay) */}
        {showHistory && (
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => setShowHistory(false)} className="text-jewel-muted hover:text-gold-500 transition-colors">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h3 className="font-display text-jewel-text text-sm">Previous Conversations</h3>
            </div>
            {historyLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-gold-500" /></div>
            ) : chatSessions.length === 0 ? (
              <p className="text-center text-jewel-muted text-xs py-8">No previous conversations</p>
            ) : (
              <div className="space-y-2">
                {chatSessions.map(s => (
                  <button
                    key={s.session_id}
                    onClick={() => loadSession(s.session_id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      currentSessionId === s.session_id
                        ? 'border-gold-600/50 bg-gold-600/10'
                        : 'border-jewel-border bg-jewel-bg/50 hover:border-gold-600/30'
                    }`}
                  >
                    <p className="text-sm text-jewel-text font-body truncate">{s.title}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3 text-jewel-muted" />
                      <span className="text-[10px] text-jewel-muted">{s.updated_at}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={() => { clearChat(); setShowHistory(false) }}
              className="w-full mt-4 py-2.5 border border-gold-600/40 text-gold-500 rounded-xl text-xs font-body hover:bg-gold-600/10 transition-colors"
            >
              + New Conversation
            </button>
          </div>
        )}

        {/* Messages */}
        {!showHistory && <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((msg, i) => (
            <ChatMessage key={i} message={msg} onProductClick={handleProductClickFromChat} onMoveWishlistToCart={handleMoveWishlistToCart} />
          ))}

          {/* TTS choice buttons after welcome */}
          {speakAloud === null && messages.length === 1 && messages[0].askTTS && (
            <div className="flex gap-2 ml-9">
              <button
                onClick={() => handleTTSChoice(true)}
                className="px-4 py-1.5 rounded-full text-xs font-body font-medium border border-gold-600/50 text-gold-500 hover:bg-gold-600/10 transition-colors"
              >
                Yes, read aloud
              </button>
              <button
                onClick={() => handleTTSChoice(false)}
                className="px-4 py-1.5 rounded-full text-xs font-body font-medium border border-jewel-border text-jewel-muted hover:text-jewel-text transition-colors"
              >
                No thanks
              </button>
            </div>
          )}

          {/* Loading indicator */}
          {loading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full gold-gradient flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-jewel-bg" />
              </div>
              <div className="bg-jewel-card border border-jewel-border rounded-2xl rounded-tl-md px-4 py-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gold-500/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-gold-500/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-gold-500/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          {/* Voice transcript — small inline for non-conversation mic usage */}
          {!conversationMode && listening && transcript && (
            <div className="text-center text-xs text-gold-500 italic animate-pulse">
              "{transcript}"
            </div>
          )}

          {/* Hands-free live transcript card */}
          {conversationMode && (convPhase === 'listening' || convPhase === 'processing' || convPhase === 'greeting') && (
            <div className="mx-2 p-4 rounded-2xl border border-gold-600/30 bg-gradient-to-br from-jewel-bg to-jewel-card">
              {/* Mic indicator */}
              <div className="flex items-center gap-3 mb-3">
                <div className={`relative flex items-center justify-center w-10 h-10 rounded-full ${
                  convPhase === 'listening' ? 'bg-red-500/20' : 'bg-gold-500/20'
                }`}>
                  {convPhase === 'listening' && (
                    <>
                      <div className="absolute inset-0 rounded-full bg-red-500/20 animate-ping" />
                      <div className="absolute inset-[-4px] rounded-full border-2 border-red-500/30 animate-pulse" />
                    </>
                  )}
                  <Mic className={`w-5 h-5 relative z-10 ${
                    convPhase === 'listening' ? 'text-red-400' : 'text-gold-500'
                  }`} />
                </div>
                <div>
                  <p className={`text-sm font-body font-medium ${
                    convPhase === 'listening' ? 'text-red-400' : 'text-gold-500'
                  }`}>
                    {convPhase === 'greeting' && 'Getting ready...'}
                    {convPhase === 'listening' && (liveText || transcript ? 'Hearing you...' : 'Listening — speak now')}
                    {convPhase === 'processing' && 'Processing...'}
                  </p>
                  {convPhase === 'listening' && !liveText && !transcript && (
                    <p className="text-[10px] text-jewel-muted mt-0.5">Say anything — I'll show your words here</p>
                  )}
                </div>
              </div>

              {/* Live text display */}
              {(liveText || transcript) && (
                <div className="px-3 py-2.5 rounded-xl bg-jewel-bg/80 border border-jewel-border min-h-[40px]">
                  <p className="text-base text-jewel-text font-body leading-relaxed">
                    {liveText || transcript}
                    <span className="inline-block w-0.5 h-4 bg-gold-500 ml-0.5 animate-pulse align-middle" />
                  </p>
                </div>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>}

        {/* Input area */}
        <div className="border-t border-jewel-border px-4 py-3 bg-jewel-bg/50">
          {conversationMode && (
            <div className="flex items-center justify-center gap-2 mb-2 text-[10px] font-body">
              <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                convPhase === 'listening' ? 'bg-red-400' : convPhase === 'speaking' ? 'bg-blue-400' : 'bg-emerald-400'
              }`} />
              <span className={
                convPhase === 'listening' ? 'text-red-400'
                : convPhase === 'speaking' ? 'text-blue-400'
                : convPhase === 'processing' ? 'text-gold-400'
                : 'text-emerald-400'
              }>
                {convPhase === 'greeting' && 'Starting hands-free mode...'}
                {convPhase === 'listening' && 'Listening — speak now'}
                {convPhase === 'processing' && 'Thinking...'}
                {convPhase === 'speaking' && 'Speaking response...'}
                {convPhase === 'idle' && 'Hands-free active'}
              </span>
            </div>
          )}
          {!conversationMode && listening && (
            <div className="flex items-center justify-center gap-2 mb-2 text-xs text-gold-500">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Listening... speak now
            </div>
          )}
          <div className="flex items-end gap-2">
            {/* Image upload */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="w-9 h-9 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 hover:border-gold-600/50 transition-colors disabled:opacity-40 shrink-0"
              title="Upload image"
            >
              <Image className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />

            {/* Voice */}
            <button
              onClick={toggleVoice}
              disabled={loading}
              className={`w-9 h-9 flex items-center justify-center rounded-full border transition-colors shrink-0 ${
                listening
                  ? 'border-red-500 text-red-500 bg-red-500/10'
                  : 'border-jewel-border text-jewel-muted hover:text-gold-500 hover:border-gold-600/50'
              } disabled:opacity-40`}
              title={listening ? 'Stop listening' : 'Voice input'}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Text input */}
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about jewelry..."
                disabled={loading}
                rows={1}
                className="w-full px-4 py-2.5 bg-jewel-card border border-jewel-border rounded-2xl text-sm text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-gold-600/50 resize-none disabled:opacity-60"
                style={{ maxHeight: '80px' }}
              />
            </div>

            {/* Send */}
            <button
              onClick={() => handleSend(input)}
              disabled={loading || (!input.trim())}
              className="w-9 h-9 flex items-center justify-center rounded-full gold-gradient text-jewel-bg hover:opacity-90 transition-opacity disabled:opacity-40 shrink-0"
              title="Send"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
