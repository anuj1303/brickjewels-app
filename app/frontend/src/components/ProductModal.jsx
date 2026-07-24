import { useState, useEffect } from 'react'
import { X, Heart, ShoppingBag, Sparkles, Check } from 'lucide-react'
import { getProduct, getRecommendations } from '../api.js'
import ProductCard from './ProductCard.jsx'
import { useCart } from '../CartContext.jsx'

export default function ProductModal({ product, onClose, onProductClick }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCart()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [aiRec, setAiRec] = useState('')
  const [imgError, setImgError] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [priceBreakdown, setPriceBreakdown] = useState(null)
  const [showBreakdown, setShowBreakdown] = useState(true)

  const liked = isWishlisted(product.product_id)

  useEffect(() => {
    loadDetail()
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [product.product_id])

  const loadDetail = async () => {
    setLoading(true)
    try {
      const data = await getProduct(product.product_id)
      setDetail(data)
      // Fetch price breakdown
      fetch(`/api/product-price-breakdown/${product.product_id}`)
        .then(r => {
          console.log('[PriceBreakdown] status:', r.status, 'for', product.product_id)
          return r.ok ? r.json() : r.text().then(t => { console.log('[PriceBreakdown] error body:', t.slice(0, 200)); return null })
        })
        .then(bd => {
          console.log('[PriceBreakdown] data:', bd)
          if (bd && bd.product_id) setPriceBreakdown(bd)
        })
        .catch(e => console.log('[PriceBreakdown] fetch error:', e))
      const recData = await getRecommendations(
        `Tell me about ${product.name} and when to wear it`,
        product.occasion,
        product.category
      )
      setAiRec(recData.ai_recommendation || '')
    } catch (e) {
      setDetail({ product, related: [] })
    } finally {
      setLoading(false)
    }
  }

  const p = detail?.product || product

  const handleAddToCart = () => {
    addToCart(p)
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(p.price_inr)

  const tags = (p.tags || '').split(',').map(t => t.trim()).filter(Boolean).slice(0, 6)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-jewel-bg/80 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative w-full sm:max-w-4xl max-h-[95vh] sm:max-h-[90vh] bg-jewel-card border border-jewel-border rounded-t-2xl sm:rounded-2xl overflow-y-auto scrollbar-thin shadow-gold-lg animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 bg-jewel-bg/80 border border-jewel-border rounded-full flex items-center justify-center text-jewel-muted hover:text-gold-500 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid sm:grid-cols-2 gap-0">
          {/* Image — locked to 1:1 so it doesn't stretch to match the
              right column's content height (which would crop/zoom the image). */}
          <div className="relative aspect-square bg-jewel-bg overflow-hidden rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none sm:self-start">
            <img
              src={imgError ? 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600' : p.image_url}
              alt={p.name}
              className="w-full h-full object-contain"
              onError={() => setImgError(true)}
            />
            <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-jewel-card/80 to-transparent pointer-events-none" />
          </div>

          {/* Details */}
          <div className="p-6 sm:p-8 flex flex-col">
            {/* Product ID & Category */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-jewel-muted font-mono">{p.product_id}</span>
              <span className="text-xs px-2 py-1 bg-gold-600/10 border border-gold-600/20 rounded-full text-gold-500">
                {p.category}
              </span>
            </div>

            {/* Material */}
            <p className="text-xs font-semibold tracking-wider text-gold-600 uppercase mb-1">
              {p.material}
            </p>

            {/* Name */}
            <h2 className="text-2xl font-display text-jewel-text leading-tight mb-2">
              {p.name}
            </h2>

            {/* Price */}
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-2xl price-tag">{formattedPrice}</span>
              <span className="text-xs text-jewel-muted">Inclusive of taxes</span>
            </div>

            {/* Price Breakdown */}
            {priceBreakdown && (
              <div className="mb-4">
                <button
                  onClick={() => setShowBreakdown(!showBreakdown)}
                  className="text-[11px] text-gold-500 hover:text-gold-400 font-body font-medium transition-colors flex items-center gap-1"
                >
                  {showBreakdown ? '▾' : '▸'} Price Breakdown
                  <span className="text-jewel-muted font-normal">({priceBreakdown.karat} {priceBreakdown.metal_type === 'gold' ? 'Gold' : 'Silver'} · {priceBreakdown.weight_grams}g)</span>
                </button>
                {showBreakdown && (
                  <div className="mt-2 bg-jewel-bg/60 border border-jewel-border rounded-lg p-3 space-y-1.5 text-[11px] font-body">
                    <div className="flex justify-between text-jewel-muted">
                      <span>{priceBreakdown.karat} {priceBreakdown.metal_type === 'gold' ? 'Gold' : 'Silver'} Rate</span>
                      <span className="text-jewel-text">₹{Number(priceBreakdown.metal_rate_per_gram).toLocaleString('en-IN', {maximumFractionDigits: 2})}/gm</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-jewel-muted">Metal Cost ({priceBreakdown.weight_grams}g)</span>
                      <span className="text-jewel-text">₹{Number(priceBreakdown.metal_cost).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                    </div>
                    {priceBreakdown.diamond_cost > 0 && (
                      <div className="flex justify-between">
                        <span className="text-jewel-muted">Diamond Cost</span>
                        <span className="text-jewel-text">₹{Number(priceBreakdown.diamond_cost).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-jewel-muted">Making Charges ({Number(priceBreakdown.making_pct).toFixed(0)}%)</span>
                      <span className="text-jewel-text">₹{Number(priceBreakdown.making_cost).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                    </div>
                    <div className="border-t border-jewel-border/50 pt-1.5 mt-1.5">
                      <div className="flex justify-between text-jewel-muted">
                        <span>GST on Metal{priceBreakdown.diamond_cost > 0 ? ' + Diamond' : ''} ({Number(priceBreakdown.gst_pct_metal_diamond).toFixed(0)}%)</span>
                        <span className="text-jewel-text">₹{Number(priceBreakdown.gst_cost_metal_diamond).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                      </div>
                      <div className="flex justify-between text-jewel-muted">
                        <span>GST on Making ({Number(priceBreakdown.gst_pct_making).toFixed(0)}%)</span>
                        <span className="text-jewel-text">₹{Number(priceBreakdown.gst_cost_making).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                      </div>
                    </div>
                    <div className="border-t border-gold-600/30 pt-1.5 mt-1.5 flex justify-between font-semibold">
                      <span className="text-gold-500">Total</span>
                      <span className="text-gold-400">₹{Number(priceBreakdown.final_price).toLocaleString('en-IN', {maximumFractionDigits: 0})}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Details grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { label: 'Subcategory', value: p.subcategory },
                { label: 'Occasion', value: p.occasion },
                { label: 'Style', value: p.style || '—' },
                { label: 'Weight', value: `${p.weight_grams}g` },
              ].map(({ label, value }) => (
                <div key={label} className="bg-jewel-bg/60 rounded-lg p-2.5 border border-jewel-border">
                  <p className="text-[10px] text-jewel-muted uppercase tracking-wider mb-0.5">{label}</p>
                  <p className="text-jewel-text text-sm font-medium">{value}</p>
                </div>
              ))}
            </div>

            {/* Description */}
            <p className="text-jewel-muted text-sm leading-relaxed mb-4 font-body">
              {p.description}
            </p>

            {/* Tags */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-2 py-0.5 rounded-full bg-jewel-bg border border-jewel-border text-jewel-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* AI Recommendation */}
            {aiRec && (
              <div className="p-3 bg-gold-600/5 border border-gold-600/15 rounded-lg mb-4">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-gold-500" />
                  <span className="text-xs font-semibold text-gold-500 tracking-wider uppercase">AI Advisor</span>
                </div>
                <p className="text-jewel-muted text-xs leading-relaxed">{aiRec}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-auto">
              <button
                onClick={handleAddToCart}
                className={`flex-1 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 font-body ${
                  addedToCart
                    ? 'bg-green-600/20 border border-green-600/40 text-green-400'
                    : 'gold-gradient text-jewel-bg hover:shadow-gold-lg'
                }`}
              >
                {addedToCart ? (
                  <>
                    <Check className="w-4 h-4" />
                    Added to Cart!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    Add to Cart
                  </>
                )}
              </button>
              <button
                onClick={() => toggleWishlist(p)}
                className={`w-12 h-12 rounded-xl border transition-all flex items-center justify-center ${
                  liked
                    ? 'bg-red-900/20 border-red-700/40 text-red-400'
                    : 'border-jewel-border text-jewel-muted hover:border-gold-600/40 hover:text-gold-500'
                }`}
                title={liked ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart className="w-5 h-5" fill={liked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {!loading && detail?.related?.length > 0 && (
          <div className="px-6 pb-6 sm:px-8 sm:pb-8">
            <div className="border-t border-jewel-border pt-6">
              <h3 className="font-display text-jewel-text text-lg mb-4">
                You May Also Like
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {detail.related.map((rp) => (
                  <ProductCard
                    key={rp.product_id}
                    product={rp}
                    onClick={onProductClick}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
