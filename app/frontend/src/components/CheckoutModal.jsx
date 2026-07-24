import { useState } from 'react'
import { X, ShoppingBag, User, Mail, Loader2, CheckCircle2 } from 'lucide-react'
import { useCart } from '../CartContext.jsx'

export default function CheckoutModal({ onClose, onSuccess, user, appliedNudge }) {
  const { cart, cartTotal, clearCart } = useCart()
  const [name, setName] = useState(user ? `${user.first_name} ${user.last_name}` : '')
  const [email, setEmail] = useState(user?.email || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const discountAmount = appliedNudge?.discount_amount || 0
  const finalTotal = cartTotal - discountAmount

  const formattedTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(finalTotal)

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) { setError('Please enter your name'); return }
    setError('')
    setLoading(true)

    const items = cart.map(({ product, quantity }) => ({
      product_id: product.product_id,
      name: product.name,
      material: product.material,
      price_inr: product.price_inr,
      quantity,
      image_url: product.image_url,
    }))

    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name.trim(),
          customer_email: email.trim() || null,
          items,
          total_amount: finalTotal,
          user_id: user?.user_id || null,
          discount_code: appliedNudge?.discount_code || null,
          discount_amount: discountAmount,
        }),
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        throw new Error(err.detail || 'Order failed')
      }
      const data = await resp.json()
      clearCart()
      onSuccess({ ...data, items: items })
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-60 bg-jewel-bg/80 backdrop-blur-sm" onClick={onClose} />

      <div
        className="fixed inset-0 z-60 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-jewel-border">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-gold-500" />
              <h2 className="font-display text-jewel-text text-lg">Checkout</h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Order summary */}
            <div className="bg-jewel-bg/60 border border-jewel-border rounded-xl p-4 space-y-2">
              <p className="text-xs text-jewel-muted uppercase tracking-wider mb-3">Order Summary</p>
              {cart.slice(0, 3).map(({ product, quantity }) => (
                <div key={product.product_id} className="flex justify-between items-center text-sm">
                  <span className="text-jewel-text line-clamp-1 flex-1 mr-2">
                    {product.name}
                    {quantity > 1 && <span className="text-jewel-muted ml-1">×{quantity}</span>}
                  </span>
                  <span className="text-jewel-muted text-xs whitespace-nowrap">
                    {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(product.price_inr * quantity)}
                  </span>
                </div>
              ))}
              {cart.length > 3 && (
                <p className="text-jewel-muted/60 text-xs">+{cart.length - 3} more items</p>
              )}
              <div className="border-t border-jewel-border pt-2 mt-2 space-y-1">
                <div className="flex justify-between">
                  <span className="text-jewel-muted text-sm">Subtotal ({totalItems} items)</span>
                  <span className="text-jewel-muted text-sm">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(cartTotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="space-y-0.5">
                    <div className="flex justify-between">
                      <span className="text-green-400 text-xs">{appliedNudge.title} ({appliedNudge.discount_code})</span>
                      <span className="text-green-400 text-xs">- {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(discountAmount)}</span>
                    </div>
                    {appliedNudge.target_category && (
                      <p className="text-jewel-muted/60 text-[10px]">Applied to {appliedNudge.target_category} items only</p>
                    )}
                  </div>
                )}
                <div className="flex justify-between pt-1">
                  <span className="text-jewel-text text-sm font-semibold">You Pay</span>
                  <span className="price-tag text-base">{formattedTotal}</span>
                </div>
              </div>
            </div>

            {/* Customer details */}
            <div className="space-y-3">
              <p className="text-xs text-jewel-muted uppercase tracking-wider">Your Details</p>

              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-jewel-muted" />
                <input
                  type="text"
                  placeholder="Full Name *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-jewel-bg border border-jewel-border rounded-xl pl-10 pr-4 py-3 text-jewel-text placeholder-jewel-muted/50 text-sm focus:outline-none focus:border-gold-600/50 transition-colors"
                  required
                />
              </div>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-jewel-muted" />
                <input
                  type="email"
                  placeholder="Email Address (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-jewel-bg border border-jewel-border rounded-xl pl-10 pr-4 py-3 text-jewel-text placeholder-jewel-muted/50 text-sm focus:outline-none focus:border-gold-600/50 transition-colors"
                />
              </div>
            </div>

            {error && (
              <p className="text-red-400 text-xs bg-red-900/20 border border-red-800/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full gold-gradient text-jewel-bg py-3.5 rounded-xl font-semibold hover:shadow-gold-lg transition-all font-body flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Placing Order...</>
              ) : (
                <><CheckCircle2 className="w-4 h-4" /> Place Order · {formattedTotal}</>
              )}
            </button>

            <p className="text-center text-jewel-muted/50 text-xs">
              This is a demo checkout. No real payment is processed.
            </p>
          </form>
        </div>
      </div>
    </>
  )
}
