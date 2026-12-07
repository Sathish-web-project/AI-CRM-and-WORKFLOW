import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  Mail,
  Phone,
  Printer,
  RotateCcw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import { formatINR } from '../../utils/rbac';

export type PaymentStatus =
  | 'Pending'
  | 'Processing'
  | 'Successful'
  | 'Failed'
  | 'Partially Refunded'
  | 'Refunded'
  | 'Cancelled'
  | 'Reversed';

export type PaymentMethod = 'UPI' | 'Cash' | 'Bank Transfer' | 'Card';
export type PaymentGateway =
  | 'Gpay'
  | 'PAYTM'
  | 'PhonePe'
  | 'BHIM'
  | 'RazorPay'
  | 'Razorpay'
  | 'Stripe'
  | 'Manual';

export interface PaymentHistoryEntry {
  id?: string;
  action: string;
  details: string;
  actor?: string;
  timestamp: string;
  referenceId?: string;
}

export interface PaymentRecord {
  id: string;
  paymentCode: string;
  receiptNumber: string;
  clientName: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  billingAddress?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  project?: string;
  projectId?: string;
  milestone?: string;
  paymentDate: string;
  amount: number;
  refundedAmount?: number;
  paymentMethod: PaymentMethod;
  transactionId: string;
  bankReference?: string;
  paymentGateway: PaymentGateway;
  receivedBy: string;
  status: PaymentStatus;
  remarks: string;
  internalRemarks?: string;
  attachmentName?: string;
  confirmationSent?: boolean;
  refundReason?: string;
  refundMethod?: string;
  refundReference?: string;
  refundDate?: string;
  history?: PaymentHistoryEntry[];
  createdAt?: string;
}

export interface InvoiceRef {
  id: string;
  invoiceNumber: string;
  clientName: string;
  projectName: string;
  invoiceDate?: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  paymentHistory?: Array<{
    paymentCode: string;
    receiptNumber: string;
    amount: number;
    paymentMethod: string;
    paymentDate: string;
  }>;
}

export const paymentStatusBadgeStyle = (status: string) => {
  switch (status) {
    case 'Successful':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'Pending':
    case 'Processing':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'Partially Refunded':
      return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
    case 'Refunded':
    case 'Reversed':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35';
    default:
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  }
};

export function numberToWordsINR(amount: number): string {
  const num = Math.floor(Math.max(0, Number(amount) || 0));
  if (num === 0) return 'Zero Rupees Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'NineTeen'.replace('N', 'n'),
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`.trim();
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const r = n % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`.trim();
  };

  let n = num;
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;

  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n) parts.push(threeDigits(n));

  return `${parts.join(' ')} Rupees Only`;
}

