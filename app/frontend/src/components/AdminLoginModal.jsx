import { useState } from 'react'
import { X, Loader2, Shield, Eye, EyeOff } from 'lucide-react'

export default function AdminLoginModal({ onClose, onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Email and password are required'); return }
    setLoading(true)
    try {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Login failed')
      onLogin(data)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputClass = "w-full bg-jewel-bg border border-jewel-border rounded-xl px-4 py-3 text-sm text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-emerald-600/50 transition-colors"

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-jewel-bg/80 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="text-center pt-8 pb-4 px-6">
          <div className="w-14 h-14 rounded-full bg-emerald-600/20 border border-emerald-600/40 flex items-center justify-center mx-auto mb-3">
            <Shield className="w-7 h-7 text-emerald-400" />
          </div>
          <h2 className="font-display text-xl text-jewel-text">Internal Login</h2>
          <p className="text-jewel-muted text-xs mt-1 font-body">Authorized personnel only</p>
        </div>

        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors">
          <X className="w-4 h-4" />
        </button>

        {error && <div className="mx-6 mb-3 p-3 bg-red-900/20 border border-red-800/40 rounded-lg text-red-400 text-xs">{error}</div>}

        <form onSubmit={handleLogin} className="px-6 pb-6 space-y-3">
          <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} autoComplete="email" />
          <div className="relative">
            <input type={showPw ? 'text' : 'password'} placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className={inputClass + ' pr-10'} autoComplete="current-password" />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-jewel-muted hover:text-gold-500">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold font-body transition-all disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
            {loading ? 'Authenticating...' : 'Access Dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}
