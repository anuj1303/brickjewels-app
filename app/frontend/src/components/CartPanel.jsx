import { useState } from 'react'
import { X, ShoppingBag, Minus, Plus, Trash2 } from 'lucide-react'
import { useCart } from '../CartContext.jsx'
import NudgeBanner from './NudgeBanner.jsx'

export default function CartPanel({ onClose, onCheckout, nudge, onDismissNudge, onApplyNudge }) {
  const { cart, removeFromCart, updateQuantity, cartTotal } = useCart()

  const formattedTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(cartTotal)

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0)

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
            <ShoppingBag className="w-5 h-5 text-gold-500" />
            <h2 className="font-display text-jewel-text text-lg">Your Cart</h2>
            {totalItems > 0 && (
              <span className="text-xs bg-gold-600/20 text-gold-500 px-2 py-0.5 rounded-full">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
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
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-jewel-muted px-8 text-center">
              <ShoppingBag className="w-14 h-14 opacity-20" />
              <p className="font-display text-lg">Your cart is empty</p>
              <p className="text-sm text-jewel-muted/60">Add pieces you love to get started</p>
            </div>
          ) : (
            <ul className="divide-y divide-jewel-border">
              {cart.map(({ product, quantity }) => (
                <CartItem
                  key={product.product_id}
                  product={product}
                  quantity={quantity}
                  onRemove={() => removeFromCart(product.product_id)}
                  onQuantityChange={(q) => updateQuantity(product.product_id, q)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-jewel-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-jewel-muted text-sm">Subtotal ({totalItems} items)</span>
              <span className="price-tag text-lg">{formattedTotal}</span>
            </div>
            <p className="text-xs text-jewel-muted/50">Taxes & shipping calculated at checkout</p>
            {nudge && <NudgeBanner nudge={nudge} compact onDismiss={onDismissNudge} onApply={onApplyNudge} />}
            <button
              onClick={() => { onClose(); onCheckout() }}
              className="w-full gold-gradient text-jewel-bg py-3 rounded-xl font-semibold hover:shadow-gold-lg transition-all font-body"
            >
              Proceed to Checkout
            </button>
            <button
              onClick={onClose}
              className="w-full text-center text-jewel-muted text-sm hover:text-gold-500 transition-colors py-1"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </>
  )
}

function CartItem({ product, quantity, onRemove, onQuantityChange }) {
  const [imgError, setImgError] = useState(false)

  const formattedLine = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(product.price_inr * quantity)

  const formattedUnit = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(product.price_inr)

  return (
    <li className="flex gap-3 p-4">
      <div className="w-18 h-18 w-[72px] h-[72px] rounded-lg overflow-hidden bg-jewel-bg flex-shrink-0">
        <img
          src={imgError ? 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=200' : product.image_url}
          alt={product.name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-jewel-text text-sm font-display leading-tight line-clamp-2">{product.name}</p>
        <p className="text-jewel-muted text-xs mt-0.5">{product.material}</p>
        <p className="text-jewel-muted/60 text-xs">{formattedUnit} each</p>
        <div className="flex items-center justify-between mt-2">
          {/* Quantity controls */}
          <div className="flex items-center gap-0 border border-jewel-border rounded-lg overflow-hidden">
            <button
              onClick={() => onQuantityChange(quantity - 1)}
              className="w-7 h-7 flex items-center justify-center text-jewel-muted hover:text-gold-500 hover:bg-gold-600/10 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-jewel-text text-sm w-7 text-center border-x border-jewel-border h-7 leading-7">
              {quantity}
            </span>
            <button
              onClick={() => onQuantityChange(quantity + 1)}
              className="w-7 h-7 flex items-center justify-center text-jewel-muted hover:text-gold-500 hover:bg-gold-600/10 transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="price-tag text-sm">{formattedLine}</span>
            <button
              onClick={onRemove}
              className="text-jewel-muted hover:text-red-400 transition-colors"
              title="Remove"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}
