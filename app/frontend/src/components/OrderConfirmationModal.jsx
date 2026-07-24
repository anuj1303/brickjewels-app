import { X, CheckCircle2, Copy, Search } from 'lucide-react'
import { useState } from 'react'

export default function OrderConfirmationModal({ order, onClose, onTrackOrder }) {
  const [copied, setCopied] = useState(false)

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.order_id).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const formattedTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(order.total_amount)

  return (
    <>
      <div className="fixed inset-0 z-60 bg-jewel-bg/80 backdrop-blur-sm" onClick={onClose} />

      <div
        className="fixed inset-0 z-60 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in text-center"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close */}
          <div className="flex justify-end p-4 pb-0">
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-8 pb-8 space-y-5">
            {/* Success icon */}
            <div className="flex justify-center">
              <div className="w-16 h-16 rounded-full bg-green-900/20 border border-green-700/30 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </div>
            </div>

            {/* Thank you */}
            <div>
              <h2 className="font-display text-jewel-text text-xl mb-1">
                Thank You, {order.customer_name}!
              </h2>
              <p className="text-jewel-muted text-sm">
                Thank you for using{' '}
                <span className="font-cinzel text-gold-500">BrickJewels</span>
              </p>
            </div>

            {/* Order ID */}
            <div className="bg-jewel-bg border border-gold-600/20 rounded-xl p-4">
              <p className="text-xs text-jewel-muted uppercase tracking-wider mb-1">Your Order ID</p>
              <div className="flex items-center justify-center gap-2">
                <span className="font-mono text-gold-400 text-lg font-semibold tracking-wider">
                  {order.order_id}
                </span>
                <button
                  onClick={copyOrderId}
                  className="text-jewel-muted hover:text-gold-500 transition-colors"
                  title="Copy order ID"
                >
                  {copied
                    ? <CheckCircle2 className="w-4 h-4 text-green-400" />
                    : <Copy className="w-4 h-4" />
                  }
                </button>
              </div>
              <p className="text-jewel-muted/60 text-xs mt-1">Save this ID to track your order</p>
            </div>

            {/* Summary */}
            <div className="text-sm text-jewel-muted space-y-1">
              <div className="flex justify-between">
                <span>Items</span>
                <span className="text-jewel-text">{order.items?.length || 0} piece{(order.items?.length || 0) !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between">
                <span>Total paid</span>
                <span className="price-tag">{formattedTotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className="text-green-400 font-medium capitalize">{order.status}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button
                onClick={() => { onClose(); onTrackOrder(order.order_id) }}
                className="w-full flex items-center justify-center gap-2 text-sm px-4 py-2.5 rounded-xl border border-gold-600/30 text-gold-500 hover:bg-gold-600/10 transition-all font-body"
              >
                <Search className="w-3.5 h-3.5" />
                View Order Details
              </button>
              <button
                onClick={onClose}
                className="w-full text-jewel-muted text-sm hover:text-gold-500 transition-colors py-1"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
