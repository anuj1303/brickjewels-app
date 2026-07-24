import { useState, useEffect, useCallback, useRef } from 'react'
import Header from './components/Header.jsx'
import SearchBar from './components/SearchBar.jsx'
import CategoryFilter from './components/CategoryFilter.jsx'
import ProductGrid from './components/ProductGrid.jsx'
import AIAssistantPanel from './components/AIAssistantPanel.jsx'
import HeroBanner from './components/HeroBanner.jsx'
import ProductModal from './components/ProductModal.jsx'
import CartPanel from './components/CartPanel.jsx'
import WishlistPanel from './components/WishlistPanel.jsx'
import CheckoutModal from './components/CheckoutModal.jsx'
import OrderConfirmationModal from './components/OrderConfirmationModal.jsx'
import OrderSearchModal from './components/OrderSearchModal.jsx'
import ChatPanel from './components/ChatPanel.jsx'
import WakeWordListener from './components/WakeWordListener.jsx'
import AuthModal from './components/AuthModal.jsx'
import ProfileModal from './components/ProfileModal.jsx'
import OrderHistoryModal from './components/OrderHistoryModal.jsx'
import AdminDashboard from './components/AdminDashboard.jsx'
import AdminLoginModal from './components/AdminLoginModal.jsx'
import SearchLoadingAnimation from './components/SearchLoadingAnimation.jsx'
import PriceTicker from './components/PriceTicker.jsx'
import NudgeBanner from './components/NudgeBanner.jsx'
import { CartProvider, useCart } from './CartContext.jsx'
// useCart is used inside AppContent which is rendered within CartProvider
import { searchProducts, getFeatured, getProducts, getCategories } from './api.js'

// Prime speechSynthesis on first user interaction so it works from non-gesture
// contexts later (e.g. wake word activation). Speaks a near-silent utterance.
function usePrimeSpeechSynthesis() {
  useEffect(() => {
    let primed = false
    const prime = () => {
      if (primed || !window.speechSynthesis) return
      primed = true
      // Speak a near-silent word to fully unlock the engine
      const u = new SpeechSynthesisUtterance('.')
      u.volume = 0.01
      u.lang = 'en-US'
      window.speechSynthesis.speak(u)
      setTimeout(() => window.speechSynthesis.cancel(), 80)
      console.log('[App] TTS engine primed')
      document.removeEventListener('click', prime)
      document.removeEventListener('touchstart', prime)
      document.removeEventListener('keydown', prime)
    }
    document.addEventListener('click', prime)
    document.addEventListener('touchstart', prime)
    document.addEventListener('keydown', prime)
    return () => {
      document.removeEventListener('click', prime)
      document.removeEventListener('touchstart', prime)
      document.removeEventListener('keydown', prime)
    }
  }, [])
}

