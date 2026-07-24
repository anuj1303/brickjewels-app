import { useState } from 'react'
import { Gem, ShoppingBag, Heart, Package, Menu, X, ChevronDown, MessageCircle, User, LogOut, ClipboardList, UserCog } from 'lucide-react'
import { useCart } from '../CartContext.jsx'
import PriceTicker from './PriceTicker.jsx'

const CATEGORIES = [
  { label: 'Necklaces', nav: 'Necklaces' },
  { label: 'Rings', nav: 'Rings' },
  { label: 'Earrings', nav: 'Earrings' },
  { label: 'Bangles', nav: 'Bangles' },
  { label: 'Bracelets', nav: 'Bracelets' },
  { label: 'Pendants', nav: 'Pendants' },
]

const COLLECTIONS = [
  { label: 'Wedding Collection', occasion: 'Wedding' },
  { label: 'Festival Collection', occasion: 'Festival' },
  { label: 'Party Collection', occasion: 'Party' },
  { label: 'Engagement Collection', occasion: 'Engagement' },
  { label: 'Everyday Elegance', occasion: 'Daily' },
]

export default function Header({ onLogoClick, onCartOpen, onWishlistOpen, onTrackOrder, onNavClick, onChatOpen, user, onAuthOpen, onLogout, onOrderHistory, onEditProfile, onSwitchToAnalyst }) {
  const { cartCount, wishlist } = useCart()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mobileShopOpen, setMobileShopOpen] = useState(false)
  const [mobileCollectionsOpen, setMobileCollectionsOpen] = useState(false)

  const handleCategory = (nav) => {
    setShopOpen(false)
    setMobileMenuOpen(false)
    setMobileShopOpen(false)
    onNavClick?.(nav)
  }

  const handleCollection = (occasion) => {
    setCollectionsOpen(false)
    setMobileMenuOpen(false)
    setMobileCollectionsOpen(false)
    onNavClick?.({ type: 'collection', occasion })
  }

  return (
    <header className="sticky top-0 z-50 bg-jewel-bg/98 backdrop-blur-md border-b border-jewel-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Hamburger for mobile */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden text-jewel-muted hover:text-gold-500 transition-colors"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <button
            onClick={() => { window.location.reload() }}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-7 h-7 rounded-full gold-gradient flex items-center justify-center group-hover:shadow-gold transition-all">
              <Gem className="w-3.5 h-3.5 text-jewel-bg" />
            </div>
            <span className="font-cinzel text-lg tracking-[0.2em] text-gold-500 group-hover:text-gold-400 transition-colors">
              BRICKJEWELS
            </span>
          </button>

          {/* Price ticker — inline beside logo */}
          <div className="hidden lg:block flex-1 mx-4 overflow-hidden">
            <PriceTicker />
          </div>

          {/* Desktop Nav — just 2 dropdowns */}
          <nav className="hidden lg:flex items-center gap-1 flex-shrink-0">
            {/* Shop dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <button className="flex items-center gap-1 px-3 py-2 text-jewel-muted hover:text-gold-500 text-[13px] tracking-wide transition-colors font-body">
                Shop
                <ChevronDown className={`w-3 h-3 transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
              </button>
              {shopOpen && (
                <div className="absolute top-full left-0 pt-1.5 w-44 z-50">
                  <div className="bg-jewel-card border border-jewel-border rounded-xl shadow-gold-lg overflow-hidden py-1">
                    <button
                      onClick={() => handleCategory('Collections')}
                      className="w-full text-left px-4 py-2 text-[13px] text-gold-400 hover:bg-gold-600/10 transition-colors font-body font-medium"
                    >
                      All Jewelry
                    </button>
                    <div className="h-px bg-jewel-border mx-3 my-0.5" />
                    {CATEGORIES.map(c => (
                      <button
                        key={c.nav}
                        onClick={() => handleCategory(c.nav)}
                        className="w-full text-left px-4 py-2 text-[13px] text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 transition-colors font-body"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Collections dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCollectionsOpen(true)}
              onMouseLeave={() => setCollectionsOpen(false)}
            >
              <button className="flex items-center gap-1 px-3 py-2 text-jewel-muted hover:text-gold-500 text-[13px] tracking-wide transition-colors font-body">
                Collections
                <ChevronDown className={`w-3 h-3 transition-transform ${collectionsOpen ? 'rotate-180' : ''}`} />
              </button>
              {collectionsOpen && (
                <div className="absolute top-full left-0 pt-1.5 w-48 z-50">
                  <div className="bg-jewel-card border border-jewel-border rounded-xl shadow-gold-lg overflow-hidden py-1">
                    <button
                      onClick={() => { handleCategory('Collections'); setCollectionsOpen(false) }}
                      className="w-full text-left px-4 py-2 text-[13px] text-gold-400 hover:bg-gold-600/10 transition-colors font-body font-medium"
                    >
                      All Collections
                    </button>
                    <div className="h-px bg-jewel-border mx-3 my-0.5" />
                    {COLLECTIONS.map(c => (
                      <button
                        key={c.occasion}
                        onClick={() => handleCollection(c.occasion)}
                        className="w-full text-left px-4 py-2 text-[13px] text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 transition-colors font-body"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {/* AI Chat */}
            <button
              onClick={onChatOpen}
              className="relative text-jewel-muted hover:text-gold-500 transition-colors"
              title="AI Shopping Assistant"
            >
              <MessageCircle className="w-[18px] h-[18px]" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gold-600 text-jewel-bg text-[7px] font-bold rounded-full flex items-center justify-center leading-none">
                AI
              </span>
            </button>

            {/* Wishlist */}
            <button
              onClick={onWishlistOpen}
              className="relative text-jewel-muted hover:text-gold-500 transition-colors"
              title="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center leading-none">
                  {wishlist.length > 9 ? '9+' : wishlist.length}
                </span>
              )}
            </button>

            {/* Cart */}
            <button
              onClick={onCartOpen}
              className="relative text-jewel-muted hover:text-gold-500 transition-colors"
              title="Cart"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 bg-gold-600 text-jewel-bg text-[8px] font-bold rounded-full flex items-center justify-center leading-none">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </button>

            {/* Divider */}
            <div className="w-px h-5 bg-jewel-border hidden sm:block" />

            {/* User / Login */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-1.5 text-jewel-muted hover:text-gold-500 transition-colors"
                  title={`${user.first_name} ${user.last_name}`}
                >
                  <div className="w-7 h-7 rounded-full bg-gold-600/20 border border-gold-600/40 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-gold-500">
                      {user.first_name[0]}{user.last_name[0]}
                    </span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-jewel-muted hidden sm:block" />
                </button>
                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-52 bg-jewel-card border border-jewel-border rounded-xl shadow-gold-lg z-50 py-1">
                      <div className="px-4 py-2.5 border-b border-jewel-border">
                        <p className="text-sm text-jewel-text font-body font-medium">{user.first_name} {user.last_name}</p>
                        <p className="text-[10px] text-jewel-muted truncate">{user.email}</p>
                      </div>
                      <button
                        onClick={() => { setUserMenuOpen(false); onOrderHistory?.() }}
                        className="w-full text-left px-4 py-2.5 text-[13px] text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 transition-colors font-body flex items-center gap-2.5"
                      >
                        <ClipboardList className="w-4 h-4" /> Order History
                      </button>
                      <button
                        onClick={() => { setUserMenuOpen(false); onTrackOrder?.() }}
                        className="w-full text-left px-4 py-2.5 text-[13px] text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 transition-colors font-body flex items-center gap-2.5"
                      >
                        <Package className="w-4 h-4" /> Track Order
                      </button>
                      <button
                        onClick={() => { setUserMenuOpen(false); onEditProfile?.() }}
                        className="w-full text-left px-4 py-2.5 text-[13px] text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 transition-colors font-body flex items-center gap-2.5"
                      >
                        <UserCog className="w-4 h-4" /> Edit Profile
                      </button>
                      <div className="h-px bg-jewel-border mx-3 my-1" />
                      <button
                        onClick={() => { setUserMenuOpen(false); onLogout?.() }}
                        className="w-full text-left px-4 py-2.5 text-[13px] text-red-400 hover:bg-red-500/10 transition-colors font-body flex items-center gap-2.5"
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={onAuthOpen}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gold-600/30 text-gold-500 hover:bg-gold-600/10 transition-colors text-xs font-body font-medium tracking-wide"
                title="Sign In"
              >
                <User className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}

            {/* Persona switch — far right */}
            <div className="hidden sm:flex items-center gap-0.5 bg-jewel-bg/80 border border-jewel-border rounded-full p-0.5 ml-1">
              <span className="px-2.5 py-1 rounded-full bg-gold-600/20 text-gold-500 text-[10px] font-body font-semibold">
                Customer
              </span>
              <button
                onClick={onSwitchToAnalyst}
                className="px-2.5 py-1 rounded-full text-jewel-muted text-[10px] font-body hover:text-emerald-400 transition-colors"
              >
                Internal
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-jewel-card border-b border-jewel-border shadow-gold-lg animate-fade-in">
          <nav className="flex flex-col py-2">
            {/* Shop expandable */}
            <button
              onClick={() => setMobileShopOpen(!mobileShopOpen)}
              className="px-6 py-3 text-left text-jewel-muted hover:text-gold-500 hover:bg-gold-600/5 text-sm tracking-wide transition-colors font-body flex items-center justify-between"
            >
              Shop
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileShopOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileShopOpen && (
              <div className="bg-jewel-bg/50">
                <button
                  onClick={() => handleCategory('Collections')}
                  className="w-full px-10 py-2.5 text-left text-gold-400 hover:bg-gold-600/10 text-sm font-body"
                >
                  All Jewelry
                </button>
                {CATEGORIES.map(c => (
                  <button
                    key={c.nav}
                    onClick={() => handleCategory(c.nav)}
                    className="w-full px-10 py-2.5 text-left text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 text-sm font-body"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {/* Collections expandable */}
            <button
              onClick={() => setMobileCollectionsOpen(!mobileCollectionsOpen)}
              className="px-6 py-3 text-left text-jewel-muted hover:text-gold-500 hover:bg-gold-600/5 text-sm tracking-wide transition-colors font-body flex items-center justify-between"
            >
              Collections
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileCollectionsOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileCollectionsOpen && (
              <div className="bg-jewel-bg/50">
                <button
                  onClick={() => { handleCategory('Collections'); setMobileCollectionsOpen(false) }}
                  className="w-full px-10 py-2.5 text-left text-gold-400 hover:bg-gold-600/10 text-sm font-body"
                >
                  All Collections
                </button>
                {COLLECTIONS.map(c => (
                  <button
                    key={c.occasion}
                    onClick={() => handleCollection(c.occasion)}
                    className="w-full px-10 py-2.5 text-left text-jewel-text hover:bg-gold-600/10 hover:text-gold-400 text-sm font-body"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {/* Track Order on mobile */}
            <button
              onClick={() => { setMobileMenuOpen(false); onTrackOrder() }}
              className="px-6 py-3 text-left text-jewel-muted hover:text-gold-500 hover:bg-gold-600/5 text-sm flex items-center gap-2 border-t border-jewel-border mt-1 pt-3 font-body"
            >
              <Package className="w-4 h-4" /> Track Order
            </button>
          </nav>
        </div>
      )}

      {/* Thin gold line */}
      <div className="h-px gold-gradient opacity-30" />
    </header>
  )
}
