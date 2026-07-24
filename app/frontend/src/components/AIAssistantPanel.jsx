import { useState } from 'react'
import { Sparkles, Bot, Image, ZoomIn, X } from 'lucide-react'

function renderMarkdown(text) {
  if (!text) return null

  // Clean up: strip emojis that look noisy in UI (keep currency symbols)
  let cleaned = text
    .replace(/[✨💡🌟💎✅🔥⭐💍📿🎯👉🏻👉]/g, '')
    .replace(/^\s+/gm, (m) => m) // preserve leading spaces

  const lines = cleaned.split('\n')
  const elements = []
  let key = 0

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]

    // Skip empty lines — add small spacer
    if (!line.trim()) {
      elements.push(<div key={key++} className="h-1.5" />)
      continue
    }

    // Strip markdown headers — render as styled text
    if (line.match(/^#{1,3}\s/)) {
      const content = line.replace(/^#{1,3}\s*/, '').trim()
      if (!content) continue
      elements.push(
        <p key={key++} className="text-gold-400 font-display text-sm font-semibold mt-1 mb-1">
          {renderInline(content)}
        </p>
      )
      continue
    }

    // Blockquote — render as a tip box
    if (line.trimStart().startsWith('>')) {
      const content = line.replace(/^\s*>\s*/, '').trim()
      if (!content) continue
      elements.push(
        <div key={key++} className="border-l-2 border-gold-600/30 pl-3 my-1.5 py-0.5">
          <p className="text-jewel-muted text-sm leading-relaxed italic">
            {renderInline(content)}
          </p>
        </div>
      )
      continue
    }

    // Strip bullet markers (- or *)
    let cleanedLine = line.replace(/^\s*[-*]\s+/, '')

    // Normal text
    elements.push(
      <p key={key++} className="text-jewel-text text-sm leading-relaxed mb-1">
        {renderInline(cleanedLine)}
      </p>
    )
  }

  return elements
}

function renderInline(text) {
  const parts = []
  let remaining = text
  let key = 0

  while (remaining) {
    // Match **bold**
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/)
    if (boldMatch) {
      const before = remaining.slice(0, boldMatch.index)
      if (before) parts.push(<span key={key++}>{before}</span>)
      parts.push(
        <strong key={key++} className="text-gold-400 font-semibold">{boldMatch[1]}</strong>
      )
      remaining = remaining.slice(boldMatch.index + boldMatch[0].length)
    } else {
      // Clean any remaining stray asterisks
      parts.push(<span key={key++}>{remaining.replace(/\*/g, '')}</span>)
      break
    }
  }

  return parts
}

export default function AIAssistantPanel({ recommendation, query, searchType, imageDescription, imagePreviewUrl }) {
  const [lightboxOpen, setLightboxOpen] = useState(false)

  return (
    <>
    {/* Lightbox overlay */}
    {lightboxOpen && imagePreviewUrl && (
      <div
        className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        onClick={() => setLightboxOpen(false)}
      >
        <button
          onClick={() => setLightboxOpen(false)}
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-jewel-card/80 border border-jewel-border flex items-center justify-center text-jewel-muted hover:text-gold-500 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <img
          src={imagePreviewUrl}
          alt="Uploaded jewelry — full size"
          className="max-w-full max-h-[85vh] rounded-xl border border-jewel-border shadow-gold-lg object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    )}
    <div className="mt-6 p-4 bg-gradient-to-r from-gold-600/5 to-gold-500/5 border border-gold-600/20 rounded-xl animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-8 h-8 rounded-full gold-gradient flex items-center justify-center mt-0.5">
          {searchType === 'image' ? (
            <Image className="w-4 h-4 text-jewel-bg" />
          ) : (
            <Bot className="w-4 h-4 text-jewel-bg" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-gold-500 tracking-wider uppercase">
              BrickJewels AI Advisor
            </span>
            <span className="flex items-center gap-1 text-[10px] text-jewel-muted bg-jewel-card px-2 py-0.5 rounded-full border border-jewel-border">
              <Sparkles className="w-2.5 h-2.5 text-gold-600" />
              Powered by Databricks
            </span>
          </div>

          {searchType === 'image' && imageDescription && (
            <div className="mb-2 p-2.5 bg-jewel-card rounded-lg border border-jewel-border">
              <p className="text-xs text-jewel-muted mb-1.5 uppercase tracking-wider">Image Analysis</p>
              <div className="flex gap-3 items-start">
                {imagePreviewUrl && (
                  <button
                    onClick={() => setLightboxOpen(true)}
                    className="relative group flex-shrink-0"
                    title="Click to enlarge"
                  >
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded jewelry"
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover border border-jewel-border group-hover:border-gold-600/50 transition-all"
                    />
                    <div className="absolute inset-0 rounded-lg bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                      <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </button>
                )}
                <p className="text-jewel-text text-sm italic flex-1">"{imageDescription}"</p>
              </div>
            </div>
          )}

          <div className="font-body">
            {renderMarkdown(recommendation)}
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
