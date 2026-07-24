import { useState, useEffect } from 'react'
import { ChevronRight, Sparkles } from 'lucide-react'

const HERO_SLIDES = [
  {
    title: "Ring Collection",
    subtitle: "Diamond rings and gold bands from our finest collection",
    category: "Ring",
    image: "https://images.unsplash.com/photo-1734640547704-98a4b882f1ba?w=1200&q=80&fit=crop",
    cta: "Explore Rings",
    accent: "Diamond & Gold Rings",
  },
  {
    title: "Necklace Collection",
    subtitle: "Contemporary diamond necklaces and elegant gold chains",
    category: "Necklace",
    image: "https://images.unsplash.com/photo-1645856049138-bcb23afaeefb?w=1200&q=80&fit=crop",
    cta: "Discover Necklaces",
    accent: "Premium Necklaces",
  },
  {
    title: "Earring Collection",
    subtitle: "Stunning studs, hoops, and drop earrings for every look",
    category: "Earring",
    image: "https://images.unsplash.com/photo-1677913812488-b7530cfdd7b7?w=1200&q=80&fit=crop",
    cta: "Shop Earrings",
    accent: "Diamond Earrings",
  },
  {
    title: "Bracelet Collection",
    subtitle: "Delicate diamond bracelets and chain bracelets to adorn your wrist",
    category: "Bracelet",
    image: "https://images.unsplash.com/photo-1638617501607-5dfb8b079ebf?w=1200&q=80&fit=crop",
    cta: "View Bracelets",
    accent: "Gold & Diamond Bracelets",
  },
  {
    title: "Bangle Collection",
    subtitle: "Traditional 22K gold and contemporary diamond bangles",
    category: "Bangle",
    image: "https://images.unsplash.com/photo-1567567557645-8450247d194a?w=1200&q=80&fit=crop",
    cta: "Browse Bangles",
    accent: "Heritage Bangles",
  },
  {
    title: "Pendant Collection",
    subtitle: "Solitaire and diamond pendants that express your unique style",
    category: "Pendant",
    image: "https://images.unsplash.com/photo-1598560917505-59a3ad559071?w=1200&q=80&fit=crop",
    cta: "Explore Pendants",
    accent: "Diamond Pendants",
  },
]

export default function HeroBanner({ onCategoryClick }) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setActive(p => (p + 1) % HERO_SLIDES.length), 5000)
    return () => clearInterval(t)
  }, [])

  const slide = HERO_SLIDES[active]

  return (
    <div className="relative h-[420px] sm:h-[520px] overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-1000"
        style={{ backgroundImage: `url(${slide.image})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-jewel-bg via-jewel-bg/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-jewel-bg via-transparent to-transparent opacity-60" />
      </div>

      {/* Content */}
      <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center">
        <div className="max-w-lg animate-fade-in" key={active}>
          <span className="inline-flex items-center gap-1.5 text-xs tracking-[0.3em] text-gold-500 uppercase mb-4">
            <Sparkles className="w-3 h-3" />
            {slide.accent}
          </span>
          <h1 className="text-4xl sm:text-5xl font-display text-jewel-text leading-tight mb-3">
            {slide.title}
          </h1>
          <p className="text-jewel-muted text-base sm:text-lg mb-8 font-body">
            {slide.subtitle}
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => onCategoryClick(slide.category)}
              className="flex items-center gap-2 px-6 py-3 gold-gradient text-jewel-bg font-semibold rounded-full hover:shadow-gold-lg transition-all font-body"
            >
              {slide.cta}
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onCategoryClick(null)}
              className="px-6 py-3 border border-gold-600/30 text-gold-500 rounded-full hover:bg-gold-600/10 transition-all font-body text-sm"
            >
              All Collections
            </button>
          </div>
        </div>
      </div>

      {/* Slide dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
        {HERO_SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className={`transition-all rounded-full ${
              i === active ? 'w-6 h-2 bg-gold-500' : 'w-2 h-2 bg-jewel-border hover:bg-gold-600/50'
            }`}
          />
        ))}
      </div>

      {/* Databricks badge */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-jewel-bg/70 backdrop-blur-sm border border-gold-600/20 rounded-full px-3 py-1.5">
        <Sparkles className="w-3 h-3 text-gold-500" />
        <span className="text-[10px] text-gold-500 tracking-wider uppercase">Databricks AI</span>
      </div>
    </div>
  )
}
