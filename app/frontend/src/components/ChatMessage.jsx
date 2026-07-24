import { Bot, User, ShoppingBag, Eye, Heart, ArrowRightLeft } from 'lucide-react'
import { useCart } from '../CartContext.jsx'

function MiniProductCard({ product, onProductClick, wishlistMode, onMoveToCart }) {
  const { addToCart } = useCart()

  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(product.price_inr)

  const imgSrc = product.image_url
    ? `/api/images/${product.image_url.split('/').slice(-2).join('/')}`
    : null

  return (
    <div
      className="bg-jewel-bg/80 border border-jewel-border rounded-lg overflow-hidden group cursor-pointer hover:border-gold-600/50 transition-colors"
      onClick={() => onProductClick?.(product)}
    >
      {imgSrc && (
        <div className="aspect-square overflow-hidden bg-jewel-bg relative">
          <img
            src={imgSrc}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-jewel-bg/80 rounded-full p-1.5">
              <Eye className="w-3.5 h-3.5 text-gold-500" />
            </div>
          </div>
          {wishlistMode && (
            <div className="absolute top-1.5 right-1.5">
              <Heart className="w-4 h-4 text-red-400 fill-red-400" />
            </div>
          )}
        </div>
      )}
      <div className="p-2">
        <p className="text-[11px] text-jewel-text font-body truncate">{product.name}</p>
        <p className="text-[10px] text-jewel-muted">{product.material}</p>
        <div className="flex items-center justify-between mt-1">
          <span className="text-xs font-semibold text-gold-500">{price}</span>
          {wishlistMode ? (
            <button
              onClick={(e) => { e.stopPropagation(); onMoveToCart?.(product) }}
              className="text-[9px] flex items-center gap-0.5 text-emerald-400 hover:text-emerald-300 transition-colors"
              title="Move to cart"
            >
              <ArrowRightLeft className="w-3 h-3" />
              To Cart
            </button>
          ) : (
            <button
              onClick={(e) => { e.stopPropagation(); addToCart(product) }}
              className="text-[9px] flex items-center gap-0.5 text-gold-500 hover:text-gold-400 transition-colors"
              title="Add to cart"
            >
              <ShoppingBag className="w-3 h-3" />
              Add
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ChatMessage({ message, onProductClick, onMoveWishlistToCart }) {
  const isUser = message.role === 'user'
  const isWishlistDisplay = message.action === 'show_wishlist'

  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
        isUser ? 'bg-gold-600/20' : 'gold-gradient'
      }`}>
        {isUser
          ? <User className="w-3.5 h-3.5 text-gold-500" />
          : <Bot className="w-3.5 h-3.5 text-jewel-bg" />
        }
      </div>

      {/* Content */}
      <div className={`max-w-[85%] ${isUser ? 'text-right' : ''}`}>
        {/* Image preview if user sent an image */}
        {message.imageUrl && (
          <div className="mb-2 inline-block">
            <img
              src={message.imageUrl}
              alt="Uploaded"
              className="w-32 h-32 object-cover rounded-lg border border-jewel-border"
            />
          </div>
        )}

        {/* Text bubble */}
        {message.content && (
          <div className={`inline-block px-3.5 py-2.5 rounded-2xl text-sm font-body leading-relaxed ${
            isUser
              ? 'bg-gold-600/20 text-jewel-text rounded-tr-md'
              : 'bg-jewel-card border border-jewel-border text-jewel-text rounded-tl-md'
          }`}>
            {message.content.split('**').map((part, i) =>
              i % 2 === 1
                ? <strong key={i} className="text-gold-400 font-semibold">{part}</strong>
                : <span key={i}>{part}</span>
            )}
          </div>
        )}

        {/* Product cards */}
        {message.products && message.products.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mt-2 max-w-[320px]">
            {message.products.map(p => (
              <MiniProductCard
                key={p.product_id}
                product={p}
                onProductClick={onProductClick}
                wishlistMode={isWishlistDisplay}
                onMoveToCart={onMoveWishlistToCart}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
