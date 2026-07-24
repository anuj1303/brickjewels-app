import { useState, useEffect } from 'react'

const KARAT_LABELS = [
  { key: 'price_gram_24k', pctKey: 'pct_change_24k', label: '24K' },
  { key: 'price_gram_22k', pctKey: 'pct_change_22k', label: '22K' },
  { key: 'price_gram_21k', pctKey: 'pct_change_21k', label: '21K' },
  { key: 'price_gram_20k', pctKey: 'pct_change_20k', label: '20K' },
  { key: 'price_gram_18k', pctKey: 'pct_change_18k', label: '18K' },
  { key: 'price_gram_16k', pctKey: 'pct_change_16k', label: '16K' },
  { key: 'price_gram_14k', pctKey: 'pct_change_14k', label: '14K' },
  { key: 'price_gram_10k', pctKey: 'pct_change_10k', label: '10K' },
]

function formatPrice(val) {
  if (val == null) return '—'
  return '₹' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatPct(val) {
  if (val == null) return '0.00%'
  const n = Number(val)
  const sign = n > 0 ? '+' : ''
  return `${sign}${n.toFixed(2)}%`
}

function pctColor(val) {
  if (val == null) return 'text-white'
  const n = Number(val)
  if (n > 0) return 'text-[#00E676]'
  if (n < 0) return 'text-[#FF5252]'
  return 'text-white'
}

function pctArrow(val) {
  if (val == null) return ''
  const n = Number(val)
  if (n > 0) return '▲'
  if (n < 0) return '▼'
  return ''
}

function formatTime(isoStr) {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })
}

export default function PriceTicker() {
  const [prices, setPrices] = useState([])

  useEffect(() => {
    fetch('/api/metal-prices')
      .then(r => r.json())
      .then(data => {
        if (data.prices && data.prices.length > 0) setPrices(data.prices)
      })
      .catch(() => {})
  }, [])

  if (prices.length === 0) return null

  const gold = prices.find(p => p.metal === 'Gold')
  const silver = prices.find(p => p.metal === 'Silver')
  const fetchedAt = gold?.fetched_at || silver?.fetched_at

  const items = []

  if (gold) {
    KARAT_LABELS.forEach(({ key, pctKey, label }) => {
      if (gold[key] != null) {
        items.push({ metal: 'Gold', label: `Gold ${label}`, value: formatPrice(gold[key]), pct: gold[pctKey] })
      }
    })
  }

  if (silver) {
    KARAT_LABELS.forEach(({ key, pctKey, label }) => {
      if (silver[key] != null) {
        items.push({ metal: 'Silver', label: `Silver ${label}`, value: formatPrice(silver[key]), pct: silver[pctKey] })
      }
    })
  }

  if (items.length === 0) return null

  // Duplicate for seamless loop
  const tickerContent = [...items, ...items]

  return (
    <div className="relative h-full flex items-center overflow-hidden rounded-lg bg-jewel-bg/50 border border-jewel-border/30 px-1">
      {/* Fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-jewel-bg/90 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-jewel-bg/90 to-transparent z-10 pointer-events-none" />

      <div className="ticker-scroll flex items-center gap-5 whitespace-nowrap py-1">
        {tickerContent.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            <span className={`text-[10px] font-semibold ${item.metal === 'Gold' ? 'text-[#D4AF37]' : 'text-[#A8A8A8]'}`}>
              {item.label}
            </span>
            <span className="text-[10px] text-[#00E676] font-medium">{item.value}<span className="text-[8px] text-jewel-muted">/gm</span></span>
            <span className={`text-[9px] font-semibold ${pctColor(item.pct)}`}>
              {pctArrow(item.pct)} {formatPct(item.pct)}
            </span>
            <span className="text-jewel-border/40 text-[8px] mx-0.5">●</span>
          </span>
        ))}
      </div>

      {/* Timestamp badge */}
      {fetchedAt && (
        <div className="absolute right-1 top-1/2 -translate-y-1/2 z-20 bg-jewel-bg/95 pl-2 pr-1.5 py-0.5 rounded text-[8px] text-jewel-muted border border-jewel-border/20">
          {formatTime(fetchedAt)}
        </div>
      )}
    </div>
  )
}
