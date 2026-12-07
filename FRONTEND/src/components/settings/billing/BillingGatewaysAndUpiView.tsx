import React, { useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  FlaskConical,
  Copy,
  Check,
  Plus,
  Star,
  Trash2,
  Power,
  Upload,
  Lock,
  History,
  X,
} from 'lucide-react';
import api, { API_BASE_URL } from '../../../utils/api';
import { formatINR, resolveMediaUrl } from '../../../utils/rbac';
import PasswordInput from '../../PasswordInput';
import ModalPortal, { backdropCloseProps } from '../../ModalPortal';
import { billingStatusBadge } from './billingUtils';

interface BillingGatewaysAndUpiViewProps {
  data: any;
  onDataUpdated: (nextData: any, banner?: { type: 'success' | 'error'; text: string }) => void;
}

const UpiBrandLogo: React.FC<{ id: 'gpay' | 'phonepe' | 'paytm' | 'bhim' }> = ({ id }) => {
  if (id === 'gpay') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0">
        <rect width="40" height="40" rx="10" fill="#182C23" stroke="#2D5242" />
        <text x="20" y="24" textAnchor="middle" fill="#34D399" fontSize="11" fontWeight="800">GPay</text>
      </svg>
    );
  }
  if (id === 'phonepe') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0">
        <rect width="40" height="40" rx="10" fill="#1E1B3A" stroke="#5B4B8A" />
        <text x="20" y="24" textAnchor="middle" fill="#C4B5FD" fontSize="9.5" fontWeight="800">Pe</text>
      </svg>
    );
  }
  if (id === 'paytm') {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0">
        <rect width="40" height="40" rx="10" fill="#0F2B3D" stroke="#00BAF2" />
        <text x="20" y="24" textAnchor="middle" fill="#38BDF8" fontSize="9.5" fontWeight="800">Paytm</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0">
      <rect width="40" height="40" rx="10" fill="#182C23" stroke="#F59E0B" />
      <text x="20" y="24" textAnchor="middle" fill="#FBBF24" fontSize="9.5" fontWeight="800">BHIM</text>
    </svg>
  );
};