export const PaymentDetailsDrawer: React.FC<{
  payment: PaymentRecord | null;
  matchedInvoice?: InvoiceRef;
  onClose: () => void;
  onOpenReceipt: (p: PaymentRecord) => void;
  onOpenRefund: (p: PaymentRecord) => void;
  onEdit: (p: PaymentRecord) => void;
}> = ({ payment, matchedInvoice, onClose, onOpenReceipt, onOpenRefund, onEdit }) => {
  if (!payment) return null;

  const isGatewayConfirmed =
    payment.status === 'Successful' &&
    (payment.paymentGateway === 'RazorPay' ||
      payment.paymentGateway === 'Razorpay' ||
      payment.paymentGateway === 'Stripe');
  const refundableBalance = Math.max(
    0,
    (Number(payment.amount) || 0) - (Number(payment.refundedAmount) || 0)
  );
  const canRefund =
    (payment.status === 'Successful' || payment.status === 'Partially Refunded') &&
    refundableBalance > 0;

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-[2px] flex justify-end"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-start justify-between gap-3 shrink-0">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30">
                  {payment.paymentCode}
                </span>
                <span className="font-mono text-xs text-[var(--text-secondary)]">
                  {payment.receiptNumber}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${paymentStatusBadgeStyle(
                    payment.status
                  )}`}
                >
                  {payment.status}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mt-1 m-0">
                {formatINR(payment.amount)} — {payment.clientName}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                {payment.paymentDate} • {payment.paymentMethod} via {payment.paymentGateway}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {/* Payment Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Amount</div>
                <div className="text-base font-bold text-emerald-400 mt-1">{formatINR(payment.amount)}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Method</div>
                <div className="font-semibold text-[var(--text-primary)] mt-1">{payment.paymentMethod}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Gateway</div>
                <div className="font-semibold text-[var(--text-primary)] mt-1">{payment.paymentGateway}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Txn Reference</div>
                <div className="font-mono font-semibold text-[var(--text-primary)] mt-1 truncate" title={payment.transactionId}>
                  {payment.transactionId || '—'}
                </div>
              </div>
            </div>

            {/* Client & Invoice Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-1.5">
                <div className="text-[10px] uppercase font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Client Information
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)]">{payment.clientName}</div>
                {payment.clientCompany && <div className="text-[var(--text-secondary)]">{payment.clientCompany}</div>}
                {payment.clientEmail && (
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Mail className="w-3 h-3" /> {payment.clientEmail}
                  </div>
                )}
                {payment.clientPhone && (
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Phone className="w-3 h-3" /> {payment.clientPhone}
                  </div>
                )}
                {payment.billingAddress && (
                  <div className="text-[var(--text-secondary)]">{payment.billingAddress}</div>
                )}
              </div>

              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-1.5">
                <div className="text-[10px] uppercase font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Related Invoice & Project
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)]">
                  {payment.invoiceNumber || 'Direct Payment'}
                </div>
                {matchedInvoice && (
                  <div className="space-y-1 pt-1 text-[11px]">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Invoice Total:</span>
                      <span className="font-semibold text-[var(--text-primary)]">{formatINR(matchedInvoice.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Total Paid:</span>
                      <span className="font-semibold text-emerald-400">{formatINR(matchedInvoice.paidAmount)}</span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Remaining Balance:</span>
                      <span className="font-bold text-amber-300">{formatINR(matchedInvoice.balanceAmount)}</span>
                    </div>
                  </div>
                )}
                {payment.project && (
                  <div className="flex items-center gap-1.5 text-[var(--color-primary)] font-semibold pt-1">
                    <Briefcase className="w-3 h-3" /> {payment.project}
                  </div>
                )}
              </div>
            </div>

            {/* Received By & Remarks */}
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <User className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                  Received By: {payment.receivedBy}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <Calendar className="w-3 h-3" /> {payment.paymentDate}
                </span>
              </div>
              {payment.remarks && (
                <p className="text-[var(--text-secondary)] m-0 pt-1">{payment.remarks}</p>
              )}
              {payment.internalRemarks && (
                <div className="text-[11px] text-[var(--text-tertiary)] pt-1 border-t border-[var(--border-color)]">
                  Internal Note: {payment.internalRemarks}
                </div>
              )}
              {payment.attachmentName && (
                <div className="text-[11px] text-[var(--color-primary)] font-semibold">
                  Attachment: {payment.attachmentName}
                </div>
              )}
            </div>

            {/* Audit Timeline */}
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
              <div className="text-[11px] font-bold uppercase text-[var(--color-primary)] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Transaction Audit Timeline
              </div>
              {(payment.history || []).length === 0 ? (
                <p className="text-[var(--text-tertiary)] m-0">No audit trail entries recorded yet.</p>
              ) : (
                (payment.history || []).map((h, i) => (
                  <div key={h.id || i} className="flex items-start justify-between gap-3 py-1.5 border-b border-[var(--border-color)] last:border-0">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{h.action}</div>
                      <div className="text-[var(--text-secondary)]">{h.details}</div>
                      {h.actor && <div className="text-[10px] text-[var(--text-tertiary)]">By {h.actor}</div>}
                    </div>
                    <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                      {h.timestamp ? new Date(h.timestamp).toLocaleString('en-IN') : ''}
                    </span>
                  </div>
                ))
              )}
            </div>

            {isGatewayConfirmed && (
              <div className="rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 p-3 flex items-center gap-2 text-[var(--color-primary)] text-[11px] font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Confirmed gateway transaction: financial history is immutable. Use Initiate Refund for reversals.
              </div>
            )}
          </div>

          {/* Drawer Actions Footer */}
          <div className="px-6 py-3.5 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {!isGatewayConfirmed && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(payment);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Edit Details
                </button>
              )}
              {canRefund && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRefund(payment);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Initiate Refund
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReceipt(payment);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> View Receipt
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

export const PaymentReceiptModal: React.FC<{
  payment: PaymentRecord | null;
  onClose: () => void;
  onPrintPDF: (p: PaymentRecord) => void;
  onEmailReceipt: (p: PaymentRecord) => void;
}> = ({ payment, onClose, onPrintPDF, onEmailReceipt }) => {
  if (!payment) return null;
  const isProvisional = payment.status !== 'Successful';

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase text-[var(--color-primary)]">
                  SR WEBWORKS ENTERPRISE BMS
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  {isProvisional ? 'Provisional Payment Receipt' : 'Official Payment Receipt'}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] m-0">
                  {payment.receiptNumber} • {payment.paymentCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isProvisional && (
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-semibold">
              Provisional Receipt: Payment status is currently &ldquo;{payment.status}&rdquo; and awaiting final confirmation.
            </div>
          )}

          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Client Name</span>
              <span className="font-semibold text-[var(--text-primary)]">{payment.clientName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Invoice #</span>
              <span className="font-mono text-[var(--color-primary)]">{payment.invoiceNumber || 'Direct'}</span>
            </div>
            {payment.project && (
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Project</span>
                <span className="text-[var(--text-primary)]">{payment.project}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Method / Gateway</span>
              <span className="text-[var(--text-primary)]">{payment.paymentMethod} ({payment.paymentGateway})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Transaction Ref</span>
              <span className="font-mono text-[var(--text-primary)]">{payment.transactionId || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Payment Date</span>
              <span className="text-[var(--text-primary)]">{payment.paymentDate}</span>
            </div>
            <div className="flex justify-between text-base font-bold border-t border-[var(--border-color)] pt-2.5">
              <span>Amount Received</span>
              <span className="text-emerald-400">{formatINR(payment.amount)}</span>
            </div>
            <div className="text-[11px] text-[var(--text-tertiary)] italic pt-1">
              In Words: {numberToWordsINR(payment.amount)}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => onEmailReceipt(payment)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              {payment.confirmationSent ? 'Resend Receipt' : 'Email Receipt'}
            </button>
            <button
              type="button"
              onClick={() => onPrintPDF(payment)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Download / Print PDF
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

export const PaymentRefundModal: React.FC<{
  payment: PaymentRecord | null;
  processing: boolean;
  onClose: () => void;
  onConfirm: (
    payment: PaymentRecord,
    refundData: {
      refundAmount: number;
      reason: string;
      method: string;
      reference: string;
      refundDate: string;
    }
  ) => Promise<void>;
}> = ({ payment, processing, onClose, onConfirm }) => {
  const maxRefundable = payment
    ? Math.max(0, (Number(payment.amount) || 0) - (Number(payment.refundedAmount) || 0))
    : 0;

  const [refundAmount, setRefundAmount] = useState('');
  const [reason, setReason] = useState('');
  const [method, setMethod] = useState('Original Payment Method');
  const [reference, setReference] = useState('');
  const [refundDate, setRefundDate] = useState(new Date().toISOString().slice(0, 10));
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!payment) return;
    setRefundAmount(String(maxRefundable));
    setReason('');
    setMethod(payment.paymentMethod);
    setReference(`RFD-${Date.now().toString().slice(-6)}`);
    setRefundDate(new Date().toISOString().slice(0, 10));
    setErr(null);
  }, [payment, maxRefundable]);

  if (!payment) return null;

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(refundAmount) || 0;
    if (amt <= 0) {
      setErr('Refund amount must be greater than zero.');
      return;
    }
    if (amt > maxRefundable) {
      setErr(`Refund amount cannot exceed refundable balance (${formatINR(maxRefundable)}).`);
      return;
    }
    setErr(null);
    await onConfirm(payment, {
      refundAmount: amt,
      reason: reason.trim() || 'Refund initiated by administrator',
      method,
      reference,
      refundDate,
    });
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Initiate Payment Refund</h3>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
                {payment.paymentCode} • Max Refundable: <strong className="text-amber-300">{formatINR(maxRefundable)}</strong>
              </p>
            </div>
            <button type="button" onClick={onClose} className="p-1 text-[var(--text-secondary)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          {err && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold">
              {err}
            </div>
          )}

          <form onSubmit={submitRefund} className="space-y-3">
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Refund Amount (INR) *</label>
              <input
                type="number"
                min="1"
                max={maxRefundable}
                step="0.01"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="Enter refund amount"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Refund Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="Original Payment Method">Select refund method</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Refund Date</label>
                <DatePickerField value={refundDate} onChange={setRefundDate} placeholder="Enter refund date" />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Refund Reference</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Enter refund reference"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Refund Reason *</label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for refund"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50 cursor-pointer"
              >
                {processing ? 'Processing...' : 'Confirm Refund'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

export const PaymentDeleteModal: React.FC<{
  payment: PaymentRecord | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ payment, deleting, onClose, onConfirm }) => {
  if (!payment) return null;
  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Delete Payment Record?</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 m-0">
                Permanently remove <strong className="text-[var(--text-primary)]">{payment.paymentCode}</strong> ({formatINR(payment.amount)})? Any linked invoice balance will be automatically recalculated.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onConfirm}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Delete Record'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
