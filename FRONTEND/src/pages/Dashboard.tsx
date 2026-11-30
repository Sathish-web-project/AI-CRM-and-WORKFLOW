import { useState, useEffect } from 'react'
import api from '../utils/api'
import type { Page } from '../App'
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
  PieChart,
  Pie,
  Cell,
} from 'recharts'

const defaultActivities = [
  { text: 'New lead Sarah Chen added via LinkedIn', time: '2 min ago', dot: '#4F46E5', icon: '👤' },
  { text: 'Deal with TechCorp moved to Negotiation', time: '14 min ago', dot: '#F59E0B', icon: '💼' },
  { text: 'Meeting with Acme Corp scheduled for 3pm', time: '1 hr ago', dot: '#06B6D4', icon: '📅' },
  { text: 'AI generated proposal for DataSync Ltd', time: '2 hr ago', dot: '#7C3AED', icon: '🤖' },
  { text: 'Invoice ₹12,500 paid by CloudWave Inc', time: '3 hr ago', dot: '#22C55E', icon: '💰' },
  { text: 'Task "Follow up with Nexus" overdue', time: '5 hr ago', dot: '#EF4444', icon: '⚠️' },
]

function Card({ children, style = {} }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        borderRadius: 16,
        border: '1px solid var(--border-color)',
        padding: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--text-primary)', border: '1px solid #1E293B', borderRadius: 8, padding: '8px 12px' }}>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 11, marginBottom: 4 }}>{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 600, fontFamily: 'Manrope, sans-serif' }}>
            {typeof p.value === 'number' && p.value > 1000 ? `₹${(p.value / 1000).toFixed(0)}k` : p.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

const fallbackDashboardData = {
  kpis: [
    { label: 'Total Leads', value: '0', change: '+0%', positive: true, icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z', gradient: 'linear-gradient(135deg, #4F46E5, #7C3AED)', bg: 'var(--hover-bg)' },
    { label: 'Deals Won', value: '0', change: '+0%', positive: true, icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', gradient: 'linear-gradient(135deg, #22C55E, #16A34A)', bg: 'var(--hover-bg)' },
    { label: 'Revenue', value: '₹0.0k', change: '+0%', positive: true, icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', gradient: 'linear-gradient(135deg, #F59E0B, #D97706)', bg: 'var(--hover-bg)' },
    { label: 'Meetings Today', value: '0', change: '0 today', positive: true, icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', gradient: 'linear-gradient(135deg, #06B6D4, #0284C7)', bg: 'var(--hover-bg)' },
    { label: 'Conversion Rate', value: '0%', change: '+0%', positive: true, icon: 'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6', gradient: 'linear-gradient(135deg, #EF4444, #DC2626)', bg: 'var(--hover-bg)' },
  ],
  pieData: [{ name: 'None', value: 100, color: '#4F46E5' }],
  pipelineStages: [
    { name: 'New Lead', count: 0, value: 0, color: 'var(--text-secondary)' },
    { name: 'Qualified', count: 0, value: 0, color: '#4F46E5' },
    { name: 'Proposal', count: 0, value: 0, color: '#7C3AED' },
    { name: 'Negotiation', count: 0, value: 0, color: '#06B6D4' },
    { name: 'Won', count: 0, value: 0, color: '#22C55E' },
  ],
  revenueData: [
    { month: 'Jan', revenue: 42000, target: 45000 },
    { month: 'Feb', revenue: 51000, target: 48000 },
    { month: 'Mar', revenue: 47000, target: 50000 },
    { month: 'Apr', revenue: 63000, target: 55000 },
    { month: 'May', revenue: 58000, target: 58000 },
    { month: 'Jun', revenue: 72000, target: 62000 },
    { month: 'Jul', revenue: 68000, target: 65000 },
    { month: 'Aug', revenue: 84000, target: 70000 },
  ],
  barData: [
    { name: 'Mon', leads: 0 },
    { name: 'Tue', leads: 0 },
    { name: 'Wed', leads: 0 },
    { name: 'Thu', leads: 0 },
    { name: 'Fri', leads: 0 },
    { name: 'Sat', leads: 0 },
    { name: 'Sun', leads: 0 },
  ],
  meetings: [],
  tasks: [],
};

export default function Dashboard({ onNavigate }: { onNavigate?: (page: Page) => void }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/crm/dashboard').then(res => {
      setData(res.data.data || fallbackDashboardData);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setData(fallbackDashboardData);
      setLoading(false);
    });
  }, []);

  const [taskDone, setTaskDone] = useState<boolean[]>([]);

  useEffect(() => {
    if (data?.tasks) {
      setTaskDone(data.tasks.map((t: any) => t.done));
    }
  }, [data]);

  if (loading || !data) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Dashboard Data...</div>
  }

  const { kpis, pieData, pipelineStages, revenueData, barData, meetings, tasks } = data;
  const activities = defaultActivities;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* KPI Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
        }}
      >
        {kpis.map((kpi: any, i: number) => (
          <div
            key={i}
            className="card-hover"
            style={{
              background: 'var(--bg-card)',
              borderRadius: 16,
              border: '1px solid var(--border-color)',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 500, marginBottom: 4 }}>{kpi.label}</div>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    fontFamily: 'Manrope, sans-serif',
                    letterSpacing: '-0.5px',
                  }}
                >
                  {kpi.value}
                </div>
              </div>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: kpi.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={`url(#kpi-grad-${i})`}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <defs>
                    <linearGradient id={`kpi-grad-${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={kpi.gradient?.split(', ')[1]?.slice(0, 7) || '#4F46E5'} />
                      <stop offset="100%" stopColor={kpi.gradient?.split(', ')[2]?.slice(0, 7) || '#7C3AED'} />
                    </linearGradient>
                  </defs>
                  <path d={kpi.icon} />
                </svg>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  background: kpi.positive ? 'var(--hover-bg)' : '#FEF2F2',
                  color: kpi.positive ? '#22C55E' : '#EF4444',
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '2px 7px',
                  borderRadius: 6,
                  fontFamily: 'Manrope, sans-serif',
                }}
              >
                {kpi.change}
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>vs last month</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {/* Revenue Chart */}
        <Card style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Revenue Overview</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 2 }}>Monthly performance vs target</div>
            </div>
            <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: '#4F46E5' }} />
                <span style={{ color: 'var(--text-secondary)' }}>Revenue</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--border-color)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>Target</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={revenueData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorTarget" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--border-color)" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="var(--border-color)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="target" stroke="var(--text-tertiary)" strokeWidth={1.5} fill="url(#colorTarget)" strokeDasharray="4 2" />
              <Area type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={2.5} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Lead Sources Pie */}
        <Card>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Lead Sources</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 16 }}>This month</div>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                {pieData.map((entry: any, index: number) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => [`${value}%`, '']} contentStyle={{ background: 'var(--text-primary)', border: '1px solid #1E293B', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {pieData.map((item: any, i: number) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: item.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.name}</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>{item.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Third row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        {/* Weekly Leads Bar */}
        <Card>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>New Leads This Week</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 16 }}>Daily breakdown</div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={barData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="leads" fill="url(#barGrad)" radius={[4, 4, 0, 0]}>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F46E5" />
                    <stop offset="100%" stopColor="#7C3AED" />
                  </linearGradient>
                </defs>
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Upcoming meetings */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Today's Meetings</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>4 scheduled</div>
            </div>
            <button
              onClick={() => onNavigate?.('meetings')}
              style={{
                fontSize: 12,
                color: '#4F46E5',
                background: 'var(--hover-bg)',
                border: 'none',
                padding: '4px 10px',
                borderRadius: 7,
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              View all
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {meetings.map((m: any, i: number) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  background: 'var(--bg-main)',
                  borderRadius: 10,
                  border: '1px solid var(--border-color)',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: m.color + '18',
                    color: m.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {m.avatar}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.title}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 1 }}>{m.time} · {m.duration}</div>
                </div>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: m.color, flexShrink: 0 }} />
              </div>
            ))}
          </div>
        </Card>

        {/* Today's tasks */}
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Today's Tasks</div>
              <div style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                {taskDone.filter(Boolean).length}/{tasks.length} completed
              </div>
            </div>
            <div
              style={{
                fontSize: 12,
                color: '#4F46E5',
                background: 'var(--hover-bg)',
                padding: '4px 10px',
                borderRadius: 7,
                fontWeight: 600,
                fontFamily: 'Manrope, sans-serif',
              }}
            >
              {tasks.length > 0 ? Math.round((taskDone.filter(Boolean).length / tasks.length) * 100) : 0}%
            </div>
          </div>
          {/* Progress */}
          <div style={{ height: 4, background: 'var(--border-color)', borderRadius: 2, marginBottom: 14, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, #4F46E5, #06B6D4)',
                borderRadius: 2,
                width: `${tasks.length > 0 ? (taskDone.filter(Boolean).length / tasks.length) * 100 : 0}%`,
                transition: 'width 0.4s ease',
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tasks.map((task: any, i: number) => (
              <div
                key={i}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}
                onClick={() => {
                  const next = [...taskDone]
                  next[i] = !next[i]
                  setTaskDone(next)
                }}
              >
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 5,
                    border: taskDone[i] ? 'none' : '1.5px solid var(--text-tertiary)',
                    background: taskDone[i] ? 'linear-gradient(135deg, #4F46E5, #7C3AED)' : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: 1,
                    transition: 'all 0.15s',
                  }}
                >
                  {taskDone[i] && (
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="var(--bg-card)" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      color: taskDone[i] ? 'var(--text-tertiary)' : 'var(--text-primary)',
                      textDecoration: taskDone[i] ? 'line-through' : 'none',
                      lineHeight: 1.4,
                    }}
                  >
                    {task.text}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 6px',
                    borderRadius: 5,
                    background:
                      task.priority === 'High' ? '#FEF2F2' : task.priority === 'Medium' ? 'var(--hover-bg)' : 'var(--hover-bg)',
                    color:
                      task.priority === 'High' ? '#EF4444' : task.priority === 'Medium' ? '#F59E0B' : '#22C55E',
                    flexShrink: 0,
                  }}
                >
                  {task.priority}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Pipeline overview */}
        <Card>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Pipeline Overview</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 18 }}>
            Total pipeline value: ₹{(pipelineStages.reduce((sum: number, s: any) => sum + s.value, 0) / 1000).toFixed(1)}k
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pipelineStages.map((stage: any, i: number) => {
              const maxValue = Math.max(...pipelineStages.map((s: any) => s.value)) || 1;
              const pct = (stage.value / maxValue) * 100
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 90, fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>{stage.name}</div>
                  <div style={{ flex: 1, height: 8, background: 'var(--hover-bg)', borderRadius: 4, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${pct}%`,
                        background: stage.color,
                        borderRadius: 4,
                        transition: 'width 0.6s ease',
                      }}
                    />
                  </div>
                  <div style={{ width: 50, textAlign: 'right', fontSize: 12, color: 'var(--text-secondary)', flexShrink: 0 }}>
                    {stage.count}
                  </div>
                  <div
                    style={{
                      width: 68,
                      textAlign: 'right',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      fontFamily: 'Manrope, sans-serif',
                      flexShrink: 0,
                    }}
                  >
                    ₹{(stage.value / 1000).toFixed(0)}k
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Activity timeline */}
        <Card>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Recent Activity</div>
          <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 16 }}>Live feed</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {activities.map((a, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: 12,
                  paddingBottom: i < activities.length - 1 ? 14 : 0,
                  position: 'relative',
                }}
              >
                {i < activities.length - 1 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: 24,
                      bottom: 0,
                      width: 1,
                      background: 'var(--border-color)',
                    }}
                  />
                )}
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: a.dot + '18',
                    border: `2px solid ${a.dot}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    flexShrink: 0,
                    zIndex: 1,
                  }}
                >
                  {a.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.4 }}>{a.text}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 3 }}>{a.time}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* AI Insights */}
      <div
        style={{
          background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 50%, #0EA5E9 100%)',
          borderRadius: 16,
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'rgba(255,255,255,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--bg-card)" strokeWidth="2">
            <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ color: 'var(--bg-card)', fontWeight: 600, fontSize: 15, marginBottom: 4 }}>AI Insights — Powered by GPT-4</div>
          <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
            3 leads showing high buying intent · TechCorp deal probability increased to 87% · Best time to call Sarah Chen: 2–4 PM today
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {['View Insights', 'Generate Proposal', 'Schedule Meeting'].map((action) => (
            <button
              key={action}
              onClick={() => {
                if (action === 'View Insights') onNavigate?.('ai');
                else if (action === 'Generate Proposal') onNavigate?.('pipeline');
                else onNavigate?.('meetings');
              }}
              style={{
                padding: '8px 14px',
                borderRadius: 9,
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: 'var(--bg-card)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'background 0.15s',
                backdropFilter: 'blur(4px)',
                fontFamily: 'Inter, sans-serif',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.25)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.15)' }}
            >
              {action}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
