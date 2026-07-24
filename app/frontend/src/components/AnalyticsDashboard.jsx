import { useState, useEffect, useCallback } from 'react'
import { TrendingUp, TrendingDown, RefreshCw, Loader2, IndianRupee, ShoppingBag, Users, BarChart3,
         ArrowUpRight, ArrowDownRight, ExternalLink } from 'lucide-react'
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'

// ── Theme colors ──────────────────────────────────────────────────────────
const GOLD = '#C9A84C'
const GOLD_LIGHT = '#E8C85A'
const EMERALD = '#10B981'
const RED = '#EF4444'
const PURPLE = '#8B5CF6'
const BLUE = '#3B82F6'
const CYAN = '#06B6D4'
const AMBER = '#F59E0B'
const PINK = '#EC4899'
const GRID = 'rgba(255,255,255,0.06)'
const AXIS = 'rgba(201,168,76,0.4)'
const CATEGORY_COLORS = [GOLD, EMERALD, PURPLE, BLUE, CYAN, AMBER, PINK, RED]

const fmtINR = (n) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`
  return `₹${n}`
}
const fmtFull = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)
const fmtDate = (d) => { if (!d) return ''; const dt = new Date(d); return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }
const fmtMonth = (d) => { if (!d) return ''; const dt = new Date(d); return dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }) }

// ── Custom Tooltip ────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-jewel-bg/95 border border-gold-600/30 rounded-xl px-4 py-3 shadow-xl backdrop-blur-sm">
      <p className="text-[10px] text-gold-500 font-body font-medium mb-1.5">{typeof label === 'string' && label.includes('-') ? fmtDate(label) : label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-jewel-muted font-body">{p.name}:</span>
          <span className="text-jewel-text font-body font-medium">{formatter ? formatter(p.value) : fmtFull(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

// ── KPI Card ──────────────────────────────────────────────────────────────
function KpiCard({ title, value, format, change, icon: Icon, color }) {
  const formatted = format === 'currency' ? fmtFull(value) : format === 'number' ? value?.toLocaleString('en-IN') : value
  const isUp = change > 0
  return (
    <div className="bg-jewel-card border border-jewel-border rounded-xl p-5 hover:border-gold-600/30 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] text-jewel-muted uppercase tracking-wider font-body">{title}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}15` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
      </div>
      <p className="text-2xl text-jewel-text" style={{ fontFamily: 'Verdana, Geneva, sans-serif' }}>{formatted}</p>
      {change !== undefined && change !== null && (
        <div className={`flex items-center gap-1 mt-2 text-xs font-body ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
          {isUp ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
          {Math.abs(change)}% vs prior 30d
        </div>
      )}
    </div>
  )
}

// ── Section Header ────────────────────────────────────────────────────────
function SectionHeader({ children }) {
  return <h3 className="text-sm font-display text-gold-400 mb-3 mt-6">{children}</h3>
}

// ── Sub-pages ─────────────────────────────────────────────────────────────
const PAGES = [
  { id: 'overview', label: 'Sales Overview' },
  { id: 'categories', label: 'Category Analysis' },
  { id: 'metal', label: 'Metal Price Impact' },
  { id: 'customers', label: 'Customer Insights' },
]

export default function AnalyticsDashboard({ dashboardUrl }) {
  const [page, setPage] = useState('overview')
  const [period, setPeriod] = useState('daily')
  const [overview, setOverview] = useState(null)
  const [categories, setCategories] = useState(null)
  const [metalPrices, setMetalPrices] = useState(null)
  const [customers, setCustomers] = useState(null)
  const [loading, setLoading] = useState(false)
  const [lastRefresh, setLastRefresh] = useState(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [ov, cat, mp, cust] = await Promise.all([
        fetch(`/api/admin/analytics/overview?period=${period}`).then(r => r.json()),
        fetch('/api/admin/analytics/categories').then(r => r.json()),
        fetch('/api/admin/analytics/metal-prices').then(r => r.json()),
        fetch('/api/admin/analytics/customers').then(r => r.json()),
      ])
      setOverview(ov)
      setCategories(cat)
      setMetalPrices(mp)
      setCustomers(cust)
      setLastRefresh(new Date())
    } catch (e) { console.error('Analytics fetch failed:', e) }
    setLoading(false)
  }, [period])

  useEffect(() => { fetchData() }, [fetchData])

  // Refetch when period changes (overview only)
  const refetchOverview = useCallback(async (p) => {
    try {
      const ov = await fetch(`/api/admin/analytics/overview?period=${p}`).then(r => r.json())
      setOverview(ov)
      setLastRefresh(new Date())
    } catch {}
  }, [])

  const handlePeriodChange = (p) => { setPeriod(p); refetchOverview(p) }

  if (!overview && loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-6 h-6 animate-spin text-gold-500" />
        <span className="ml-3 text-jewel-muted text-sm font-body">Loading analytics from Lakebase...</span>
      </div>
    )
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 max-w-[1600px] mx-auto">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-1">
          {PAGES.map(p => (
            <button key={p.id} onClick={() => setPage(p.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-body font-medium transition-colors ${
                page === p.id ? 'bg-gold-600/20 text-gold-500' : 'text-jewel-muted hover:text-jewel-text'
              }`}>{p.label}</button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {lastRefresh && (
            <span className="text-[10px] text-jewel-muted font-body">
              Last refresh: {lastRefresh.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST
            </span>
          )}
          <button onClick={fetchData} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-body font-medium bg-gold-600/10 text-gold-500 hover:bg-gold-600/20 border border-gold-600/20 transition-colors disabled:opacity-50">
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            Refresh
          </button>
          {dashboardUrl && (
            <a href={dashboardUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-body font-medium text-jewel-muted hover:text-gold-500 border border-jewel-border transition-colors">
              <ExternalLink className="w-3 h-3" /> View in Databricks
            </a>
          )}
        </div>
      </div>

      {/* ═══ Sales Overview ═══ */}
      {page === 'overview' && overview && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <KpiCard title="Total Revenue" value={overview.kpis.total_revenue} format="currency" change={overview.kpis.revenue_change_pct} icon={IndianRupee} color={GOLD} />
            <KpiCard title="Total Orders" value={overview.kpis.total_orders} format="number" icon={ShoppingBag} color={EMERALD} />
            <KpiCard title="Avg Order Value" value={overview.kpis.avg_order_value} format="currency" icon={BarChart3} color={PURPLE} />
            <KpiCard title="Unique Customers" value={overview.kpis.unique_customers} format="number" icon={Users} color={BLUE} />
          </div>

          {/* Period toggle */}
          <div className="flex items-center justify-between mb-3">
            <SectionHeader>Revenue Trend</SectionHeader>
            <div className="flex gap-1 bg-jewel-bg border border-jewel-border rounded-lg p-0.5">
              {['daily', 'weekly', 'monthly'].map(p => (
                <button key={p} onClick={() => handlePeriodChange(p)}
                  className={`px-3 py-1 rounded-md text-[10px] font-body font-medium transition-colors ${
                    period === p ? 'bg-gold-600/20 text-gold-500' : 'text-jewel-muted hover:text-jewel-text'
                  }`}>{p.charAt(0).toUpperCase() + p.slice(1)}</button>
              ))}
            </div>
          </div>

          {/* Revenue trend chart */}
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4 mb-6">
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={overview.trend}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={GOLD} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: AXIS }} tickFormatter={period === 'monthly' ? fmtMonth : fmtDate} />
                <YAxis tick={{ fontSize: 10, fill: AXIS }} tickFormatter={fmtINR} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue" stroke={GOLD} fill="url(#goldGrad)" strokeWidth={2} name="Revenue" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Orders bar chart + status distribution side by side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
              <h4 className="text-xs font-display text-jewel-text mb-3">Orders per Period</h4>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={overview.trend}>
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: AXIS }} tickFormatter={period === 'monthly' ? fmtMonth : fmtDate} />
                  <YAxis tick={{ fontSize: 10, fill: AXIS }} />
                  <Tooltip content={<CustomTooltip formatter={v => v} />} />
                  <Bar dataKey="orders" fill={EMERALD} radius={[4, 4, 0, 0]} name="Orders" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
              <h4 className="text-xs font-display text-jewel-text mb-3">Order Status Distribution</h4>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={overview.status_distribution} dataKey="count" nameKey="status" cx="50%" cy="50%"
                    outerRadius={90} innerRadius={50} paddingAngle={3} label={({ status, percent }) => `${status} ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: AXIS, strokeWidth: 1 }}>
                    {overview.status_distribution.map((_, i) => (
                      <Cell key={i} fill={[EMERALD, BLUE, AMBER, RED][i % 4]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip formatter={v => v} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      {/* ═══ Category Analysis ═══ */}
      {page === 'categories' && categories && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Pie chart */}
            <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
              <h4 className="text-xs font-display text-jewel-text mb-3">Revenue by Category</h4>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={categories.categories} dataKey="revenue" nameKey="category" cx="50%" cy="50%"
                    outerRadius={110} innerRadius={60} paddingAngle={2}
                    label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}
                    labelLine={{ stroke: AXIS, strokeWidth: 1 }}>
                    {categories.categories.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Top products bar */}
            <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
              <h4 className="text-xs font-display text-jewel-text mb-3">Top Products by Revenue</h4>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={categories.top_products.slice(0, 8)} layout="vertical">
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 9, fill: AXIS }} tickFormatter={fmtINR} />
                  <YAxis type="category" dataKey="product_name" width={140} tick={{ fontSize: 9, fill: AXIS }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="revenue" fill={GOLD} radius={[0, 4, 4, 0]} name="Revenue" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category trend stacked area */}
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4 mb-6">
            <h4 className="text-xs font-display text-jewel-text mb-3">Category Revenue Trends (Monthly)</h4>
            <ResponsiveContainer width="100%" height={300}>
              {(() => {
                // Pivot the data for stacked area
                const pivoted = {}
                const cats = new Set()
                for (const d of categories.category_trend) {
                  const m = fmtMonth(d.month)
                  if (!pivoted[m]) pivoted[m] = { month: m }
                  pivoted[m][d.category] = d.revenue
                  cats.add(d.category)
                }
                const data = Object.values(pivoted)
                const catList = [...cats]
                return (
                  <AreaChart data={data}>
                    <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: AXIS }} />
                    <YAxis tick={{ fontSize: 10, fill: AXIS }} tickFormatter={fmtINR} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 10, color: AXIS }} />
                    {catList.map((cat, i) => (
                      <Area key={cat} type="monotone" dataKey={cat} stackId="1"
                        fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                        stroke={CATEGORY_COLORS[i % CATEGORY_COLORS.length]}
                        fillOpacity={0.6} />
                    ))}
                  </AreaChart>
                )
              })()}
            </ResponsiveContainer>
          </div>

          {/* Category summary table */}
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
            <h4 className="text-xs font-display text-jewel-text mb-3">Category Breakdown</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-jewel-border">
                    {['Category', 'Revenue', 'Orders', 'Units Sold', 'Avg Price'].map(h => (
                      <th key={h} className="text-left px-3 py-2.5 text-[11px] text-gold-500 font-body font-semibold uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {categories.categories.map((c, i) => (
                    <tr key={i} className="border-b border-jewel-border/50 hover:bg-gold-600/5">
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-text flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                        {c.category}
                      </td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-text font-medium">{fmtFull(c.revenue)}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-muted">{c.orders}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-muted">{c.units}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-muted">{fmtFull(c.units > 0 ? Math.round(c.revenue / c.units) : 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ═══ Metal Price Impact ═══ */}
      {page === 'metal' && metalPrices && (
        <>
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4 mb-6">
            <h4 className="text-xs font-display text-jewel-text mb-3">Gold 24K Price Trend (INR/gram)</h4>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={metalPrices.gold_prices}>
                <defs>
                  <linearGradient id="goldAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={AMBER} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={AMBER} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: AXIS }} tickFormatter={fmtDate} />
                <YAxis tick={{ fontSize: 10, fill: AXIS }} tickFormatter={v => `₹${v.toLocaleString('en-IN')}`} domain={['auto', 'auto']} />
                <Tooltip content={<CustomTooltip formatter={v => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}/g`} />} />
                <Area type="monotone" dataKey="gold_24k" stroke={AMBER} fill="url(#goldAreaGrad)" strokeWidth={2} name="Gold 24K" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Gold price vs Revenue - dual axis */}
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4 mb-6">
            <h4 className="text-xs font-display text-jewel-text mb-3">Gold Price vs Daily Revenue</h4>
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={metalPrices.gold_vs_sales.filter(d => d.revenue > 0)}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: AXIS }} tickFormatter={fmtDate} />
                <YAxis yAxisId="gold" orientation="left" tick={{ fontSize: 10, fill: AMBER }} tickFormatter={v => `₹${(v/1000).toFixed(1)}K`} />
                <YAxis yAxisId="rev" orientation="right" tick={{ fontSize: 10, fill: EMERALD }} tickFormatter={fmtINR} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line yAxisId="gold" type="monotone" dataKey="gold_24k" stroke={AMBER} strokeWidth={2} dot={false} name="Gold Price (INR/g)" />
                <Bar yAxisId="rev" dataKey="revenue" fill={EMERALD} fillOpacity={0.5} radius={[2, 2, 0, 0]} name="Revenue (INR)" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Karat comparison */}
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
            <h4 className="text-xs font-display text-jewel-text mb-3">Gold Karat Comparison</h4>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={metalPrices.gold_prices.filter((_, i) => i % 3 === 0)}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: AXIS }} tickFormatter={fmtDate} />
                <YAxis tick={{ fontSize: 10, fill: AXIS }} tickFormatter={v => `₹${(v/1000).toFixed(1)}K`} />
                <Tooltip content={<CustomTooltip formatter={v => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/g`} />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="gold_24k" stroke={AMBER} strokeWidth={2} dot={false} name="24K" />
                <Line type="monotone" dataKey="gold_22k" stroke={GOLD} strokeWidth={1.5} dot={false} name="22K" />
                <Line type="monotone" dataKey="gold_18k" stroke={PURPLE} strokeWidth={1.5} dot={false} name="18K" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* ═══ Customer Insights ═══ */}
      {page === 'customers' && customers && (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <KpiCard title="Total Users" value={customers.total_users} format="number" icon={Users} color={BLUE} />
            <KpiCard title="Users with Wishlists" value={customers.wishlists_by_category.reduce((s, w) => s + w.users, 0)} format="number" icon={TrendingUp} color={PINK} />
            <KpiCard title="Active Nudges" value={customers.nudge_effectiveness.reduce((s, n) => s + n.total, 0)} format="number" icon={ShoppingBag} color={PURPLE} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Wishlist by category */}
            <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
              <h4 className="text-xs font-display text-jewel-text mb-3">Wishlist Value by Category</h4>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={customers.wishlists_by_category}>
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                  <XAxis dataKey="category" tick={{ fontSize: 10, fill: AXIS }} />
                  <YAxis tick={{ fontSize: 10, fill: AXIS }} tickFormatter={fmtINR} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Wishlist Value">
                    {customers.wishlists_by_category.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Nudge effectiveness */}
            <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
              <h4 className="text-xs font-display text-jewel-text mb-3">Nudge Effectiveness</h4>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={customers.nudge_effectiveness}>
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                  <XAxis dataKey="type" tick={{ fontSize: 9, fill: AXIS }} />
                  <YAxis tick={{ fontSize: 10, fill: AXIS }} />
                  <Tooltip content={<CustomTooltip formatter={v => v} />} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="total" fill={BLUE} name="Total" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="redeemed" fill={EMERALD} name="Redeemed" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="dismissed" fill={RED} name="Dismissed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top customers table */}
          <div className="bg-jewel-card border border-jewel-border rounded-xl p-4">
            <h4 className="text-xs font-display text-jewel-text mb-3">Top Customers by Lifetime Value</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-jewel-border">
                    {['#', 'Customer', 'Email', 'Orders', 'Lifetime Value'].map(h => (
                      <th key={h} className="text-left px-3 py-2.5 text-[11px] text-gold-500 font-body font-semibold uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {customers.top_customers.map((c, i) => (
                    <tr key={i} className="border-b border-jewel-border/50 hover:bg-gold-600/5">
                      <td className="px-3 py-2.5 text-xs font-body text-gold-500 font-medium">{i + 1}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-text">{c.name}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-muted">{c.email}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-jewel-muted">{c.orders}</td>
                      <td className="px-3 py-2.5 text-xs font-body text-emerald-400 font-medium">{fmtFull(c.lifetime_value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
