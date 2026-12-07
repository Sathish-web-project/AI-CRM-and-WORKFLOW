import React from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wallet,
  FileText,
  History,
  ArrowUpRight,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatINR } from '../../../utils/rbac';
import { billingStatusBadge, DatePreset } from './billingUtils';

interface BillingDashboardViewProps {
  dashboard: any;
  range: DatePreset;
  customStart: string;
  customEnd: string;
  loading: boolean;
  onRangeChange: (r: DatePreset, start?: string, end?: string) => void;
  onNavigateSubTab: (tab: string) => void;
}

const DATE_OPTIONS: Array<{ id: DatePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'year', label: 'This Year' },
  { id: 'custom', label: 'Custom Range' },
];

export default function BillingDashboardView({
  dashboard,
  range,
  customStart,
  customEnd,
  loading,
  onRangeChange,
  onNavigateSubTab,
}: BillingDashboardViewProps) {
  const s = dashboard?.summary || {};
  const monthly = dashboard?.charts?.monthlyRevenue || [];
  const yearly = dashboard?.charts?.yearlyRevenue || [];
  const recentTx = dashboard?.recentTransactions || [];
  const recentInv = dashboard?.recentInvoices || [];
  const outstanding = dashboard?.outstandingSummary || [];
  const timeline = dashboard?.activityTimeline || [];

  const kpis = [
    { label: 'Total Revenue', value: formatINR(s.totalRevenue || 0), sub: 'Payments + Subscription', icon: TrendingUp, accent: 'text-emerald-400' },
    { label: 'Total Payments Received', value: formatINR(s.totalPaymentsReceived || 0), sub: 'Verified collections', icon: CheckCircle2, accent: 'text-[var(--color-primary)]' },
    { label: 'Pending Payments', value: formatINR(s.pendingPayments || 0), sub: 'Awaiting settlement', icon: Clock, accent: 'text-amber-300' },
    { label: 'Overdue Payments', value: formatINR(s.overduePayments || 0), sub: 'Past due date balance', icon: AlertTriangle, accent: 'text-rose-300' },
    { label: 'Total Outstanding Amount', value: formatINR(s.totalOutstandingAmount || 0), sub: 'Open invoice receivables', icon: Wallet, accent: 'text-amber-300' },
    { label: 'Total Invoices Generated', value: String(s.totalInvoicesGenerated || 0), sub: 'Invoices in selected period', icon: FileText, accent: 'text-[var(--color-primary)]' },
  ];

  return (
    <div className="space-y-5 text-xs">
      {/* Date Filter Bar */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold">
          <Calendar className="w-4 h-4 text-[var(--color-primary)]" />
          <span>Billing Overview &amp; Live Cash Flow</span>
          {loading && <span className="text-[10px] font-normal text-[var(--text-tertiary)]">(Refreshing...)</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onRangeChange(opt.id, customStart, customEnd)}
              className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer transition-all ${
                range === opt.id
                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
          {range === 'custom' && (
            <div className="flex items-center gap-1.5 ml-1">
              <input
                type="date"
                value={customStart}
                onChange={(e) => onRangeChange('custom', e.target.value, customEnd)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
              <span className="text-[var(--text-tertiary)]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => onRangeChange('custom', customStart, e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
          )}
        </div>
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wide">{k.label}</div>
                <div className={`text-xl font-bold mt-1.5 ${k.accent}`}>{k.value}</div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1">{k.sub}</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-[var(--color-primary)]" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--text-primary)]">Monthly Revenue vs Invoiced ({new Date().getFullYear()})</div>
            <span className="text-[10px] text-[var(--text-tertiary)]">Live DB totals</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="billRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#9CA3AF" fontSize={11} />
                <YAxis stroke="#9CA3AF" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#13241D', border: '1px solid #234235', borderRadius: 12, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="received" name="Received (INR)" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#billRevGrad)" />
                <Area type="monotone" dataKey="invoiced" name="Invoiced (INR)" stroke="#34D399" strokeDasharray="4 4" strokeWidth={1.5} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="font-bold text-sm text-[var(--text-primary)]">Yearly Revenue Overview</div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearly}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="year" stroke="#9CA3AF" fontSize={11} />
                <YAxis stroke="#9CA3AF" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#13241D', border: '1px solid #234235', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="revenue" name="Collected (INR)" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="invoiced" name="Invoiced (INR)" fill="#1E4B3A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--text-primary)]">Recent Transactions</div>
            <button type="button" onClick={() => onNavigateSubTab('transactions')} className="inline-flex items-center gap-1 text-[var(--color-primary)] font-semibold cursor-pointer">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentTx.length === 0 ? (
            <div className="py-8 text-center text-[var(--text-tertiary)]">No transactions recorded in selected period.</div>
          ) : (
            <div className="space-y-2">
              {recentTx.slice(0, 6).map((tx: any) => (
                <div key={tx.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text-primary)] truncate">{tx.clientName} • <span className="font-mono text-[var(--color-primary)]">{tx.paymentCode}</span></div>
                    <div className="text-[10px] text-[var(--text-tertiary)]">{tx.paymentDate} • {tx.paymentMethod} ({tx.paymentGateway || 'Manual'})</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-[var(--text-primary)]">{formatINR(tx.amount)}</div>
                    <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${billingStatusBadge(tx.status)}`}>{tx.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--text-primary)]">Recent Invoices</div>
            <button type="button" onClick={() => onNavigateSubTab('invoices')} className="inline-flex items-center gap-1 text-[var(--color-primary)] font-semibold cursor-pointer">
              Manage Invoices <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentInv.length === 0 ? (
            <div className="py-8 text-center text-[var(--text-tertiary)]">No invoices found in selected period.</div>
          ) : (
            <div className="space-y-2">
              {recentInv.slice(0, 6).map((inv: any) => (
                <div key={inv.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text-primary)] truncate"><span className="font-mono text-[var(--color-primary)]">{inv.invoiceNumber}</span> • {inv.clientName}</div>
                    <div className="text-[10px] text-[var(--text-tertiary)]">Due: {inv.dueDate || '—'} • Balance: {formatINR(inv.balanceAmount)}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-[var(--text-primary)]">{formatINR(inv.totalAmount)}</div>
                    <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${billingStatusBadge(inv.effectiveStatus || inv.status)}`}>{inv.effectiveStatus || inv.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Outstanding Summary & Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--text-primary)]">Outstanding Payment Summary</div>
            <button type="button" onClick={() => onNavigateSubTab('clients')} className="text-[var(--color-primary)] font-semibold cursor-pointer">Client Ledgers</button>
          </div>
          {outstanding.length === 0 ? (
            <div className="py-8 text-center text-emerald-400 font-semibold">All issued invoices are settled!</div>
          ) : (
            <div className="space-y-2">
              {outstanding.slice(0, 6).map((inv: any) => (
                <div key={inv.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text-primary)] truncate">{inv.clientName} ({inv.invoiceNumber})</div>
                    <div className="text-[10px] text-[var(--text-tertiary)]">Due: {inv.dueDate || 'N/A'}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-amber-300">{formatINR(inv.balanceAmount)}</div>
                    {inv.isOverdue && <span className="text-[10px] font-semibold text-rose-400">Overdue</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--color-primary)]" /> Payment &amp; Billing Activity Timeline
          </div>
          {timeline.length === 0 ? (
            <div className="py-8 text-center text-[var(--text-tertiary)]">No billing audit events recorded yet.</div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {timeline.slice(0, 10).map((ev: any, idx: number) => (
                <div key={ev.id || idx} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">{ev.actionType || ev.target || ev.module}</span>
                    <span className="text-[10px] text-[var(--text-tertiary)]">{String(ev.timestamp || ev.createdAt || '').slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{ev.details}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
