import { useState } from 'react'
import { X, Heart, ShoppingBag } from 'lucide-react'
import { useCart } from '../CartContext.jsx'

export default function WishlistPanel({ onClose, onOpenCart }) {
  const { wishlist, toggleWishlist, addToCart } = useCart()

  const handleMoveToCart = (product) => {
    addToCart(product)
    toggleWishlist(product)
    onOpenCart()
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-jewel-bg/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-96 bg-jewel-card border-l border-jewel-border flex flex-col shadow-gold-lg animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-jewel-border">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-400" fill="currentColor" />
            <h2 className="font-display text-jewel-text text-lg">Wishlist</h2>
            {wishlist.length > 0 && (
              <span className="text-xs bg-red-900/20 text-red-400 px-2 py-0.5 rounded-full">
                {wishlist.length} {wishlist.length === 1 ? 'piece' : 'pieces'}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {wishlist.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-jewel-muted px-8 text-center">
              <Heart className="w-14 h-14 opacity-20" />
              <p className="font-display text-lg">Your wishlist is empty</p>
              <p className="text-sm text-jewel-muted/60">Save pieces you love for later</p>
            </div>
          ) : (
            <ul className="divide-y divide-jewel-border">
              {wishlist.map((product) => (
                <WishlistItem
                  key={product.product_id}
                  product={product}
                  onRemove={() => toggleWishlist(product)}
                  onMoveToCart={() => handleMoveToCart(product)}
                  onAddToCart={() => addToCart(product)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {wishlist.length > 0 && (
          <div className="px-6 py-4 border-t border-jewel-border">
            <button
              onClick={() => {
                wishlist.forEach(p => addToCart(p))
                wishlist.forEach(p => toggleWishlist(p))
                onOpenCart()
              }}
              className="w-full gold-gradient text-jewel-bg py-3 rounded-xl font-semibold hover:shadow-gold-lg transition-all font-body flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              Add All to Cart
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function WishlistItem({ product, onRemove, onMoveToCart, onAddToCart }) {
  const [imgError, setImgError] = useState(false)
  const { isWishlisted } = useCart()

  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(product.price_inr)

  return (
    <li className="flex gap-3 p-4">
      <div className="w-[72px] h-[72px] rounded-lg overflow-hidden bg-jewel-bg flex-shrink-0">
        <img
          src={imgError ? 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=200' : product.image_url}
          alt={product.name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-jewel-text text-sm font-display leading-tight line-clamp-2">{product.name}</p>
        <p className="text-jewel-muted text-xs mt-0.5">{product.material} · {product.category}</p>
        <p className="price-tag text-sm mt-1">{formatted}</p>
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={onAddToCart}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg gold-gradient text-jewel-bg font-semibold hover:shadow-gold transition-all"
          >
            <ShoppingBag className="w-3 h-3" />
            Add to Cart
          </button>
          <button
            onClick={onRemove}
            className="text-jewel-muted hover:text-red-400 transition-colors p-1.5"
            title="Remove from wishlist"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </li>
  )
}