export default function BillingGatewaysAndUpiView({ data, onDataUpdated }: BillingGatewaysAndUpiViewProps) {
  const canManage = data?.canManageGateway !== false;
  const rzp = data?.razorpaySummary || {};
  const upi = data?.upiSummary || {};
  const recentTx = (data?.dashboard?.recentTransactions || []).filter(
    (t: any) => String(t.paymentGateway || '').toLowerCase().includes('razorpay')
  );
  const changeHistory = data?.gatewayChangeHistory || [];

  const [keyId, setKeyId] = useState(rzp.keyId || '');
  const [keySecret, setKeySecret] = useState(rzp.hasSecret ? '••••••••SavedSecret' : '');
  const [webhookSecret, setWebhookSecret] = useState(rzp.webhookSecretMasked || '');
  const [rzpActive, setRzpActive] = useState(Boolean(rzp.active));
  const [supportedMethods, setSupportedMethods] = useState(
    rzp.supportedMethods || { card: true, netbanking: true, upi: true, wallet: false }
  );
  const [savingRzp, setSavingRzp] = useState(false);
  const [testingRzp, setTestingRzp] = useState(false);
  const [copiedHook, setCopiedHook] = useState(false);

  const [upiId, setUpiId] = useState(upi.upiId || 'sathishkumar978981@okaxis');
  const [payeeName, setPayeeName] = useState(upi.payeeName || 'Sathishkumar A');
  const [qrImageUrl, setQrImageUrl] = useState(upi.qrImageUrl || '/uploads/upi-qr-sathishkumar.jpg');
  const [upiApps, setUpiApps] = useState(upi.apps || { gpay: true, phonepe: true, paytm: true, bhim: true });
  const [instructions, setInstructions] = useState(
    data?.upiApps?.paymentInstructions ||
      'Scan the merchant QR or pay via GPay, PhonePe, Paytm, or BHIM UPI and enter your 12-digit UTR reference.'
  );
  const [savingUpi, setSavingUpi] = useState(false);

  const [showAddPm, setShowAddPm] = useState(false);
  const [pmForm, setPmForm] = useState({ label: '', type: 'Card', last4: '', expiry: '' });
  const [confirmDeletePm, setConfirmDeletePm] = useState<any | null>(null);

  const webhookUrl = `${API_BASE_URL}/finance/payments/razorpay/webhook`;

  const handleSaveRazorpay = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRzp(true);
    try {
      const res = await api.put('/settings/billing/razorpay', {
        keyId,
        keySecret,
        webhookSecret,
        active: rzpActive,
        supportedMethods,
      });
      onDataUpdated(res.data?.data, { type: 'success', text: 'Razorpay gateway configuration saved securely server-side.' });
    } catch (err: any) {
      onDataUpdated(data, { type: 'error', text: err?.response?.data?.message || 'Unable to save Razorpay configuration.' });
    } finally {
      setSavingRzp(false);
    }
  };

  const handleTestRazorpay = async () => {
    setTestingRzp(true);
    try {
      const res = await api.post('/settings/integrations/razorpay/test');
      const fresh = await api.get('/settings/billing');
      onDataUpdated(fresh.data?.data, {
        type: res.data?.success ? 'success' : 'error',
        text: res.data?.message || 'Razorpay connection test finished.',
      });
    } catch (err: any) {
      onDataUpdated(data, { type: 'error', text: err?.response?.data?.message || 'Razorpay connection test failed.' });
    } finally {
      setTestingRzp(false);
    }
  };

  const handleSaveUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUpi(true);
    try {
      const res = await api.put('/settings/billing/upi', {
        upiId,
        payeeName,
        qrImageUrl,
        ...upiApps,
        paymentInstructions: instructions,
      });
      onDataUpdated(res.data?.data, { type: 'success', text: 'UPI applications & merchant QR settings saved.' });
    } catch (err: any) {
      onDataUpdated(data, { type: 'error', text: err?.response?.data?.message || 'Failed to update UPI configuration.' });
    } finally {
      setSavingUpi(false);
    }
  };

  const handleAddPm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/settings/billing/payment-methods', pmForm);
      setPmForm({ label: '', type: 'Card', last4: '', expiry: '' });
      setShowAddPm(false);
      onDataUpdated(res.data?.data, { type: 'success', text: 'Payment method added.' });
    } catch (err: any) {
      onDataUpdated(data, { type: 'error', text: err?.response?.data?.message || 'Cannot add payment method.' });
    }
  };

  const handleConfirmDeletePm = async () => {
    if (!confirmDeletePm) return;
    try {
      const res = await api.delete(`/settings/billing/payment-methods/${confirmDeletePm.id}`);
      setConfirmDeletePm(null);
      onDataUpdated(res.data?.data, { type: 'success', text: 'Payment method removed.' });
    } catch (err: any) {
      setConfirmDeletePm(null);
      onDataUpdated(data, {
        type: 'error',
        text: err?.response?.data?.message || 'Cannot remove payment method referenced in transactions.',
      });
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]';

  return (
    <div className="space-y-5 text-xs">
      {!canManage && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center gap-2 text-amber-200">
          <Lock className="w-4 h-4 shrink-0" /> Gateway credentials &amp; payment method settings are restricted to Super Admin / Admin roles.
        </div>
      )}

      {/* A. Razorpay Integration */}
      <form onSubmit={handleSaveRazorpay} autoComplete="off" className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" /> A. Razorpay Primary Payment Gateway
            </div>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
              Secrets are encrypted &amp; stored strictly server-side; signatures &amp; webhooks verified with HMAC-SHA256.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold ${billingStatusBadge(rzp.connected ? 'Connected' : 'Error')}`}>
              {rzp.connected ? `Connected (${rzp.mode})` : 'Disconnected'}
            </span>
            {canManage && (
              <button
                type="button"
                onClick={handleTestRazorpay}
                disabled={testingRzp}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer disabled:opacity-50"
              >
                <FlaskConical className="w-3.5 h-3.5" /> {testingRzp ? 'Testing...' : 'Test Connection'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[var(--text-secondary)] font-semibold mb-1">Razorpay Key ID *</label>
            <input
              disabled={!canManage}
              autoComplete="off"
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
              placeholder="rzp_test_... or rzp_live_..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[var(--text-secondary)] font-semibold mb-1">Razorpay Key Secret *</label>
            <PasswordInput
              disabled={!canManage}
              autoComplete="new-password"
              value={keySecret}
              onChange={(e) => setKeySecret(e.target.value)}
              placeholder="Enter secret (masked server-side)"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-[var(--text-secondary)] font-semibold mb-1">Webhook Signing Secret</label>
            <PasswordInput
              disabled={!canManage}
              autoComplete="new-password"
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              placeholder="Webhook secret for signature check"
              className={inputCls}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-[var(--text-tertiary)]">Razorpay Webhook Endpoint URL (Idempotent)</div>
            <div className="font-mono text-[11px] text-[var(--color-primary)] truncate mt-0.5">{webhookUrl}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(webhookUrl);
              setCopiedHook(true);
              setTimeout(() => setCopiedHook(false), 1800);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer shrink-0"
          >
            {copiedHook ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} Copy URL
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)] font-semibold">
              <input type="checkbox" disabled={!canManage} checked={rzpActive} onChange={(e) => setRzpActive(e.target.checked)} className="accent-[var(--color-primary)]" />
              Gateway Active
            </label>
            {(['card', 'netbanking', 'upi', 'wallet'] as const).map((m) => (
              <label key={m} className="flex items-center gap-1.5 cursor-pointer text-[var(--text-secondary)] capitalize">
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={Boolean(supportedMethods[m])}
                  onChange={(e) => setSupportedMethods((p: any) => ({ ...p, [m]: e.target.checked }))}
                  className="accent-[var(--color-primary)]"
                />
                {m === 'upi' ? 'Razorpay UPI' : m}
              </label>
            ))}
          </div>
          {canManage && (
            <button type="submit" disabled={savingRzp} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-50">
              {savingRzp ? 'Saving...' : 'Save Razorpay Settings'}
            </button>
          )}
        </div>
      </form>

      {/* B. UPI Applications & QR */}
      <form onSubmit={handleSaveUpi} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-sm text-[var(--text-primary)]">B. UPI Applications (Powered by Razorpay UPI &amp; Merchant QR)</div>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
              Enable supported UPI apps and display verified merchant QR payment instructions to customers.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] text-[10px] font-bold">
            Razorpay UPI: {supportedMethods.upi && rzp.connected ? 'Active' : 'Configure Razorpay UPI'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { key: 'gpay' as const, label: 'Google Pay (GPay)' },
            { key: 'phonepe' as const, label: 'PhonePe' },
            { key: 'paytm' as const, label: 'Paytm' },
            { key: 'bhim' as const, label: 'BHIM UPI' },
          ].map((app) => {
            const enabled = Boolean(upiApps[app.key]);
            return (
              <div key={app.key} className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${enabled ? 'border-[var(--color-primary)]/40 bg-[var(--color-primary-soft)]/50' : 'border-[var(--border-color)] bg-[var(--bg-elevated)]'}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <UpiBrandLogo id={app.key} />
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--text-primary)] truncate">{app.label}</div>
                    <div className="text-[10px] text-[var(--text-tertiary)]">{enabled ? 'Enabled' : 'Disabled'}</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={!canManage}
                  checked={enabled}
                  onChange={(e) => setUpiApps((p: any) => ({ ...p, [app.key]: e.target.checked }))}
                  className="accent-[var(--color-primary)] w-4 h-4 cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
          <div className="md:col-span-3 flex flex-col items-center gap-2">
            <div className="w-32 h-32 rounded-xl bg-white p-1.5 border border-[var(--border-color)] flex items-center justify-center overflow-hidden">
              <img
                src={qrImageUrl.startsWith('data:') ? qrImageUrl : resolveMediaUrl(qrImageUrl)}
                alt="Merchant UPI QR"
                className="w-full h-full object-contain"
              />
            </div>
            {canManage && (
              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--color-primary)] cursor-pointer">
                <Upload className="w-3 h-3" /> Change QR
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => typeof reader.result === 'string' && setQrImageUrl(reader.result);
                    reader.readAsDataURL(f);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
          <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[var(--text-secondary)] font-semibold mb-1">Merchant UPI ID (VPA) *</label>
              <input disabled={!canManage} value={upiId} onChange={(e) => setUpiId(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-[var(--text-secondary)] font-semibold mb-1">Merchant Payee Name *</label>
              <input disabled={!canManage} value={payeeName} onChange={(e) => setPayeeName(e.target.value)} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[var(--text-secondary)] font-semibold mb-1">Customer Payment Instructions</label>
              <input disabled={!canManage} value={instructions} onChange={(e) => setInstructions(e.target.value)} className={inputCls} />
            </div>
            {canManage && (
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" disabled={savingUpi} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-50">
                  {savingUpi ? 'Saving...' : 'Save UPI & QR Configuration'}
                </button>
              </div>
            )}
          </div>
        </div>
      </form>

      {/* C. Saved Payment Methods & Razorpay Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[var(--color-primary)]" /> Saved Organization Payment Methods
            </div>
            {canManage && (
              <button type="button" onClick={() => setShowAddPm((p) => !p)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add Method
              </button>
            )}
          </div>

          {showAddPm && canManage && (
            <form onSubmit={handleAddPm} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
              <input required placeholder="Label (e.g. Corporate HDFC Visa)" value={pmForm.label} onChange={(e) => setPmForm({ ...pmForm, label: e.target.value })} className={inputCls} />
              <div className="grid grid-cols-3 gap-2">
                <select value={pmForm.type} onChange={(e) => setPmForm({ ...pmForm, type: e.target.value })} className={inputCls}>
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Account">Bank Account</option>
                </select>
                <input required maxLength={4} placeholder="Last 4" value={pmForm.last4} onChange={(e) => setPmForm({ ...pmForm, last4: e.target.value })} className={inputCls} />
                <input placeholder="MM/YY" value={pmForm.expiry} onChange={(e) => setPmForm({ ...pmForm, expiry: e.target.value })} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddPm(false)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Save</button>
              </div>
            </form>
          )}

          {(data?.paymentMethods || []).length === 0 ? (
            <p className="text-[var(--text-tertiary)] py-4">No saved billing methods added yet.</p>
          ) : (
            <div className="space-y-2">
              {(data.paymentMethods || []).map((pm: any) => (
                <div key={pm.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      {pm.label} •••• {pm.last4}
                      {pm.isActive === false && <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">Inactive</span>}
                    </div>
                    <div className="text-[10px] text-[var(--text-tertiary)]">{pm.type} {pm.expiry ? `• Exp ${pm.expiry}` : ''} {pm.isDefault ? '• Default' : ''}</div>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      {!pm.isDefault && pm.isActive !== false && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await api.put(`/settings/billing/payment-methods/${pm.id}/default`);
                            onDataUpdated(res.data?.data);
                          }}
                          className="px-2 py-1 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)] cursor-pointer"
                        >
                          <Star className="w-3 h-3 inline mr-0.5" /> Default
                        </button>
                      )}
                      <button
                        type="button"
                        title={pm.isActive === false ? 'Activate' : 'Deactivate'}
                        onClick={async () => {
                          const res = await api.put(`/settings/billing/payment-methods/${pm.id}/toggle`);
                          onDataUpdated(res.data?.data, { type: 'success', text: 'Payment method status updated.' });
                        }}
                        className="p-1.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => setConfirmDeletePm(pm)} className="p-1.5 text-rose-400 cursor-pointer" title="Remove">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--color-primary)]" /> Razorpay Transactions &amp; Config Log
          </div>
          {recentTx.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase text-[var(--text-tertiary)]">Recent Razorpay Settlements</div>
              {recentTx.slice(0, 4).map((t: any) => (
                <div key={t.id} className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3 py-2 flex justify-between">
                  <span>{t.clientName} • <span className="font-mono text-[var(--color-primary)]">{t.transactionId || t.paymentCode}</span></span>
                  <span className="font-bold text-emerald-400">{formatINR(t.amount)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            <div className="text-[10px] font-bold uppercase text-[var(--text-tertiary)]">Gateway Config Audit History</div>
            {changeHistory.length === 0 ? (
              <div className="text-[var(--text-tertiary)] py-3">No configuration changes logged yet.</div>
            ) : (
              changeHistory.slice(0, 8).map((c: any) => (
                <div key={c.id} className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3 py-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">{c.action}</span>
                    <span className="text-[10px] text-[var(--text-tertiary)]">{String(c.timestamp || '').slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">{c.details}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {confirmDeletePm && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setConfirmDeletePm(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-rose-300 m-0">Remove Payment Method?</h3>
                <button type="button" onClick={() => setConfirmDeletePm(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <p className="text-[var(--text-secondary)]">
                Are you sure you want to remove <strong>{confirmDeletePm.label} (•••• {confirmDeletePm.last4})</strong>? If it has been used in existing transactions, removal will be blocked and you can deactivate it instead.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setConfirmDeletePm(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                <button type="button" onClick={handleConfirmDeletePm} className="px-4 py-2 rounded-xl bg-rose-500 text-white font-semibold cursor-pointer">Remove Method</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
