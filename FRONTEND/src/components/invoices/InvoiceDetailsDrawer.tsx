import React from 'react';
import {
  AlertCircle,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  Edit3,
  FileText,
  History,
  Mail,
  Phone,
  Printer,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { formatINR } from '../../utils/rbac';

export type InvoiceStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Sent'
  | 'Viewed'
  | 'Unpaid'
  | 'Partially Paid'
  | 'Paid'
  | 'Cancelled';

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceHistoryEntry {
  id?: string;
  action: string;
  details: string;
  actor?: string;
  timestamp: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  projectName: string;
  projectId?: string | number;
  invoiceDate: string;
  dueDate: string;
  billingAddress: string;
  gstNumber: string;
  taxMode?: 'cgst_sgst' | 'igst';
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  additionalCharges?: number;
  items: InvoiceLineItem[];
  discount: number;
  discountType: 'percent' | 'flat';
  gstRate: number;
  subtotal: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentTerms: string;
  template: string;
  notes: string;
  termsAndConditions?: string;
  attachmentName?: string;
  status: InvoiceStatus;
  isOverdue?: boolean;
  aiGenerated?: boolean;
  requiresApproval?: boolean;
  reminderSentAt?: string;
  paymentHistory?: Array<{
    paymentCode: string;
    receiptNumber: string;
    amount: number;
    paymentMethod: string;
    paymentDate: string;
  }>;
  history?: InvoiceHistoryEntry[];
}

export const invoiceStatusBadge = (status: string, isOverdue?: boolean) => {
  if (isOverdue && !['Paid', 'Cancelled', 'Draft'].includes(status)) {
    return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
  }
  switch (status) {
    case 'Paid':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'Partially Paid':
      return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
    case 'Sent':
    case 'Viewed':
      return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
    case 'Unpaid':
    case 'Pending Approval':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'Cancelled':
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    default:
      return 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]';
  }
};

interface InvoiceDetailsDrawerProps {
  invoice: InvoiceItem | null;
  matchedProject?: any;
  onClose: () => void;
  onEdit: (inv: InvoiceItem) => void;
  onSend: (inv: InvoiceItem) => void;
  onRemind: (inv: InvoiceItem) => void;
  onDuplicate: (inv: InvoiceItem) => void;
  onPrintPDF: (inv: InvoiceItem) => void;
}

