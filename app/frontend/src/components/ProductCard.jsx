import { Heart, ShoppingBag } from 'lucide-react'
import { useCart } from '../CartContext.jsx'

const MATERIAL_COLORS = {
  '22K Gold': 'text-yellow-600',
  '18K Gold': 'text-yellow-500',
  '18K Gold & Diamond': 'text-gold-500',
  '24K Gold': 'text-yellow-700',
  'Diamond': 'text-blue-300',
  'Gold & Diamond': 'text-gold-500',
  'Solitaire Diamond': 'text-blue-200',
  'Gold & Gemstone': 'text-emerald-400',
  'Gold & Pearl': 'text-pink-200',
  'Kundan': 'text-orange-400',
  'Rose Gold': 'text-pink-400',
  'White Gold': 'text-gray-300',
  'Platinum': 'text-gray-200',
}

const OCCASION_BADGES = {
  Wedding: { bg: 'bg-red-900/30', text: 'text-red-300', border: 'border-red-800/30' },
  Festival: { bg: 'bg-orange-900/30', text: 'text-orange-300', border: 'border-orange-800/30' },
  Daily: { bg: 'bg-green-900/30', text: 'text-green-300', border: 'border-green-800/30' },
  Party: { bg: 'bg-purple-900/30', text: 'text-purple-300', border: 'border-purple-800/30' },
  Religious: { bg: 'bg-yellow-900/30', text: 'text-yellow-300', border: 'border-yellow-800/30' },
  Engagement: { bg: 'bg-pink-900/30', text: 'text-pink-300', border: 'border-pink-800/30' },
}

export default function ProductCard({ product, onClick }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCart()
  const liked = isWishlisted(product.product_id)

  const badge = OCCASION_BADGES[product.occasion] || OCCASION_BADGES.Daily
  const matColor = MATERIAL_COLORS[product.material] || 'text-gold-500'

  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(product.price_inr)

  return (
    <div
      className="group bg-jewel-card border border-jewel-border rounded-xl overflow-hidden card-hover cursor-pointer animate-fade-in"
      onClick={() => onClick(product)}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-jewel-bg">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400'
          }}
          loading="lazy"
        />
        {/* Hover gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-jewel-bg/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Hover action buttons */}
        <div className="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            onClick={(e) => { e.stopPropagation(); toggleWishlist(product) }}
            className={`w-8 h-8 rounded-full backdrop-blur-sm border flex items-center justify-center transition-colors ${
              liked
                ? 'bg-red-900/40 border-red-700/50 text-red-400'
                : 'bg-jewel-bg/80 border-jewel-border text-jewel-muted hover:text-red-400'
            }`}
            title={liked ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart className="w-3.5 h-3.5" fill={liked ? 'currentColor' : 'none'} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); addToCart(product) }}
            className="w-8 h-8 rounded-full bg-jewel-bg/80 backdrop-blur-sm border border-jewel-border flex items-center justify-center text-jewel-muted hover:text-gold-500 transition-colors"
            title="Add to cart"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Occasion badge */}
        <div className="absolute bottom-3 left-3">
          <span className={`text-xs px-2 py-0.5 rounded-full border ${badge.bg} ${badge.text} ${badge.border}`}>
            {product.occasion}
          </span>
        </div>

        {/* Wishlist indicator (always visible when liked) */}
        {liked && (
          <div className="absolute top-3 left-3">
            <Heart className="w-4 h-4 text-red-400" fill="currentColor" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3.5">
        <p className={`text-[10px] font-semibold tracking-wider uppercase mb-1 ${matColor}`}>
          {product.material}
        </p>
        <h3 className="text-jewel-text font-display text-sm leading-tight line-clamp-2 group-hover:text-gold-400 transition-colors">
          {product.name}
        </h3>
        <p className="text-jewel-muted text-xs mt-1 mb-2.5">{product.category} · {product.weight_grams}g</p>

        <div className="flex items-center justify-between">
          <span className="price-tag text-base">{formattedPrice}</span>
          <button
            onClick={(e) => { e.stopPropagation(); addToCart(product) }}
            className="text-xs px-3 py-1.5 rounded-lg border border-gold-600/30 text-gold-500 hover:bg-gold-600/10 transition-all font-body flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3 h-3" />
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  )
}
