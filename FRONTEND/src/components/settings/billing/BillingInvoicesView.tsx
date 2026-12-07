import React, { useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit3,
  Download,
  Mail,
  Copy,
  XCircle,
  CreditCard,
  X,
  Trash2,
} from 'lucide-react';
import api from '../../../utils/api';
import { formatINR, printDocumentHTML, resolveMediaUrl } from '../../../utils/rbac';
import ModalPortal, { backdropCloseProps } from '../../ModalPortal';
import { billingStatusBadge } from './billingUtils';

interface BillingInvoicesViewProps {
  billingInfo: any;
  invoices: any[];
  clients: any[];
  onRefresh: (banner?: { type: 'success' | 'error'; text: string }) => Promise<void>;
}

const INVOICE_STATUSES = ['All', 'Draft', 'Sent', 'Viewed', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'] as const;

export default function BillingInvoicesView({ billingInfo, invoices, clients, onRefresh }: BillingInvoicesViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingInv, setEditingInv] = useState<any | null>(null);
  const [viewInv, setViewInv] = useState<any | null>(null);
  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [payTarget, setPayTarget] = useState<any | null>(null);
  const [payAmt, setPayAmt] = useState('');
  const [payMethod, setPayMethod] = useState('UPI');
  const [payGateway, setPayGateway] = useState('Gpay');
  const [payTxRef, setPayTxRef] = useState('');
  const [saving, setSaving] = useState(false);

  // Invoice Draft Form State
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientGstin, setClientGstin] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 86400000 * 15).toISOString().slice(0, 10));
  const [gstMode, setGstMode] = useState<'intra' | 'inter' | 'none'>(billingInfo?.gstEnabled ? 'intra' : 'none');
  const [taxPercent, setTaxPercent] = useState(String(billingInfo?.gstEnabled ? (billingInfo?.defaultGstPercent ?? 18) : 0));
  const [discountAmount, setDiscountAmount] = useState('0');
  const [paymentTerms, setPaymentTerms] = useState('Net 15');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<Array<{ description: string; quantity: number; unitPrice: number }>>([
    { description: 'Enterprise BMS Services', quantity: 1, unitPrice: 10000 },
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const effStatus = inv.effectiveStatus || inv.status || 'Draft';
      if (statusFilter !== 'All' && effStatus !== statusFilter) return false;
      if (q) {
        const hay = `${inv.invoiceNumber} ${inv.clientName} ${inv.projectName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, search, statusFilter]);

  const subtotal = items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unitPrice || 0), 0);
  const disc = Math.max(0, Number(discountAmount) || 0);
  const taxable = Math.max(0, subtotal - disc);
  const rate = billingInfo?.gstEnabled && gstMode !== 'none' ? Number(taxPercent || 0) : 0;
  const taxAmt = Number(((taxable * rate) / 100).toFixed(2));
  const cgst = gstMode === 'intra' ? Number((taxAmt / 2).toFixed(2)) : 0;
  const sgst = gstMode === 'intra' ? Number((taxAmt - cgst).toFixed(2)) : 0;
  const igst = gstMode === 'inter' ? taxAmt : 0;
  const grandTotal = Number((taxable + taxAmt).toFixed(2));

  const openCreate = () => {
    setEditingInv(null);
    setClientName('');
    setClientEmail('');
    setClientAddress('');
    setClientGstin('');
    setInvoiceDate(new Date().toISOString().slice(0, 10));
    setDueDate(new Date(Date.now() + 86400000 * 15).toISOString().slice(0, 10));
    setGstMode(billingInfo?.gstEnabled ? 'intra' : 'none');
    setTaxPercent(String(billingInfo?.gstEnabled ? (billingInfo?.defaultGstPercent ?? 18) : 0));
    setDiscountAmount('0');
    setPaymentTerms('Net 15');
    setNotes('');
    setItems([{ description: 'Enterprise Retainer / Project Deliverable', quantity: 1, unitPrice: 10000 }]);
    setFormOpen(true);
  };

  const openEditDraft = (inv: any) => {
    setEditingInv(inv);
    setClientName(inv.clientName || '');
    setClientEmail(inv.clientEmail || '');
    setClientAddress(inv.clientBillingAddress || inv.billingAddress || '');
    setClientGstin(inv.clientGstin || inv.gstNumber || '');
    setInvoiceDate((inv.invoiceDate || '').slice(0, 10) || new Date().toISOString().slice(0, 10));
    setDueDate((inv.dueDate || '').slice(0, 10) || new Date(Date.now() + 86400000 * 15).toISOString().slice(0, 10));
    setGstMode(inv.gstMode || (billingInfo?.gstEnabled ? 'intra' : 'none'));
    setTaxPercent(String(inv.taxPercent ?? inv.gstRate ?? 18));
    setDiscountAmount(String(inv.discountAmount ?? inv.discount ?? 0));
    setPaymentTerms(inv.paymentTerms || 'Net 15');
    setNotes(inv.notes || '');
    setItems(
      Array.isArray(inv.items) && inv.items.length > 0
        ? inv.items.map((x: any) => ({ description: x.description || 'Item', quantity: Number(x.quantity || 1), unitPrice: Number(x.unitPrice || x.rate || 0) }))
        : [{ description: inv.projectName || 'Services', quantity: 1, unitPrice: Number(inv.subtotal ?? inv.totalAmount ?? 0) }]
    );
    setFormOpen(true);
  };

  const handleSaveInvoice = async (e: React.FormEvent, asSent = false) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        clientName,
        clientEmail,
        clientBillingAddress: clientAddress,
        clientGstin,
        invoiceDate,
        dueDate,
        gstMode,
        taxPercent: rate,
        discountAmount: disc,
        subtotal: taxable,
        taxAmount: taxAmt,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        totalAmount: grandTotal,
        paymentTerms,
        notes,
        items,
        status: asSent ? 'Sent' : editingInv?.status || 'Draft',
      };
      if (editingInv) {
        await api.put(`/finance/invoices/${editingInv.id}`, payload);
      } else {
        await api.post('/finance/invoices', payload);
      }
      setFormOpen(false);
      await onRefresh({ type: 'success', text: `Invoice ${asSent ? 'finalized & marked Sent' : 'saved'} cleanly.` });
    } catch (err: any) {
      await onRefresh({ type: 'error', text: err?.response?.data?.message || 'Unable to save invoice.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = (inv: any) => {
    const lineRows = Array.isArray(inv.items) && inv.items.length > 0
      ? inv.items.map((it: any) => `<tr><td>${it.description}</td><td>${it.quantity || 1}</td><td>${formatINR(it.unitPrice || it.rate || 0)}</td><td>${formatINR((it.quantity || 1) * (it.unitPrice || it.rate || 0))}</td></tr>`).join('')
      : `<tr><td>${inv.projectName || inv.description || 'Enterprise Services'}</td><td>1</td><td>${formatINR(inv.subtotal ?? inv.totalAmount)}</td><td>${formatINR(inv.subtotal ?? inv.totalAmount)}</td></tr>`;

    printDocumentHTML(
      `Invoice-${inv.invoiceNumber}`,
      `<div class="header">
        <div>
          ${billingInfo?.logoUrl ? `<img src="${resolveMediaUrl(billingInfo.logoUrl)}" style="height:42px;margin-bottom:8px;" />` : ''}
          <div class="brand">${billingInfo?.billingName || 'SR WEBWORKS'}</div>
          <div>${billingInfo?.billingAddress || ''} ${billingInfo?.city || ''} ${billingInfo?.state || ''}</div>
          <div>GSTIN: ${billingInfo?.gstNumber || 'N/A'} • ${billingInfo?.billingEmail || ''}</div>
        </div>
        <div class="meta">
          <strong>Invoice #: ${inv.invoiceNumber}</strong><br/>
          Date: ${inv.invoiceDate || '—'}<br/>
          Due Date: ${inv.dueDate || '—'}<br/>
          Status: <strong>${inv.effectiveStatus || inv.status}</strong>
        </div>
      </div>
      <div style="margin-bottom:16px;">
        <strong>Billed To:</strong> ${inv.clientName}<br/>
        ${inv.clientBillingAddress || inv.billingAddress || ''}<br/>
        ${inv.clientGstin ? `Client GSTIN: ${inv.clientGstin}` : ''}
      </div>
      <table><thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead><tbody>${lineRows}</tbody></table>
      <div class="totals">
        <div><span>Subtotal</span><span>${formatINR(inv.subtotal ?? inv.totalAmount)}</span></div>
        ${Number(inv.discountAmount || 0) > 0 ? `<div><span>Discount</span><span>- ${formatINR(inv.discountAmount)}</span></div>` : ''}
        ${Number(inv.cgstAmount || 0) > 0 ? `<div><span>CGST</span><span>${formatINR(inv.cgstAmount)}</span></div>` : ''}
        ${Number(inv.sgstAmount || 0) > 0 ? `<div><span>SGST</span><span>${formatINR(inv.sgstAmount)}</span></div>` : ''}
        ${Number(inv.igstAmount || 0) > 0 ? `<div><span>IGST</span><span>${formatINR(inv.igstAmount)}</span></div>` : ''}
        <div class="grand"><span>Grand Total</span><span>${formatINR(inv.totalAmount)}</span></div>
        <div><span>Amount Paid</span><span>${formatINR(inv.paidAmount || 0)}</span></div>
        <div><span>Remaining Balance</span><span>${formatINR(inv.balanceAmount)}</span></div>
      </div>
      <div style="margin-top:20px;font-size:12px;color:#555;">
        <strong>Terms:</strong> ${inv.paymentTerms || 'Net 15'}<br/>
        ${inv.notes ? `<strong>Notes:</strong> ${inv.notes}` : ''}
      </div>`
    );
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setSaving(true);
    try {
      await api.post('/finance/payments', {
        clientName: payTarget.clientName,
        invoiceId: String(payTarget.id),
        invoiceNumber: payTarget.invoiceNumber,
        project: payTarget.projectName || '',
        amount: Number(payAmt),
        paymentMethod: payMethod,
        paymentGateway: payMethod === 'Cash' ? 'Manual' : payMethod === 'Bank Transfer' ? 'RazorPay' : payGateway,
        transactionId: payTxRef,
        status: 'Successful',
        paymentDate: new Date().toISOString().slice(0, 10),
      });
      setPayTarget(null);
      await onRefresh({ type: 'success', text: `Payment recorded against ${payTarget.invoiceNumber}.` });
    } catch (err: any) {
      await onRefresh({ type: 'error', text: err?.response?.data?.message || 'Payment failed validation.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCancelInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    try {
      await api.post(`/finance/invoices/${cancelTarget.id}/cancel`, { reason: cancelReason });
      setCancelTarget(null);
      setCancelReason('');
      await onRefresh({ type: 'success', text: `Invoice ${cancelTarget.invoiceNumber} cancelled cleanly.` });
    } catch (err: any) {
      await onRefresh({ type: 'error', text: err?.response?.data?.message || 'Failed to cancel invoice.' });
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]';

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--color-primary)]" /> Invoice Management &amp; Tax Ledger
          </h3>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
            Unique auto-numbering, Indian GST (CGST/SGST/IGST), immutable finalized totals &amp; audit trail.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Create Invoice
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice number, client or project..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
            {INVOICE_STATUSES.map((s) => <option key={s} value={s}>Status: {s}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
                <th className="py-3 px-3">Invoice #</th>
                <th className="py-3 px-3">Client</th>
                <th className="py-3 px-3">Dates</th>
                <th className="py-3 px-3">Tax Breakdown</th>
                <th className="py-3 px-3">Total</th>
                <th className="py-3 px-3">Balance</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-10 text-center text-[var(--text-tertiary)]">No invoices match current filters.</td></tr>
              ) : (
                filtered.map((inv) => {
                  const st = inv.effectiveStatus || inv.status || 'Draft';
                  const isDraft = st === 'Draft';
                  const canPay = !['Paid', 'Cancelled', 'Draft'].includes(st) && Number(inv.balanceAmount) > 0;
                  return (
                    <tr key={inv.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="py-3 px-3 font-mono font-bold text-[var(--color-primary)]">{inv.invoiceNumber}</td>
                      <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{inv.clientName}</td>
                      <td className="py-3 px-3 text-[11px] text-[var(--text-secondary)]">
                        <div>{inv.invoiceDate || '—'}</div>
                        <div className="text-[10px] text-[var(--text-tertiary)]">Due: {inv.dueDate || '—'}</div>
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[var(--text-secondary)]">
                        {formatINR(inv.taxAmount || 0)}
                        <div className="text-[10px] text-[var(--text-tertiary)]">
                          {Number(inv.igstAmount) > 0 ? `IGST ${formatINR(inv.igstAmount)}` : `CGST+SGST ${formatINR(Number(inv.cgstAmount || 0) + Number(inv.sgstAmount || 0))}`}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-[var(--text-primary)]">{formatINR(inv.totalAmount)}</td>
                      <td className="py-3 px-3 font-semibold text-amber-300">{formatINR(inv.balanceAmount)}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${billingStatusBadge(st)}`}>{st}</span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1">
                        <button type="button" onClick={() => setViewInv(inv)} title="View" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                        {isDraft && (
                          <button type="button" onClick={() => openEditDraft(inv)} title="Edit Draft" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--color-primary)] cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                        )}
                        <button type="button" onClick={() => handleDownloadPdf(inv)} title="Print / PDF" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"><Download className="w-3.5 h-3.5" /></button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.post(`/finance/invoices/${inv.id}/send`);
                            await onRefresh({ type: 'success', text: `Invoice ${inv.invoiceNumber} dispatched to client.` });
                          }}
                          title="Send Email"
                          className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-emerald-400 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.post(`/finance/invoices/${inv.id}/duplicate`);
                            await onRefresh({ type: 'success', text: `Duplicated ${inv.invoiceNumber} as new Draft.` });
                          }}
                          title="Duplicate"
                          className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {canPay && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTarget(inv);
                              setPayAmt(String(inv.balanceAmount || inv.totalAmount));
                              setPayTxRef(`TXN-${Date.now().toString().slice(-6)}`);
                            }}
                            title="Add Payment"
                            className="p-1.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {st !== 'Cancelled' && st !== 'Paid' && (
                          <button type="button" onClick={() => setCancelTarget(inv)} title="Cancel Invoice" className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"><XCircle className="w-3.5 h-3.5" /></button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Draft Invoice Modal */}
      {formOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-[var(--border-color)] pb-3">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{editingInv ? `Edit Draft ${editingInv.invoiceNumber}` : 'Create Enterprise GST Invoice'}</h3>
                <button type="button" onClick={() => setFormOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={(e) => handleSaveInvoice(e, false)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Name *</label>
                    <input
                      required
                      list="billing-clients-dl"
                      value={clientName}
                      onChange={(e) => {
                        setClientName(e.target.value);
                        const found = clients.find((c) => (c.clientName || '').toLowerCase() === e.target.value.toLowerCase());
                        if (found) {
                          setClientEmail(found.email || '');
                          setClientAddress(found.address || '');
                          setClientGstin(found.gstin || '');
                        }
                      }}
                      className={inputCls}
                    />
                    <datalist id="billing-clients-dl">{clients.map((c) => <option key={c.clientId} value={c.clientName} />)}</datalist>
                  </div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Email</label><input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className={inputCls} /></div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Billing Address</label><input value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} className={inputCls} /></div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Client GSTIN (Optional)</label><input value={clientGstin} onChange={(e) => setClientGstin(e.target.value.toUpperCase())} className={inputCls} /></div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Invoice Date</label><input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className={inputCls} /></div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Due Date</label><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} /></div>
                </div>

                {/* Line Items */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[var(--text-primary)]">Products / Services Line Items</span>
                    <button type="button" onClick={() => setItems([...items, { description: '', quantity: 1, unitPrice: 0 }])} className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold cursor-pointer">+ Add Item</button>
                  </div>
                  {items.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input required placeholder="Description" value={it.description} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} className={`${inputCls} col-span-6`} />
                      <input type="number" min="1" value={it.quantity} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, quantity: Number(e.target.value) } : x))} className={`${inputCls} col-span-2`} />
                      <input type="number" min="0" value={it.unitPrice} onChange={(e) => setItems(items.map((x, i) => i === idx ? { ...x, unitPrice: Number(e.target.value) } : x))} className={`${inputCls} col-span-3`} />
                      <button type="button" onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))} className="col-span-1 text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5 mx-auto" /></button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Discount (INR)</label><input type="number" min="0" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} className={inputCls} /></div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">GST Mode</label>
                    <select disabled={!billingInfo?.gstEnabled} value={gstMode} onChange={(e) => setGstMode(e.target.value as any)} className={inputCls}>
                      <option value="intra">Intra-State (CGST+SGST)</option>
                      <option value="inter">Inter-State (IGST)</option>
                      <option value="none">No Tax (0%)</option>
                    </select>
                  </div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Tax %</label><input type="number" min="0" max="28" disabled={!billingInfo?.gstEnabled || gstMode === 'none'} value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} className={inputCls} /></div>
                  <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment Terms</label><input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className={inputCls} /></div>
                </div>

                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5 grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <div><div className="text-[10px] text-[var(--text-tertiary)]">Taxable</div><div className="font-bold">{formatINR(taxable)}</div></div>
                  <div><div className="text-[10px] text-[var(--text-tertiary)]">CGST</div><div className="font-bold">{formatINR(cgst)}</div></div>
                  <div><div className="text-[10px] text-[var(--text-tertiary)]">SGST</div><div className="font-bold">{formatINR(sgst)}</div></div>
                  <div><div className="text-[10px] text-[var(--text-tertiary)]">IGST</div><div className="font-bold">{formatINR(igst)}</div></div>
                  <div><div className="text-[10px] text-[var(--text-tertiary)]">Grand Total</div><div className="font-bold text-emerald-400">{formatINR(grandTotal)}</div></div>
                </div>

                <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Notes</label><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Bank/UPI instructions or terms" className={inputCls} /></div>

                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                  <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] font-semibold cursor-pointer">Save Draft</button>
                  <button type="button" disabled={saving} onClick={(e) => handleSaveInvoice(e as any, true)} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer">Finalize &amp; Mark Sent</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* View Invoice Detail Modal */}
      {viewInv && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setViewInv(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{viewInv.invoiceNumber} — {viewInv.clientName}</h3>
                <button type="button" onClick={() => setViewInv(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-elevated)] p-3.5">
                <div>Total: <strong>{formatINR(viewInv.totalAmount)}</strong></div>
                <div>Paid: <strong className="text-emerald-400">{formatINR(viewInv.paidAmount)}</strong></div>
                <div>Remaining: <strong className="text-amber-300">{formatINR(viewInv.balanceAmount)}</strong></div>
                <div>Status: <strong>{viewInv.effectiveStatus || viewInv.status}</strong></div>
              </div>
              <div>
                <div className="font-bold text-[var(--text-primary)] mb-1.5">Audit Trail</div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {(viewInv.history || []).map((h: any, i: number) => (
                    <div key={i} className="rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-[11px]">
                      <strong>{h.action}</strong> — {h.details} <span className="text-[var(--text-tertiary)]">({String(h.timestamp || '').slice(0, 16)})</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => handleDownloadPdf(viewInv)} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Download PDF</button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Record Verified Payment Modal */}
      {payTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setPayTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Record Payment — {payTarget.invoiceNumber}</h3>
                <button type="button" onClick={() => setPayTarget(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleRecordPayment} className="space-y-3">
                <div><label className="block font-semibold mb-1">Amount (Max {formatINR(payTarget.balanceAmount)})</label><input type="number" required min="1" max={payTarget.balanceAmount} step="0.01" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className={inputCls} /></div>
                <div>
                  <label className="block font-semibold mb-1">Payment Method</label>
                  <select value={payMethod} onChange={(e) => { setPayMethod(e.target.value); setPayGateway(e.target.value === 'Cash' ? 'Manual' : e.target.value === 'Bank Transfer' ? 'RazorPay' : 'Gpay'); }} className={inputCls}>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                {payMethod === 'UPI' && (
                  <div>
                    <label className="block font-semibold mb-1">UPI Gateway</label>
                    <select value={payGateway} onChange={(e) => setPayGateway(e.target.value)} className={inputCls}>
                      <option value="Gpay">Gpay</option><option value="PAYTM">PAYTM</option><option value="PhonePe">PhonePe</option><option value="BHIM">BHIM</option>
                    </select>
                  </div>
                )}
                <div><label className="block font-semibold mb-1">Reference / UTR ID</label><input required value={payTxRef} onChange={(e) => setPayTxRef(e.target.value)} className={inputCls} /></div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setPayTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] cursor-pointer">Cancel</button>
                  <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer">Save Payment</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Cancel Invoice Modal */}
      {cancelTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setCancelTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <h3 className="text-base font-bold text-rose-300 m-0">Cancel {cancelTarget.invoiceNumber}?</h3>
              <form onSubmit={handleCancelInvoice} className="space-y-3">
                <input required placeholder="Mandatory cancellation audit reason..." value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className={inputCls} />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setCancelTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] cursor-pointer">Keep</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-rose-500 text-white font-semibold cursor-pointer">Confirm Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
