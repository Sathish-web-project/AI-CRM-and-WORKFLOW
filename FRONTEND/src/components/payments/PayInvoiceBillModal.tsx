import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import api from '../../utils/api';
import { formatINR, resolveMediaUrl } from '../../utils/rbac';
import { InvoiceRef, PaymentRecord } from './PaymentDrawersAndModals';

export interface PaymentGatewayConfig {
  razorpay: {
    connected: boolean;
    keyId: string;
    mode: 'live' | 'test';
  };
  upiQr: {
    connected: boolean;
    upiId: string;
    payeeName: string;
    qrImageUrl: string;
    apps: string[];
  };
}

interface PayInvoiceBillModalProps {
  open: boolean;
  invoices: InvoiceRef[];
  gatewayConfig: PaymentGatewayConfig;
  currentUserName: string;
  onClose: () => void;
  onSuccess: (payment: PaymentRecord, message: string) => void;
}

const UPI_APPS = ['Gpay', 'PAYTM', 'PhonePe', 'BHIM'] as const;

function loadRazorpayCheckout(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PayInvoiceBillModal({
  open,
  invoices,
  gatewayConfig,
  currentUserName,
  onClose,
  onSuccess,
}: PayInvoiceBillModalProps) {
  const unpaidInvoices = useMemo(
    () =>
      invoices.filter(
        (inv) =>
          inv.status !== 'Paid' &&
          inv.status !== 'Cancelled' &&
          ((Number(inv.balanceAmount) || 0) > 0 || (Number(inv.totalAmount) || 0) > (Number(inv.paidAmount) || 0))
      ),
    [invoices]
  );

  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [payMode, setPayMode] = useState<'upi' | 'razorpay' | 'cash'>('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState<(typeof UPI_APPS)[number]>('Gpay');
  const [utrRef, setUtrRef] = useState('');
  const [notes, setNotes] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeInvoice = useMemo(
    () => unpaidInvoices.find((i) => String(i.id) === selectedInvoiceId) || unpaidInvoices[0] || null,
    [unpaidInvoices, selectedInvoiceId]
  );

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setUtrRef('');
    setNotes('');
    const first = unpaidInvoices[0];
    if (first) {
      setSelectedInvoiceId(String(first.id));
      const bal = Number(first.balanceAmount || (Number(first.totalAmount || 0) - Number(first.paidAmount || 0)));
      setAmountInput(String(bal > 0 ? bal : first.totalAmount || 0));
    } else {
      setSelectedInvoiceId('');
      setAmountInput('');
    }
  }, [open, unpaidInvoices.length]);

  if (!open) return null;

  const handleInvoiceChange = (id: string) => {
    setSelectedInvoiceId(id);
    const inv = unpaidInvoices.find((i) => String(i.id) === id);
    if (inv) {
      const bal = Number(inv.balanceAmount || (Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)));
      setAmountInput(String(bal > 0 ? bal : inv.totalAmount || 0));
    }
    setErrorMsg(null);
  };

  const outstanding = activeInvoice
    ? Math.max(0, Number(activeInvoice.balanceAmount || Number(activeInvoice.totalAmount || 0) - Number(activeInvoice.paidAmount || 0)))
    : 0;
  const numericAmount = Number(amountInput) || 0;

  const upiUri = `upi://pay?pa=${encodeURIComponent(gatewayConfig.upiQr.upiId)}&pn=${encodeURIComponent(
    gatewayConfig.upiQr.payeeName
  )}&am=${numericAmount > 0 ? numericAmount.toFixed(2) : ''}&cu=INR&tn=${encodeURIComponent(
    activeInvoice ? `Invoice ${activeInvoice.invoiceNumber}` : 'Invoice Payment'
  )}`;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(gatewayConfig.upiQr.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const validateBeforePay = () => {
    if (!activeInvoice) {
      setErrorMsg('Please select an unpaid or partially paid invoice bill.');
      return false;
    }
    if (numericAmount <= 0) {
      setErrorMsg('Payment amount must be greater than ₹0.');
      return false;
    }
    if (outstanding > 0 && numericAmount > outstanding) {
      setErrorMsg(`Amount exceeds outstanding invoice balance (${formatINR(outstanding)}).`);
      return false;
    }
    return true;
  };

  const handleUpiOrCashSubmit = async (status: 'Successful' | 'Pending') => {
    if (!validateBeforePay() || !activeInvoice) return;
    if (payMode === 'upi' && status === 'Successful' && !utrRef.trim()) {
      setErrorMsg('Enter the UPI Transaction / UTR Reference after scanning & paying, or click Save as Pending.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await api.post('/finance/payments', {
        paymentCode: `PAY-${Math.floor(10000 + Math.random() * 90000)}`,
        clientName: activeInvoice.clientName,
        invoiceId: String(activeInvoice.id),
        invoiceNumber: activeInvoice.invoiceNumber,
        project: activeInvoice.projectName || '',
        paymentDate: new Date().toISOString().slice(0, 10),
        amount: numericAmount,
        paymentMethod: payMode === 'cash' ? 'Cash' : 'UPI',
        paymentGateway: payMode === 'cash' ? 'Manual' : selectedUpiApp,
        transactionId: payMode === 'cash' ? '' : utrRef.trim() || `UPI-${Date.now().toString().slice(-8)}`,
        bankReference: payMode === 'upi' ? gatewayConfig.upiQr.upiId : '',
        receivedBy: currentUserName,
        status,
        remarks:
          notes.trim() ||
          (payMode === 'upi'
            ? `Paid invoice ${activeInvoice.invoiceNumber} via ${selectedUpiApp} (${gatewayConfig.upiQr.upiId})`
            : `Cash settlement for invoice ${activeInvoice.invoiceNumber}`),
      });
      if (res.data?.success) {
        onSuccess(
          res.data.data,
          `Invoice ${activeInvoice.invoiceNumber} payment (${formatINR(numericAmount)}) recorded as ${status}.`
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Unable to record invoice payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    if (!validateBeforePay() || !activeInvoice) return;
    if (!gatewayConfig.razorpay.connected) {
      setErrorMsg('Razorpay is not connected. Open Settings → Integrations → Razorpay Payment Gateway.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const loaded = await loadRazorpayCheckout();
      if (!loaded) {
        setErrorMsg('Could not load Razorpay Checkout script (check internet connection or browser blocker).');
        setSubmitting(false);
        return;
      }

      const orderRes = await api.post('/finance/payments/razorpay/order', {
        amount: numericAmount,
        invoiceId: String(activeInvoice.id),
        invoiceNumber: activeInvoice.invoiceNumber,
        clientName: activeInvoice.clientName,
        paymentMethod: 'Bank Transfer',
      });
      const order = orderRes.data?.data;
      if (!order?.orderId) {
        throw new Error('Failed to initialize Razorpay order');
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'SR WEBWORKS ENTERPRISE BMS',
        description: `Invoice Bill ${activeInvoice.invoiceNumber}`,
        order_id: order.orderId,
        prefill: {
          name: activeInvoice.clientName || currentUserName,
        },
        theme: {
          color: '#10B981',
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await api.post('/finance/payments/razorpay/verify', {
              ...response,
              invoiceId: String(activeInvoice.id),
              invoiceNumber: activeInvoice.invoiceNumber,
              clientName: activeInvoice.clientName,
              project: activeInvoice.projectName || '',
              amount: numericAmount,
              paymentMethod: 'Bank Transfer',
              paymentGateway: 'RazorPay',
              receivedBy: currentUserName,
              remarks: notes.trim() || `Paid invoice ${activeInvoice.invoiceNumber} via RazorPay`,
            });
            if (verifyRes.data?.success) {
              onSuccess(
                verifyRes.data.data,
                `RazorPay payment verified (${response.razorpay_payment_id}) & settled for ${activeInvoice.invoiceNumber}.`
              );
            }
          } catch (vErr: any) {
            setErrorMsg(vErr?.response?.data?.message || 'Razorpay signature verification failed.');
          } finally {
            setSubmitting(false);
          }
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', (failResp: any) => {
        setErrorMsg(failResp?.error?.description || 'Razorpay payment failed or was cancelled.');
        setSubmitting(false);
      });
      rzp.open();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to launch Razorpay Checkout.');
      setSubmitting(false);
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl max-h-[92vh] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center">
                <FileText className="w-4 h-4 text-[var(--color-primary)]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)] m-0">Pay Invoice Bill</h2>
                <p className="text-[11px] text-[var(--text-tertiary)] m-0">
                  Settle any open invoice via UPI QR (Gpay, PAYTM, PhonePe, BHIM), RazorPay Checkout, or Cash
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {errorMsg && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
                {errorMsg}
              </div>
            )}

            {unpaidInvoices.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-8 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="font-bold text-sm text-[var(--text-primary)]">All Invoices Are Settled</div>
                <p className="text-[var(--text-secondary)]">
                  There are no pending or partially paid invoice bills awaiting payment right now.
                </p>
              </div>
            ) : (
              <>
                {/* Step 1: Select Invoice & Amount */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                      Select Invoice Bill *
                    </label>
                    <select
                      value={selectedInvoiceId}
                      onChange={(e) => handleInvoiceChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold"
                    >
                      {unpaidInvoices.map((inv) => {
                        const bal = Math.max(
                          0,
                          Number(inv.balanceAmount || Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0))
                        );
                        return (
                          <option key={inv.id} value={String(inv.id)}>
                            {inv.invoiceNumber} — {inv.clientName} (Due: {formatINR(bal)})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                      Pay Amount (INR) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      max={outstanding > 0 ? outstanding : undefined}
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-bold"
                    />
                  </div>
                </div>

                {activeInvoice && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5">
                    <div>
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Client</div>
                      <div className="font-bold text-[var(--text-primary)] truncate">{activeInvoice.clientName}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Invoice Total</div>
                      <div className="font-bold text-[var(--text-primary)]">{formatINR(activeInvoice.totalAmount)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Already Paid</div>
                      <div className="font-bold text-emerald-400">{formatINR(activeInvoice.paidAmount)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Outstanding</div>
                      <div className="font-bold text-amber-300">{formatINR(outstanding)}</div>
                    </div>
                  </div>
                )}

                {/* Step 2: Choose Payment Method */}
                <div className="space-y-2">
                  <label className="block font-semibold text-[var(--text-secondary)]">
                    Choose Payment Method &amp; Gateway
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPayMode('upi')}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        payMode === 'upi'
                          ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--text-primary)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                        <QrCode className="w-4 h-4 text-[var(--color-primary)]" /> UPI Scan &amp; Pay QR
                      </div>
                      <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                        Gpay, PAYTM, PhonePe, BHIM
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPayMode('razorpay')}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        payMode === 'razorpay'
                          ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--text-primary)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                        <CreditCard className="w-4 h-4 text-[var(--color-primary)]" /> Bank Transfer / RazorPay
                      </div>
                      <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                        {gatewayConfig.razorpay.connected
                          ? `Connected (${gatewayConfig.razorpay.mode.toUpperCase()})`
                          : 'Configure in Settings'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPayMode('cash')}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        payMode === 'cash'
                          ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--text-primary)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                        <Wallet className="w-4 h-4 text-[var(--color-primary)]" /> Cash (Manual)
                      </div>
                      <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                        Manual cash receipt settlement
                      </div>
                    </button>
                  </div>
                </div>

                {/* Method Specific Panel */}
                {payMode === 'upi' && (
                  <div className="rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--bg-elevated)] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-5 flex flex-col items-center gap-2.5">
                      <div className="w-52 h-52 rounded-2xl bg-white p-2 border border-[var(--border-color)] shadow-md flex items-center justify-center overflow-hidden">
                        <img
                          src={resolveMediaUrl(gatewayConfig.upiQr.qrImageUrl)}
                          alt={`UPI QR ${gatewayConfig.upiQr.upiId}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                        <span className="font-mono text-[11px] font-bold text-[var(--text-primary)]">
                          {gatewayConfig.upiQr.upiId}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="text-[var(--color-primary)] cursor-pointer p-0.5"
                          title="Copy UPI ID"
                        >
                          {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="text-[10px] text-[var(--text-tertiary)]">
                        Payee: <strong className="text-[var(--text-secondary)]">{gatewayConfig.upiQr.payeeName}</strong>
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-3.5">
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">
                          Select UPI App Gateway *
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {UPI_APPS.map((app) => (
                            <button
                              key={app}
                              type="button"
                              onClick={() => setSelectedUpiApp(app)}
                              className={`px-3.5 py-1.5 rounded-xl font-bold border cursor-pointer transition-all ${
                                selectedUpiApp === app
                                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {app}
                            </button>
                          ))}
                        </div>
                      </div>

                      <a
                        href={upiUri}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] font-semibold hover:opacity-90"
                      >
                        <Smartphone className="w-3.5 h-3.5" /> Open {selectedUpiApp} / UPI App ({formatINR(numericAmount)})
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                          UPI Transaction ID / UTR Reference
                        </label>
                        <input
                          value={utrRef}
                          onChange={(e) => setUtrRef(e.target.value)}
                          placeholder="Enter 12-digit UTR or UPI ref after paying"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-mono text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Notes (Optional)</label>
                        <input
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Invoice settlement note"
                          className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {payMode === 'razorpay' && (
                  <div className="rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--bg-elevated)] p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" /> RazorPay Checkout Integration
                        </div>
                        <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                          Creates a verified Razorpay Order using your connected account &amp; verifies HMAC-SHA256 payment signature before marking the invoice paid.
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                          gatewayConfig.razorpay.connected
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {gatewayConfig.razorpay.connected
                          ? `Active Key: ${gatewayConfig.razorpay.keyId}`
                          : 'Disconnected'}
                      </span>
                    </div>

                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Notes (Optional)</label>
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={`Settlement for ${activeInvoice?.invoiceNumber || 'Invoice'}`}
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}

                {payMode === 'cash' && (
                  <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-5 space-y-3">
                    <div className="font-bold text-[var(--text-primary)]">Manual Cash Invoice Settlement</div>
                    <p className="text-[11px] text-[var(--text-tertiary)]">
                      Records cash payment received by <strong>{currentUserName}</strong> under gateway <strong>Manual</strong> and updates the invoice balance immediately.
                    </p>
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Cash Receipt / Note</label>
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Cash counter reference or remarks"
                        className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="px-6 py-4 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>

            {unpaidInvoices.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {payMode === 'upi' && (
                  <>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUpiOrCashSubmit('Pending')}
                      className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-xs font-semibold text-[var(--color-primary)] cursor-pointer disabled:opacity-50"
                    >
                      Save as Pending
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUpiOrCashSubmit('Successful')}
                      className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? 'Recording...' : `Confirm ${selectedUpiApp} Payment`}
                    </button>
                  </>
                )}

                {payMode === 'razorpay' && (
                  <button
                    type="button"
                    disabled={submitting || !gatewayConfig.razorpay.connected}
                    onClick={handleRazorpayCheckout}
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Opening RazorPay...' : `Pay ${formatINR(numericAmount)} via RazorPay`}
                  </button>
                )}

                {payMode === 'cash' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleUpiOrCashSubmit('Successful')}
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Recording...' : `Record Cash Payment (${formatINR(numericAmount)})`}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
