import { useState } from 'react'
import { X, Eye, EyeOff, Loader2, Gem, ChevronDown } from 'lucide-react'

const COUNTRY_CODES = [
  { code: '+91', country: 'IN', label: 'India (+91)' },
  { code: '+1', country: 'US', label: 'USA (+1)' },
  { code: '+44', country: 'GB', label: 'UK (+44)' },
  { code: '+971', country: 'AE', label: 'UAE (+971)' },
  { code: '+65', country: 'SG', label: 'Singapore (+65)' },
  { code: '+61', country: 'AU', label: 'Australia (+61)' },
  { code: '+81', country: 'JP', label: 'Japan (+81)' },
  { code: '+49', country: 'DE', label: 'Germany (+49)' },
  { code: '+33', country: 'FR', label: 'France (+33)' },
  { code: '+86', country: 'CN', label: 'China (+86)' },
  { code: '+82', country: 'KR', label: 'South Korea (+82)' },
  { code: '+55', country: 'BR', label: 'Brazil (+55)' },
  { code: '+966', country: 'SA', label: 'Saudi Arabia (+966)' },
  { code: '+27', country: 'ZA', label: 'South Africa (+27)' },
  { code: '+234', country: 'NG', label: 'Nigeria (+234)' },
]

export default function AuthModal({ onClose, onLogin }) {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [ccOpen, setCcOpen] = useState(false)

  // Form fields
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [mobile, setMobile] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [anniversaryDate, setAnniversaryDate] = useState('')
  const [milestoneLabel, setMilestoneLabel] = useState('')
  const [milestoneDate, setMilestoneDate] = useState('')

  const resetForm = () => {
    setFirstName(''); setLastName(''); setEmail(''); setPassword('')
    setConfirmPassword(''); setCountryCode('+91'); setMobile('')
    setDateOfBirth(''); setAnniversaryDate(''); setMilestoneLabel(''); setMilestoneDate('')
    setError(''); setShowPassword(false); setShowConfirmPassword(false)
  }

  const switchMode = (m) => {
    resetForm()
    setMode(m)
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')

    if (!firstName.trim() || !lastName.trim()) {
      setError('First name and last name are required'); return
    }
    if (!email.trim()) { setError('Email is required'); return }
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Please enter a valid email address'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    if (password !== confirmPassword) { setError('Passwords do not match'); return }
    if (!mobile.trim()) { setError('Mobile number is required'); return }

    setLoading(true)
    try {
      const resp = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim().toLowerCase(),
          password,
          country_code: countryCode,
          mobile: mobile.trim(),
          date_of_birth: dateOfBirth || null,
          anniversary_date: anniversaryDate || null,
          milestone_label: milestoneLabel.trim() || null,
          milestone_date: milestoneDate || null,
        }),
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Signup failed')
      onLogin(data)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim()) { setError('Email is required'); return }
    if (!password) { setError('Password is required'); return }

    setLoading(true)
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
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

  const inputClass = "w-full bg-jewel-bg border border-jewel-border rounded-xl px-4 py-3 text-sm text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-gold-600/50 transition-colors"

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-jewel-bg/80 backdrop-blur-sm" />

      <div
        className="relative w-full max-w-md bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="text-center pt-8 pb-4 px-6">
          <div className="w-14 h-14 rounded-full gold-gradient flex items-center justify-center mx-auto mb-3">
            <Gem className="w-7 h-7 text-jewel-bg" />
          </div>
          <h2 className="font-display text-xl text-jewel-text">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-jewel-muted text-xs mt-1 font-body">
            {mode === 'login' ? 'Sign in to your BrickJewels account' : 'Join BrickJewels for a personalized experience'}
          </p>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Error */}
        {error && (
          <div className="mx-6 mb-3 p-3 bg-red-900/20 border border-red-800/40 rounded-lg text-red-400 text-xs font-body">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={mode === 'login' ? handleLogin : handleSignup} className="px-6 pb-6 space-y-3">
          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="First Name"
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                className={inputClass}
                autoComplete="given-name"
              />
              <input
                type="text"
                placeholder="Last Name"
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                className={inputClass}
                autoComplete="family-name"
              />
            </div>
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className={inputClass}
            autoComplete="email"
          />

          {/* Password */}
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className={inputClass + ' pr-10'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-jewel-muted hover:text-gold-500 transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Confirm Password (signup only) */}
          {mode === 'signup' && (
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className={`${inputClass} pr-10 ${
                  confirmPassword && password !== confirmPassword ? 'border-red-500/50' : ''
                }`}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-jewel-muted hover:text-gold-500 transition-colors"
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-red-400 text-[10px] mt-1 ml-1">Passwords do not match</p>
              )}
            </div>
          )}

          {/* Mobile with country code (signup only) */}
          {mode === 'signup' && (
            <div className="flex gap-2">
              {/* Country code selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCcOpen(!ccOpen)}
                  className="flex items-center gap-1 bg-jewel-bg border border-jewel-border rounded-xl px-3 py-3 text-sm text-jewel-text font-body hover:border-gold-600/50 transition-colors min-w-[90px]"
                >
                  <span>{countryCode}</span>
                  <ChevronDown className="w-3 h-3 text-jewel-muted" />
                </button>
                {ccOpen && (
                  <div className="absolute top-full left-0 mt-1 w-56 max-h-48 overflow-y-auto bg-jewel-card border border-jewel-border rounded-xl shadow-gold-lg z-10 py-1">
                    {COUNTRY_CODES.map(cc => (
                      <button
                        key={cc.code}
                        type="button"
                        onClick={() => { setCountryCode(cc.code); setCcOpen(false) }}
                        className={`w-full text-left px-4 py-2 text-sm font-body hover:bg-gold-600/10 transition-colors ${
                          countryCode === cc.code ? 'text-gold-500' : 'text-jewel-text'
                        }`}
                      >
                        {cc.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input
                type="tel"
                placeholder="Mobile Number"
                value={mobile}
                onChange={e => setMobile(e.target.value.replace(/\D/g, ''))}
                className={inputClass + ' flex-1'}
                autoComplete="tel"
                maxLength={12}
              />
            </div>
          )}

          {/* Milestones (signup only) */}
          {mode === 'signup' && (
            <div className="space-y-2 pt-2 border-t border-jewel-border/30">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-[10px] text-gold-500 font-body font-semibold">✨ Add your special dates for personalized offers</span>
              </div>
              <div className="bg-jewel-bg/40 border border-jewel-border/30 rounded-xl p-3 space-y-2">
                <div>
                  <label className="text-[10px] text-pink-400 font-body font-medium block mb-0.5">🎂 Date of Birth</label>
                  <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)}
                    className={inputClass + ' text-[11px] !py-2'} />
                </div>
                <div>
                  <label className="text-[10px] text-red-400 font-body font-medium block mb-0.5">💍 Marriage Anniversary</label>
                  <input type="date" value={anniversaryDate} onChange={e => setAnniversaryDate(e.target.value)}
                    className={inputClass + ' text-[11px] !py-2'} />
                </div>
                <div>
                  <label className="text-[10px] text-jewel-muted font-body block mb-0.5">Other Occasion (optional)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" placeholder="e.g. Spouse Birthday"
                      value={milestoneLabel} onChange={e => setMilestoneLabel(e.target.value)}
                      className={inputClass + ' text-[11px] !py-2'} maxLength={50} />
                    <input type="date" value={milestoneDate} onChange={e => setMilestoneDate(e.target.value)}
                      className={inputClass + ' text-[11px] !py-2'} />
                  </div>
                </div>
              </div>
              <p className="text-[9px] text-jewel-muted/60 font-body">You can add more dates in your profile later.</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 gold-gradient text-jewel-bg rounded-xl text-sm font-semibold font-body hover:shadow-gold transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {mode === 'login' ? 'Signing in...' : 'Creating account...'}
              </>
            ) : (
              mode === 'login' ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        {/* Switch mode */}
        <div className="border-t border-jewel-border px-6 py-4 text-center">
          <p className="text-xs text-jewel-muted font-body">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
              className="text-gold-500 hover:text-gold-400 font-semibold transition-colors"
            >
              {mode === 'login' ? 'Sign Up' : 'Sign In'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
