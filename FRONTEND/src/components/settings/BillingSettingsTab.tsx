import React, { useEffect, useState } from 'react';
import { CreditCard, Check, Download, AlertTriangle, Trash2, Plus, BarChart2 } from 'lucide-react';
import api from '../../utils/api';
import { formatINR, printDocumentHTML } from '../../utils/rbac';

export default function BillingSettingsTab() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [billingForm, setBillingForm] = useState({
    billingName: '',
    billingEmail: '',
    gstNumber: '',
    billingAddress: '',
    country: 'India'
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
      if (d?.billingInfo) {
        setBillingForm({
          billingName: d.billingInfo.billingName || '',
          billingEmail: d.billingInfo.billingEmail || '',
          gstNumber: d.billingInfo.gstNumber || '',
          billingAddress: d.billingInfo.billingAddress || '',
          country: d.billingInfo.country || 'India'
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
      const res = await api.put('/settings/billing/plan', { planId, billingCycle: data?.subscription?.billingCycle || 'Monthly' });
      setData(res.data?.data);
      setBanner({
        type: 'success',
        text: res.data?.data?.hasGatewayCredentials
          ? `Subscription updated to ${res.data.data.subscription.planName}.`
          : `Plan updated to ${res.data.data.subscription.planName} (Payment gateway not connected — no charge processed).`
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to update subscription plan.' });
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
      setBanner({ type: 'success', text: 'Payment method added.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Cannot add payment method.' });
    }
  };

  const handleDownloadPdf = (inv: any) => {
    printDocumentHTML(
      `Invoice-${inv.invoiceNumber}`,
      `<div class="header"><div><div class="brand">${billingForm.billingName || 'SR WEBWORKS'}</div><div>${billingForm.billingEmail}</div></div><div class="meta">Invoice #: <strong>${inv.invoiceNumber}</strong><br/>Date: ${inv.date || '-'}<br/>Status: ${inv.status}</div></div>
      <table><thead><tr><th>Description</th><th>Amount</th></tr></thead><tbody><tr><td>${inv.description}</td><td>${formatINR(inv.amount)}</td></tr></tbody></table>`
    );
  };

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-secondary)]">
        Loading billing overview...
      </div>
    );
  }

  const sub = data.subscription || {};
  const usage = data.usage || {};

  return (
    <div className="space-y-5">
      {banner && (
        <div className={`px-4 py-2.5 rounded-xl text-xs font-medium border ${ banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300' }`}>
          {banner.text}
        </div>
      )}

      {!data.hasGatewayCredentials && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Payment Gateway Not Connected:</strong> Live card processing and auto-billing remain disabled until valid Razorpay or Stripe credentials are connected in <strong>Settings → Integrations</strong>.
          </div>
        </div>
      )}

      {/* Current Subscription */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">
              Current Subscription
            </span>
            <h2 className="text-lg font-bold text-[var(--text-primary)] mt-2 m-0">{sub.planName}</h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-1 m-0">
              Status: <span className="text-emerald-400 font-semibold">{sub.status}</span> • Renewal Date: <span className="text-[var(--text-primary)]">{sub.renewalDate}</span>
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-2xl font-bold text-[var(--text-primary)]">{formatINR(sub.priceMonthly || 0)}</div>
            <div className="text-xs text-[var(--text-tertiary)]">per {sub.billingCycle === 'Yearly' ? 'year' : 'month'}</div>
          </div>
        </div>
      </div>

      {/* Usage & Limits */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
          <BarChart2 className="w-4 h-4 text-[var(--color-primary)]" /> Usage & Limits
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Team Users', used: usage.usersUsed || 0, limit: usage.usersLimit || 100, suffix: '' },
            { label: 'BMS Leads', used: usage.leadsUsed || 0, limit: usage.leadsLimit || 50000, suffix: '' },
            { label: 'Uploads Storage', used: usage.storageUsedMb || 0, limit: usage.storageLimitMb || 51200, suffix: ' MB' }
          ].map((u) => {
            const pct = Math.min(100, Math.round((u.used / Math.max(1, u.limit)) * 100));
            return (
              <div key={u.label} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{u.label}</span>
                  <span className="font-semibold text-[var(--text-primary)]">{u.used}{u.suffix} / {u.limit}{u.suffix}</span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Subscription Plans */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="text-[14px] font-semibold text-[var(--text-primary)]">Subscription Plans</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(data.plans || []).map((plan: any) => {
            const current = sub.planId === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${ current ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : 'border-[var(--border-color)] bg-[var(--bg-main)]' }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--text-primary)]">{plan.name}</span>
                    {current && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--color-primary)] text-[var(--text-on-primary)]">Active</span>}
                  </div>
                  <div className="text-xl font-bold text-[var(--text-primary)] mt-2">{formatINR(plan.priceMonthly)}<span className="text-xs font-normal text-[var(--text-tertiary)]">/mo</span></div>
                  <div className="text-[11px] text-[var(--text-tertiary)] mt-1">{plan.users} • {plan.leads} • {plan.storage}</div>
                  <ul className="mt-3 space-y-1.5 pl-0 list-none text-xs text-[var(--text-secondary)]">
                    {(plan.features || []).map((f: string) => (
                      <li key={f} className="flex items-center gap-1.5"><Check className="w-3 h-3 text-emerald-400 shrink-0" /> {f}</li>
                    ))}
                  </ul>
                </div>
                <button
                  disabled={current}
                  onClick={() => handlePlanChange(plan.id)}
                  className={`w-full py-2 rounded-xl text-xs font-semibold border cursor-pointer ${ current ? 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] cursor-default' : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] border-none' }`}
                >
                  {current ? 'Current Plan' : plan.priceMonthly > (sub.priceMonthly || 0) ? 'Upgrade Plan' : 'Downgrade Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Methods & Billing Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
              <CreditCard className="w-4 h-4 text-[var(--color-primary)]" /> Payment Methods
            </div>
            <button
              onClick={() => setShowAddPm((p) => !p)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--color-primary)] text-[var(--color-primary)] text-xs font-semibold bg-transparent cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Method
            </button>
          </div>

          {showAddPm && (
            <form onSubmit={handleAddPm} className="p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-3">
              <input required placeholder="Enter label" value={pmForm.label} onChange={(e) => setPmForm({ ...pmForm, label: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              <div className="grid grid-cols-3 gap-2">
                <select value={pmForm.type} onChange={(e) => setPmForm({ ...pmForm, type: e.target.value })} className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                </select>
                <input required maxLength={4} placeholder="Enter last 4 digits" value={pmForm.last4} onChange={(e) => setPmForm({ ...pmForm, last4: e.target.value })} className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                <input placeholder="Enter expiry" value={pmForm.expiry} onChange={(e) => setPmForm({ ...pmForm, expiry: e.target.value })} className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
              </div>
              <button type="submit" className="w-full py-2 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer">
                Save Tokenized Method
              </button>
            </form>
          )}

          {(data.paymentMethods || []).length === 0 ? (
            <div className="text-xs text-[var(--text-tertiary)] py-6 text-center rounded-xl border border-dashed border-[var(--border-color)]">
              No payment methods saved.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.paymentMethods.map((pm: any) => (
                <div key={pm.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">{pm.label} •••• {pm.last4}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">{pm.type} {pm.expiry ? `• Exp ${pm.expiry}` : ''}</div>
                  </div>
                  <button
                    onClick={async () => {
                      const res = await api.delete(`/settings/billing/payment-methods/${pm.id}`);
                      setData(res.data?.data);
                    }}
                    className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400 bg-transparent border-none cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Billing Information Form */}
        <form onSubmit={handleSaveBillingInfo} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3.5">
          <div className="text-[14px] font-semibold text-[var(--text-primary)]">Billing Information</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Billing Name</label>
              <input placeholder="Enter billing name" value={billingForm.billingName} onChange={(e) => setBillingForm({ ...billingForm, billingName: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Billing Email</label>
              <input placeholder="Enter billing email" type="email" value={billingForm.billingEmail} onChange={(e) => setBillingForm({ ...billingForm, billingEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">GST / Tax ID</label>
              <input placeholder="Enter GST / tax ID" value={billingForm.gstNumber} onChange={(e) => setBillingForm({ ...billingForm, gstNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Country</label>
              <input placeholder="Enter country" value={billingForm.country} onChange={(e) => setBillingForm({ ...billingForm, country: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Billing Address</label>
            <input placeholder="Enter billing address" value={billingForm.billingAddress} onChange={(e) => setBillingForm({ ...billingForm, billingAddress: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
          </div>
          <div className="flex justify-end pt-1">
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer">
              Save Billing Info
            </button>
          </div>
        </form>
      </div>

      {/* Invoice History */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="text-[14px] font-semibold text-[var(--text-primary)]">Invoice History</div>
        <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--bg-main)] text-[var(--text-secondary)] border-b border-[var(--border-color)] uppercase text-[11px]">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {(data.invoices || []).length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-[var(--text-tertiary)]">No invoices recorded yet.</td></tr>
              ) : data.invoices.map((inv: any) => (
                <tr key={inv.id} className="hover:bg-[var(--bg-elevated)]/40">
                  <td className="py-3 px-4 font-mono text-[var(--color-primary)]">{inv.invoiceNumber}</td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">{inv.date || '-'}</td>
                  <td className="py-3 px-4 text-[var(--text-primary)]">{inv.description}</td>
                  <td className="py-3 px-4 font-semibold text-[var(--text-primary)]">{formatINR(inv.amount)}</td>
                  <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px]">{inv.status}</span></td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => handleDownloadPdf(inv)} className="inline-flex items-center gap-1 text-[var(--color-primary)] bg-transparent border-none cursor-pointer hover:underline">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
