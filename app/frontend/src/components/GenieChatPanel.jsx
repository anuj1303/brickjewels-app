import { useState, useRef, useEffect, useMemo } from 'react'
import { Bot, Send, Loader2, ExternalLink, Sparkles, MessageSquare, Plus, Clock, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'

const SAMPLE_QUESTIONS = [
  "What was the total revenue last month?",
  "Which product category generates the most revenue?",
  "Show me the gold price trend over the last 3 months",
  "Who are our top 10 customers by lifetime value?",
  "How many orders were placed per week this quarter?",
  "What is the average order value by category?",
]

// Simple markdown → HTML (bold, italic, code, line breaks)
function renderMarkdown(text) {
  if (!text) return ''
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-gold-400 font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="bg-jewel-bg/80 px-1 py-0.5 rounded text-[10px] font-mono text-purple-300">$1</code>')
    .replace(/\n/g, '<br/>')
}

export default function GenieChatPanel({ genieUrl }) {
  const [conversations, setConversations] = useState([])
  const [activeConvIdx, setActiveConvIdx] = useState(null)
  const [conversationId, setConversationId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(true)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  useEffect(scrollToBottom, [messages])

  // Load chat history from Lakebase on mount
  useEffect(() => {
    fetch('/api/admin/genie/history').then(r => r.json())
      .then(d => { setConversations(d.conversations || []); setHistoryLoading(false) })
      .catch(() => setHistoryLoading(false))
  }, [])

  const startNewChat = () => {
    setActiveConvIdx(null)
    setConversationId(null)
    setMessages([])
    setError(null)
    setInput('')
  }

  const loadConversation = (idx) => {
    const conv = conversations[idx]
    if (!conv) return
    setActiveConvIdx(idx)
    setConversationId(conv.conversation_id)
    setMessages(conv.messages || [])
    setError(null)
  }

  const deleteConversation = (idx, e) => {
    e.stopPropagation()
    const conv = conversations[idx]
    if (conv?.conversation_id) {
      fetch(`/api/admin/genie/history/${conv.conversation_id}`, { method: 'DELETE' }).catch(() => {})
    }
    setConversations(prev => { const next = [...prev]; next.splice(idx, 1); return next })
    if (activeConvIdx === idx) startNewChat()
    else if (activeConvIdx > idx) setActiveConvIdx(prev => prev - 1)
  }

  // Save current messages to Lakebase
  const persistMessages = (convId, msgs, title) => {
    if (!convId) { console.warn('persistMessages: no convId, skipping save'); return }
    const chatTitle = title || msgs.find(m => m.role === 'user')?.content?.slice(0, 60) || 'New Chat'
    // Save to Lakebase
    fetch('/api/admin/genie/history', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversation_id: convId, title: chatTitle,
        messages: msgs.map(m => ({ role: m.role, content: m.content || '', sql: m.sql || null, isError: m.isError || false })),
      }),
    }).then(r => {
      if (!r.ok) console.error('Genie history save failed:', r.status)
    }).catch(e => console.error('Genie history save error:', e))
    // Update local state
    setConversations(prev => {
      const existing = prev.findIndex(c => c.conversation_id === convId)
      const entry = {
        conversation_id: convId, title: chatTitle,
        messages: msgs, updatedAt: new Date().toISOString(),
        message_count: msgs.filter(m => m.role === 'user').length,
      }
      if (existing >= 0) {
        const next = [...prev]; next[existing] = entry; return next
      }
      return [entry, ...prev]
    })
  }

  const startConversation = async (firstMessage) => {
    const newMsgs = [{ role: 'user', content: firstMessage }]
    setMessages(newMsgs)
    setLoading(true)
    setError(null)
    try {
      const resp = await fetch('/api/admin/genie/conversations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: firstMessage }),
      })
      if (!resp.ok) {
        throw new Error(resp.status === 429 ? 'Genie is rate-limited. Please wait 30 seconds and try again.' : `Failed to start conversation: ${resp.status}`)
      }
      const data = await resp.json()
      const convId = data.conversation_id
      const msgId = data.message_id
      setConversationId(convId)
      if (msgId) await pollForResult(convId, msgId, newMsgs, firstMessage)
    } catch (e) {
      setError(e.message)
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${e.message}`, isError: true }])
    }
    setLoading(false)
  }

  const sendMessageToConversation = async (convId, content) => {
    const updatedMsgs = [...messages, { role: 'user', content }]
    setMessages(updatedMsgs)
    setLoading(true)
    setError(null)
    try {
      const resp = await fetch(`/api/admin/genie/conversations/${convId}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      if (!resp.ok) {
        throw new Error(resp.status === 429 ? 'Genie is busy. Please wait a moment and try again.' : `Message failed: ${resp.status}`)
      }
      const data = await resp.json()
      const msgId = data.id || data.message_id
      if (msgId) await pollForResult(convId, msgId, updatedMsgs)
      else processGenieResponse(data, convId, updatedMsgs)
    } catch (e) {
      setError(e.message)
      const errMsgs = [...updatedMsgs, { role: 'assistant', content: `Error: ${e.message}`, isError: true }]
      setMessages(errMsgs)
      persistMessages(convId, errMsgs)
    }
    setLoading(false)
  }

  const pollForResult = async (convId, msgId, currentMsgs, title) => {
    const maxAttempts = 60
    for (let i = 0; i < maxAttempts; i++) {
      const wait = i < 10 ? 2000 : i < 20 ? 3000 : 4000
      await new Promise(r => setTimeout(r, wait))
      try {
        const resp = await fetch(`/api/admin/genie/conversations/${convId}/messages/${msgId}`)
        if (!resp.ok) continue
        const data = await resp.json()
        const status = (data.status || data.state || '').toUpperCase()
        if (status === 'COMPLETED') { processGenieResponse(data, convId, currentMsgs, title); return }
        if (status === 'FAILED') {
          const errMsg = data.error?.error || data.error?.message || 'Genie could not answer this question.'
          const finalMsgs = [...(currentMsgs || messages), { role: 'assistant', content: errMsg, isError: true }]
          setMessages(finalMsgs)
          persistMessages(convId, finalMsgs, title)
          return
        }
      } catch {}
    }
    const timeoutMsgs = [...(currentMsgs || messages), { role: 'assistant', content: 'Request timed out after 3 minutes. The query may still be running — please try again.', isError: true }]
    setMessages(timeoutMsgs)
    persistMessages(convId, timeoutMsgs, title)
  }

  const processGenieResponse = (data, convId, currentMsgs, title) => {
    const attachments = data.attachments || []
    let sql = null, description = '', suggestedQuestions = [], rowCount = null

    for (const att of attachments) {
      if (att.query) {
        sql = att.query.query || att.query.sql
        if (!description) description = att.query.description || ''
        rowCount = att.query.query_result_metadata?.row_count
      }
      if (att.text) description = att.text.content || description
      if (att.suggested_questions) suggestedQuestions = att.suggested_questions || []
    }
    if (!description) description = data.content || 'No response from Genie.'

    const finalMsgs = [...(currentMsgs || messages), { role: 'assistant', content: description, sql, rowCount, suggestedQuestions }]
    setMessages(finalMsgs)
    persistMessages(convId || conversationId, finalMsgs, title)
  }

  const handleSend = () => {
    if (!input.trim() || loading) return
    const msg = input.trim()
    setInput('')
    if (!conversationId) startConversation(msg)
    else sendMessageToConversation(conversationId, msg)
  }

  const handleSampleQuestion = (q) => {
    if (!conversationId) startConversation(q)
    else sendMessageToConversation(conversationId, q)
  }

  const fmtHistoryTime = (iso) => {
    if (!iso) return ''
    return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex" style={{ height: 'calc(100vh - 120px)' }}>
      {/* Sidebar — Chat History */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} flex-shrink-0 transition-all duration-200 overflow-hidden border-r border-jewel-border bg-jewel-bg/50`}>
        <div className="w-64 h-full flex flex-col">
          <div className="px-3 py-3 border-b border-jewel-border flex items-center justify-between">
            <span className="text-[10px] text-jewel-muted font-body uppercase tracking-wider">Chat History</span>
            <button onClick={startNewChat}
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-body text-purple-400 hover:bg-purple-600/10 transition-colors">
              <Plus className="w-3 h-3" /> New
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {historyLoading ? (
              <div className="px-3 py-6 text-center"><Loader2 className="w-4 h-4 animate-spin text-purple-400 inline" /></div>
            ) : conversations.length === 0 ? (
              <p className="px-3 py-6 text-[10px] text-jewel-muted/50 font-body text-center">No conversations yet</p>
            ) : conversations.map((conv, idx) => (
              <button key={conv.conversation_id || idx} onClick={() => loadConversation(idx)}
                className={`w-full text-left px-3 py-2.5 border-b border-jewel-border/30 hover:bg-purple-600/5 transition-colors group ${activeConvIdx === idx ? 'bg-purple-600/10 border-l-2 border-l-purple-500' : ''}`}>
                <div className="flex items-start justify-between gap-1">
                  <p className="text-[11px] font-body text-jewel-text truncate flex-1">{conv.title}</p>
                  <button onClick={(e) => deleteConversation(idx, e)}
                    className="opacity-0 group-hover:opacity-100 text-jewel-muted hover:text-red-400 transition-all flex-shrink-0 mt-0.5">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <Clock className="w-2.5 h-2.5 text-jewel-muted/50" />
                  <span className="text-[9px] text-jewel-muted/50 font-body">{fmtHistoryTime(conv.updated_at || conv.updatedAt)}</span>
                  <span className="text-[9px] text-jewel-muted/30 font-body">· {conv.message_count || 0} messages</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Toggle sidebar */}
      <button onClick={() => setSidebarOpen(p => !p)}
        className="flex-shrink-0 w-5 flex items-center justify-center bg-jewel-bg/80 border-r border-jewel-border text-jewel-muted hover:text-purple-400 transition-colors">
        {sidebarOpen ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
      </button>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="px-5 py-3 border-b border-jewel-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h3 className="text-sm font-display text-jewel-text">BrickJewels Genie</h3>
              <p className="text-[10px] text-jewel-muted font-body">Ask questions about sales, customers, products, and trends</p>
            </div>
          </div>
          {genieUrl && (
            <a href={genieUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-body text-jewel-muted hover:text-gold-500 border border-jewel-border transition-colors">
              <ExternalLink className="w-3 h-3" /> Open in Databricks
            </a>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Bot className="w-16 h-16 text-purple-600/30 mb-4" />
              <h4 className="text-sm font-display text-jewel-text mb-2">Ask me anything about BrickJewels</h4>
              <p className="text-xs text-jewel-muted font-body mb-6 max-w-md">
                I can query sales data, customer insights, metal prices, and more. Try one of the suggestions below.
              </p>
              <div className="grid grid-cols-2 gap-2 max-w-lg">
                {SAMPLE_QUESTIONS.map((q, i) => (
                  <button key={i} onClick={() => handleSampleQuestion(q)}
                    className="text-left px-3 py-2 rounded-lg text-[11px] font-body text-jewel-muted bg-jewel-bg border border-jewel-border hover:border-purple-600/30 hover:text-purple-400 transition-colors">
                    <MessageSquare className="w-3 h-3 inline mr-1.5 opacity-50" />
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] ${msg.role === 'user'
                ? 'bg-gold-600/15 border border-gold-600/20 rounded-2xl rounded-tr-sm px-4 py-2.5'
                : 'bg-jewel-bg border border-jewel-border rounded-2xl rounded-tl-sm px-4 py-3'}`}>

                {/* Text with markdown rendering */}
                {msg.role === 'user' ? (
                  <p className="text-xs font-body leading-relaxed text-jewel-text">{msg.content}</p>
                ) : (
                  <div className={`text-xs font-body leading-relaxed ${msg.isError ? 'text-red-400' : 'text-jewel-text'}`}
                    dangerouslySetInnerHTML={{ __html: msg.isError ? msg.content : renderMarkdown(msg.content) }} />
                )}

                {/* SQL block */}
                {msg.sql && (
                  <div className="mt-3 bg-jewel-bg/80 border border-jewel-border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-[9px] text-purple-400 uppercase tracking-wider font-body">Generated SQL</p>
                      {msg.rowCount != null && (
                        <span className="text-[9px] text-jewel-muted font-body">{msg.rowCount} row{msg.rowCount !== 1 ? 's' : ''}</span>
                      )}
                    </div>
                    <pre className="text-[10px] text-jewel-muted font-mono whitespace-pre-wrap overflow-x-auto">{msg.sql}</pre>
                  </div>
                )}

                {/* Suggested follow-up questions */}
                {msg.suggestedQuestions?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {msg.suggestedQuestions.map((q, qi) => (
                      <button key={qi} onClick={() => handleSampleQuestion(q)}
                        className="text-[10px] font-body text-purple-400/80 bg-purple-600/10 border border-purple-600/20 rounded-full px-2.5 py-1 hover:bg-purple-600/20 transition-colors">
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-jewel-muted">
              <div className="w-7 h-7 rounded-lg bg-purple-600/20 flex items-center justify-center">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
              </div>
              <span className="text-xs font-body">Genie is thinking...</span>
            </div>
          )}

          {error && !loading && (
            <p className="text-xs text-red-400 font-body bg-red-900/10 border border-red-800/20 rounded-lg px-3 py-2">{error}</p>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t border-jewel-border bg-jewel-bg/50 flex-shrink-0">
          <div className="flex gap-2">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask a question about BrickJewels data..."
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-jewel-bg border border-jewel-border rounded-xl text-sm text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-purple-600/50 disabled:opacity-50" />
            <button onClick={handleSend} disabled={loading || !input.trim()}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
