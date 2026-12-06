import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Check,
  Download,
  AlertTriangle,
  Trash2,
  Plus,
  BarChart2,
  Star,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import api from '../../utils/api';
import { formatINR, printDocumentHTML } from '../../utils/rbac';

export default function BillingSettingsTab() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [billingCycleView, setBillingCycleView] = useState<'Monthly' | 'Annual'>('Monthly');
  const [billingForm, setBillingForm] = useState({
    billingName: '',
    billingEmail: '',
    gstNumber: '',
    billingAddress: '',
    country: 'India',
  });
  const [pmForm, setPmForm] = useState({ label: '', type: 'Card', last4: '', expiry: '' });
  const [showAddPm, setShowAddPm] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/billing');
      const d = res.data?.data;
      setData(d);
      if (d?.subscription?.billingCycle === 'Annual' || d?.subscription?.billingCycle === 'Yearly') {
        setBillingCycleView('Annual');
      }
      if (d?.billingInfo) {
        setBillingForm({
          billingName: d.billingInfo.billingName || '',
          billingEmail: d.billingInfo.billingEmail || '',
          gstNumber: d.billingInfo.gstNumber || '',
          billingAddress: d.billingInfo.billingAddress || '',
          country: d.billingInfo.country || 'India',
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePlanChange = async (planId: string) => {
    setBanner(null);
    try {
      const res = await api.put('/settings/billing/plan', { planId, billingCycle: billingCycleView });
      setData(res.data?.data);
      setBanner({
        type: 'success',
        text: res.data?.data?.hasGatewayCredentials
          ? `Subscription updated to ${res.data.data.subscription.planName} (${billingCycleView}).`
          : `Plan updated to ${res.data.data.subscription.planName}. Connect a payment gateway in Integrations to process live charges.`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to update subscription plan.' });
    }
  };

  const handleSubscriptionAction = async (action: 'cancel' | 'renew') => {
    setBanner(null);
    try {
      const res = await api.post('/settings/billing/subscription-status', { action });
      setData(res.data?.data);
      setBanner({
        type: 'success',
        text: action === 'cancel' ? 'Subscription marked Cancelled.' : 'Subscription renewed cleanly.',
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to update subscription status.' });
    }
  };

  const handleSaveBillingInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const res = await api.put('/settings/billing/info', billingForm);
      setData(res.data?.data);
      setBanner({ type: 'success', text: 'Billing information saved successfully.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to save billing details.' });
    }
  };

  const handleAddPm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const res = await api.post('/settings/billing/payment-methods', pmForm);
      setData(res.data?.data);
      setPmForm({ label: '', type: 'Card', last4: '', expiry: '' });
      setShowAddPm(false);
      setBanner({ type: 'success', text: 'Payment method saved.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Cannot add payment method.' });
    }
  };

  const handleDownloadPdf = (inv: any) => {
    printDocumentHTML(
      `Invoice-${inv.invoiceNumber}`,
      `<div class="header"><div><div class="brand">${billingForm.billingName || 'SR WEBWORKS'}</div><div>${billingForm.billingEmail}</div><div>GSTIN: ${billingForm.gstNumber || 'N/A'}</div></div><div class="meta">Invoice #: <strong>${inv.invoiceNumber}</strong><br/>Date: ${inv.date || '-'}<br/>Status: ${inv.status}</div></div>
       <table><thead><tr><th>Plan / Description</th><th>Subtotal</th><th>Tax</th><th>Total</th></tr></thead><tbody><tr><td>${inv.plan || inv.description}</td><td>${formatINR(inv.amount)}</td><td>${formatINR(inv.tax || 0)}</td><td>${formatINR(inv.totalAmount ?? inv.amount)}</td></tr></tbody></table>`
    );
  };

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center text-xs text-[var(--text-secondary)]">
        Loading billing overview &amp; real usage metrics...
      </div>
    );
  }

  const sub = data.subscription || {};
  const usage = data.usage || {};
  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]';

  return (
    <div className="space-y-5 text-xs">
      {banner && (
        <div className={`px-4 py-3 rounded-xl font-medium border ${banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
          {banner.text}
        </div>
      )}

      {!data.hasGatewayCredentials && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Live Payment Gateway Not Connected:</strong> Subscription billing changes are tracked in BMS, while live payment captures remain disabled until Razorpay or Stripe credentials are connected under <strong>Settings → Integrations</strong>.
          </div>
        </div>
      )}

      {/* A. Subscription Overview */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">
              A. Subscription Overview
            </span>
            <h2 className="text-lg font-bold text-[var(--text-primary)] mt-2">{sub.planName}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-[11px]">
              <div>
                <span className="text-[var(--text-tertiary)]">Status: </span>
                <strong className={sub.status === 'Active' ? 'text-emerald-400' : sub.status === 'Cancelled' ? 'text-rose-300' : 'text-amber-300'}>{sub.status}</strong>
              </div>
              <div><span className="text-[var(--text-tertiary)]">Cycle: </span><strong className="text-[var(--text-primary)]">{sub.billingCycle || 'Monthly'}</strong></div>
              <div><span className="text-[var(--text-tertiary)]">Start Date: </span><strong className="text-[var(--text-primary)]">{sub.startDate || '—'}</strong></div>
              <div><span className="text-[var(--text-tertiary)]">Next Billing: </span><strong className="text-[var(--text-primary)]">{sub.nextBillingDate || sub.renewalDate || '—'}</strong></div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div>
              <span className="text-2xl font-bold text-[var(--text-primary)]">
                {formatINR(sub.billingCycle === 'Annual' ? (sub.priceAnnual ?? sub.priceMonthly * 10) : (sub.priceMonthly || 0))}
              </span>
              <span className="text-[var(--text-tertiary)]"> / {sub.billingCycle === 'Annual' ? 'yr' : 'mo'}</span>
            </div>
            <div className="flex gap-2">
              {sub.status !== 'Cancelled' ? (
                <button type="button" onClick={() => handleSubscriptionAction('cancel')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold cursor-pointer">
                  <XCircle className="w-3.5 h-3.5" /> Cancel Subscription
                </button>
              ) : (
                <button type="button" onClick={() => handleSubscriptionAction('renew')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
                  <RefreshCw className="w-3.5 h-3.5" /> Renew Subscription
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* E. Real Usage Monitoring */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <BarChart2 className="w-4 h-4 text-[var(--color-primary)]" /> E. Live Workspace Usage &amp; Quotas
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active Users', used: usage.usersUsed || 0, limit: usage.usersLimit || 100, suffix: '' },
            { label: 'Storage Usage', used: usage.storageUsedMb || 0, limit: usage.storageLimitMb || 51200, suffix: ' MB' },
            { label: 'API Requests', used: usage.apiUsed || 0, limit: usage.apiLimit || 250000, suffix: '' },
            { label: 'Monthly Transactions', used: usage.monthlyTransactionsUsed || 0, limit: usage.monthlyTransactionsLimit || 25000, suffix: '' },
          ].map((u) => {
            const pct = Math.min(100, Math.round((u.used / Math.max(1, u.limit)) * 100));
            return (
              <div key={u.label} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">{u.label}</span>
                  <span className="font-semibold text-[var(--text-primary)]">{u.used}{u.suffix} / {u.limit}{u.suffix}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-card)] overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[10px] text-[var(--text-tertiary)]">{pct}% utilized • {Math.max(0, Number((u.limit - u.used).toFixed(2)))}{u.suffix} remaining</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* B. Configurable Plans Catalog */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-[var(--text-primary)]">B. Plan Management</div>
          <div className="flex rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-1">
            {(['Monthly', 'Annual'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycleView(cycle)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${billingCycleView === cycle ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]'}`}
              >
                {cycle}{cycle === 'Annual' ? ' (Save ~17%)' : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(data.plans || []).map((plan: any) => {
            const current = sub.planId === plan.id;
            const displayedPrice = billingCycleView === 'Annual' ? (plan.priceAnnual ?? plan.priceMonthly * 10) : plan.priceMonthly;
            return (
              <div key={plan.id} className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${current ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : 'border-[var(--border-color)] bg-[var(--bg-elevated)]'}`}>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--text-primary)]">{plan.name}</span>
                    {current && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--color-primary)] text-[var(--text-on-primary)]">Current Plan</span>}
                  </div>
                  <div className="text-xl font-bold text-[var(--text-primary)] mt-2">
                    {displayedPrice === 0 ? 'Free' : formatINR(displayedPrice)}
                    {displayedPrice > 0 && <span className="text-[11px] font-normal text-[var(--text-tertiary)]"> / {billingCycleView === 'Annual' ? 'yr' : 'mo'}</span>}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-1">{plan.users} • {plan.storage}</div>
                  <div className="text-[10px] text-[var(--color-primary)] font-semibold mt-0.5">{plan.modules}</div>
                  <ul className="mt-3 space-y-1.5 pl-0 list-none text-[11px] text-[var(--text-secondary)]">
                    {(plan.features || []).map((f: string) => (
                      <li key={f} className="flex items-center gap-1.5"><Check className="w-3 h-3 text-emerald-400 shrink-0" /> {f}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  disabled={current}
                  onClick={() => handlePlanChange(plan.id)}
                  className={`w-full py-2 rounded-xl font-semibold border cursor-pointer ${current ? 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] cursor-default' : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] border-none'}`}
                >
                  {current ? 'Active Plan' : plan.priceMonthly > (sub.priceMonthly || 0) ? 'Upgrade Plan' : 'Switch Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* C. Payment Methods & Billing Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2"><CreditCard className="w-4 h-4 text-[var(--color-primary)]" /> Payment Methods</div>
            <button type="button" onClick={() => setShowAddPm((p) => !p)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Add Method
            </button>
          </div>

          {showAddPm && (
            <form onSubmit={handleAddPm} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
              <input required placeholder="Cardholder / Label (e.g. Corporate Visa)" value={pmForm.label} onChange={(e) => setPmForm({ ...pmForm, label: e.target.value })} className={inputCls} />
              <div className="grid grid-cols-2 gap-2">
                <input required maxLength={4} placeholder="Last 4 digits" value={pmForm.last4} onChange={(e) => setPmForm({ ...pmForm, last4: e.target.value })} className={inputCls} />
                <input placeholder="MM/YY" value={pmForm.expiry} onChange={(e) => setPmForm({ ...pmForm, expiry: e.target.value })} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddPm(false)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Save</button>
              </div>
            </form>
          )}

          {(data.paymentMethods || []).length === 0 ? (
            <p className="text-[var(--text-secondary)]">No payment methods configured yet.</p>
          ) : (
            <div className="space-y-2">
              {(data.paymentMethods || []).map((pm: any) => (
                <div key={pm.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">{pm.label} •••• {pm.last4}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">{pm.type} {pm.expiry ? `• Exp ${pm.expiry}` : ''} {pm.isDefault ? '• Default' : ''}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!pm.isDefault && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.put(`/settings/billing/payment-methods/${pm.id}/default`);
                          setData(res.data?.data);
                        }}
                        title="Set as Default"
                        className="px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)] cursor-pointer"
                      >
                        <Star className="w-3 h-3 inline mr-0.5" /> Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await api.delete(`/settings/billing/payment-methods/${pm.id}`);
                        setData(res.data?.data);
                      }}
                      className="p-1.5 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSaveBillingInfo} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3.5">
          <div className="font-bold text-sm text-[var(--text-primary)]">Billing Entity &amp; Tax Details</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Billing Name</label>
              <input value={billingForm.billingName} onChange={(e) => setBillingForm({ ...billingForm, billingName: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Billing Email</label>
              <input type="email" value={billingForm.billingEmail} onChange={(e) => setBillingForm({ ...billingForm, billingEmail: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">GSTIN / Tax ID</label>
              <input value={billingForm.gstNumber} onChange={(e) => setBillingForm({ ...billingForm, gstNumber: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] mb-1">Country</label>
              <input value={billingForm.country} onChange={(e) => setBillingForm({ ...billingForm, country: e.target.value })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[var(--text-secondary)] mb-1">Billing Address</label>
              <input value={billingForm.billingAddress} onChange={(e) => setBillingForm({ ...billingForm, billingAddress: e.target.value })} className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Update Billing Details</button>
          </div>
        </form>
      </div>

      {/* D. Billing History Table */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="font-bold text-sm text-[var(--text-primary)]">D. Billing &amp; Invoice History</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                <th className="py-3 px-3">Invoice Number</th>
                <th className="py-3 px-3">Billing Date</th>
                <th className="py-3 px-3">Plan / Description</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Tax</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Method</th>
                <th className="py-3 px-3 text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {(data.invoices || []).length === 0 ? (
                <tr><td colSpan={8} className="py-8 text-center text-[var(--text-secondary)]">No billing invoices recorded yet.</td></tr>
              ) : (
                (data.invoices || []).map((inv: any) => (
                  <tr key={inv.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="py-3 px-3 font-mono font-semibold text-[var(--text-primary)]">{inv.invoiceNumber}</td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{inv.date || '—'}</td>
                    <td className="py-3 px-3 text-[var(--text-primary)]">{inv.plan || inv.description}</td>
                    <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{formatINR(inv.amount)}</td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{formatINR(inv.tax || 0)}</td>
                    <td className="py-3 px-3"><span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">{inv.status}</span></td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{inv.paymentMethod || '—'}</td>
                    <td className="py-3 px-3 text-right">
                      <button type="button" onClick={() => handleDownloadPdf(inv)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                        <Download className="w-3 h-3" /> PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
