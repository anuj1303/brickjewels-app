import { useState } from 'react'
import { Gift, Heart, Sparkles, ShoppingBag, Tag, X, ChevronRight } from 'lucide-react'

const ICONS = {
  birthday: Gift,
  anniversary: Heart,
  milestone: Sparkles,
  cart_value: ShoppingBag,
  cart_making: Tag,
  complete_profile: Gift,
}

function timeLeft(validTo) {
  if (!validTo) return ''
  const diff = new Date(validTo) - new Date()
  if (diff <= 0) return 'Expired'
  const days = Math.floor(diff / 86400000)
  const hrs = Math.floor((diff % 86400000) / 3600000)
  if (days > 0) return `${days}d ${hrs}h left`
  return `${hrs}h left`
}

export default function NudgeBanner({ nudge, onDismiss, onApply, compact = false }) {
  const [dismissed, setDismissed] = useState(false)
  if (!nudge || dismissed) return null

  const Icon = ICONS[nudge.nudge_type] || Gift
  const isActionable = nudge.discount_type != null
  const isProfileNudge = nudge.nudge_type === 'complete_profile'

  const handleDismiss = (e) => {
    e.stopPropagation()
    setDismissed(true)
    onDismiss?.(nudge.nudge_id)
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2 bg-gold-600/10 border border-gold-600/30 rounded-lg px-3 py-2 text-[11px]">
        <Icon className="w-3.5 h-3.5 text-gold-500 flex-shrink-0" />
        <span className="text-jewel-text font-body flex-1 truncate">{nudge.title} — {nudge.message}</span>
        {isActionable && (
          <button onClick={() => onApply?.(nudge)} className="text-[10px] text-gold-400 hover:text-gold-300 font-semibold whitespace-nowrap">
            Apply
          </button>
        )}
        <button onClick={handleDismiss} className="text-jewel-muted hover:text-jewel-text ml-1"><X className="w-3 h-3" /></button>
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-gold-600/10 via-gold-600/5 to-gold-600/10 border border-gold-600/30 rounded-xl px-4 py-3 mx-4 sm:mx-0">
      {/* Shimmer effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gold-600/5 to-transparent nudge-shimmer" />

      <div className="relative flex items-start gap-3">
        <div className="w-9 h-9 rounded-full gold-gradient flex items-center justify-center flex-shrink-0 mt-0.5">
          <Icon className="w-4 h-4 text-jewel-bg" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-display text-gold-400">{nudge.title}</h4>
            {nudge.valid_to && (
              <span className="text-[9px] text-jewel-muted bg-jewel-bg/50 px-1.5 py-0.5 rounded font-body">
                {timeLeft(nudge.valid_to)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-jewel-text/80 font-body mt-0.5 leading-relaxed">{nudge.message}</p>

          {nudge.discount_code && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[10px] font-mono text-gold-500 bg-jewel-bg/80 border border-gold-600/20 px-2 py-0.5 rounded">
                {nudge.discount_code}
              </span>
              {nudge.target_category && (
                <span className="text-[9px] text-jewel-muted bg-jewel-bg/50 border border-jewel-border px-1.5 py-0.5 rounded">
                  {nudge.target_category} only
                </span>
              )}
              {isActionable && !isProfileNudge && (
                <button onClick={() => onApply?.(nudge)}
                  className="flex items-center gap-0.5 text-[10px] font-semibold text-jewel-bg bg-gold-500 hover:bg-gold-400 px-2.5 py-1 rounded-lg transition-colors">
                  Apply at Checkout <ChevronRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {isProfileNudge && (
            <button onClick={() => onApply?.(nudge)}
              className="mt-2 text-[10px] font-semibold text-gold-400 hover:text-gold-300 transition-colors flex items-center gap-0.5">
              Complete Profile <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>

        <button onClick={handleDismiss} className="text-jewel-muted hover:text-jewel-text transition-colors flex-shrink-0 mt-1">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
