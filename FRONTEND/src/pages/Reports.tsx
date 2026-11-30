import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  FunnelChart,
  Funnel,
  LabelList,
  PieChart,
  Cell,
} from 'recharts'
import { useState, useEffect } from 'react'
import api from '../utils/api'

const initialMonthlyRevenue = [
  { month: 'Jan', revenue: 42000, deals: 18 },
  { month: 'Feb', revenue: 51000, deals: 22 },
  { month: 'Mar', revenue: 47000, deals: 19 },
  { month: 'Apr', revenue: 63000, deals: 28 },
  { month: 'May', revenue: 58000, deals: 24 },
  { month: 'Jun', revenue: 72000, deals: 31 },
  { month: 'Jul', revenue: 68000, deals: 27 },
  { month: 'Aug', revenue: 84000, deals: 34 },
]

const initialFunnelData = [
  { name: 'Leads', value: 2847, fill: '#4F46E5' },
  { name: 'Qualified', value: 1204, fill: '#7C3AED' },
  { name: 'Proposals', value: 487, fill: '#06B6D4' },
  { name: 'Negotiations', value: 196, fill: '#F59E0B' },
  { name: 'Won', value: 184, fill: '#22C55E' },
]

const initialSalespeople = [
  { name: 'John Davidson', deals: 42, revenue: 384000, growth: '+18%', avatar: 'JD', color: '#4F46E5' },
  { name: 'Robert Kim', deals: 38, revenue: 312000, growth: '+12%', avatar: 'RK', color: '#7C3AED' },
  { name: 'Amy Martinez', deals: 31, revenue: 248000, growth: '+24%', avatar: 'AM', color: '#06B6D4' },
  { name: 'Lisa Chen', deals: 27, revenue: 198000, growth: '+8%', avatar: 'LC', color: '#22C55E' },
  { name: 'Tom Bradley', deals: 19, revenue: 142000, growth: '-3%', avatar: 'TB', color: '#F59E0B' },
]

const initialRetentionData = [
  { month: 'Jan', rate: 88 },
  { month: 'Feb', rate: 91 },
  { month: 'Mar', rate: 87 },
  { month: 'Apr', rate: 93 },
  { month: 'May', rate: 89 },
  { month: 'Jun', rate: 95 },
  { month: 'Jul', rate: 92 },
  { month: 'Aug', rate: 96 },
]

const sourceRevenue = [
  { source: 'LinkedIn', value: 480000, color: '#4F46E5' },
  { source: 'Referral', value: 380000, color: '#7C3AED' },
  { source: 'Website', value: 280000, color: '#06B6D4' },
  { source: 'Cold Email', value: 160000, color: '#F59E0B' },
  { source: 'Events', value: 120000, color: '#22C55E' },
]

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--text-primary)', border: '1px solid #1E293B', borderRadius: 8, padding: '8px 12px' }}>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 11, marginBottom: 4 }}>{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 600, fontFamily: 'Manrope, sans-serif' }}>
            {typeof p.value === 'number' && p.name === 'revenue' ? `₹${(p.value / 1000).toFixed(0)}k` : p.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div
      className="card-hover"
      style={{
        background: 'var(--bg-card)',
        borderRadius: 14,
        border: '1px solid var(--border-color)',
        padding: '18px 20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        borderLeft: `4px solid ${color}`,
      }}
    >
      <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.5px' }}>
        {value}
      </div>
      <div style={{ fontSize: 12, color, marginTop: 4, fontWeight: 600 }}>{sub}</div>
    </div>
  )
}

