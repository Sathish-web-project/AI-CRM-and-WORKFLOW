import React, { useState } from 'react';
import {
  Sparkles,
  X,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Briefcase,
  Lightbulb,
  MessageSquare,
  Send,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  AlertTriangle,
  Info,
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
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import api from '../../utils/api';
import { formatINR } from '../../utils/rbac';
import type { Page } from '../../App';
import type { RealIntelligenceReport } from './dashboardAnalytics';

interface AIInsightsWorkspaceProps {
  open: boolean;
  onClose: () => void;
  report: RealIntelligenceReport;
  lastUpdated: Date;
  userRole: string;
  canViewFinancials: boolean;
  onNavigate?: (page: Page) => void;
}

type InsightTab = 'executive' | 'revenue' | 'sales' | 'financial' | 'projects' | 'recommendations' | 'copilot';

const QUICK_PROMPTS = [
  'What is my total revenue this month?',
  'Which service generates the highest revenue?',
  'How many invoices are overdue?',
  'Which projects are delayed?',
  'What is my sales conversion rate?',
  'Compare this month with last month.',
  'What should I focus on today?',
];

export default function AIInsightsWorkspace({
  open,
  onClose,
  report,
  lastUpdated,
  userRole,
  canViewFinancials,
  onNavigate,
}: AIInsightsWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<InsightTab>('executive');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; time: string }>>([
    {
      role: 'assistant',
      content:
        `Connected to live BMS database (${report.periodLabel}). Ask any question about revenue, overdue invoices, delayed projects, conversion rates, or daily priorities — all figures come strictly from authorized records.`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);

  if (!open) return null;

  const tabs: Array<{ id: InsightTab; label: string; icon: React.ReactNode; hidden?: boolean }> = [
    { id: 'executive', label: 'A. Executive Summary', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'revenue', label: 'B. Revenue Intel', icon: <TrendingUp className="w-3.5 h-3.5" />, hidden: !canViewFinancials },
    { id: 'sales', label: 'C. Sales Intel', icon: <Target className="w-3.5 h-3.5" /> },
    { id: 'financial', label: 'D. Financial Intel', icon: <DollarSign className="w-3.5 h-3.5" />, hidden: !canViewFinancials },
    { id: 'projects', label: 'E. Project Intel', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'recommendations', label: `F. Actions (${report.recommendations.length})`, icon: <Lightbulb className="w-3.5 h-3.5" /> },
    { id: 'copilot', label: 'Ask AI Copilot', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  ];

  const handleAskQuestion = async (promptText?: string) => {
    const query = (promptText ?? question).trim();
    if (!query || asking) return;
    if (!promptText) setQuestion('');

    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [...prev, { role: 'user', content: query, time: timeNow }]);
    setAsking(true);

    try {
      const res = await api.post('/ai/chat', {
        message: query,
        history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      });
      const reply = res.data?.data?.reply || 'No response returned from the BMS intelligence service.';
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err?.response?.data?.message ||
            'Unable to reach the live AI analytics endpoint right now. Verify backend connectivity and try again.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const navigateFromInsight = (page: Page) => {
    onClose();
    onNavigate?.(page);
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      >
        <div className="w-full max-w-6xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] bg-[var(--bg-card)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-premium flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)] m-0">
                    BMS AI Business Intelligence Workspace
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    LIVE DATABASE TELEMETRY
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-secondary)] mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[var(--color-primary)]" />
                    Period: <strong className="text-[var(--text-primary)]">{report.periodLabel}</strong>
                  </span>
                  <span>•</span>
                  <span>Freshness: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-[var(--color-success)]">
                    <ShieldCheck className="w-3 h-3" /> RBAC Scoped ({userRole})
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Insights"
              className="self-end lg:self-auto p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="px-6 py-2.5 border-b border-[var(--border-color)] bg-[var(--bg-main)] flex items-center gap-1.5 overflow-x-auto shrink-0">
            {tabs
              .filter((t) => !t.hidden)
              .map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                      : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
          </div>

          {/* Content Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Section A: Executive Summary */}
            {activeTab === 'executive' && (
              <div className="space-y-5">
                <div className="rounded-2xl p-4 border border-[var(--color-primary)]/30 bg-[var(--color-primary-soft)] flex items-start gap-3">
                  <Info className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed text-[var(--text-primary)]">
                    <strong className="block text-sm mb-0.5">Executive Brief ({report.periodLabel})</strong>
                    <span className="text-[var(--text-secondary)]">{report.executive.summaryText}</span>
                  </div>
                </div>

                {!report.executive.hasEnoughData ? (
                  <div className="rounded-2xl p-8 border border-dashed border-[var(--border-color)] text-center space-y-2">
                    <AlertTriangle className="w-8 h-8 text-[var(--color-warning)] mx-auto" />
                    <div className="text-sm font-bold text-[var(--text-primary)]">Insufficient Period Data</div>
                    <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto m-0">
                      No revenue, expense, lead, or project records were found for <strong>{report.periodLabel}</strong>. Try selecting a broader date window or add records to generate live intelligence.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {canViewFinancials && (
                      <>
                        <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                          <div className="text-xs text-[var(--text-secondary)] font-semibold">Period Revenue (Actual)</div>
                          <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1.5">
                            {formatINR(report.executive.revenueCurrent)}
                          </div>
                          <div className="text-[11px] font-semibold mt-1.5 text-[var(--color-primary)] inline-flex items-center gap-1">
                            {report.executive.revenueDelta.direction === 'down' ? <TrendingDown className="w-3 h-3 text-[var(--color-danger)]" /> : <TrendingUp className="w-3 h-3" />}
                            {report.executive.revenueDelta.label}
                          </div>
                        </div>
                        <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                          <div className="text-xs text-[var(--text-secondary)] font-semibold">Operating Expenses (Actual)</div>
                          <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1.5">
                            {formatINR(report.executive.expenseCurrent)}
                          </div>
                          <div className="text-[11px] font-semibold mt-1.5 text-[var(--text-secondary)]">
                            {report.executive.expenseDelta.label}
                          </div>
                        </div>
                        <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                          <div className="text-xs text-[var(--text-secondary)] font-semibold">Net Cash Profit &amp; Margin</div>
                          <div className={`text-xl font-extrabold mt-1.5 ${report.executive.netProfitCurrent >= 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
                            {formatINR(report.executive.netProfitCurrent)}
                          </div>
                          <div className="text-[11px] font-semibold mt-1.5 text-[var(--text-secondary)]">
                            Profit margin: {report.executive.profitMarginPct}%
                          </div>
                        </div>
                      </>
                    )}
                    <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                      <div className="text-xs text-[var(--text-secondary)] font-semibold">Business Health Index</div>
                      <div className="text-xl font-extrabold text-[var(--color-primary)] mt-1.5">
                        {report.executive.healthScore} / 100
                      </div>
                      <div className="text-[11px] font-semibold mt-1.5 text-[var(--color-highlight)]">
                        Status: {report.executive.healthGrade}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2.5">Top Priority Actions Detected</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {report.recommendations.slice(0, 4).map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl p-3.5 bg-[var(--bg-main)] border border-[var(--border-color)] flex items-start justify-between gap-3"
                      >
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                            {rec.priority} • {rec.category}
                          </span>
                          <div className="text-xs font-bold text-[var(--text-primary)] mt-0.5">{rec.title}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] mt-1">{rec.detail}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateFromInsight(rec.targetPage)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--color-primary)] cursor-pointer"
                        >
                          {rec.actionLabel} <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Section B: Revenue Intelligence */}
            {activeTab === 'revenue' && canViewFinancials && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-success)]">Actual Pipeline Value</span>
                    <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1">
                      {formatINR(report.revenueIntel.pipelineOpportunityValue)}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 mb-0">Total open non-closed deals</p>
                  </div>
                  <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-highlight)]">
                      Run-Rate Estimate (Forecast)
                    </span>
                    <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1">
                      {report.revenueIntel.runRateMonthlyEstimate > 0 ? `${formatINR(report.revenueIntel.runRateMonthlyEstimate)} / mo` : 'Insufficient Data'}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 mb-0">{report.revenueIntel.forecastNote}</p>
                  </div>
                  <div className="rounded-2xl p-4 bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">Prior Period Revenue</span>
                    <div className="text-xl font-extrabold text-[var(--text-primary)] mt-1">
                      {formatINR(report.executive.revenuePrev)}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-1 mb-0">{report.comparisonLabel}</p>
                  </div>
                </div>

                <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Monthly Revenue vs Operating Spend (Year-to-Date Actuals)</h3>
                    <span className="text-[11px] text-[var(--text-tertiary)]">Actual Recorded Transactions</span>
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={report.revenueIntel.monthlyComparison}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                        <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                        <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                        <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#269B76" fill="#269B76" fillOpacity={0.22} />
                        <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#D95757" fill="#D95757" fillOpacity={0.14} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)]">
                  <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">Service Performance Breakdown</h3>
                  {report.revenueIntel.topServices.length === 0 ? (
                    <p className="text-xs text-[var(--text-tertiary)] m-0">No service-attributed revenue or invoice line items recorded yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {report.revenueIntel.topServices.map((srv) => (
                        <div key={srv.name} className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between items-center text-xs">
                          <div>
                            <div className="font-bold text-[var(--text-primary)]">{srv.name}</div>
                            <div className="text-[11px] text-[var(--text-secondary)]">{srv.dealCount} linked record(s)</div>
                          </div>
                          <span className="font-bold text-[var(--color-primary)]">{formatINR(srv.revenue)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Section C: Sales Intelligence */}
            {activeTab === 'sales' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Total Leads</div>
                    <div className="text-xl font-extrabold text-[var(--text-primary)]">{report.salesIntel.totalLeads}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Qualified / Converted</div>
                    <div className="text-xl font-extrabold text-[var(--color-success)]">{report.salesIntel.convertedLeads}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Conversion Rate</div>
                    <div className="text-xl font-extrabold text-[var(--color-primary)]">{report.salesIntel.conversionRate}%</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Lost Deals</div>
                    <div className="text-xl font-extrabold text-[var(--color-danger)]">{report.salesIntel.lostDealsCount}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-3">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Pipeline Stage Distribution</h3>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={report.salesIntel.stageBreakdown}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                          <XAxis dataKey="stage" stroke="var(--text-tertiary)" fontSize={10} />
                          <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                          <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                          <Bar dataKey="value" fill="#269B76" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-3">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Salesperson Leaderboard &amp; Lost Deal Reasons</h3>
                    {report.salesIntel.ownerLeaderboard.length === 0 ? (
                      <p className="text-xs text-[var(--text-tertiary)]">No deal assignments recorded yet.</p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {report.salesIntel.ownerLeaderboard.slice(0, 4).map((o) => (
                          <div key={o.owner} className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between items-center">
                            <span className="font-semibold text-[var(--text-primary)]">{o.owner}</span>
                            <span className="text-[var(--text-secondary)]">
                              {o.wonCount}/{o.dealCount} won • Active {formatINR(o.pipelineValue)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {report.salesIntel.lostReasons.length > 0 && (
                      <div className="pt-2 border-t border-[var(--border-color)]">
                        <div className="text-[11px] font-bold text-[var(--color-danger)] mb-1.5">Lost Reason Summary</div>
                        <div className="flex flex-wrap gap-1.5">
                          {report.salesIntel.lostReasons.map((r) => (
                            <span key={r.reason} className="px-2.5 py-1 rounded-full bg-rose-500/10 text-[var(--color-danger)] text-[11px] font-semibold">
                              {r.reason} ({r.count})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Section D: Financial Intelligence */}
            {activeTab === 'financial' && canViewFinancials && (
              <div className="space-y-5">
                {report.financialIntel.expenseSpikeWarning && (
                  <div className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-500/30 text-xs text-[var(--color-warning)] font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {report.financialIntel.expenseSpikeWarning}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                        Outstanding &amp; Overdue Receivables ({formatINR(report.financialIntel.outstandingBalance)})
                      </h3>
                      <button
                        type="button"
                        onClick={() => navigateFromInsight('invoice')}
                        className="text-xs font-semibold text-[var(--color-primary)] bg-transparent border-none cursor-pointer hover:underline"
                      >
                        Manage Invoices →
                      </button>
                    </div>
                    {report.financialIntel.overdueInvoices.length === 0 ? (
                      <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)]">
                        {report.financialIntel.outstandingCount > 0
                          ? `${report.financialIntel.outstandingCount} open invoice(s) currently within schedule.`
                          : 'No outstanding unpaid invoices found.'}
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {report.financialIntel.overdueInvoices.map((inv) => (
                          <div key={inv.invoiceNumber} className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-rose-500/30 flex justify-between items-center">
                            <div>
                              <span className="font-mono font-bold text-[var(--color-danger)]">{inv.invoiceNumber}</span>
                              <span className="text-[var(--text-primary)] ml-2 font-medium">{inv.clientName}</span>
                              <div className="text-[11px] text-[var(--text-secondary)]">Due: {inv.dueDate || 'Past due'}</div>
                            </div>
                            <span className="font-bold text-[var(--color-danger)]">{formatINR(inv.balance)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-3">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Expense Category Distribution ({report.periodLabel})</h3>
                    {report.financialIntel.expenseByCategory.length === 0 ? (
                      <p className="text-xs text-[var(--text-tertiary)] m-0">No expenses logged in this reporting period.</p>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        {report.financialIntel.expenseByCategory.map((c) => (
                          <div key={c.category} className="space-y-1">
                            <div className="flex justify-between">
                              <span className="font-medium text-[var(--text-primary)]">{c.category}</span>
                              <span className="font-bold text-[var(--text-secondary)]">
                                {formatINR(c.amount)} ({c.sharePct}%)
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                              <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${c.sharePct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Section E: Project Intelligence */}
            {activeTab === 'projects' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Project Completion Rate</div>
                    <div className="text-xl font-extrabold text-[var(--color-success)]">
                      {report.projectIntel.completionRate}% ({report.projectIntel.completedCount}/{report.projectIntel.totalProjects})
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Delayed Projects</div>
                    <div className="text-xl font-extrabold text-[var(--color-danger)]">{report.projectIntel.delayedProjects.length}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[11px] text-[var(--text-secondary)]">Due Within 14 Days</div>
                    <div className="text-xl font-extrabold text-[var(--color-warning)]">{report.projectIntel.upcomingDeadlines.length}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-2.5">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Resource Utilization (Active Task Load)</h3>
                    {report.projectIntel.resourceLoad.length === 0 ? (
                      <p className="text-xs text-[var(--text-tertiary)] m-0">No tasks assigned across members yet.</p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {report.projectIntel.resourceLoad.slice(0, 6).map((r) => (
                          <div key={r.member} className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between items-center">
                            <span className="font-semibold text-[var(--text-primary)]">{r.member}</span>
                            <span className="text-[var(--text-secondary)]">
                              {r.activeTasks} active • {r.completedTasks} done {r.overdueTasks > 0 ? `• ${r.overdueTasks} overdue` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl p-4 border border-[var(--border-color)] bg-[var(--bg-main)] space-y-2.5">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Project Budget vs Linked Expenses</h3>
                    {report.projectIntel.projectProfitability.length === 0 ? (
                      <p className="text-xs text-[var(--text-tertiary)] m-0">No project budget records available yet.</p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {report.projectIntel.projectProfitability.map((p) => (
                          <div key={p.name} className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex justify-between items-center">
                            <span className="font-semibold text-[var(--text-primary)] truncate mr-2">{p.name}</span>
                            <span className="text-[var(--text-secondary)] shrink-0">
                              Budget {formatINR(p.budgetOrRevenue)} • Spend {formatINR(p.expenseSpend)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Section F: Smart Recommendations */}
            {activeTab === 'recommendations' && (
              <div className="space-y-3">
                {report.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl p-4 bg-[var(--bg-main)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                          {rec.priority}
                        </span>
                        <span className="text-xs font-semibold text-[var(--text-secondary)]">{rec.category}</span>
                      </div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">{rec.title}</div>
                      <div className="text-xs text-[var(--text-secondary)]">{rec.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateFromInsight(rec.targetPage)}
                      className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 shrink-0"
                    >
                      {rec.actionLabel} <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Conversational AI Copilot */}
            {activeTab === 'copilot' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => handleAskQuestion(qp)}
                      className="px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/40 cursor-pointer"
                    >
                      {qp}
                    </button>
                  ))}
                </div>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 h-72 overflow-y-auto space-y-3">
                  {messages.map((m, idx) => (
                    <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                          m.role === 'user'
                            ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                            : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]'
                        }`}
                      >
                        {m.content}
                      </div>
                      <span className="text-[10px] text-[var(--text-tertiary)] mt-1 px-1">{m.time}</span>
                    </div>
                  ))}
                  {asking && (
                    <div className="text-xs text-[var(--text-secondary)] italic">Querying live BMS records...</div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskQuestion();
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask anything about your live BMS metrics..."
                    className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={asking || !question.trim()}
                    className="crm-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Ask AI
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
