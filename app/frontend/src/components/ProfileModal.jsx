import { useState, useEffect } from 'react'
import { X, Loader2, Save, ChevronDown, Gift, Heart, Cake, Users, Calendar, Plus, Trash2, Sparkles, Lock } from 'lucide-react'

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' }, { code: '+1', label: 'USA (+1)' },
  { code: '+44', label: 'UK (+44)' }, { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' }, { code: '+61', label: 'Australia (+61)' },
  { code: '+81', label: 'Japan (+81)' }, { code: '+49', label: 'Germany (+49)' },
  { code: '+33', label: 'France (+33)' }, { code: '+86', label: 'China (+86)' },
]

const MILESTONE_TYPES = [
  { value: 'date_of_birth', label: 'Date of Birth', icon: Cake, color: 'text-pink-400', bg: 'bg-pink-900/20 border-pink-800/30' },
  { value: 'marriage_anniversary', label: 'Marriage Anniversary', icon: Heart, color: 'text-red-400', bg: 'bg-red-900/20 border-red-800/30' },
  { value: 'spouse_birthday', label: "Spouse's Birthday", icon: Gift, color: 'text-purple-400', bg: 'bg-purple-900/20 border-purple-800/30' },
  { value: 'family_birthday', label: 'Family Birthday', icon: Users, color: 'text-blue-400', bg: 'bg-blue-900/20 border-blue-800/30' },
  { value: 'custom', label: 'Other Occasion', icon: Calendar, color: 'text-gold-500', bg: 'bg-gold-600/10 border-gold-600/20' },
]

const FAMILY_MEMBERS = [
  'Mother', 'Father', 'Sister', 'Brother', 'Daughter', 'Son',
  'Mother-in-law', 'Father-in-law', 'Grandmother', 'Grandfather', 'Other'
]

function formatDateDisplay(dateStr) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr + 'T00:00:00')
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch { return dateStr }
}

