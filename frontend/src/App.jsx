
import { useEffect, useMemo, useState } from 'react'
import {
  ShieldCheck, Activity, AlertTriangle, TrendingUp,
  RefreshCw, Search, ArrowUpRight, ArrowDownRight,
  Zap, Database, Clock, ShieldAlert
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis,
  YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell
} from 'recharts'
import {
  getHealth, getTransactions, predictTransaction
} from './api'

const initialForm = {
  amount: '85000',
  hour: '2',
  merchant_category: 'electronics',
  distance_from_usual_km: '450',
  transactions_last_hour: '8',
  device_trust_score: '0.15',
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className={`icon-box ${color}`}>
          <Icon size={19} />
        </div>
      </div>
      <h2 className="mt-5 text-3xl font-bold text-white">{value}</h2>
      <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
    </div>
  )
}

function RiskBadge({ level }) {
  const styles = {
    HIGH: 'risk-high',
    MEDIUM: 'risk-medium',
    LOW: 'risk-low',
  }
  return <span className={`risk-badge ${styles[level] || ''}`}>{level}</span>
}

export default function App() {
  const [transactions, setTransactions] = useState([])
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(initialForm)
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function loadDashboard() {
    try {
      const [healthData, transactionData] = await Promise.all([
        getHealth(),
        getTransactions(),
      ])
      setHealth(healthData)
      setTransactions(transactionData)
      setError('')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to connect to the backend. Check whether FastAPI is running.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
    const timer = setInterval(loadDashboard, 10000)
    return () => clearInterval(timer)
  }, [])

  

const stats = useMemo(() => {
  const total = transactions.length
  const high = transactions.filter(t => t.risk_level === 'HIGH').length
  const medium = transactions.filter(t => t.risk_level === 'MEDIUM').length
  const low = transactions.filter(t => t.risk_level === 'LOW').length

  return { total, high, medium, low }
}, [transactions])



  const chartData = useMemo(() => {
    return [...transactions]
      .slice(0, 10)
      .reverse()
      .map((t, index) => ({
        name: `#${index + 1}`,
        risk: Number(t.risk_score.toFixed(1)),
      }))
  }, [transactions])

  const pieData = [
    { name: 'High', value: stats.high, color: '#f87171' },
    { name: 'Medium', value: stats.medium, color: '#fbbf24' },
    { name: 'Low', value: stats.low, color: '#34d399' },
  ].filter(item => item.value > 0)

  const filteredTransactions = transactions.filter(t =>
    String(t.id).includes(search) ||
    t.merchant_category.toLowerCase().includes(search.toLowerCase()) ||
    t.risk_level.toLowerCase().includes(search.toLowerCase())
  )

  async function handlePredict(e) {
    e.preventDefault()
    setSubmitting(true)
    setResult(null)

    try {
      const payload = {
        amount: Number(form.amount),
        hour: Number(form.hour),
        merchant_category: form.merchant_category,
        distance_from_usual_km: Number(form.distance_from_usual_km),
        transactions_last_hour: Number(form.transactions_last_hour),
        device_trust_score: Number(form.device_trust_score),
      }

      const prediction = await predictTransaction(payload)
      setResult(prediction)
      await loadDashboard()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Prediction failed. Check the API and input values.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#080d18]">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><ShieldCheck size={25} /></div>
          <div>
            <h1>FraudLens <span>AI</span></h1>
            <p>INTELLIGENCE PLATFORM</p>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>
        <div className="nav-item active"><Activity size={18} /> Overview</div>
        <div className="nav-item"><ShieldAlert size={18} /> Fraud Analysis</div>
        <div className="nav-item"><Database size={18} /> Transactions</div>

        <div className="sidebar-bottom">
          <div className="system-status">
            <div className="flex items-center gap-2">
              <span className={`status-dot ${health?.model_loaded ? 'online' : ''}`} />
              <span className="text-sm font-medium">ML Engine</span>
            </div>
            <p>{health?.model_loaded ? 'Model loaded' : 'Model unavailable'}</p>
          </div>
          <p className="text-xs text-slate-600 mt-5">FraudLens AI · v1.0.0</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="text-xs text-slate-500">WORKSPACE / OVERVIEW</p>
            <h2 className="text-xl font-semibold mt-1">Fraud Detection Dashboard</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="live-indicator">
              <span className="status-dot online" /> LIVE API
            </div>
            <button className="refresh-btn" onClick={loadDashboard}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>
        </header>

        <section className="dashboard-body">
          {error && (
            <div className="error-banner">
              <AlertTriangle size={18} />
              <span>{error}</span>
            </div>
          )}

          <div className="mb-6">
            <h2 className="text-2xl font-bold">Overview</h2>
            <p className="text-sm text-slate-400 mt-1">
              Monitor transaction risk and analyze suspicious activity.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard title="Transactions Analyzed" value={loading ? '...' : stats.total}
              subtitle="Saved predictions" icon={Database} color="blue" />
            <StatCard title="High Risk" value={loading ? '...' : stats.high}
              subtitle="Transactions classified HIGH" icon={AlertTriangle} color="red" />
            <StatCard title="Medium Risk" value={loading ? '...' : stats.medium}
              subtitle="Transactions classified MEDIUM" icon={Zap} color="yellow" />
            <StatCard title="Low Risk" value={loading ? '...' : stats.low}
              subtitle="Transactions classified LOW" icon={ShieldCheck} color="green" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-5">
            <div className="panel xl:col-span-2">
              <div className="panel-heading">
                <div>
                  <h3>Transaction Risk Trend</h3>
                  <p>Risk scores from the latest 10 saved predictions</p>
                </div>
                <TrendingUp className="text-cyan-400" />
              </div>
              {chartData.length ? (
                <div className="h-64 mt-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                      <YAxis stroke="#64748b" domain={[0, 100]} />
                      <Tooltip contentStyle={{
                        background: '#111827', border: '1px solid #334155',
                        borderRadius: 10, color: '#fff'
                      }} />
                      <Area type="monotone" dataKey="risk" stroke="#22d3ee"
                        fill="url(#riskGradient)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-chart">
                  <Activity size={30} />
                  <p>No prediction data yet</p>
                  <span>Analyze a transaction to populate this chart.</span>
                </div>
              )}
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Risk Distribution</h3>
                  <p>Saved prediction categories</p>
                </div>
                <ShieldCheck className="text-cyan-400" />
              </div>
              {pieData.length ? (
                <>
                  <div className="h-52 mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name"
                          innerRadius={55} outerRadius={80} paddingAngle={5}>
                          {pieData.map(item => (
                            <Cell key={item.name} fill={item.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{
                          background: '#111827', border: '1px solid #334155',
                          borderRadius: 10, color: '#fff'
                        }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-3">
                    {pieData.map(item => (
                      <div key={item.name} className="flex justify-between text-sm">
                        <span className="flex items-center gap-2 text-slate-400">
                          <span className="w-2 h-2 rounded-full"
                            style={{ background: item.color }} />
                          {item.name} Risk
                        </span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty-chart">
                  <Activity size={30} />
                  <p>No risk distribution yet</p>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-5">
            <div className="panel xl:col-span-2">
              <div className="panel-heading">
                <div>
                  <h3>Recent Transactions</h3>
                  <p>Latest saved predictions from SQLite</p>
                </div>
                <div className="search-box">
                  <Search size={15} />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Search..." />
                </div>
              </div>

              <div className="overflow-x-auto mt-5">
                <table className="transaction-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Amount</th>
                      <th>Category</th>
                      <th>Fraud Probability</th>
                      <th>Risk Score</th>
                      <th>Risk</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.slice(0, 10).map(t => (
                      <tr key={t.id}>
                        <td>#{t.id}</td>
                        <td>₹{Number(t.amount).toLocaleString('en-IN')}</td>
                        <td className="capitalize">{t.merchant_category}</td>
                        <td>{(t.fraud_probability * 100).toFixed(1)}%</td>
                        <td>{Number(t.risk_score).toFixed(1)}</td>
                        <td><RiskBadge level={t.risk_level} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filteredTransactions.length && (
                  <p className="text-center text-slate-500 text-sm py-10">
                    No matching transactions found.
                  </p>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Analyze Transaction</h3>
                  <p>Run a live ML prediction</p>
                </div>
                <Zap className="text-cyan-400" />
              </div>

              <form onSubmit={handlePredict} className="prediction-form">
                <label>Transaction Amount (₹)
                  <input type="number" min="0.01" max="10000000" step="0.01"
                    required value={form.amount}
                    onChange={e => setForm({ ...form, amount: e.target.value })} />
                </label>

                <label>Transaction Hour (0–23)
                  <input type="number" min="0" max="23" required
                    value={form.hour}
                    onChange={e => setForm({ ...form, hour: e.target.value })} />
                </label>

                <label>Merchant Category
                  <select value={form.merchant_category}
                    onChange={e => setForm({ ...form, merchant_category: e.target.value })}>
                    {['grocery', 'electronics', 'travel', 'food', 'clothing', 'online'].map(c =>
                      <option key={c} value={c}>{c}</option>
                    )}
                  </select>
                </label>

                <label>Distance From Usual (km)
                  <input type="number" min="0" max="50000" step="0.1" required
                    value={form.distance_from_usual_km}
                    onChange={e => setForm({ ...form, distance_from_usual_km: e.target.value })} />
                </label>

                <label>Transactions In Last Hour
                  <input type="number" min="0" max="10000" required
                    value={form.transactions_last_hour}
                    onChange={e => setForm({ ...form, transactions_last_hour: e.target.value })} />
                </label>

                <label>Device Trust Score (0–1)
                  <input type="number" min="0" max="1" step="0.01" required
                    value={form.device_trust_score}
                    onChange={e => setForm({ ...form, device_trust_score: e.target.value })} />
                </label>

                <button className="analyze-btn" type="submit" disabled={submitting}>
                  {submitting ? 'Analyzing...' : 'Analyze Transaction'}
                  <ArrowUpRight size={17} />
                </button>
              </form>

              {result && (
                <div className="result-card">
                  <div className="flex items-center justify-between">
                    <strong>Prediction Result</strong>
                    <RiskBadge level={result.risk_level} />
                  </div>
                  <div className="result-metric">
                    <span>Fraud Probability</span>
                    <strong>{(result.fraud_probability * 100).toFixed(2)}%</strong>
                  </div>
                  <div className="result-metric">
                    <span>Anomaly Score</span>
                    <strong>{Number(result.anomaly_score).toFixed(2)}</strong>
                  </div>
                  <div className="result-metric">
                    <span>Combined Risk Score</span>
                    <strong>{Number(result.risk_score).toFixed(2)}/100</strong>
                  </div>
                  <p className="text-xs text-slate-500 mt-3">
                    This is a model-generated risk estimate, not a confirmed fraud finding.
                  </p>
                </div>
              )}
            </div>
          </div>

          <footer className="footer">
            <span><Clock size={13} /> Refreshes every 10 seconds</span>
            <span>FraudLens AI · Machine Learning Fraud Detection</span>
          </footer>
        </section>
      </main>
    </div>
  )
}
