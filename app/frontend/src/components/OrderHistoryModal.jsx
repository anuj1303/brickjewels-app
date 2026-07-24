import { useState, useEffect } from 'react'
import { X, Loader2, Package, Clock, ShoppingBag } from 'lucide-react'

export default function OrderHistoryModal({ user, onClose }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/user/${user.user_id}/orders`)
      .then(r => r.json())
      .then(data => setOrders(data.orders || []))
      .catch(err => console.error('Failed to load orders:', err))
      .finally(() => setLoading(false))
  }, [user.user_id])

  const fmtPrice = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-jewel-bg/80 backdrop-blur-sm" />
      <div className="relative w-full max-w-lg max-h-[85vh] bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-jewel-border">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-gold-500" />
            <h2 className="font-display text-lg text-jewel-text">Order History</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gold-500" /></div>
          ) : orders.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="w-10 h-10 text-jewel-muted/30 mx-auto mb-3" />
              <p className="text-jewel-muted text-sm">No orders yet</p>
              <p className="text-jewel-muted/60 text-xs mt-1">Your order history will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map(order => (
                <div key={order.order_id} className="border border-jewel-border rounded-xl p-4 bg-jewel-bg/50">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-xs text-jewel-muted font-body">Order #{order.order_id}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-jewel-muted" />
                        <span className="text-[10px] text-jewel-muted">{order.created_at}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gold-500">{fmtPrice(order.total_amount)}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        order.status === 'confirmed' ? 'bg-green-900/20 text-green-400' :
                        order.status === 'delivered' ? 'bg-blue-900/20 text-blue-400' :
                        'bg-yellow-900/20 text-yellow-400'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {order.items.map((item, i) => {
                      const imgSrc = item.image_url ? `/api/images/${item.image_url.split('/').slice(-2).join('/')}` : null
                      return (
                        <div key={i} className="flex items-center gap-3">
                          {imgSrc && <img src={imgSrc} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-jewel-border" loading="lazy" />}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-jewel-text font-body truncate">{item.name}</p>
                            <p className="text-[10px] text-jewel-muted">{item.material} · Qty: {item.quantity}</p>
                          </div>
                          <span className="text-xs text-gold-500 font-medium shrink-0">{fmtPrice(item.price_inr)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
