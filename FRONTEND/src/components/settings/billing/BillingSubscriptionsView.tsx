import React, { useState } from 'react';
import {
  Check,
  BarChart2,
  RefreshCw,
  XCircle,
  ShieldCheck,
  History,
  X,
} from 'lucide-react';
import api from '../../../utils/api';
import { formatINR } from '../../../utils/rbac';
import ModalPortal, { backdropCloseProps } from '../../ModalPortal';
import { billingStatusBadge, loadRazorpayCheckoutScript } from './billingUtils';

interface BillingSubscriptionsViewProps {
  data: any;
  onDataUpdated: (nextData: any, banner?: { type: 'success' | 'error'; text: string }) => void;
}

export default function BillingSubscriptionsView({ data, onDataUpdated }: BillingSubscriptionsViewProps) {
  const [billingCycleView, setBillingCycleView] = useState<'Monthly' | 'Annual'>(
    data?.subscription?.billingCycle === 'Annual' ? 'Annual' : 'Monthly'
  );
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelMode, setCancelMode] = useState<'immediate' | 'end_of_period'>('end_of_period');
  const [cancelReason, setCancelReason] = useState('');

  const sub = data?.subscription || {};
  const usage = data?.usage || {};
  const plans = data?.plans || [];
  const subHistory = data?.subscriptionHistory || [];
  const canManage = data?.canManageGateway !== false;

  const handlePlanSelect = async (plan: any) => {
    if (!canManage) {
      onDataUpdated(data, { type: 'error', text: 'Only Super Admin or Admin can modify organization subscriptions.' });
      return;
    }
    const currentPrice = Number(sub.priceMonthly || 0);
    const isPaidUpgrade = plan.priceMonthly > currentPrice && plan.priceMonthly > 0;

    setProcessingPlanId(plan.id);
    try {
      if (!isPaidUpgrade) {
        const res = await api.put('/settings/billing/plan', { planId: plan.id, billingCycle: billingCycleView });
        onDataUpdated(res.data?.data, {
          type: 'success',
          text: `Subscription updated to ${plan.name} (${billingCycleView}). Usage quotas refreshed.`,
        });
        setProcessingPlanId(null);
        return;
      }

      // Paid upgrade strictly requires Razorpay verified payment
      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded) {
        onDataUpdated(data, { type: 'error', text: 'Unable to load Razorpay Checkout script.' });
        setProcessingPlanId(null);
        return;
      }

      const orderRes = await api.post('/settings/billing/plan/upgrade-order', {
        planId: plan.id,
        billingCycle: billingCycleView,
      });
      const order = orderRes.data?.data;
      const rzp = new (window as any).Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'SR WEBWORKS ENTERPRISE BMS',
        description: `Upgrade to ${plan.name} (${billingCycleView})`,
        order_id: order.orderId,
        theme: { color: '#10B981' },
        modal: {
          ondismiss: () => setProcessingPlanId(null),
        },
        handler: async (resp: any) => {
          try {
            const verifyRes = await api.post('/settings/billing/plan/verify-upgrade', {
              planId: plan.id,
              billingCycle: billingCycleView,
              ...resp,
            });
            onDataUpdated(verifyRes.data?.data, {
              type: 'success',
              text: `Verified upgrade to ${plan.name} (${billingCycleView})! Payment ${resp.razorpay_payment_id} recorded.`,
            });
          } catch (vErr: any) {
            onDataUpdated(data, {
              type: 'error',
              text: vErr?.response?.data?.message || 'Razorpay upgrade signature verification failed.',
            });
          } finally {
            setProcessingPlanId(null);
          }
        },
      });
      rzp.on('payment.failed', (f: any) => {
        onDataUpdated(data, { type: 'error', text: f?.error?.description || 'Upgrade payment failed.' });
        setProcessingPlanId(null);
      });
      rzp.open();
    } catch (err: any) {
      onDataUpdated(data, {
        type: 'error',
        text: err?.response?.data?.message || 'Unable to process subscription plan change.',
      });
      setProcessingPlanId(null);
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/settings/billing/subscription-status', {
        action: 'cancel',
        mode: cancelMode,
        reason: cancelReason,
      });
      setCancelModalOpen(false);
      setCancelReason('');
      onDataUpdated(res.data?.data, {
        type: 'success',
        text:
          cancelMode === 'end_of_period'
            ? `Subscription scheduled to cancel at end of billing period (${sub.nextBillingDate || '—'}).`
            : 'Subscription cancelled immediately.',
      });
    } catch (err: any) {
      onDataUpdated(data, { type: 'error', text: err?.response?.data?.message || 'Cancellation failed.' });
    }
  };

  const handleRenew = async () => {
    try {
      const res = await api.post('/settings/billing/subscription-status', { action: 'renew' });
      onDataUpdated(res.data?.data, { type: 'success', text: 'Subscription renewed cleanly.' });
    } catch (err: any) {
      onDataUpdated(data, { type: 'error', text: err?.response?.data?.message || 'Renewal failed.' });
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Active Subscription Card */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">
              Active Organization Subscription
            </span>
            <h2 className="text-lg font-bold text-[var(--text-primary)] mt-2 flex items-center gap-2">
              {sub.planName}
              <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${billingStatusBadge(sub.status)}`}>
                {sub.status}
              </span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-[11px]">
              <div><span className="text-[var(--text-tertiary)]">Cycle: </span><strong className="text-[var(--text-primary)]">{sub.billingCycle || 'Monthly'}</strong></div>
              <div><span className="text-[var(--text-tertiary)]">Start Date: </span><strong className="text-[var(--text-primary)]">{sub.startDate || '—'}</strong></div>
              <div><span className="text-[var(--text-tertiary)]">Next Billing: </span><strong className="text-[var(--text-primary)]">{sub.nextBillingDate || sub.renewalDate || '—'}</strong></div>
              <div><span className="text-[var(--text-tertiary)]">Verification: </span><strong className="text-emerald-400">{data?.hasGatewayCredentials ? 'Razorpay Enforced' : 'Setup Required'}</strong></div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div>
              <span className="text-2xl font-bold text-[var(--text-primary)]">
                {formatINR(sub.billingCycle === 'Annual' ? (sub.priceAnnual ?? sub.priceMonthly * 10) : (sub.priceMonthly || 0))}
              </span>
              <span className="text-[var(--text-tertiary)]"> / {sub.billingCycle === 'Annual' ? 'yr' : 'mo'}</span>
            </div>
            {canManage && (
              <div className="flex gap-2">
                {sub.status !== 'Cancelled' ? (
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel Subscription
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRenew}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Renew Subscription
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Usage & Plan Quotas */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <BarChart2 className="w-4 h-4 text-[var(--color-primary)]" /> Workspace Usage &amp; Active Plan Quotas
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Maximum Users', used: usage.usersUsed || 0, limit: usage.usersLimit || 100, suffix: '' },
            { label: 'Storage Capacity', used: usage.storageUsedMb || 0, limit: usage.storageLimitMb || 51200, suffix: ' MB' },
            { label: 'API Quota', used: usage.apiUsed || 0, limit: usage.apiLimit || 250000, suffix: '' },
            { label: 'Monthly Records', used: usage.monthlyTransactionsUsed || 0, limit: usage.monthlyTransactionsLimit || 25000, suffix: '' },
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

      {/* 6 Plans Catalog */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Subscription Plans</div>
            <div className="text-[11px] text-[var(--text-tertiary)] flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Upgrades require verified Razorpay signature settlement before activating.
            </div>
          </div>
          <div className="flex rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-1">
            {(['Monthly', 'Annual'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycleView(cycle)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${billingCycleView === cycle ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]'}`}
              >
                {cycle}{cycle === 'Annual' ? ' (2 Months Free)' : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plans.map((plan: any) => {
            const current = sub.planId === plan.id && (sub.billingCycle || 'Monthly') === billingCycleView;
            const samePlanDifferentCycle = sub.planId === plan.id && (sub.billingCycle || 'Monthly') !== billingCycleView;
            const displayedPrice = billingCycleView === 'Annual' ? (plan.priceAnnual ?? plan.priceMonthly * 10) : plan.priceMonthly;
            const isUpgrade = plan.priceMonthly > Number(sub.priceMonthly || 0);

            return (
              <div key={plan.id} className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${current ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : 'border-[var(--border-color)] bg-[var(--bg-elevated)]'}`}>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">{plan.name}</span>
                    {current && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--color-primary)] text-[var(--text-on-primary)]">Current Plan</span>}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-xl font-bold text-[var(--text-primary)]">
                      {displayedPrice === 0 ? 'Free' : formatINR(displayedPrice)}
                    </span>
                    {displayedPrice > 0 && <span className="text-[11px] text-[var(--text-tertiary)]">/ {billingCycleView === 'Annual' ? 'yr' : 'mo'}</span>}
                  </div>
                  <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                    Monthly: {formatINR(plan.priceMonthly)} • Annual: {formatINR(plan.priceAnnual)}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-1.5">{plan.users} • {plan.storage}</div>
                  <div className="text-[10px] text-[var(--color-primary)] font-semibold mt-0.5">{plan.modules}</div>
                  <ul className="mt-3 space-y-1.5 pl-0 list-none text-[11px] text-[var(--text-secondary)]">
                    {(plan.features || []).map((f: string) => (
                      <li key={f} className="flex items-center gap-1.5"><Check className="w-3 h-3 text-emerald-400 shrink-0" /> {f}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={current || !canManage || processingPlanId === plan.id}
                  onClick={() => handlePlanSelect(plan)}
                  className={`w-full py-2 rounded-xl font-semibold border cursor-pointer disabled:opacity-60 ${
                    current
                      ? 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] cursor-default'
                      : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] border-none'
                  }`}
                >
                  {processingPlanId === plan.id
                    ? 'Opening Checkout...'
                    : current
                    ? 'Active Plan'
                    : samePlanDifferentCycle
                    ? `Switch to ${billingCycleView}`
                    : isUpgrade
                    ? `Upgrade via Razorpay`
                    : 'Downgrade / Switch Plan'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Subscription History */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
        <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
          <History className="w-4 h-4 text-[var(--color-primary)]" /> Subscription History
        </div>
        {subHistory.length === 0 ? (
          <div className="py-6 text-center text-[var(--text-tertiary)]">No subscription changes recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Plan &amp; Cycle</th>
                  <th className="py-2.5 px-3">Amount / Ref</th>
                  <th className="py-2.5 px-3">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {subHistory.map((h: any) => (
                  <tr key={h.id}>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{String(h.timestamp || '').slice(0, 16).replace('T', ' ')}</td>
                    <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)]">{h.action}</td>
                    <td className="py-2.5 px-3 text-[var(--text-secondary)]">{h.planName} ({h.billingCycle})</td>
                    <td className="py-2.5 px-3 font-mono text-[var(--color-primary)]">{h.amount ? formatINR(h.amount) : '—'} {h.paymentId ? `• ${h.paymentId}` : ''}</td>
                    <td className="py-2.5 px-3 text-[var(--text-tertiary)]">{h.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cancel Subscription Confirmation Modal */}
      {cancelModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setCancelModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-rose-300 m-0">Confirm Subscription Cancellation</h3>
                <button type="button" onClick={() => setCancelModalOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleConfirmCancel} className="space-y-3.5">
                <div className="space-y-2">
                  <label className="flex items-start gap-2 p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] cursor-pointer">
                    <input type="radio" name="cancelMode" checked={cancelMode === 'end_of_period'} onChange={() => setCancelMode('end_of_period')} className="mt-0.5 accent-[var(--color-primary)]" />
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">Cancel at End of Billing Period</div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">Keep active workspace quotas until {sub.nextBillingDate || 'period end'}.</div>
                    </div>
                  </label>
                  <label className="flex items-start gap-2 p-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] cursor-pointer">
                    <input type="radio" name="cancelMode" checked={cancelMode === 'immediate'} onChange={() => setCancelMode('immediate')} className="mt-0.5 accent-rose-500" />
                    <div>
                      <div className="font-bold text-rose-300">Cancel Immediately</div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">Stops billing renewal and marks subscription Cancelled right away.</div>
                    </div>
                  </label>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reason for Cancellation</label>
                  <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Optional audit note" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setCancelModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Keep Subscription</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-rose-500 text-white font-semibold cursor-pointer">Confirm Cancellation</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
