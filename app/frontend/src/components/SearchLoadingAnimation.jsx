import { Sparkles, Search, Camera } from 'lucide-react'

const SEARCH_MESSAGES = [
  'Analyzing your query with AI...',
  'Searching through our collection...',
  'Finding the perfect pieces for you...',
  'Matching your style preferences...',
]

const IMAGE_MESSAGES = [
  'Analyzing your image with AI vision...',
  'Identifying jewelry type and style...',
  'Searching for visually similar pieces...',
  'Matching design patterns and materials...',
]

export default function SearchLoadingAnimation({ searchType = 'text' }) {
  const messages = searchType === 'image' ? IMAGE_MESSAGES : SEARCH_MESSAGES
  const Icon = searchType === 'image' ? Camera : Search

  return (
    <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
      {/* Animated rings + icon */}
      <div className="relative w-28 h-28 mb-8">
        {/* Outer pulsing ring */}
        <div className="absolute inset-0 rounded-full border-2 border-gold-600/20 search-pulse-ring" />
        {/* Second pulsing ring */}
        <div className="absolute inset-2 rounded-full border border-gold-500/15 search-pulse-ring-delay" />

        {/* Orbiting dots */}
        <div className="absolute inset-0 search-orbit">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-gold-500" />
        </div>
        <div className="absolute inset-0 search-orbit-reverse">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-gold-600/60" />
        </div>

        {/* Center icon */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full gold-gradient flex items-center justify-center shadow-gold">
            <Icon className="w-6 h-6 text-jewel-bg" />
          </div>
        </div>
      </div>

      {/* Bouncing dots */}
      <div className="flex items-center gap-1.5 mb-4">
        <div className="w-2 h-2 rounded-full bg-gold-500 search-bounce-dot" />
        <div className="w-2 h-2 rounded-full bg-gold-500 search-bounce-dot-2" />
        <div className="w-2 h-2 rounded-full bg-gold-500 search-bounce-dot-3" />
      </div>

      {/* Cycling messages */}
      <div className="text-center">
        <p className="text-gold-400 font-display text-lg mb-2">
          {searchType === 'image' ? 'AI Visual Search' : 'AI-Powered Search'}
        </p>
        <div className="h-5">
          {messages.map((msg, i) => (
            <p
              key={i}
              className="text-jewel-muted text-sm font-body"
              style={{
                animation: `fade-cycle ${messages.length * 2}s ease-in-out infinite`,
                animationDelay: `${i * 2}s`,
                position: i === 0 ? 'relative' : 'absolute',
                opacity: i === 0 ? 1 : 0,
                left: i === 0 ? 'auto' : '50%',
                transform: i === 0 ? 'none' : 'translateX(-50%)',
              }}
            >
              {msg}
            </p>
          ))}
        </div>
      </div>

      {/* Powered by badge */}
      <div className="flex items-center gap-1.5 mt-6 bg-jewel-card border border-jewel-border rounded-full px-3 py-1.5">
        <Sparkles className="w-3 h-3 text-gold-500" />
        <span className="text-[10px] text-gold-500 tracking-wider uppercase">
          Databricks Vector Search + Foundation Models
        </span>
      </div>
    </div>
  )
}
