import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children, user }) {
  const [cart, setCart] = useState([])
  const [wishlist, setWishlist] = useState([])
  const saveTimer = useRef(null)
  const userRef = useRef(user)

  useEffect(() => { userRef.current = user }, [user])

  // Load user data on login
  useEffect(() => {
    if (!user) return
    fetch(`/api/user/${user.user_id}/data`)
      .then(r => r.json())
      .then(data => {
        if (data.cart?.length) setCart(data.cart)
        if (data.wishlist?.length) setWishlist(data.wishlist)
      })
      .catch(err => console.error('Failed to load user data:', err))
  }, [user])

  // Debounced save to backend
  const syncToBackend = useCallback((newCart, newWishlist) => {
    const u = userRef.current
    if (!u) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      fetch(`/api/user/${u.user_id}/data`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: u.user_id, cart: newCart, wishlist: newWishlist }),
      }).catch(err => console.error('Failed to sync user data:', err))
    }, 1500)
  }, [])

  const addToCart = useCallback((product) => {
    setCart(prev => {
      const existing = prev.find(i => i.product.product_id === product.product_id)
      const next = existing
        ? prev.map(i => i.product.product_id === product.product_id ? { ...i, quantity: i.quantity + 1 } : i)
        : [...prev, { product, quantity: 1 }]
      syncToBackend(next, wishlist)
      return next
    })
  }, [wishlist, syncToBackend])

  const removeFromCart = useCallback((productId) => {
    setCart(prev => {
      const next = prev.filter(i => i.product.product_id !== productId)
      syncToBackend(next, wishlist)
      return next
    })
  }, [wishlist, syncToBackend])

  const updateQuantity = useCallback((productId, qty) => {
    setCart(prev => {
      const next = qty <= 0
        ? prev.filter(i => i.product.product_id !== productId)
        : prev.map(i => i.product.product_id === productId ? { ...i, quantity: qty } : i)
      syncToBackend(next, wishlist)
      return next
    })
  }, [wishlist, syncToBackend])

  const toggleWishlist = useCallback((product) => {
    setWishlist(prev => {
      const exists = prev.some(p => p.product_id === product.product_id)
      const next = exists ? prev.filter(p => p.product_id !== product.product_id) : [...prev, product]
      syncToBackend(cart, next)
      return next
    })
  }, [cart, syncToBackend])

  const isWishlisted = useCallback((productId) => {
    return wishlist.some(p => p.product_id === productId)
  }, [wishlist])

  const clearCart = useCallback(() => {
    setCart([])
    syncToBackend([], wishlist)
  }, [wishlist, syncToBackend])

  // Clear on logout
  const resetUserData = useCallback(() => {
    setCart([])
    setWishlist([])
  }, [])

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0)
  const cartTotal = cart.reduce((sum, i) => sum + i.product.price_inr * i.quantity, 0)

  return (
    <CartContext.Provider value={{
      cart, wishlist,
      addToCart, removeFromCart, updateQuantity, clearCart,
      toggleWishlist, isWishlisted,
      cartCount, cartTotal,
      resetUserData,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