export const InvoiceDetailsDrawer: React.FC<InvoiceDetailsDrawerProps> = ({
  invoice,
  matchedProject,
  onClose,
  onEdit,
  onSend,
  onRemind,
  onDuplicate,
  onPrintPDF,
}) => {
  if (!invoice) return null;

  const subtotal = Number(invoice.subtotal) || 0;
  const discountAmt =
    invoice.discountType === 'flat'
      ? Number(invoice.discount) || 0
      : (subtotal * (Number(invoice.discount) || 0)) / 100;
  const additional = Number(invoice.additionalCharges) || 0;
  const taxable = Math.max(0, subtotal - discountAmt + additional);
  const totalTax = Math.max(
    0,
    (Number(invoice.totalAmount) || 0) - taxable
  );
  const isIgst = invoice.taxMode === 'igst';
  const cgst = invoice.cgstAmount ?? (isIgst ? 0 : totalTax / 2);
  const sgst = invoice.sgstAmount ?? (isIgst ? 0 : totalTax / 2);
  const igst = invoice.igstAmount ?? (isIgst ? totalTax : 0);

  const canSend = invoice.status !== 'Paid' && invoice.status !== 'Cancelled';
  const canRemind = !['Paid', 'Cancelled', 'Draft'].includes(invoice.status);
  const milestones: Array<{ title: string; completed?: boolean }> =
    matchedProject?.milestones || [];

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
                  {invoice.invoiceNumber}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${invoiceStatusBadge(
                    invoice.status,
                    invoice.isOverdue
                  )}`}
                >
                  {invoice.isOverdue && !['Paid', 'Cancelled', 'Draft'].includes(invoice.status)
                    ? `${invoice.status} • Overdue`
                    : invoice.status}
                </span>
                {invoice.aiGenerated && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                    AI Draft
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mt-1 m-0">
                {invoice.clientName}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                {invoice.projectName || 'Standalone Invoice'} • Template: {invoice.template || 'Modern Enterprise'}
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

          {/* Scrollable Details Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {invoice.requiresApproval && invoice.status === 'Draft' && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-300 font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Approval required before dispatching this AI draft invoice to the client.
                </div>
                <button
                  type="button"
                  onClick={() => onSend(invoice)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold shrink-0 cursor-pointer"
                >
                  Approve & Send
                </button>
              </div>
            )}

            {/* 1. Invoice Info */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)] flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Issue Date
                </div>
                <div className="font-semibold text-[var(--text-primary)] mt-1">{invoice.invoiceDate}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)] flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Due Date
                </div>
                <div className={`font-semibold mt-1 ${invoice.isOverdue ? 'text-rose-400' : 'text-[var(--text-primary)]'}`}>
                  {invoice.dueDate}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Payment Terms</div>
                <div className="font-semibold text-[var(--text-primary)] mt-1">{invoice.paymentTerms || 'Net 30'}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Outstanding</div>
                <div className="font-bold text-amber-300 mt-1">{formatINR(invoice.balanceAmount)}</div>
              </div>
            </div>

            {/* 2. Client & Project Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-1.5">
                <div className="text-[10px] uppercase font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Client Details
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)]">{invoice.clientName}</div>
                {invoice.clientCompany && (
                  <div className="text-[var(--text-secondary)]">{invoice.clientCompany}</div>
                )}
                {invoice.clientEmail && (
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Mail className="w-3 h-3" /> {invoice.clientEmail}
                  </div>
                )}
                {invoice.clientPhone && (
                  <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Phone className="w-3 h-3" /> {invoice.clientPhone}
                  </div>
                )}
                <div className="text-[var(--text-secondary)]">{invoice.billingAddress || 'No billing address set'}</div>
                {invoice.gstNumber && (
                  <div className="font-mono text-[11px] text-[var(--text-primary)]">
                    GSTIN: {invoice.gstNumber}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
                <div className="text-[10px] uppercase font-bold text-[var(--color-primary)] flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" /> Project Information
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)]">
                  {invoice.projectName || 'Standalone Billing'}
                </div>
                {matchedProject?.projectCode && (
                  <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                    Project ID: {matchedProject.projectCode}
                  </div>
                )}
                {milestones.length > 0 && (
                  <div className="pt-1 space-y-1">
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Milestones</div>
                    {milestones.slice(0, 3).map((m, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <CheckCircle2 className={`w-3 h-3 ${m.completed ? 'text-emerald-400' : 'text-[var(--text-tertiary)]'}`} />
                        <span className="truncate">{m.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 3. Line Items & Tax Breakdown */}
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)] bg-[var(--bg-card)]">
                    <th className="py-2.5 px-3">Item / Service</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {(invoice.items || []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3 text-[var(--text-primary)] font-medium">{it.description}</td>
                      <td className="py-2.5 px-3 text-right text-[var(--text-secondary)]">{it.quantity}</td>
                      <td className="py-2.5 px-3 text-right text-[var(--text-secondary)]">{formatINR(it.unitPrice)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[var(--text-primary)]">
                        {formatINR((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]/60 space-y-1.5 text-xs">
                <div className="flex justify-between text-[var(--text-secondary)]">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discountAmt > 0 && (
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Discount</span>
                    <span>- {formatINR(discountAmt)}</span>
                  </div>
                )}
                {additional > 0 && (
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Additional Charges</span>
                    <span>+ {formatINR(additional)}</span>
                  </div>
                )}
                {isIgst ? (
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>IGST ({invoice.gstRate}%)</span>
                    <span>+ {formatINR(igst)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>CGST ({(invoice.gstRate || 0) / 2}%)</span>
                      <span>+ {formatINR(cgst)}</span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>SGST ({(invoice.gstRate || 0) / 2}%)</span>
                      <span>+ {formatINR(sgst)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between font-bold text-sm text-[var(--text-primary)] pt-2 border-t border-[var(--border-color)]">
                  <span>Grand Total</span>
                  <span>{formatINR(invoice.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>Amount Paid</span>
                  <span>{formatINR(invoice.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-amber-300 font-bold">
                  <span>Outstanding Balance</span>
                  <span>{formatINR(invoice.balanceAmount)}</span>
                </div>
              </div>
            </div>

            {/* 4. Payment History */}
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
              <div className="text-[11px] font-bold uppercase text-[var(--color-primary)] flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" /> Payment History
              </div>
              {(invoice.paymentHistory || []).length === 0 ? (
                <p className="text-[var(--text-tertiary)] m-0">No payments recorded against this invoice yet.</p>
              ) : (
                (invoice.paymentHistory || []).map((ph, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between py-2 border-b border-[var(--border-color)] last:border-0"
                  >
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {ph.paymentCode} • {ph.receiptNumber}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {ph.paymentDate} • {ph.paymentMethod}
                      </div>
                    </div>
                    <span className="text-emerald-400 font-bold">{formatINR(ph.amount)}</span>
                  </div>
                ))
              )}
            </div>

            {/* 5. Activity Timeline */}
            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
              <div className="text-[11px] font-bold uppercase text-[var(--color-primary)] flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Activity Timeline
              </div>
              {(invoice.history || []).length === 0 ? (
                <p className="text-[var(--text-tertiary)] m-0">No activity log recorded yet.</p>
              ) : (
                (invoice.history || []).map((h, idx) => (
                  <div key={h.id || idx} className="flex items-start justify-between gap-2 py-1.5 border-b border-[var(--border-color)] last:border-0">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{h.action}</div>
                      <div className="text-[var(--text-secondary)]">{h.details}</div>
                    </div>
                    <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                      {h.timestamp ? new Date(h.timestamp).toLocaleDateString('en-IN') : ''}
                    </span>
                  </div>
                ))
              )}
            </div>

            {(invoice.notes || invoice.termsAndConditions || invoice.attachmentName) && (
              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2">
                {invoice.notes && (
                  <div>
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Notes</div>
                    <p className="text-[var(--text-primary)] m-0 mt-0.5">{invoice.notes}</p>
                  </div>
                )}
                {invoice.termsAndConditions && (
                  <div>
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Terms & Conditions</div>
                    <p className="text-[var(--text-secondary)] m-0 mt-0.5">{invoice.termsAndConditions}</p>
                  </div>
                )}
                {invoice.attachmentName && (
                  <div className="flex items-center gap-1.5 text-[var(--color-primary)] font-semibold pt-1">
                    <FileText className="w-3.5 h-3.5" /> Attachment: {invoice.attachmentName}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Actions Footer */}
          <div className="px-6 py-3.5 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(invoice);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                type="button"
                disabled={!canSend}
                onClick={() => onSend(invoice)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 font-semibold disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> {invoice.requiresApproval ? 'Approve & Send' : 'Send'}
              </button>
              <button
                type="button"
                disabled={!canRemind}
                onClick={() => onRemind(invoice)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-semibold disabled:opacity-40 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" /> Remind
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(invoice)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
            </div>

            <button
              type="button"
              onClick={() => onPrintPDF(invoice)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

export const InvoiceDeleteModal: React.FC<{
  invoice: InvoiceItem | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ invoice, deleting, onClose, onConfirm }) => {
  if (!invoice) return null;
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
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Delete Invoice?</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 m-0">
                Permanently delete <strong className="text-[var(--text-primary)]">{invoice.invoiceNumber}</strong> for {invoice.clientName}?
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
              {deleting ? 'Deleting...' : 'Delete Invoice'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
