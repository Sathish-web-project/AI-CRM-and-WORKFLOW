import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  Eye,
  Download,
  Bell,
  PlusCircle,
  X,
} from 'lucide-react';
import api from '../../../utils/api';
import { formatINR, printDocumentHTML } from '../../../utils/rbac';
import ModalPortal, { backdropCloseProps } from '../../ModalPortal';
import { exportToExcelCSV } from './billingUtils';

interface BillingClientsViewProps {
  clientBillings: any[];
  invoices: any[];
  payments: any[];
  adjustments: any[];
  onNavigateSubTab: (tab: string) => void;
  onRefresh: (banner?: { type: 'success' | 'error'; text: string }) => Promise<void>;
}

export default function BillingClientsView({
  clientBillings,
  invoices,
  payments,
  adjustments,
  onNavigateSubTab,
  onRefresh,
}: BillingClientsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [adjTarget, setAdjTarget] = useState<any | null>(null);
  const [adjType, setAdjType] = useState<'credit_note' | 'debit_adjustment' | 'advance_payment'>('credit_note');
  const [adjAmount, setAdjAmount] = useState('');
  const [adjReason, setAdjReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientBillings.filter((c) => {
      if (!q) return true;
      return `${c.clientName} ${c.companyName} ${c.clientId} ${c.email}`.toLowerCase().includes(q);
    });
  }, [clientBillings, search]);

  const handleDownloadStatement = (c: any) => {
    const cInvs = invoices.filter((i) => String(i.clientName || '').toLowerCase() === String(c.clientName || '').toLowerCase());
    const cPays = payments.filter((p) => String(p.clientName || '').toLowerCase() === String(c.clientName || '').toLowerCase());
    printDocumentHTML(
      `Client-Statement-${c.clientName}`,
      `<div class="header"><div><div class="brand">Client Billing Statement</div><div>${c.companyName} (${c.clientId})</div><div>${c.email} ${c.phone}</div></div><div class="meta">Total Invoiced: <strong>${formatINR(c.totalInvoiced)}</strong><br/>Received: ${formatINR(c.totalReceived)}<br/>Outstanding: <strong>${formatINR(c.outstandingBalance)}</strong></div></div>
      <h3>Invoices (${cInvs.length})</h3>
      <table><thead><tr><th>Invoice #</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead><tbody>${cInvs.map((i) => `<tr><td>${i.invoiceNumber}</td><td>${i.invoiceDate || '—'}</td><td>${formatINR(i.totalAmount)}</td><td>${formatINR(i.paidAmount)}</td><td>${formatINR(i.balanceAmount)}</td><td>${i.effectiveStatus || i.status}</td></tr>`).join('')}</tbody></table>
      <h3>Payments (${cPays.length})</h3>
      <table><thead><tr><th>Code</th><th>Date</th><th>Method / Gateway</th><th>Amount</th><th>Status</th></tr></thead><tbody>${cPays.map((p) => `<tr><td>${p.paymentCode}</td><td>${p.paymentDate}</td><td>${p.paymentMethod} (${p.paymentGateway})</td><td>${formatINR(p.amount)}</td><td>${p.status}</td></tr>`).join('')}</tbody></table>`
    );
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjTarget) return;
    try {
      await api.post('/settings/billing/clients/adjustments', {
        clientName: adjTarget.clientName,
        clientKey: String(adjTarget.clientName || '').toLowerCase(),
        type: adjType,
        amount: Number(adjAmount),
        reason: adjReason,
      });
      setAdjTarget(null);
      setAdjAmount('');
      setAdjReason('');
      await onRefresh({ type: 'success', text: `Recorded ledger adjustment for ${adjTarget.clientName}.` });
    } catch (err: any) {
      await onRefresh({ type: 'error', text: err?.response?.data?.message || 'Unable to save adjustment.' });
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]';

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--color-primary)]" /> Client-Wise Billing &amp; Receivables Ledger
          </h3>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
            Track invoiced totals, collections, advances, credit notes, debit adjustments &amp; client statements.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportToExcelCSV(
              'sr-webworks-client-billing',
              ['Client ID', 'Client Name', 'Email', 'Invoices', 'Total Invoiced', 'Received', 'Outstanding', 'Overdue', 'Last Payment'],
              filtered.map((c) => [c.clientId, c.clientName, c.email, c.invoiceCount, c.totalInvoiced, c.totalReceived, c.outstandingBalance, c.overdueAmount, c.lastPaymentDate || '-'])
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export Client Summary
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search client name, ID, company, or email..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
                <th className="py-3 px-3">Client / ID</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3">Invoices</th>
                <th className="py-3 px-3">Total Invoiced</th>
                <th className="py-3 px-3">Received</th>
                <th className="py-3 px-3">Outstanding</th>
                <th className="py-3 px-3">Overdue</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-10 text-center text-[var(--text-tertiary)]">No client billing records found.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.clientId + c.clientName} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="py-3 px-3">
                      <div className="font-bold text-[var(--text-primary)]">{c.clientName}</div>
                      <div className="text-[10px] font-mono text-[var(--color-primary)]">{c.clientId} • {c.companyName}</div>
                    </td>
                    <td className="py-3 px-3 text-[11px] text-[var(--text-secondary)]">
                      <div>{c.email || '—'}</div>
                      <div className="text-[10px] text-[var(--text-tertiary)]">{c.phone || '—'}</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{c.invoiceCount}</td>
                    <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{formatINR(c.totalInvoiced)}</td>
                    <td className="py-3 px-3 font-semibold text-emerald-400">{formatINR(c.totalReceived)}</td>
                    <td className="py-3 px-3 font-bold text-amber-300">{formatINR(c.outstandingBalance)}</td>
                    <td className="py-3 px-3 font-semibold text-rose-300">{formatINR(c.overdueAmount)}</td>
                    <td className="py-3 px-3 text-right whitespace-nowrap space-x-1">
                      <button type="button" onClick={() => setSelectedClient(c)} title="View Client Ledger" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--color-primary)] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setAdjTarget(c)} title="Credit/Debit Adjustment" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"><PlusCircle className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDownloadStatement(c)} title="Download Statement" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"><Download className="w-3.5 h-3.5" /></button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.post('/settings/billing/reminders/run');
                          await onRefresh({ type: 'success', text: `Checked & dispatched due reminders for ${c.clientName}.` });
                        }}
                        title="Send Payment Reminder"
                        className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-amber-300 cursor-pointer"
                      >
                        <Bell className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Client Billing Detail Drawer */}
      {selectedClient && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setSelectedClient(null))} className="fixed inset-0 z-[9999] bg-black/60 flex justify-end">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] overflow-y-auto p-6 space-y-5 text-xs">
              <div className="flex justify-between items-start border-b border-[var(--border-color)] pb-4">
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{selectedClient.clientName} — Client Billing Ledger</h3>
                  <div className="text-[11px] text-[var(--text-tertiary)]">{selectedClient.companyName} • Last Payment: {selectedClient.lastPaymentDate || '—'}</div>
                </div>
                <button type="button" onClick={() => setSelectedClient(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3"><div className="text-[10px] text-[var(--text-tertiary)]">Invoiced</div><div className="font-bold">{formatINR(selectedClient.totalInvoiced)}</div></div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3"><div className="text-[10px] text-[var(--text-tertiary)]">Received</div><div className="font-bold text-emerald-400">{formatINR(selectedClient.totalReceived)}</div></div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3"><div className="text-[10px] text-[var(--text-tertiary)]">Outstanding</div><div className="font-bold text-amber-300">{formatINR(selectedClient.outstandingBalance)}</div></div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3"><div className="text-[10px] text-[var(--text-tertiary)]">Advance Payments</div><div className="font-bold">{formatINR(selectedClient.advancePayments)}</div></div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3"><div className="text-[10px] text-[var(--text-tertiary)]">Credit Notes</div><div className="font-bold text-[var(--color-primary)]">{formatINR(selectedClient.creditNotesTotal)}</div></div>
                <div className="rounded-xl bg-[var(--bg-elevated)] p-3"><div className="text-[10px] text-[var(--text-tertiary)]">Refunds</div><div className="font-bold text-rose-300">{formatINR(selectedClient.refundsTotal)}</div></div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setSelectedClient(null); onNavigateSubTab('invoices'); }} className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Create Invoice</button>
                <button type="button" onClick={() => { setAdjTarget(selectedClient); }} className="px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold cursor-pointer">+ Credit / Debit / Advance</button>
                <button type="button" onClick={() => handleDownloadStatement(selectedClient)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold cursor-pointer">Download Statement</button>
              </div>

              <div className="space-y-2">
                <div className="font-bold text-[var(--text-primary)]">Credit Notes, Debit Adjustments &amp; Advances</div>
                {adjustments.filter((a) => String(a.clientName || '').toLowerCase() === String(selectedClient.clientName || '').toLowerCase()).length === 0 ? (
                  <p className="text-[var(--text-tertiary)]">No ledger adjustments recorded for this client.</p>
                ) : (
                  adjustments
                    .filter((a) => String(a.clientName || '').toLowerCase() === String(selectedClient.clientName || '').toLowerCase())
                    .map((a) => (
                      <div key={a.id} className="rounded-xl bg-[var(--bg-elevated)] px-3 py-2 flex justify-between">
                        <span><strong>{a.type.replace('_', ' ')}</strong> • {a.reason} ({a.reference})</span>
                        <span className="font-bold text-[var(--color-primary)]">{formatINR(a.amount)}</span>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Client Adjustment Modal */}
      {adjTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setAdjTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Record Adjustment — {adjTarget.clientName}</h3>
                <button type="button" onClick={() => setAdjTarget(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveAdjustment} className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1">Adjustment Type</label>
                  <select value={adjType} onChange={(e) => setAdjType(e.target.value as any)} className={inputCls}>
                    <option value="credit_note">Credit Note (Reduces Receivable)</option>
                    <option value="debit_adjustment">Debit Adjustment (Adds Charge)</option>
                    <option value="advance_payment">Advance Payment</option>
                  </select>
                </div>
                <div><label className="block font-semibold mb-1">Amount (INR) *</label><input type="number" required min="1" step="0.01" value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)} className={inputCls} /></div>
                <div><label className="block font-semibold mb-1">Audit Reason *</label><input required value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder="Describe reason for audit trail" className={inputCls} /></div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setAdjTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer">Record Adjustment</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