export default function Reports() {
  const [monthlyRevenue, setMonthlyRevenue] = useState(initialMonthlyRevenue);
  const [funnelData, setFunnelData] = useState(initialFunnelData);
  const [salespeople, setSalespeople] = useState(initialSalespeople);
  const [retentionData, setRetentionData] = useState(initialRetentionData);
  const [totalRevenue, setTotalRevenue] = useState('₹1.24M');
  const [totalWon, setTotalWon] = useState('184');
  
  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await api.get('/crm/reports');
      if (res.data.success) {
        setMonthlyRevenue(res.data.data.monthlyRevenue || initialMonthlyRevenue);
        setFunnelData(res.data.data.funnelData || initialFunnelData);
        setSalespeople(res.data.data.salespeople || initialSalespeople);
        setRetentionData(res.data.data.retentionData || initialRetentionData);

        const sumRevenue = (res.data.data.monthlyRevenue || []).reduce((acc: number, item: any) => acc + item.revenue, 0);
        if (sumRevenue > 0) setTotalRevenue(`₹${(sumRevenue / 1000).toFixed(0)}k`);
        
        const wonVal = (res.data.data.funnelData || []).find((f: any) => f.name === 'Won')?.value;
        if (wonVal !== undefined) setTotalWon(wonVal.toString());
      }
    } catch (err) {
      console.error('Failed to fetch reports', err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Export bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 500 }}>Period: Jan 2026 — Aug 2026</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['Export PDF', 'Export Excel', 'Share'].map((action) => (
            <button
              key={action}
              onClick={() => {
                if (action.startsWith('Export')) {
                  alert(`Downloading ${action.split(' ')[1]} file...`);
                } else {
                  alert('Sharing report...');
                }
              }}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: '1px solid var(--border-color)',
                background: 'var(--bg-card)',
                color: 'var(--text-secondary)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'Inter, sans-serif',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = '#4F46E5'; (e.currentTarget as HTMLElement).style.color = '#4F46E5' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)' }}
            >
              {action}
            </button>
          ))}
        </div>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
        <StatCard label="Total Revenue" value={totalRevenue} sub="↑ 18.7% vs last period" color="#4F46E5" />
        <StatCard label="Total Deals Won" value={totalWon} sub="↑ 8.2% vs last period" color="#22C55E" />
        <StatCard label="Avg Deal Size" value="₹6,739" sub="↑ 12.1% vs last period" color="#06B6D4" />
        <StatCard label="Conversion Rate" value="24.8%" sub="↑ 3.1% vs last period" color="#F59E0B" />
        <StatCard label="Avg Sales Cycle" value="28 days" sub="↓ 4 days vs last period" color="#7C3AED" />
        <StatCard label="Customer Retention" value="96%" sub="↑ 2.1% vs last period" color="#EF4444" />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Revenue trend */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 16,
            border: '1px solid var(--border-color)',
            padding: 20,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Monthly Revenue & Deals</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 20 }}>Year to date performance</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyRevenue} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="revenue" fill="url(#revGrad)" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Lead sources */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 16,
            border: '1px solid var(--border-color)',
            padding: 20,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Revenue by Source</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 16 }}>YTD breakdown</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sourceRevenue.map((s) => {
              const pct = (s.value / 480000) * 100
              return (
                <div key={s.source}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.source}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>
                      ₹{(s.value / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <div style={{ height: 6, background: 'var(--hover-bg)', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        background: s.color,
                        borderRadius: 3,
                        transition: 'width 0.6s ease',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Retention */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 16,
            border: '1px solid var(--border-color)',
            padding: 20,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Customer Retention Rate</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 20 }}>Monthly trend</div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={retentionData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="retGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
              <YAxis domain={[80, 100]} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip contentStyle={{ background: 'var(--text-primary)', border: '1px solid #1E293B', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="rate" stroke="#22C55E" strokeWidth={2.5} fill="url(#retGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Conversion funnel */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 16,
            border: '1px solid var(--border-color)',
            padding: 20,
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Conversion Funnel</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 16 }}>Lead to close pipeline</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {funnelData.map((stage, i) => {
              const width = 100 - i * 14
              const convRate = i > 0 && funnelData[i - 1].value > 0 ? ((stage.value / funnelData[i - 1].value) * 100).toFixed(0) : null
              return (
                <div key={stage.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{stage.name}</span>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      {convRate && (
                        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{convRate}% conv.</span>
                      )}
                      <span style={{ fontSize: 12, fontWeight: 700, color: stage.fill, fontFamily: 'Manrope, sans-serif' }}>
                        {stage.value.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div style={{ height: 28, background: 'var(--bg-main)', borderRadius: 6, overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
                    <div
                      style={{
                        width: `${width}%`,
                        height: '100%',
                        background: stage.fill + 'CC',
                        borderRadius: 6,
                        transition: 'width 0.5s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Top Salespeople */}
      <div
        style={{
          background: 'var(--bg-card)',
          borderRadius: 16,
          border: '1px solid var(--border-color)',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
          Top Salespeople
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--bg-main)' }}>
              {['Rank', 'Salesperson', 'Deals Closed', 'Revenue', 'Growth', 'Performance'].map((h) => (
                <th
                  key={h}
                  style={{
                    padding: '10px 20px',
                    textAlign: 'left',
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--text-tertiary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {salespeople.map((sp, i) => (
              <tr
                key={i}
                style={{
                  borderBottom: i < salespeople.length - 1 ? '1px solid var(--border-color)' : 'none',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-main)' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              >
                <td style={{ padding: '14px 20px' }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: i === 0 ? '#FFF7ED' : i === 1 ? 'var(--bg-main)' : 'var(--bg-main)',
                      color: i === 0 ? '#F59E0B' : 'var(--text-tertiary)',
                      fontWeight: 700,
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  >
                    {i + 1}
                  </div>
                </td>
                <td style={{ padding: '14px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        background: `linear-gradient(135deg, ${sp.color}, ${sp.color}99)`,
                        color: 'var(--bg-card)',
                        fontSize: 11,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {sp.avatar}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)' }}>{sp.name}</span>
                  </div>
                </td>
                <td style={{ padding: '14px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>
                  {sp.deals}
                </td>
                <td style={{ padding: '14px 20px', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>
                  ₹{(sp.revenue / 1000).toFixed(0)}k
                </td>
                <td style={{ padding: '14px 20px' }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: sp.growth.startsWith('+') ? 'var(--hover-bg)' : '#FEF2F2',
                      color: sp.growth.startsWith('+') ? '#22C55E' : '#EF4444',
                      fontFamily: 'Manrope, sans-serif',
                    }}
                  >
                    {sp.growth}
                  </span>
                </td>
                <td style={{ padding: '14px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, height: 6, background: 'var(--hover-bg)', borderRadius: 3, overflow: 'hidden', maxWidth: 100 }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${(sp.revenue / 384000) * 100}%`,
                          background: sp.color,
                          borderRadius: 3,
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontFamily: 'Manrope, sans-serif' }}>
                      {Math.round((sp.revenue / 384000) * 100)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
