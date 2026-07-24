import { useState, useEffect, useMemo, useCallback } from 'react'
import { Users, ShoppingBag, Heart, MessageSquare, ClipboardList, Search, Filter, X, Loader2,
         ChevronDown, ChevronRight, LogOut, Trash2, BarChart3, Bot, Zap, Database, RefreshCw,
         Bell, Calendar, Save, CheckCircle2 } from 'lucide-react'
import AnalyticsDashboard from './AnalyticsDashboard.jsx'
import GenieChatPanel from './GenieChatPanel.jsx'

// ── Reusable DataTable ────────────────────────────────────────────────────
function DataTable({ columns, data, searchFields, expandRow, onDelete, deleteLabel }) {
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const filtered = useMemo(() => {
    if (!search.trim()) return data
    const q = search.toLowerCase()
    return data.filter(row =>
      searchFields.some(f => String(row[f] ?? '').toLowerCase().includes(q))
    )
  }, [data, search, searchFields])

  return (
    <div>
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-jewel-muted" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search this table..."
          className="w-full pl-9 pr-8 py-2 bg-jewel-bg border border-jewel-border rounded-lg text-sm text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-gold-600/50" />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-jewel-muted hover:text-gold-500">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <div className="text-[10px] text-jewel-muted mb-2">{filtered.length} of {data.length} records</div>
      <div className="overflow-x-auto border border-jewel-border rounded-lg">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-jewel-bg/80 border-b border-jewel-border">
              {expandRow && <th className="w-8 px-2 py-2.5" />}
              {columns.map(col => (
                <th key={col.key} className="text-left px-3 py-2.5 text-[11px] text-gold-500 font-body font-semibold uppercase tracking-wider whitespace-nowrap">{col.label}</th>
              ))}
              {onDelete && <th className="text-right px-3 py-2.5 text-[11px] text-gold-500 font-body font-semibold uppercase tracking-wider w-16"></th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={columns.length + (expandRow ? 1 : 0) + (onDelete ? 1 : 0)} className="text-center py-8 text-jewel-muted text-xs">No data found</td></tr>
            ) : filtered.map((row, i) => (
              <>
                <tr key={i} className="border-b border-jewel-border/50 hover:bg-gold-600/5 transition-colors">
                  {expandRow && (
                    <td className="px-2 py-2">
                      <button onClick={() => setExpandedId(expandedId === i ? null : i)} className="text-jewel-muted hover:text-gold-500">
                        {expandedId === i ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                    </td>
                  )}
                  {columns.map(col => (
                    <td key={col.key} className="px-3 py-2 text-xs text-jewel-text font-body whitespace-nowrap max-w-[200px] truncate">
                      {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
                    </td>
                  ))}
                  {onDelete && (
                    <td className="px-3 py-2 text-right">
                      <button onClick={async () => {
                        if (!confirm(`Delete this ${deleteLabel || 'record'}?`)) return
                        setDeletingId(i)
                        try { await onDelete(row) } finally { setDeletingId(null) }
                      }} disabled={deletingId === i}
                        className="text-jewel-muted hover:text-red-400 transition-colors disabled:opacity-50"
                        title={`Delete ${deleteLabel || 'record'}`}>
                        {deletingId === i ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </td>
                  )}
                </tr>
                {expandRow && expandedId === i && (
                  <tr key={`exp-${i}`} className="bg-jewel-bg/50">
                    <td colSpan={columns.length + (expandRow ? 1 : 0) + (onDelete ? 1 : 0)} className="px-4 py-3">{expandRow(row)}</td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const fmtPrice = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

// ── Job Status Display ────────────────────────────────────────────────────
function JobStatusBadge({ state }) {
  const colors = {
    PENDING: 'bg-yellow-900/20 text-yellow-400 border-yellow-800/30',
    RUNNING: 'bg-blue-900/20 text-blue-400 border-blue-800/30',
    TERMINATING: 'bg-amber-900/20 text-amber-400 border-amber-800/30',
    TERMINATED: 'bg-jewel-border/30 text-jewel-muted border-jewel-border',
    SUCCEEDED: 'bg-emerald-900/20 text-emerald-400 border-emerald-800/30',
    FAILED: 'bg-red-900/20 text-red-400 border-red-800/30',
    INTERNAL_ERROR: 'bg-red-900/20 text-red-400 border-red-800/30',
  }
  const isActive = state === 'PENDING' || state === 'RUNNING'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-body font-semibold border ${colors[state] || colors.TERMINATED}`}>
      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {state}
    </span>
  )
}

function JobRunTracker({ jobRun, onComplete }) {
  const [status, setStatus] = useState(null)

  useEffect(() => {
    if (!jobRun?.run_id) return
    let cancelled = false
    const poll = async () => {
      while (!cancelled) {
        try {
          const r = await fetch(`/api/admin/job-run-status/${jobRun.run_id}`)
          if (!r.ok) break
          const data = await r.json()
          setStatus(data)
          const lcs = data.life_cycle_state
          if (lcs === 'TERMINATED' || lcs === 'INTERNAL_ERROR' || lcs === 'SKIPPED') {
            onComplete?.(data)
            break
          }
        } catch { break }
        await new Promise(r => setTimeout(r, 4000))
      }
    }
    poll()
    return () => { cancelled = true }
  }, [jobRun?.run_id])

  if (!jobRun) return null
  const s = status || {}
  const resultState = s.result_state

  return (
    <div className="mt-3 bg-jewel-bg/80 border border-jewel-border rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-body text-jewel-text font-medium">{s.job_name || jobRun.job_name}</p>
          <p className="text-[9px] text-jewel-muted font-body">Run ID: {jobRun.run_id}</p>
        </div>
        <JobStatusBadge state={resultState || s.life_cycle_state || 'PENDING'} />
      </div>
      {s.start_time && (
        <div className="flex gap-4 text-[10px] text-jewel-muted font-body">
          <span>Started: {new Date(s.start_time).toLocaleTimeString('en-IN', {timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', second:'2-digit'})} IST</span>
          {s.duration_seconds != null && <span>Duration: {s.duration_seconds}s</span>}
        </div>
      )}
      {s.state_message && resultState === 'FAILED' && (
        <p className="text-[10px] text-red-400 font-body">{s.state_message.slice(0, 200)}</p>
      )}
    </div>
  )
}

// ── Price Refresh History ──────────────────────────────────────────────────
function PriceRefreshHistory() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedRun, setExpandedRun] = useState(null)

  useEffect(() => {
    fetch('/api/admin/price-refresh-history?limit=10')
      .then(r => r.json())
      .then(d => { setHistory(d.runs || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const fmtTime = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' IST'
  }

  if (loading) return <div className="text-xs text-jewel-muted font-body py-2"><Loader2 className="w-3 h-3 inline animate-spin mr-1" />Loading history...</div>
  if (!history.length) return <p className="text-xs text-jewel-muted font-body py-2">No refresh history yet.</p>

  return (
    <div className="mt-4">
      <h4 className="text-xs font-display text-jewel-text mb-2 flex items-center gap-1.5">
        <ClipboardList className="w-3.5 h-3.5 text-amber-400" /> Refresh History
      </h4>
      <div className="border border-jewel-border rounded-lg overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-jewel-bg/80 border-b border-jewel-border">
              <th className="text-left px-3 py-2 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider">Start Time</th>
              <th className="text-left px-3 py-2 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider">End Time</th>
              <th className="text-left px-3 py-2 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider">Duration</th>
              <th className="text-left px-3 py-2 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider">Status</th>
              <th className="text-left px-3 py-2 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider w-20"></th>
            </tr>
          </thead>
          <tbody>
            {history.map((run, i) => {
              const isSuccess = run.result_state === 'SUCCESS'
              const isFailed = run.result_state === 'FAILED' || run.result_state === 'INTERNAL_ERROR'
              const isActive = run.life_cycle_state === 'RUNNING' || run.life_cycle_state === 'PENDING'
              const isExpanded = expandedRun === run.run_id
              return (
                <>
                  <tr key={run.run_id} className={`border-b border-jewel-border/50 hover:bg-gold-600/5 ${isExpanded ? 'bg-gold-600/5' : ''}`}>
                    <td className="px-3 py-2 font-body text-jewel-text">{fmtTime(run.start_time)}</td>
                    <td className="px-3 py-2 font-body text-jewel-muted">{fmtTime(run.end_time)}</td>
                    <td className="px-3 py-2 font-body text-jewel-muted">{run.duration_seconds != null ? `${run.duration_seconds}s` : '—'}</td>
                    <td className="px-3 py-2">
                      <JobStatusBadge state={run.result_state || run.life_cycle_state} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      {isSuccess && run.prices && (
                        <button onClick={() => setExpandedRun(isExpanded ? null : run.run_id)}
                          className="text-[10px] text-gold-400 hover:text-gold-300 font-body font-medium">
                          {isExpanded ? 'Hide' : 'Prices'}
                        </button>
                      )}
                      {isFailed && (
                        <span className="text-[10px] text-red-400/60 font-body" title={run.state_message}>Error</span>
                      )}
                      {isActive && (
                        <Loader2 className="w-3 h-3 animate-spin text-blue-400 inline" />
                      )}
                    </td>
                  </tr>
                  {isExpanded && run.prices && (
                    <tr key={`prices-${run.run_id}`} className="bg-jewel-bg/60">
                      <td colSpan={5} className="px-4 py-3">
                        <p className="text-[9px] text-gold-500 uppercase tracking-wider font-body mb-2">Refreshed Prices</p>
                        <div className="grid grid-cols-2 gap-3">
                          {run.prices.map((p, j) => (
                            <div key={j} className="bg-jewel-card border border-jewel-border rounded-lg p-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-body font-medium text-jewel-text">{p.metal}</span>
                                {p.pct_change != null && (
                                  <span className={`text-[10px] font-body ${p.pct_change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {p.pct_change >= 0 ? '▲' : '▼'}{Math.abs(p.pct_change).toFixed(2)}%
                                  </span>
                                )}
                              </div>
                              <div className="space-y-0.5 text-[10px] font-body">
                                <div className="flex justify-between"><span className="text-jewel-muted">24K</span><span className="text-jewel-text">₹{Number(p.price_24k).toLocaleString('en-IN', {maximumFractionDigits: 2})}/g</span></div>
                                <div className="flex justify-between"><span className="text-jewel-muted">22K</span><span className="text-jewel-text">₹{Number(p.price_22k).toLocaleString('en-IN', {maximumFractionDigits: 2})}/g</span></div>
                                <div className="flex justify-between"><span className="text-jewel-muted">18K</span><span className="text-jewel-text">₹{Number(p.price_18k).toLocaleString('en-IN', {maximumFractionDigits: 2})}/g</span></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Nudge User Selector (ranked table with selection) ─────────────────────
function NudgeUserSelector({ nudgeJobRun, setNudgeJobRun, nudgeTriggering, setNudgeTriggering }) {
  const [rankedUsers, setRankedUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [expandedUser, setExpandedUser] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetch('/api/admin/nudge-user-ranking')
      .then(r => r.json())
      .then(d => { setRankedUsers(d.users || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const toggleUser = (uid) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(uid)) next.delete(uid); else next.add(uid)
      return next
    })
  }

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return rankedUsers
    const q = searchQuery.toLowerCase()
    return rankedUsers.filter(u =>
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) ||
      String(u.user_id).includes(q) || u.potential.includes(q)
    )
  }, [rankedUsers, searchQuery])

  const toggleAll = () => {
    const visibleIds = filteredUsers.map(u => u.user_id)
    const allVisible = visibleIds.every(id => selectedIds.has(id))
    if (allVisible) {
      setSelectedIds(prev => { const next = new Set(prev); visibleIds.forEach(id => next.delete(id)); return next })
    } else {
      setSelectedIds(prev => { const next = new Set(prev); visibleIds.forEach(id => next.add(id)); return next })
    }
  }

  const triggerForSelected = async () => {
    setNudgeTriggering(true)
    setNudgeJobRun(null)
    try {
      const body = selectedIds.size > 0 && selectedIds.size < rankedUsers.length
        ? { user_ids: [...selectedIds] }
        : {}
      const r = await fetch('/api/admin/trigger-nudges', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await r.json()
      if (r.ok && data.run_id) setNudgeJobRun(data)
    } catch {}
    setNudgeTriggering(false)
  }

  const potentialColors = {
    high: 'bg-emerald-900/20 text-emerald-400 border-emerald-800/30',
    medium: 'bg-amber-900/20 text-amber-400 border-amber-800/30',
    low: 'bg-jewel-border/30 text-jewel-muted border-jewel-border',
  }

  return (
    <div className="mt-6 bg-jewel-card border border-jewel-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-violet-600/20 flex items-center justify-center">
            <Bell className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-display text-jewel-text">Targeted Nudge Email Sender</h3>
            <p className="text-[10px] text-jewel-muted font-body">Select users ranked by purchase potential. LLM-powered nudges generated and emailed to selected users.</p>
          </div>
        </div>
        <button onClick={triggerForSelected}
          disabled={nudgeTriggering || (nudgeJobRun && !nudgeJobRun._done) || selectedIds.size === 0}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-body font-semibold bg-violet-600/20 text-violet-400 hover:bg-violet-600/30 border border-violet-600/30 transition-colors disabled:opacity-50">
          {nudgeTriggering ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Triggering...</> :
           <><Bell className="w-3.5 h-3.5" /> Send Nudges to {selectedIds.size || 0} User{selectedIds.size !== 1 ? 's' : ''}</>}
        </button>
      </div>

      <JobRunTracker jobRun={nudgeJobRun} onComplete={(data) => setNudgeJobRun(prev => ({ ...prev, _done: true }))} />

      {/* Search */}
      {!loading && rankedUsers.length > 0 && (
        <div className="mt-3 flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-jewel-muted" />
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, or potential..."
              className="w-full pl-9 pr-8 py-2 bg-jewel-bg border border-jewel-border rounded-lg text-xs text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-violet-600/50" />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-jewel-muted hover:text-violet-400">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="text-[10px] text-jewel-muted font-body">
            {filteredUsers.length} of {rankedUsers.length} users{selectedIds.size > 0 ? ` · ${selectedIds.size} selected` : ''}
          </span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
          <span className="ml-2 text-xs text-jewel-muted font-body">Analyzing user purchase potential...</span>
        </div>
      ) : (
        <div className="mt-3 border border-jewel-border rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-jewel-bg/80 border-b border-jewel-border">
                <th className="w-10 px-3 py-2.5">
                  <input type="checkbox" checked={filteredUsers.length > 0 && filteredUsers.every(u => selectedIds.has(u.user_id))}
                    onChange={toggleAll}
                    className="rounded border-jewel-border text-violet-500 focus:ring-violet-500 focus:ring-offset-0 bg-jewel-bg" />
                </th>
                <th className="text-left px-3 py-2.5 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider w-10">#</th>
                <th className="text-left px-3 py-2.5 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider">Name</th>
                <th className="text-left px-3 py-2.5 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider">Email</th>
                <th className="text-left px-3 py-2.5 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider w-16">Score</th>
                <th className="text-left px-3 py-2.5 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider w-20">Potential</th>
                <th className="text-left px-3 py-2.5 text-[10px] text-gold-500 font-body font-semibold uppercase tracking-wider w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <>
                  <tr key={u.user_id}
                    className={`border-b border-jewel-border/50 hover:bg-violet-600/5 transition-colors ${selectedIds.has(u.user_id) ? 'bg-violet-600/5' : ''}`}>
                    <td className="px-3 py-2">
                      <input type="checkbox" checked={selectedIds.has(u.user_id)}
                        onChange={() => toggleUser(u.user_id)}
                        className="rounded border-jewel-border text-violet-500 focus:ring-violet-500 focus:ring-offset-0 bg-jewel-bg" />
                    </td>
                    <td className="px-3 py-2 font-body text-jewel-muted font-medium">{u.rank}</td>
                    <td className="px-3 py-2 font-body text-jewel-text font-medium">{u.name}</td>
                    <td className="px-3 py-2 font-body text-jewel-muted">{u.email}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-12 h-1.5 bg-jewel-border rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{
                            width: `${u.score}%`,
                            background: u.score >= 50 ? '#10B981' : u.score >= 25 ? '#F59E0B' : '#6B7280'
                          }} />
                        </div>
                        <span className="text-[10px] font-body text-jewel-muted">{u.score}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-body font-semibold border ${potentialColors[u.potential]}`}>
                        {u.potential.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button onClick={() => setExpandedUser(expandedUser === u.user_id ? null : u.user_id)}
                        className="w-5 h-5 rounded-full bg-jewel-bg border border-jewel-border text-jewel-muted hover:text-violet-400 hover:border-violet-600/30 flex items-center justify-center text-[9px] font-bold transition-colors"
                        title="View analysis details">i</button>
                    </td>
                  </tr>
                  {expandedUser === u.user_id && (
                    <tr key={`detail-${u.user_id}`} className="bg-jewel-bg/60">
                      <td colSpan={7} className="px-6 py-4">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="bg-jewel-card border border-jewel-border rounded-lg p-3">
                            <p className="text-[9px] text-gold-500 uppercase tracking-wider font-body mb-1">Recent Orders (30d)</p>
                            <p className="text-lg font-display text-jewel-text">{u.factors.recent_orders_30d || 0}</p>
                          </div>
                          <div className="bg-jewel-card border border-jewel-border rounded-lg p-3">
                            <p className="text-[9px] text-gold-500 uppercase tracking-wider font-body mb-1">Lifetime Value</p>
                            <p className="text-lg font-display text-jewel-text">₹{(u.factors.lifetime_value || 0).toLocaleString('en-IN')}</p>
                          </div>
                          <div className="bg-jewel-card border border-jewel-border rounded-lg p-3">
                            <p className="text-[9px] text-gold-500 uppercase tracking-wider font-body mb-1">Cart Value</p>
                            <p className="text-lg font-display text-jewel-text">₹{(u.factors.cart_value || 0).toLocaleString('en-IN')}</p>
                            <p className="text-[10px] text-jewel-muted font-body">{u.factors.cart_items || 0} items</p>
                          </div>
                          <div className="bg-jewel-card border border-jewel-border rounded-lg p-3">
                            <p className="text-[9px] text-gold-500 uppercase tracking-wider font-body mb-1">Wishlist Items</p>
                            <p className="text-lg font-display text-jewel-text">{u.factors.wishlist_items || 0}</p>
                          </div>
                        </div>
                        {u.factors.upcoming_milestone && (
                          <div className="mt-3 flex items-center gap-2 text-xs">
                            <Calendar className="w-3.5 h-3.5 text-amber-400" />
                            <span className="text-amber-400 font-body font-medium">{u.factors.upcoming_milestone}</span>
                          </div>
                        )}
                        <p className="mt-3 text-xs text-jewel-text/80 font-body leading-relaxed bg-jewel-card border border-jewel-border rounded-lg px-3 py-2">
                          <span className="text-violet-400 font-medium">Analysis:</span> {u.insight}
                        </p>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Actions Tab (Admin only) ──────────────────────────────────────────────
function ActionsTab({ users, onReloadUsers }) {
  const [priceJobRun, setPriceJobRun] = useState(null)
  const [nudgeJobRun, setNudgeJobRun] = useState(null)
  const [editingUser, setEditingUser] = useState(null)
  const [milestoneForm, setMilestoneForm] = useState({})
  const [saveStatus, setSaveStatus] = useState(null)
  const [currentPrices, setCurrentPrices] = useState(null)
  const [priceTriggering, setPriceTriggering] = useState(false)
  const [nudgeTriggering, setNudgeTriggering] = useState(false)
  const [historyKey, setHistoryKey] = useState(0)

  // Fetch current prices on mount
  useEffect(() => {
    fetch('/api/admin/last-price-refresh').then(r => r.json()).then(d => setCurrentPrices(d.prices)).catch(() => {})
  }, [])

  const refreshPriceDisplay = () => {
    fetch('/api/admin/last-price-refresh').then(r => r.json()).then(d => setCurrentPrices(d.prices)).catch(() => {})
  }

  const triggerPriceRefresh = async () => {
    setPriceTriggering(true)
    setPriceJobRun(null)
    try {
      const r = await fetch('/api/admin/trigger-price-refresh', { method: 'POST' })
      const data = await r.json()
      if (r.ok && data.run_id) {
        setPriceJobRun(data)
      }
    } catch {}
    setPriceTriggering(false)
  }

  const triggerNudges = async () => {
    setNudgeTriggering(true)
    setNudgeJobRun(null)
    try {
      const r = await fetch('/api/admin/trigger-nudges', { method: 'POST' })
      const data = await r.json()
      if (r.ok && data.run_id) {
        setNudgeJobRun(data)
      }
    } catch {}
    setNudgeTriggering(false)
  }

  const saveMilestones = async () => {
    if (!editingUser) return
    setSaveStatus('loading')
    try {
      const r = await fetch(`/api/admin/users/${editingUser}/milestones`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(milestoneForm),
      })
      if (r.ok) {
        setSaveStatus('success')
        onReloadUsers()
        setTimeout(() => { setSaveStatus(null); setEditingUser(null) }, 1500)
      } else { setSaveStatus('error'); setTimeout(() => setSaveStatus(null), 3000) }
    } catch { setSaveStatus('error'); setTimeout(() => setSaveStatus(null), 3000) }
  }

  const startEdit = (user) => {
    setEditingUser(user.user_id)
    setMilestoneForm({
      date_of_birth: user.date_of_birth || '',
      anniversary_date: user.anniversary_date || '',
      milestone_label: user.milestone_label || '',
      milestone_date: user.milestone_date || '',
    })
    setSaveStatus(null)
  }

  const [actionTab, setActionTab] = useState('prices')
  const ACTION_TABS = [
    { id: 'prices', label: 'Metal Price Refresh', icon: RefreshCw, color: 'amber' },
    { id: 'nudges', label: 'Nudge Email Sender', icon: Bell, color: 'violet' },
    { id: 'milestones', label: 'Edit User Milestones', icon: Calendar, color: 'gold' },
  ]

  return (
    <div>
      {/* Action sub-tabs */}
      <div className="flex gap-1 mb-4 bg-jewel-bg/50 border border-jewel-border rounded-lg p-1">
        {ACTION_TABS.map(({ id, label, icon: Icon, color }) => (
          <button key={id} onClick={() => setActionTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-body font-medium transition-colors flex-1 justify-center ${
              actionTab === id
                ? `bg-${color}-600/20 text-${color}-400 border border-${color}-600/30`
                : 'text-jewel-muted hover:text-jewel-text'
            }`}
            style={actionTab === id ? {
              background: color === 'amber' ? 'rgba(217,119,6,0.15)' : color === 'violet' ? 'rgba(124,58,237,0.15)' : 'rgba(201,168,76,0.15)',
              color: color === 'amber' ? '#FBBF24' : color === 'violet' ? '#A78BFA' : '#C9A84C',
              borderColor: color === 'amber' ? 'rgba(217,119,6,0.3)' : color === 'violet' ? 'rgba(124,58,237,0.3)' : 'rgba(201,168,76,0.3)',
              borderWidth: '1px', borderStyle: 'solid',
            } : {}}>
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Metal Price Refresh */}
      {actionTab === 'prices' && (
        <div className="bg-jewel-card border border-jewel-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-600/20 flex items-center justify-center">
                <RefreshCw className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-display text-jewel-text">Metal Price Refresh</h3>
                <p className="text-[10px] text-jewel-muted font-body">Fetch MCX-equivalent gold/silver rates via Yahoo Finance and recompute product prices</p>
              </div>
            </div>
            <button onClick={triggerPriceRefresh}
              disabled={priceTriggering || (priceJobRun && !priceJobRun._done)}
              className="px-4 py-2 rounded-lg text-xs font-body font-semibold bg-amber-600/20 text-amber-400 hover:bg-amber-600/30 border border-amber-600/30 transition-colors disabled:opacity-50 flex items-center gap-2">
              {priceTriggering ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Triggering Job...</> :
               <><RefreshCw className="w-3.5 h-3.5" /> Trigger Price Refresh</>}
            </button>
          </div>
          {currentPrices && currentPrices.length > 0 && (
            <div className="flex items-center gap-6 flex-wrap mb-3">
              {currentPrices.map((p, i) => (
                <div key={i} className="flex items-center gap-2 text-xs font-body">
                  <span className="text-jewel-muted">{p.metal} 24K:</span>
                  <span className="text-jewel-text font-medium">₹{Number(p.price_24k).toLocaleString('en-IN', {maximumFractionDigits: 2})}/g</span>
                  {p.pct_change != null && (
                    <span className={`text-[10px] ${p.pct_change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {p.pct_change >= 0 ? '▲' : '▼'}{Math.abs(p.pct_change).toFixed(2)}%
                    </span>
                  )}
                </div>
              ))}
              {currentPrices[0]?.fetched_at && (
                <span className="text-[9px] text-jewel-muted/60 font-body">
                  Last refreshed: {new Date(currentPrices[0].fetched_at).toLocaleString('en-IN', {timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})} IST
                </span>
              )}
            </div>
          )}
          <JobRunTracker jobRun={priceJobRun} onComplete={(data) => {
            setPriceJobRun(prev => ({ ...prev, _done: true }))
            if (data.result_state === 'SUCCESS') refreshPriceDisplay()
            setHistoryKey(k => k + 1)
          }} />
          <PriceRefreshHistory key={historyKey} />
        </div>
      )}

      {/* Nudge Email Sender */}
      {actionTab === 'nudges' && (
        <NudgeUserSelector nudgeJobRun={nudgeJobRun} setNudgeJobRun={setNudgeJobRun}
          nudgeTriggering={nudgeTriggering} setNudgeTriggering={setNudgeTriggering} />
      )}

      {/* Edit User Milestones */}
      {actionTab === 'milestones' && (
        <div className="bg-jewel-card border border-jewel-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-full bg-gold-600/20 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-gold-500" />
            </div>
            <div>
              <h3 className="text-sm font-display text-jewel-text">Edit User Milestones</h3>
              <p className="text-[10px] text-jewel-muted font-body">Set DOB, anniversary, and custom milestone dates for nudge targeting</p>
            </div>
          </div>
          <div className="overflow-x-auto border border-jewel-border rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-jewel-bg/80 border-b border-jewel-border">
                  {['User ID', 'Name', 'Email', 'DOB', 'Anniversary', 'Milestone', 'Milestone Date', ''].map(h => (
                    <th key={h} className="text-left px-3 py-2.5 text-[11px] text-gold-500 font-body font-semibold uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.user_id} className="border-b border-jewel-border/50 hover:bg-gold-600/5">
                    <td className="px-3 py-2 text-xs text-jewel-text font-body">{u.user_id}</td>
                    <td className="px-3 py-2 text-xs text-jewel-text font-body">{u.first_name} {u.last_name}</td>
                    <td className="px-3 py-2 text-xs text-jewel-muted font-body">{u.email}</td>
                    {editingUser === u.user_id ? (
                      <>
                        <td className="px-2 py-1"><input type="date" value={milestoneForm.date_of_birth}
                          onChange={e => setMilestoneForm(p => ({ ...p, date_of_birth: e.target.value }))}
                          className="w-32 px-2 py-1 bg-jewel-bg border border-gold-600/30 rounded text-xs text-jewel-text" /></td>
                        <td className="px-2 py-1"><input type="date" value={milestoneForm.anniversary_date}
                          onChange={e => setMilestoneForm(p => ({ ...p, anniversary_date: e.target.value }))}
                          className="w-32 px-2 py-1 bg-jewel-bg border border-gold-600/30 rounded text-xs text-jewel-text" /></td>
                        <td className="px-2 py-1"><input type="text" value={milestoneForm.milestone_label} placeholder="e.g. Engagement"
                          onChange={e => setMilestoneForm(p => ({ ...p, milestone_label: e.target.value }))}
                          className="w-28 px-2 py-1 bg-jewel-bg border border-gold-600/30 rounded text-xs text-jewel-text" /></td>
                        <td className="px-2 py-1"><input type="date" value={milestoneForm.milestone_date}
                          onChange={e => setMilestoneForm(p => ({ ...p, milestone_date: e.target.value }))}
                          className="w-32 px-2 py-1 bg-jewel-bg border border-gold-600/30 rounded text-xs text-jewel-text" /></td>
                        <td className="px-2 py-1 flex gap-1">
                          <button onClick={saveMilestones} disabled={saveStatus === 'loading'}
                            className="text-emerald-400 hover:text-emerald-300 disabled:opacity-50">
                            {saveStatus === 'loading' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
                             saveStatus === 'success' ? <CheckCircle2 className="w-3.5 h-3.5" /> :
                             <Save className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={() => setEditingUser(null)} className="text-jewel-muted hover:text-red-400">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2 text-xs text-jewel-muted font-body">{u.date_of_birth || '—'}</td>
                        <td className="px-3 py-2 text-xs text-jewel-muted font-body">{u.anniversary_date || '—'}</td>
                        <td className="px-3 py-2 text-xs text-jewel-muted font-body">{u.milestone_label || '—'}</td>
                        <td className="px-3 py-2 text-xs text-jewel-muted font-body">{u.milestone_date || '—'}</td>
                        <td className="px-3 py-2">
                          <button onClick={() => startEdit(u)} className="text-[10px] text-gold-400 hover:text-gold-300 font-body font-medium">Edit</button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Data Management Sub-Tabs (existing 5 tables) ─────────────────────────
const DATA_SUB_TABS = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'carts', label: 'Carts', icon: ShoppingBag },
  { id: 'wishlists', label: 'Wishlists', icon: Heart },
  { id: 'chats', label: 'Chat History', icon: MessageSquare },
]

// ── Main Dashboard ────────────────────────────────────────────────────────
export default function AdminDashboard({ admin, onLogout }) {
  const isAdmin = admin.role === 'admin'
  const [activeTab, setActiveTab] = useState('analytics')
  const [dataSubTab, setDataSubTab] = useState('users')
  const [globalUserId, setGlobalUserId] = useState('')
  const [data, setData] = useState({ users: [], orders: [], carts: [], wishlists: [], chats: [] })
  const [loading, setLoading] = useState(false)
  const [embedConfig, setEmbedConfig] = useState(null)

  // Fetch embed config on mount
  useEffect(() => {
    fetch('/api/admin/embed-config').then(r => r.json()).then(setEmbedConfig).catch(() => {})
  }, [])

  // Fetch data management tables (only when that tab is active)
  const safeFetch = async (url, key) => {
    try {
      const r = await fetch(url)
      if (!r.ok) return []
      const d = await r.json()
      return d[key] || []
    } catch { return [] }
  }

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [users, orders, carts, wishlists, chats] = await Promise.all([
      safeFetch('/api/admin/users', 'users'),
      safeFetch('/api/admin/all-orders', 'orders'),
      safeFetch('/api/admin/all-carts', 'carts'),
      safeFetch('/api/admin/all-wishlists', 'wishlists'),
      safeFetch('/api/admin/all-chat-sessions', 'sessions'),
    ])
    setData({ users, orders, carts, wishlists, chats })
    setLoading(false)
  }, [])

  // Load data when switching to data management or actions tab
  useEffect(() => {
    if ((activeTab === 'data' || activeTab === 'actions') && data.users.length === 0) loadAll()
  }, [activeTab, loadAll, data.users.length])

  // Delete handlers
  const deleteUser = useCallback(async (row) => {
    await fetch(`/api/admin/users/${row.user_id}`, { method: 'DELETE' })
    setData(prev => ({ ...prev, users: prev.users.filter(u => u.user_id !== row.user_id) }))
  }, [])
  const deleteOrder = useCallback(async (row) => {
    await fetch(`/api/admin/orders/${row.order_id}`, { method: 'DELETE' })
    setData(prev => ({ ...prev, orders: prev.orders.filter(o => o.order_id !== row.order_id) }))
  }, [])
  const deleteCart = useCallback(async (row) => {
    await fetch(`/api/admin/carts/${row.user_id}`, { method: 'DELETE' })
    setData(prev => ({ ...prev, carts: prev.carts.filter(c => c.user_id !== row.user_id) }))
  }, [])
  const deleteWishlist = useCallback(async (row) => {
    await fetch(`/api/admin/wishlists/${row.user_id}`, { method: 'DELETE' })
    setData(prev => ({ ...prev, wishlists: prev.wishlists.filter(w => w.user_id !== row.user_id) }))
  }, [])
  const deleteChatSession = useCallback(async (row) => {
    await fetch(`/api/admin/chat-sessions/${row.session_id}`, { method: 'DELETE' })
    setData(prev => ({ ...prev, chats: prev.chats.filter(s => s.session_id !== row.session_id) }))
  }, [])

  const filterByUser = (arr) => {
    if (!globalUserId.trim()) return arr
    return arr.filter(r => String(r.user_id) === globalUserId.trim())
  }

  // Tab config by role
  const tabs = [
    { id: 'analytics', label: 'Analytics Dashboard', icon: BarChart3 },
    { id: 'genie', label: 'Genie AI', icon: Bot },
    ...(isAdmin ? [
      { id: 'actions', label: 'Actions', icon: Zap },
      { id: 'data', label: 'Data Management', icon: Database },
    ] : []),
  ]

  return (
    <div className="min-h-screen bg-jewel-bg">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-jewel-bg/98 backdrop-blur-md border-b border-jewel-border">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-emerald-600/20 border border-emerald-600/40 flex items-center justify-center">
                <Filter className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <span className="font-cinzel text-lg tracking-[0.15em] text-gold-500">BRICKJEWELS</span>
              <span className="text-[10px] px-2 py-0.5 bg-emerald-600/20 text-emerald-400 rounded-full font-body font-medium">INTERNAL</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-body font-medium ${
                isAdmin ? 'bg-emerald-600/20 text-emerald-400' : 'bg-blue-600/20 text-blue-400'
              }`}>{isAdmin ? 'ADMIN' : 'ANALYST'}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-jewel-text font-body font-medium">{admin.name || admin.email}</span>
              <button onClick={onLogout} className="text-jewel-muted hover:text-red-400 transition-colors" title="Sign Out">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        <div className="h-px bg-gradient-to-r from-emerald-600/30 via-gold-600/30 to-emerald-600/30" />
      </header>

      {/* Tabs */}
      <div className="bg-jewel-card/50 border-b border-jewel-border">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-body font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === id ? 'border-gold-500 text-gold-500' : 'border-transparent text-jewel-muted hover:text-jewel-text'
                }`}>
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className={activeTab === 'analytics' || activeTab === 'genie' ? '' : 'max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6'}>

        {/* Analytics Dashboard (native charts) */}
        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            dashboardUrl={embedConfig?.dashboard_embed_url ? embedConfig.workspace_host + '/sql/dashboards/' + embedConfig.dashboard_id : null}
          />
        )}

        {/* Genie AI (native chat proxy) */}
        {activeTab === 'genie' && (
          <GenieChatPanel
            genieUrl={embedConfig?.genie_space_id ? embedConfig.workspace_host + '/genie/rooms/' + embedConfig.genie_space_id : null}
          />
        )}

        {/* Actions (admin only) */}
        {activeTab === 'actions' && isAdmin && (
          <ActionsTab users={data.users} onReloadUsers={loadAll} />
        )}

        {/* Data Management (admin only) */}
        {activeTab === 'data' && isAdmin && (
          <>
            {/* Sub-tabs + global filter */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-1">
                {DATA_SUB_TABS.map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => setDataSubTab(id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-body font-medium rounded-lg transition-colors ${
                      dataSubTab === id ? 'bg-gold-600/20 text-gold-500' : 'text-jewel-muted hover:text-jewel-text'
                    }`}>
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-jewel-muted" />
                <input type="text" value={globalUserId} onChange={e => setGlobalUserId(e.target.value.replace(/\D/g, ''))}
                  placeholder="Filter by User ID" className="w-36 px-3 py-1.5 bg-jewel-bg border border-jewel-border rounded-lg text-xs text-jewel-text font-body placeholder-jewel-muted/50 focus:outline-none focus:border-gold-600/50" />
                {globalUserId && (
                  <button onClick={() => setGlobalUserId('')} className="text-jewel-muted hover:text-gold-500"><X className="w-3.5 h-3.5" /></button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
                <span className="ml-3 text-jewel-muted text-sm font-body">Loading data from Lakebase...</span>
              </div>
            ) : (
              <>
                {dataSubTab === 'users' && (
                  <DataTable
                    columns={[
                      { key: 'user_id', label: 'User ID' }, { key: 'first_name', label: 'First Name' },
                      { key: 'last_name', label: 'Last Name' }, { key: 'email', label: 'Email' },
                      { key: 'country_code', label: 'Code' }, { key: 'mobile', label: 'Mobile' },
                      { key: 'created_at', label: 'Registered' },
                    ]}
                    data={globalUserId ? data.users.filter(u => String(u.user_id) === globalUserId.trim()) : data.users}
                    searchFields={['user_id', 'first_name', 'last_name', 'email', 'mobile']}
                    onDelete={deleteUser} deleteLabel="user" />
                )}
                {dataSubTab === 'orders' && (
                  <DataTable
                    columns={[
                      { key: 'order_id', label: 'Order ID' },
                      { key: 'user_id', label: 'User ID', render: v => v || '-' },
                      { key: 'customer_name', label: 'Customer' }, { key: 'customer_email', label: 'Email' },
                      { key: 'item_count', label: 'Items' },
                      { key: 'total_amount', label: 'Total', render: v => fmtPrice(v) },
                      { key: 'status', label: 'Status', render: v => (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          v === 'confirmed' ? 'bg-green-900/20 text-green-400' : v === 'delivered' ? 'bg-blue-900/20 text-blue-400' : 'bg-yellow-900/20 text-yellow-400'
                        }`}>{v}</span>
                      )},
                      { key: 'created_at', label: 'Date' },
                    ]}
                    data={filterByUser(data.orders)}
                    searchFields={['order_id', 'customer_name', 'customer_email', 'user_id']}
                    onDelete={deleteOrder} deleteLabel="order"
                    expandRow={(row) => (
                      <div className="space-y-1.5">
                        <p className="text-[10px] text-jewel-muted uppercase tracking-wider mb-2">Order Items</p>
                        {row.items.map((item, i) => (
                          <div key={i} className="flex items-center gap-3 text-xs text-jewel-text">
                            <span className="text-jewel-muted w-4">{i+1}.</span>
                            <span className="flex-1 truncate">{item.name}</span>
                            <span className="text-jewel-muted">{item.material}</span>
                            <span className="text-jewel-muted">x{item.quantity}</span>
                            <span className="text-gold-500 font-medium">{fmtPrice(item.price_inr)}</span>
                          </div>
                        ))}
                      </div>
                    )} />
                )}
                {dataSubTab === 'carts' && (
                  <DataTable
                    columns={[
                      { key: 'user_id', label: 'User ID' }, { key: 'name', label: 'Customer' },
                      { key: 'email', label: 'Email' }, { key: 'item_count', label: 'Items' },
                      { key: 'cart_value', label: 'Cart Value', render: v => fmtPrice(v) },
                      { key: 'updated_at', label: 'Last Updated' },
                    ]}
                    data={filterByUser(data.carts)} searchFields={['user_id', 'name', 'email']}
                    onDelete={deleteCart} deleteLabel="cart"
                    expandRow={(row) => (
                      <div className="space-y-1.5">
                        <p className="text-[10px] text-jewel-muted uppercase tracking-wider mb-2">Cart Items</p>
                        {row.items.map((item, i) => (
                          <div key={i} className="flex items-center gap-3 text-xs text-jewel-text">
                            <span className="text-jewel-muted w-4">{i+1}.</span>
                            <span className="flex-1 truncate">{item.product?.name || 'Unknown'}</span>
                            <span className="text-jewel-muted">x{item.quantity}</span>
                            <span className="text-gold-500 font-medium">{fmtPrice(item.product?.price_inr || 0)}</span>
                          </div>
                        ))}
                      </div>
                    )} />
                )}
                {dataSubTab === 'wishlists' && (
                  <DataTable
                    columns={[
                      { key: 'user_id', label: 'User ID' }, { key: 'name', label: 'Customer' },
                      { key: 'email', label: 'Email' }, { key: 'item_count', label: 'Items' },
                      { key: 'updated_at', label: 'Last Updated' },
                    ]}
                    data={filterByUser(data.wishlists)} searchFields={['user_id', 'name', 'email']}
                    onDelete={deleteWishlist} deleteLabel="wishlist"
                    expandRow={(row) => (
                      <div className="space-y-1.5">
                        <p className="text-[10px] text-jewel-muted uppercase tracking-wider mb-2">Wishlist Items</p>
                        {row.items.map((item, i) => (
                          <div key={i} className="flex items-center gap-3 text-xs text-jewel-text">
                            <span className="text-jewel-muted w-4">{i+1}.</span>
                            <span className="flex-1 truncate">{item.name || 'Unknown'}</span>
                            <span className="text-jewel-muted">{item.material || ''}</span>
                            <span className="text-gold-500 font-medium">{fmtPrice(item.price_inr || 0)}</span>
                          </div>
                        ))}
                      </div>
                    )} />
                )}
                {dataSubTab === 'chats' && (
                  <DataTable
                    columns={[
                      { key: 'session_id', label: 'Session' }, { key: 'user_id', label: 'User ID' },
                      { key: 'name', label: 'Customer' },
                      { key: 'title', label: 'Topic', render: v => <span className="max-w-[180px] truncate block">{v}</span> },
                      { key: 'message_count', label: 'Messages' },
                      { key: 'created_at', label: 'Started' }, { key: 'updated_at', label: 'Last Active' },
                    ]}
                    data={filterByUser(data.chats)} searchFields={['session_id', 'user_id', 'name', 'email', 'title']}
                    onDelete={deleteChatSession} deleteLabel="chat session"
                    expandRow={(row) => (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        <p className="text-[10px] text-jewel-muted uppercase tracking-wider mb-2">Conversation ({row.message_count} messages)</p>
                        {row.messages.map((msg, i) => (
                          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                            <div className={`max-w-[80%] px-3 py-1.5 rounded-xl text-xs font-body ${
                              msg.role === 'user' ? 'bg-gold-600/20 text-jewel-text' : 'bg-jewel-card border border-jewel-border text-jewel-text'
                            }`}>{msg.content}</div>
                          </div>
                        ))}
                      </div>
                    )} />
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
