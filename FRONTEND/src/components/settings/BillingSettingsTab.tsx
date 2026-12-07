import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  CreditCard,
  FileText,
  Users,
  Receipt,
  Building2,
  BarChart3,
  Bell,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import api from '../../utils/api';
import { DatePreset } from './billing/billingUtils';
import BillingDashboardView from './billing/BillingDashboardView';
import BillingSubscriptionsView from './billing/BillingSubscriptionsView';
import BillingGatewaysAndUpiView from './billing/BillingGatewaysAndUpiView';
import BillingInvoicesView from './billing/BillingInvoicesView';
import BillingClientsView from './billing/BillingClientsView';
import BillingTransactionsView from './billing/BillingTransactionsView';
import BillingEntityTaxView from './billing/BillingEntityTaxView';
import BillingReportsView from './billing/BillingReportsView';
import BillingRemindersAuditView from './billing/BillingRemindersAuditView';

type BillingSubTab =
  | 'dashboard'
  | 'subscriptions'
  | 'gateways'
  | 'invoices'
  | 'clients'
  | 'transactions'
  | 'entity'
  | 'reports'
  | 'reminders';

const SUB_TABS: Array<{ id: BillingSubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Billing Overview', icon: LayoutDashboard },
  { id: 'subscriptions', label: 'Subscriptions & Plans', icon: Layers },
  { id: 'gateways', label: 'Razorpay & UPI', icon: CreditCard },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'clients', label: 'Client Billing', icon: Users },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'entity', label: 'Tax & Entity', icon: Building2 },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'reminders', label: 'Reminders & Audit', icon: Bell },
];

export default function BillingSettingsTab() {
  const [subTab, setSubTab] = useState<BillingSubTab>('dashboard');
  const [data, setData] = useState<any>(null);
  const [allInvoices, setAllInvoices] = useState<any[]>([]);
  const [allPayments, setAllPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rangeLoading, setRangeLoading] = useState(false);
  const [range, setRange] = useState<DatePreset>('year');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [accessError, setAccessError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAll = async (nextBanner?: { type: 'success' | 'error'; text: string }) => {
    if (nextBanner) setBanner(nextBanner);
    setLoading(true);
    try {
      const [billRes, invRes, payRes] = await Promise.allSettled([
        api.get('/settings/billing', { params: { range, startDate: customStart || undefined, endDate: customEnd || undefined } }),
        api.get('/finance/invoices'),
        api.get('/finance/payments'),
      ]);

      if (billRes.status === 'rejected') {
        const msg = (billRes.reason as any)?.response?.data?.message;
        if ((billRes.reason as any)?.response?.status === 403) {
          setAccessError(msg || 'You do not have permission to access Enterprise Billing Configuration.');
          return;
        }
      }

      if (billRes.status === 'fulfilled' && billRes.value.data?.success) {
        setData(billRes.value.data.data);
        setAccessError(null);
      }
      if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
        setAllInvoices(invRes.value.data.data || []);
      }
      if (payRes.status === 'fulfilled' && payRes.value.data?.success) {
        setAllPayments(payRes.value.data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRangeChange = async (nextRange: DatePreset, start?: string, end?: string) => {
    setRange(nextRange);
    if (start !== undefined) setCustomStart(start);
    if (end !== undefined) setCustomEnd(end);
    setRangeLoading(true);
    try {
      const res = await api.get('/settings/billing/dashboard', {
        params: {
          range: nextRange,
          startDate: nextRange === 'custom' ? start ?? customStart : undefined,
          endDate: nextRange === 'custom' ? end ?? customEnd : undefined,
        },
      });
      if (res.data?.success) {
        setData((prev: any) => (prev ? { ...prev, dashboard: res.data.data } : prev));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRangeLoading(false);
    }
  };

  const handleDataUpdated = (nextData: any, nextBanner?: { type: 'success' | 'error'; text: string }) => {
    if (nextData) setData(nextData);
    if (nextBanner) setBanner(nextBanner);
  };

  if (accessError) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center space-y-2 text-xs text-rose-200">
        <AlertTriangle className="w-7 h-7 text-rose-400 mx-auto" />
        <div className="text-sm font-bold">Restricted Billing Module</div>
        <p>{accessError}</p>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="h-14 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const dashboard = data?.dashboard || {};
  const enrichedInvoices = allInvoices.map((inv: any) => {
    const overdue = Boolean(inv.isOverdue) && !['Paid', 'Cancelled', 'Draft'].includes(inv.status || '');
    return {
      ...inv,
      effectiveStatus: overdue ? 'Overdue' : inv.status || 'Draft',
      balanceAmount: Math.max(0, Number(inv.balanceAmount ?? Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0))),
    };
  });

  return (
    <div className="space-y-5 text-xs">
      {/* Sub-navigation bar preserving dark-green SR WEBWORKS theme */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">Enterprise Billing Management</h2>
            <p className="text-[11px] text-[var(--text-tertiary)] m-0 mt-0.5">
              Subscriptions, Razorpay &amp; UPI gateways, GST invoicing, client ledgers, immutable transactions &amp; reports.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAll()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--border-color)]">
          {SUB_TABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border cursor-pointer transition-all ${
                  active
                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl font-medium border flex items-center justify-between gap-2 ${
            banner.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="text-[10px] underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {!data?.hasGatewayCredentials && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Payment Gateway Attention:</strong> Configure and activate Razorpay under{' '}
            <button type="button" onClick={() => setSubTab('gateways')} className="underline font-bold cursor-pointer">
              Razorpay &amp; UPI
            </button>{' '}
            to verify paid subscription upgrades and online invoice settlements.
          </div>
        </div>
      )}

      {subTab === 'dashboard' && (
        <BillingDashboardView
          dashboard={dashboard}
          range={range}
          customStart={customStart}
          customEnd={customEnd}
          loading={rangeLoading}
          onRangeChange={handleRangeChange}
          onNavigateSubTab={(tab) => setSubTab(tab as BillingSubTab)}
        />
      )}

      {subTab === 'subscriptions' && (
        <BillingSubscriptionsView data={data} onDataUpdated={handleDataUpdated} />
      )}

      {subTab === 'gateways' && (
        <BillingGatewaysAndUpiView data={data} onDataUpdated={handleDataUpdated} />
      )}

      {subTab === 'invoices' && (
        <BillingInvoicesView
          billingInfo={data?.billingInfo || {}}
          invoices={enrichedInvoices}
          clients={dashboard?.clientBillings || []}
          onRefresh={loadAll}
        />
      )}

      {subTab === 'clients' && (
        <BillingClientsView
          clientBillings={dashboard?.clientBillings || []}
          invoices={enrichedInvoices}
          payments={allPayments}
          adjustments={dashboard?.adjustments || []}
          onNavigateSubTab={(tab) => setSubTab(tab as BillingSubTab)}
          onRefresh={loadAll}
        />
      )}

      {subTab === 'transactions' && (
        <BillingTransactionsView payments={allPayments} onRefresh={loadAll} />
      )}

      {subTab === 'entity' && (
        <BillingEntityTaxView billingInfo={data?.billingInfo || {}} onDataUpdated={handleDataUpdated} />
      )}

      {subTab === 'reports' && (
        <BillingReportsView reports={dashboard?.reports || {}} />
      )}

      {subTab === 'reminders' && (
        <BillingRemindersAuditView
          reminderConfig={data?.reminderConfig || {}}
          auditLogs={dashboard?.activityTimeline || []}
          onDataUpdated={handleDataUpdated}
        />
      )}
    </div>
  );
}