export default function ProfileModal({ user, onClose, onProfileUpdate }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [ccOpen, setCcOpen] = useState(false)

  // Milestones: { type, date, label, saved } — saved=true means loaded from DB (read-only)
  const [milestones, setMilestones] = useState([])
  const [addingMilestone, setAddingMilestone] = useState(false)

  useEffect(() => {
    fetch(`/api/auth/profile/${user.user_id}`)
      .then(r => r.json())
      .then(data => {
        setFirstName(data.first_name || '')
        setLastName(data.last_name || '')
        setEmail(data.email || '')
        setCountryCode(data.country_code || '+91')
        setMobile(data.mobile || '')
        const ms = []
        if (data.date_of_birth) ms.push({ type: 'date_of_birth', date: data.date_of_birth, label: '', saved: true })
        if (data.anniversary_date) ms.push({ type: 'marriage_anniversary', date: data.anniversary_date, label: '', saved: true })
        if (data.milestone_label && data.milestone_date) {
          const label = data.milestone_label
          if (label.startsWith("Spouse's Birthday")) ms.push({ type: 'spouse_birthday', date: data.milestone_date, label: '', saved: true })
          else if (label.startsWith('Family:')) ms.push({ type: 'family_birthday', date: data.milestone_date, label: label.replace('Family:', '').trim(), saved: true })
          else ms.push({ type: 'custom', date: data.milestone_date, label, saved: true })
        }
        setMilestones(ms)
      })
      .catch(() => setError('Failed to load profile'))
      .finally(() => setFetching(false))
  }, [user.user_id])

  const addMilestone = (type) => {
    setMilestones(prev => [...prev, { type, date: '', label: '', saved: false }])
    setAddingMilestone(false)
  }

  const updateMilestone = (idx, field, value) => {
    setMilestones(prev => prev.map((m, i) => i === idx && !m.saved ? { ...m, [field]: value } : m))
  }

  const removeMilestone = (idx) => {
    // Only allow removing unsaved milestones
    if (milestones[idx]?.saved) return
    setMilestones(prev => prev.filter((_, i) => i !== idx))
  }

  const flattenMilestones = () => {
    let dob = null, anniversary = null, mlLabel = null, mlDate = null
    for (const m of milestones) {
      if (!m.date) continue
      if (m.type === 'date_of_birth') dob = m.date
      else if (m.type === 'marriage_anniversary') anniversary = m.date
      else if (m.type === 'spouse_birthday') { mlLabel = "Spouse's Birthday"; mlDate = m.date }
      else if (m.type === 'family_birthday') { mlLabel = `Family:${m.label || 'Family Member'}`; mlDate = m.date }
      else if (m.type === 'custom') { mlLabel = m.label || 'Special Occasion'; mlDate = m.date }
    }
    return { date_of_birth: dob, anniversary_date: anniversary, milestone_label: mlLabel, milestone_date: mlDate }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError('Name and email are required'); return
    }
    if (password && password.length < 6) {
      setError('Password must be at least 6 characters'); return
    }
    // Validate new milestones have dates
    for (const m of milestones) {
      if (!m.saved && !m.date) {
        setError('Please select a date for all milestones or remove empty ones'); return
      }
    }
    setLoading(true)
    try {
      const flat = flattenMilestones()
      const resp = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.user_id, first_name: firstName.trim(), last_name: lastName.trim(),
          email: email.trim().toLowerCase(), country_code: countryCode, mobile: mobile.trim(),
          ...flat,
          ...(password ? { password } : {}),
        }),
      })
      const data = await resp.json()
      if (!resp.ok) throw new Error(data.detail || 'Update failed')
      setSuccess('Profile updated successfully!')
      setPassword('')
      // Mark all milestones as saved now
      setMilestones(prev => prev.filter(m => m.date).map(m => ({ ...m, saved: true })))
      onProfileUpdate?.(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputClass = "w-full bg-jewel-bg border border-jewel-border rounded-xl px-4 py-3 text-sm text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-gold-600/50 transition-colors"

  const addedTypes = new Set(milestones.map(m => m.type))
  const availableTypes = MILESTONE_TYPES.filter(t => !addedTypes.has(t.value) || t.value === 'family_birthday' || t.value === 'custom')
  const hasSavedMilestones = milestones.some(m => m.saved)

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-jewel-bg/80 backdrop-blur-sm" />
      <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-jewel-card border border-jewel-border rounded-2xl shadow-gold-lg animate-fade-in scrollbar-thin" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 pt-6 pb-3">
          <h2 className="font-display text-lg text-jewel-text">Edit Profile</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full border border-jewel-border text-jewel-muted hover:text-gold-500 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && <div className="mx-6 mb-2 p-3 bg-red-900/20 border border-red-800/40 rounded-lg text-red-400 text-xs">{error}</div>}
        {success && <div className="mx-6 mb-2 p-3 bg-green-900/20 border border-green-800/40 rounded-lg text-green-400 text-xs">{success}</div>}

        {fetching ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gold-500" /></div>
        ) : (
          <form onSubmit={handleSave} className="px-6 pb-6 space-y-3">
            {/* Personal Info */}
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} className={inputClass} />
              <input type="text" placeholder="Last Name" value={lastName} onChange={e => setLastName(e.target.value)} className={inputClass} />
            </div>
            <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className={inputClass} />
            <div className="flex gap-2">
              <div className="relative">
                <button type="button" onClick={() => setCcOpen(!ccOpen)} className="flex items-center gap-1 bg-jewel-bg border border-jewel-border rounded-xl px-3 py-3 text-sm text-jewel-text font-body min-w-[90px]">
                  {countryCode} <ChevronDown className="w-3 h-3 text-jewel-muted" />
                </button>
                {ccOpen && (
                  <div className="absolute top-full left-0 mt-1 w-48 max-h-40 overflow-y-auto bg-jewel-card border border-jewel-border rounded-xl shadow-gold-lg z-10 py-1">
                    {COUNTRY_CODES.map(cc => (
                      <button key={cc.code} type="button" onClick={() => { setCountryCode(cc.code); setCcOpen(false) }}
                        className={`w-full text-left px-4 py-2 text-sm font-body hover:bg-gold-600/10 ${countryCode === cc.code ? 'text-gold-500' : 'text-jewel-text'}`}>
                        {cc.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <input type="tel" placeholder="Mobile" value={mobile} onChange={e => setMobile(e.target.value.replace(/\D/g, ''))} className={inputClass + ' flex-1'} maxLength={12} />
            </div>
            <div>
              <input type="password" placeholder="New Password (leave blank to keep current)" value={password} onChange={e => setPassword(e.target.value)} className={inputClass} autoComplete="new-password" />
              <p className="text-[10px] text-jewel-muted mt-1 ml-1">Only fill if you want to change your password</p>
            </div>

            {/* ── Special Dates & Milestones ── */}
            <div className="pt-3 border-t border-jewel-border/40">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-gold-500" />
                <h3 className="text-sm font-display text-gold-400">Special Dates & Milestones</h3>
              </div>

              {milestones.length === 0 && (
                <div className="bg-gold-600/5 border border-gold-600/20 rounded-xl p-4 text-center mb-3">
                  <Gift className="w-6 h-6 text-gold-500 mx-auto mb-2" />
                  <p className="text-xs text-jewel-text font-body mb-1">Unlock Personalized Offers!</p>
                  <p className="text-[10px] text-jewel-muted font-body">Add your special dates to receive exclusive discounts on birthdays, anniversaries, and more.</p>
                </div>
              )}

              {/* Milestone Cards */}
              <div className="space-y-2.5">
                {milestones.map((m, idx) => {
                  const typeDef = MILESTONE_TYPES.find(t => t.value === m.type) || MILESTONE_TYPES[4]
                  const Icon = typeDef.icon
                  const isSaved = m.saved

                  return (
                    <div key={idx} className={`border rounded-xl p-3 ${typeDef.bg} transition-all ${isSaved ? 'opacity-90' : ''}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className={`w-4 h-4 ${typeDef.color}`} />
                        <span className={`text-xs font-semibold font-body ${typeDef.color}`}>{typeDef.label}</span>
                        {isSaved ? (
                          <Lock className="w-3 h-3 text-jewel-muted/40 ml-auto" />
                        ) : (
                          <button type="button" onClick={() => removeMilestone(idx)}
                            className="ml-auto text-jewel-muted/50 hover:text-red-400 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Family member dropdown */}
                      {m.type === 'family_birthday' && (
                        isSaved ? (
                          <div className="bg-jewel-bg/40 border border-jewel-border/30 rounded-lg px-3 py-2 text-xs text-jewel-text/70 font-body mb-2">
                            {m.label || 'Family Member'}
                          </div>
                        ) : (
                          <select value={m.label} onChange={e => updateMilestone(idx, 'label', e.target.value)}
                            className="w-full bg-jewel-bg border border-jewel-border rounded-lg px-3 py-2 text-xs text-jewel-text font-body mb-2 focus:outline-none focus:border-gold-600/50 appearance-none">
                            <option value="">Select family member...</option>
                            {FAMILY_MEMBERS.map(fm => <option key={fm} value={fm}>{fm}</option>)}
                          </select>
                        )
                      )}

                      {/* Custom label */}
                      {m.type === 'custom' && (
                        isSaved ? (
                          <div className="bg-jewel-bg/40 border border-jewel-border/30 rounded-lg px-3 py-2 text-xs text-jewel-text/70 font-body mb-2">
                            {m.label || 'Special Occasion'}
                          </div>
                        ) : (
                          <input type="text" placeholder="e.g. Engagement, Graduation..."
                            value={m.label} onChange={e => updateMilestone(idx, 'label', e.target.value)}
                            className="w-full bg-jewel-bg border border-jewel-border rounded-lg px-3 py-2 text-xs text-jewel-text font-body mb-2 focus:outline-none focus:border-gold-600/50 placeholder-jewel-muted/40"
                            maxLength={50} />
                        )
                      )}

                      {/* Date — saved shows formatted read-only, new shows calendar picker */}
                      {isSaved ? (
                        <div className="flex items-center gap-2 bg-jewel-bg/40 border border-jewel-border/30 rounded-lg px-3 py-2">
                          <Calendar className="w-3.5 h-3.5 text-jewel-muted/50" />
                          <span className="text-xs text-jewel-text/70 font-body">{formatDateDisplay(m.date)}</span>
                        </div>
                      ) : (
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-jewel-muted/50 pointer-events-none" />
                          <input type="date" value={m.date} onChange={e => updateMilestone(idx, 'date', e.target.value)}
                            className="w-full bg-jewel-bg border border-jewel-border rounded-lg pl-9 pr-3 py-2 text-xs text-jewel-text font-body focus:outline-none focus:border-gold-600/50 cursor-pointer"
                            onClick={e => e.target.showPicker?.()} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Admin edit notice for saved milestones */}
              {hasSavedMilestones && (
                <div className="flex items-center gap-1.5 mt-2 px-1">
                  <Lock className="w-3 h-3 text-jewel-muted/40" />
                  <p className="text-[9px] text-jewel-muted/60 font-body">
                    Saved dates are locked. Contact the admin team to make changes.
                  </p>
                </div>
              )}

              {/* Add Milestone Button */}
              {!addingMilestone ? (
                <button type="button" onClick={() => setAddingMilestone(true)}
                  className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-2.5 border border-dashed border-jewel-border/50 rounded-xl text-xs text-jewel-muted hover:text-gold-500 hover:border-gold-600/40 transition-colors font-body">
                  <Plus className="w-3.5 h-3.5" /> Add a Special Date
                </button>
              ) : (
                <div className="mt-2.5 bg-jewel-bg/60 border border-jewel-border rounded-xl p-3">
                  <p className="text-[10px] text-jewel-muted font-body mb-2 uppercase tracking-wider">Choose milestone type</p>
                  <div className="space-y-1.5">
                    {availableTypes.map(t => {
                      const Icon = t.icon
                      return (
                        <button key={t.value + Math.random()} type="button"
                          onClick={() => addMilestone(t.value)}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left hover:bg-gold-600/10 transition-colors group">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${t.bg}`}>
                            <Icon className={`w-3.5 h-3.5 ${t.color}`} />
                          </div>
                          <span className="text-xs text-jewel-text font-body group-hover:text-gold-400 transition-colors">{t.label}</span>
                        </button>
                      )
                    })}
                  </div>
                  <button type="button" onClick={() => setAddingMilestone(false)}
                    className="mt-2 w-full text-center text-[10px] text-jewel-muted hover:text-jewel-text transition-colors py-1">
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <button type="submit" disabled={loading} className="w-full py-3 gold-gradient text-jewel-bg rounded-xl text-sm font-semibold font-body hover:shadow-gold transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}

        <div className="border-t border-jewel-border px-6 py-3">
          <p className="text-[10px] text-jewel-muted text-center">User ID: {user.user_id}</p>
        </div>
      </div>
    </div>
  )
}