function AppContent({ user, onLogin, onLogout, onSwitchToAnalyst }) {
  usePrimeSpeechSynthesis()
  const [view, setView] = useState('home') // 'home' | 'search' | 'catalog'
  const [products, setProducts] = useState([])
  const [featured, setFeatured] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [aiRecommendation, setAiRecommendation] = useState('')
  const [imageDescription, setImageDescription] = useState('')
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [activeCategory, setActiveCategory] = useState(null)
  const [searchType, setSearchType] = useState('text')
  const [error, setError] = useState(null)
  const [catalogPage, setCatalogPage] = useState(1)
  const [catalogTotal, setCatalogTotal] = useState(0)
  const CATALOG_PAGE_SIZE = 24
  const [cartOpen, setCartOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState(null)
  const [trackOrderOpen, setTrackOrderOpen] = useState(false)
  const [trackOrderId, setTrackOrderId] = useState('')
  const [nudges, setNudges] = useState([])
  const [appliedNudge, setAppliedNudge] = useState(null)
  const [activeOccasion, setActiveOccasion] = useState(null) // tracks if we're in a collection view
  const [sortOrder, setSortOrder] = useState('') // '' | 'price_asc' | 'price_desc'
  const [chatOpen, setChatOpen] = useState(false)
  const [wakeWordEnabled, setWakeWordEnabled] = useState(true)
  const [chatAutoActivate, setChatAutoActivate] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [orderHistoryOpen, setOrderHistoryOpen] = useState(false)
  const { resetUserData } = useCart()

  const handleLogout = () => {
    resetUserData()
    onLogout()
  }

  // Fetch nudges when user logs in
  useEffect(() => {
    if (!user) { setNudges([]); setAppliedNudge(null); return }
    fetch(`/api/user/${user.user_id}/nudges`)
      .then(r => r.json())
      .then(data => setNudges(data.nudges || []))
      .catch(() => {})
  }, [user])

  const handleDismissNudge = (nudgeId) => {
    if (!user) return
    fetch(`/api/user/${user.user_id}/nudges/${nudgeId}/dismiss`, { method: 'POST' }).catch(() => {})
    setNudges(prev => prev.filter(n => n.nudge_id !== nudgeId))
  }

  const handleApplyNudge = async (nudge) => {
    if (nudge.nudge_type === 'complete_profile') { setProfileOpen(true); return }
    if (!user) return
    try {
      const resp = await fetch(`/api/user/${user.user_id}/nudges/${nudge.nudge_id}/apply?cart_total=0`, { method: 'POST' })
      if (resp.ok) {
        const data = await resp.json()
        setAppliedNudge({ ...nudge, ...data })
        setNudges(prev => prev.filter(n => n.nudge_id !== nudge.nudge_id))
      }
    } catch {}
  }

  const handleCancelNudge = () => {
    if (appliedNudge) {
      setNudges(prev => [appliedNudge, ...prev])
      setAppliedNudge(null)
    }
  }

  // Load initial data
  useEffect(() => {
    loadFeatured()
    loadCategories()
  }, [])

  const loadFeatured = async () => {
    try {
      const data = await getFeatured()
      setFeatured(data.products || [])
    } catch (e) {
      console.error('Failed to load featured:', e)
    }
  }

  const loadCategories = async () => {
    try {
      const data = await getCategories()
      setCategories(data.categories || [])
    } catch (e) {
      console.error('Failed to load categories:', e)
    }
  }

  const handleTextSearch = useCallback(async (query, filters = {}) => {
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    setSearchQuery(query)
    setAiRecommendation('')
    setImageDescription('')
    setImagePreviewUrl(null)
    setView('search')

    try {
      const data = await searchProducts(query, { ...filters, sort: sortOrder || undefined })
      setProducts(data.products || [])
      setAiRecommendation(data.ai_recommendation || '')
      setSearchType(data.search_type || 'text')
    } catch (e) {
      setError('Search failed. Please try again.')
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleImageSearch = useCallback(async (file) => {
    setLoading(true)
    setError(null)
    setAiRecommendation('')
    setImagePreviewUrl(URL.createObjectURL(file))
    setView('search')

    const formData = new FormData()
    formData.append('file', file)

    try {
      const resp = await fetch('/api/image-search', {
        method: 'POST',
        body: formData,
      })
      if (!resp.ok) throw new Error('Image search failed')
      const data = await resp.json()
      setProducts(data.products || [])
      setAiRecommendation(data.ai_recommendation || '')
      setImageDescription(data.image_description || '')
      setSearchQuery(data.image_description || 'Image search')
      setSearchType('image')
    } catch (e) {
      setError('Image search failed. Please try a different image.')
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleCategoryFilter = useCallback(async (category, page = 1) => {
    setActiveCategory(category)
    setActiveOccasion(null)
    setCatalogPage(page)
    setLoading(true)
    setError(null)
    setAiRecommendation('')
    setView('catalog')

    try {
      const data = await getProducts({ category, sort: sortOrder || undefined, limit: CATALOG_PAGE_SIZE, offset: (page - 1) * CATALOG_PAGE_SIZE })
      setProducts(data.products || [])
      setCatalogTotal(data.total || 0)
    } catch (e) {
      setError('Failed to load products.')
    } finally {
      setLoading(false)
    }
  }, [sortOrder])

  const handleCollectionFilter = useCallback(async (occasion, page = 1) => {
    setActiveCategory(`${occasion} Collection`)
    setActiveOccasion(occasion)
    setCatalogPage(page)
    setLoading(true)
    setError(null)
    setAiRecommendation('')
    setView('catalog')

    try {
      const data = await getProducts({ occasion, sort: sortOrder || undefined, limit: CATALOG_PAGE_SIZE, offset: (page - 1) * CATALOG_PAGE_SIZE })
      setProducts(data.products || [])
      setCatalogTotal(data.total || 0)
    } catch (e) {
      setError('Failed to load collection.')
    } finally {
      setLoading(false)
    }
  }, [sortOrder])

  const handleNavClick = useCallback((navItem) => {
    // Handle collection sub-items: { type: 'collection', occasion: 'Wedding' }
    if (navItem && typeof navItem === 'object' && navItem.type === 'collection') {
      handleCollectionFilter(navItem.occasion)
      return
    }
    const categoryMap = {
      'Necklaces': 'Necklace',
      'Rings': 'Ring',
      'Earrings': 'Earring',
      'Bangles': 'Bangle',
      'Bracelets': 'Bracelet',
      'Pendants': 'Pendant',
    }
    if (categoryMap[navItem]) {
      handleCategoryFilter(categoryMap[navItem])
    } else if (navItem === 'Collections') {
      // Show all products (no category filter)
      handleCategoryFilter(null)
    }
  }, [handleCategoryFilter, handleCollectionFilter])

  const handleSortChange = useCallback(async (newSort) => {
    setSortOrder(newSort)
    setLoading(true)
    try {
      if (view === 'catalog') {
        const params = {
          sort: newSort || undefined,
          limit: CATALOG_PAGE_SIZE,
          offset: 0,
        }
        if (activeOccasion) {
          params.occasion = activeOccasion
        } else if (activeCategory) {
          params.category = activeCategory
        }
        const data = await getProducts(params)
        setProducts(data.products || [])
        setCatalogTotal(data.total || 0)
        setCatalogPage(1)
      } else if (view === 'search' && searchQuery) {
        const data = await searchProducts(searchQuery, { sort: newSort || undefined })
        setProducts(data.products || [])
        setAiRecommendation(data.ai_recommendation || '')
      }
    } catch (e) {
      console.error('Sort failed:', e)
    } finally {
      setLoading(false)
    }
  }, [view, activeOccasion, activeCategory, searchQuery])

  const handleProductClick = (product) => {
    setSelectedProduct(product)
  }

  const handleLogoClick = () => {
    setView('home')
    setProducts([])
    setSearchQuery('')
    setAiRecommendation('')
    setActiveCategory(null)
    setActiveOccasion(null)
    setImagePreviewUrl(null)
    setSortOrder('')
    setError(null)
    setCatalogPage(1)
    setCatalogTotal(0)
  }

  const handleWakeWordDetected = useCallback(() => {
    setWakeWordEnabled(false)
    setChatAutoActivate(true)
    setChatOpen(true)
  }, [])

  const handleConversationEnd = useCallback(() => {
    setChatAutoActivate(false)
    // Re-enable wake word after a brief delay to avoid mic conflict
    setTimeout(() => setWakeWordEnabled(true), 1000)
  }, [])

  const handleChatClose = useCallback(() => {
    setChatOpen(false)
    setChatAutoActivate(false)
    setTimeout(() => setWakeWordEnabled(true), 1000)
  }, [])

  const openCart = () => { setWishlistOpen(false); setCartOpen(true) }
  const openWishlist = () => { setCartOpen(false); setWishlistOpen(true) }
  const openCheckout = () => { setCartOpen(false); setCheckoutOpen(true) }
  const openTrackOrder = (orderId = '') => {
    setTrackOrderId(orderId)
    setConfirmedOrder(null)
    setTrackOrderOpen(true)
  }

  return (
    <div className="min-h-screen bg-jewel-bg">
      <Header
        onLogoClick={handleLogoClick}
        onCartOpen={openCart}
        onWishlistOpen={openWishlist}
        onTrackOrder={() => openTrackOrder()}
        onNavClick={handleNavClick}
        onChatOpen={() => { setWakeWordEnabled(false); setChatOpen(true) }}
        user={user}
        onAuthOpen={() => setAuthOpen(true)}
        onLogout={handleLogout}
        onOrderHistory={() => setOrderHistoryOpen(true)}
        onEditProfile={() => setProfileOpen(true)}
        onSwitchToAnalyst={onSwitchToAnalyst}
      />

      <main>
        {/* Hero Banner - only on home */}
        {view === 'home' && (
          <HeroBanner
            featured={featured}
            onProductClick={handleProductClick}
            onCategoryClick={handleCategoryFilter}
          />
        )}

        {/* Nudge Banner — home page, logged in */}
        {view === 'home' && nudges.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <NudgeBanner nudge={nudges[0]} onDismiss={handleDismissNudge} onApply={handleApplyNudge} />
          </div>
        )}

        {/* Search Section — home page only */}
        {view === 'home' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <SearchBar
              onSearch={handleTextSearch}
              onImageSearch={handleImageSearch}
              initialQuery={searchQuery}
              loading={loading}
              onVoiceActiveChange={(active) => setWakeWordEnabled(!active)}
            />
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Category Filter */}
          <CategoryFilter
            categories={categories}
            activeCategory={activeCategory}
            onCategorySelect={handleCategoryFilter}
          />

          {/* Error */}
          {error && (
            <div className="mt-4 p-4 bg-red-900/20 border border-red-800/40 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {/* AI Recommendation */}
          {aiRecommendation && (
            <AIAssistantPanel
              recommendation={aiRecommendation}
              query={searchQuery}
              searchType={searchType}
              imageDescription={imageDescription}
              imagePreviewUrl={imagePreviewUrl}
            />
          )}

          {/* Search results / Catalog */}
          {(view === 'search' || view === 'catalog') && (
            <>
              {/* Search loading animation — shown for text/image search */}
              {view === 'search' && loading && (
                <SearchLoadingAnimation searchType={searchType} />
              )}

              {/* Results header — hidden while search is loading */}
              {!(view === 'search' && loading) && (
                <div className="flex items-center justify-between mt-6 mb-4">
                  <div>
                    {view === 'search' && searchQuery && (
                      <p className="text-jewel-muted text-sm">
                        {searchType === 'image' ? 'Visual search results' : `Results for`}{' '}
                        {searchType !== 'image' && (
                          <span className="text-gold-500 font-medium">"{searchQuery}"</span>
                        )}
                        {products.length > 0 && (
                          <span className="ml-2 text-jewel-muted">· {products.length} pieces</span>
                        )}
                      </p>
                    )}
                    {view === 'catalog' && (
                      <p className="text-jewel-text font-display text-xl">
                        {activeCategory || 'All Collections'}
                        {products.length > 0 && (
                          <span className="text-jewel-muted text-sm font-body ml-2">({products.length} pieces)</span>
                        )}
                      </p>
                    )}
                  </div>

                  {/* Sort dropdown */}
                  {products.length > 0 && (
                    <select
                      value={sortOrder}
                      onChange={(e) => handleSortChange(e.target.value)}
                      className="bg-jewel-card border border-jewel-border rounded-lg px-3 py-1.5 text-sm text-jewel-text font-body focus:outline-none focus:border-gold-600/50 cursor-pointer"
                    >
                      <option value="">Sort: Relevance</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>
                  )}
                </div>
              )}

              {/* Product grid — for search, hide skeleton since we show the animation above */}
              {!(view === 'search' && loading) && (
                <ProductGrid
                  products={products}
                  loading={loading}
                  onProductClick={handleProductClick}
                />
              )}

              {/* Pagination — catalog view only */}
              {view === 'catalog' && !loading && catalogTotal > CATALOG_PAGE_SIZE && (
                <div className="flex items-center justify-center gap-4 mt-10">
                  <button
                    onClick={() => activeOccasion
                      ? handleCollectionFilter(activeOccasion, catalogPage - 1)
                      : handleCategoryFilter(activeCategory, catalogPage - 1)
                    }
                    disabled={catalogPage === 1}
                    className="px-5 py-2 rounded-lg border border-jewel-border text-jewel-muted text-sm font-medium
                               hover:border-gold-500 hover:text-gold-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    ← Previous
                  </button>

                  <span className="text-jewel-muted text-sm">
                    Page{' '}
                    <span className="text-gold-400 font-semibold">{catalogPage}</span>
                    {' '}of{' '}
                    <span className="text-gold-400 font-semibold">{Math.ceil(catalogTotal / CATALOG_PAGE_SIZE)}</span>
                    <span className="text-jewel-muted/50 ml-2">({catalogTotal} pieces)</span>
                  </span>

                  <button
                    onClick={() => activeOccasion
                      ? handleCollectionFilter(activeOccasion, catalogPage + 1)
                      : handleCategoryFilter(activeCategory, catalogPage + 1)
                    }
                    disabled={catalogPage >= Math.ceil(catalogTotal / CATALOG_PAGE_SIZE)}
                    className="px-5 py-2 rounded-lg border border-jewel-border text-jewel-muted text-sm font-medium
                               hover:border-gold-500 hover:text-gold-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    Next →
                  </button>
                </div>
              )}

              {!loading && products.length === 0 && !error && (
                <div className="text-center py-24">
                  <p className="text-jewel-muted text-lg font-display">No pieces found</p>
                  <p className="text-jewel-muted/60 text-sm mt-2">Try a different search or browse our collections</p>
                </div>
              )}
            </>
          )}

          {/* Home - Featured when no search */}
          {view === 'home' && featured.length > 0 && (
            <>
              <div className="mt-10 mb-6">
                <h2 className="text-2xl font-display text-jewel-text">
                  Featured <span className="text-gradient-gold">Pieces</span>
                </h2>
                <p className="text-jewel-muted text-sm mt-1">Handpicked by our jewelry experts</p>
              </div>
              <ProductGrid
                products={featured}
                loading={false}
                onProductClick={handleProductClick}
              />
            </>
          )}
        </div>
      </main>

      {/* Product Modal */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onProductClick={handleProductClick}
        />
      )}

      {/* Cart Panel */}
      {cartOpen && (
        <CartPanel
          onClose={() => setCartOpen(false)}
          onCheckout={openCheckout}
          nudge={nudges.find(n => n.discount_type && n.nudge_type !== 'complete_profile')}
          onDismissNudge={handleDismissNudge}
          onApplyNudge={handleApplyNudge}
        />
      )}

      {/* Wishlist Panel */}
      {wishlistOpen && (
        <WishlistPanel
          onClose={() => setWishlistOpen(false)}
          onOpenCart={openCart}
        />
      )}

      {/* Checkout Modal */}
      {checkoutOpen && (
        <CheckoutModal
          onClose={() => { setCheckoutOpen(false); handleCancelNudge() }}
          onSuccess={(order) => {
            setCheckoutOpen(false)
            setConfirmedOrder(order)
            setAppliedNudge(null)
          }}
          user={user}
          appliedNudge={appliedNudge}
        />
      )}

      {/* Order Confirmation */}
      {confirmedOrder && (
        <OrderConfirmationModal
          order={confirmedOrder}
          onClose={() => setConfirmedOrder(null)}
          onTrackOrder={(orderId) => openTrackOrder(orderId)}
        />
      )}

      {/* Wake Word Listener — always active when chat is closed */}
      <WakeWordListener
        enabled={wakeWordEnabled && !chatOpen}
        onWakeWordDetected={handleWakeWordDetected}
      />

      {/* Chat Panel */}
      {chatOpen && (
        <ChatPanel
          onClose={handleChatClose}
          onProductClick={handleProductClick}
          onCheckout={openCheckout}
          user={user}
          autoActivate={chatAutoActivate}
          onConversationEnd={handleConversationEnd}
        />
      )}

      {/* Auth Modal */}
      {authOpen && (
        <AuthModal onClose={() => setAuthOpen(false)} onLogin={onLogin} />
      )}

      {/* Profile Modal */}
      {profileOpen && user && (
        <ProfileModal
          user={user}
          onClose={() => setProfileOpen(false)}
          onProfileUpdate={(updated) => {
            onLogin({ ...user, ...updated })
          }}
        />
      )}

      {/* Order History Modal */}
      {orderHistoryOpen && user && (
        <OrderHistoryModal user={user} onClose={() => setOrderHistoryOpen(false)} />
      )}

      {/* Order Search / Track */}
      {trackOrderOpen && (
        <OrderSearchModal
          onClose={() => { setTrackOrderOpen(false); setTrackOrderId('') }}
          initialOrderId={trackOrderId}
        />
      )}

      {/* Footer */}
      <footer className="mt-16 border-t border-jewel-border py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-cinzel text-gold-600 tracking-widest text-sm">BRICKJEWELS</p>
          <p className="text-jewel-muted text-xs mt-2">
            Powered by{' '}
            <span className="text-gold-500">Databricks AI</span>
            {' · '}Vector Search · Foundation Models · Delta Lake
          </p>
          <p className="text-jewel-muted/40 text-xs mt-1">AI-Powered Jewelry Discovery</p>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bj_user')) } catch { return null }
  })
  const [persona, setPersona] = useState(() => localStorage.getItem('bj_persona') || 'customer')
  const [admin, setAdmin] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bj_admin')) } catch { return null }
  })
  const [adminLoginOpen, setAdminLoginOpen] = useState(false)

  const handleLogin = (userData) => {
    setUser(userData)
    localStorage.setItem('bj_user', JSON.stringify(userData))
  }
  const handleLogout = () => {
    setUser(null)
    localStorage.removeItem('bj_user')
  }

  const handleSwitchToAnalyst = () => {
    if (admin) {
      setPersona('analyst')
      localStorage.setItem('bj_persona', 'analyst')
    } else {
      setAdminLoginOpen(true)
    }
  }

  const handleAdminLogin = (data) => {
    setAdmin(data)
    setPersona('analyst')
    localStorage.setItem('bj_admin', JSON.stringify(data))
    localStorage.setItem('bj_persona', 'analyst')
  }

  const handleAdminLogout = () => {
    setAdmin(null)
    setPersona('customer')
    localStorage.removeItem('bj_admin')
    localStorage.setItem('bj_persona', 'customer')
  }

  // Show analyst dashboard
  if (persona === 'analyst' && admin) {
    return <AdminDashboard admin={admin} onLogout={handleAdminLogout} />
  }

  return (
    <CartProvider user={user}>
      <AppContent user={user} onLogin={handleLogin} onLogout={handleLogout} onSwitchToAnalyst={handleSwitchToAnalyst} />
      {adminLoginOpen && (
        <AdminLoginModal onClose={() => setAdminLoginOpen(false)} onLogin={handleAdminLogin} />
      )}
    </CartProvider>
  )
}
