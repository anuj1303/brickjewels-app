import { useState, useEffect } from 'react'
import { X, Search, Package, Loader2, User, Calendar, ShoppingBag } from 'lucide-react'

export default function OrderSearchModal({ onClose, initialOrderId = '' }) {
  const [orderId, setOrderId] = useState(initialOrderId)
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSearch = async (e) => {
    e?.preventDefault()
    const id = orderId.trim().toUpperCase()
    if (!id) { setError('Please enter an order ID'); return }
    setError('')
    setLoading(true)
    setOrder(null)

    try {
      const resp = await fetch(`/api/orders/${encodeURIComponent(id)}`)
      if (resp.status === 404) { setError(`No order found with ID "${id}"`); return }
      if (!resp.ok) { const d = await resp.json().catch(() => ({})); throw new Error(d.detail || 'Lookup failed') }
      setOrder(await resp.json())
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  // Auto-search if initialOrderId provided
  useEffect(() => {
    if (initialOrderId) handleSearch()
  }, [])

  const formattedTotal = order
    ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(order.total_amount)
    : ''

  return (
    <>
      <div className="fixed inset-0 z-60 bg-jewel-bg/80 backdrop-blur-sm" onClick={onClose} />

      <div
        className="fixed inset-0 z-60 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in"
          onClick={(e) => e.stopPropagation()}
          style={{ maxHeight: '90vh', overflowY: 'auto' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-jewel-border sticky top-0 bg-jewel-card z-10">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-gold-500" />
              <h2 className="font-display text-jewel-text text-lg">Track Order</h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* Search form */}
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-jewel-muted" />
                <input
                  type="text"
                  placeholder="Enter Order ID (e.g. BJ-ORD-260224-AB1C2D)"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full bg-jewel-bg border border-jewel-border rounded-xl pl-10 pr-4 py-3 text-jewel-text placeholder-jewel-muted/50 text-sm focus:outline-none focus:border-gold-600/50 transition-colors font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="gold-gradient text-jewel-bg px-5 py-3 rounded-xl font-semibold hover:shadow-gold transition-all font-body flex items-center gap-2 disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </form>

            {error && (
              <div className="p-3 bg-red-900/20 border border-red-800/30 rounded-xl text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Order details */}
            {order && (
              <div className="space-y-4">
                {/* Status banner */}
                <div className="flex items-center justify-between p-4 bg-green-900/10 border border-green-700/20 rounded-xl">
                  <div>
                    <p className="text-xs text-jewel-muted uppercase tracking-wider">Order Status</p>
                    <p className="text-green-400 font-semibold capitalize mt-0.5">{order.status}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-jewel-muted uppercase tracking-wider">Order ID</p>
                    <p className="font-mono text-gold-400 font-semibold text-sm mt-0.5">{order.order_id}</p>
                  </div>
                </div>

                {/* Customer info */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-jewel-bg/60 border border-jewel-border rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <User className="w-3.5 h-3.5 text-jewel-muted" />
                      <p className="text-[10px] text-jewel-muted uppercase tracking-wider">Customer</p>
                    </div>
                    <p className="text-jewel-text text-sm font-medium">{order.customer_name}</p>
                    {order.customer_email && (
                      <p className="text-jewel-muted/60 text-xs mt-0.5 truncate">{order.customer_email}</p>
                    )}
                  </div>
                  <div className="bg-jewel-bg/60 border border-jewel-border rounded-xl p-3">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-jewel-muted" />
                      <p className="text-[10px] text-jewel-muted uppercase tracking-wider">Placed On</p>
                    </div>
                    <p className="text-jewel-text text-sm font-medium">{order.created_at}</p>
                  </div>
                </div>

                {/* Items */}
                <div>
                  <div className="flex items-center gap-1.5 mb-3">
                    <ShoppingBag className="w-4 h-4 text-jewel-muted" />
                    <p className="text-sm font-medium text-jewel-text">
                      {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <ul className="space-y-2">
                    {order.items?.map((item, i) => (
                      <OrderItemRow key={i} item={item} />
                    ))}
                  </ul>
                </div>

                {/* Total */}
                <div className="flex items-center justify-between border-t border-jewel-border pt-4">
                  <span className="text-jewel-muted">Total Paid</span>
                  <span className="price-tag text-lg">{formattedTotal}</span>
                </div>
              </div>
            )}

            {!order && !loading && !error && (
              <div className="text-center py-8 text-jewel-muted">
                <Package className="w-10 h-10 mx-auto opacity-20 mb-3" />
                <p className="text-sm">Enter your order ID above to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

function OrderItemRow({ item }) {
  const [imgError, setImgError] = useState(false)
  const lineTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(item.price_inr * item.quantity)

  return (
    <li className="flex gap-3 p-3 bg-jewel-bg/40 border border-jewel-border rounded-xl">
      <div className="w-12 h-12 rounded-lg overflow-hidden bg-jewel-bg flex-shrink-0">
        <img
          src={imgError ? 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=200' : item.image_url}
          alt={item.name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-jewel-text text-sm font-display leading-tight line-clamp-1">{item.name}</p>
        <p className="text-jewel-muted text-xs">{item.material}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="price-tag text-sm">{lineTotal}</p>
        <p className="text-jewel-muted/60 text-xs">qty: {item.quantity}</p>
      </div>
    </li>
  )
}
