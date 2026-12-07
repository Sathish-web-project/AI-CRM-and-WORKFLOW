import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  RotateCcw,
  ArrowUpDown,
  X,
} from 'lucide-react';
import api from '../../../utils/api';
import { formatINR } from '../../../utils/rbac';
import ModalPortal, { backdropCloseProps } from '../../ModalPortal';
import { billingStatusBadge, exportToExcelCSV, exportToExcelSheet } from './billingUtils';

interface BillingTransactionsViewProps {
  payments: any[];
  onRefresh: (banner?: { type: 'success' | 'error'; text: string }) => Promise<void>;
}

const TX_STATUSES = ['All', 'Successful', 'Pending', 'Failed', 'Refunded', 'Partially Refunded'] as const;
const TX_METHODS = ['All', 'UPI', 'Bank Transfer', 'Cash', 'Card'] as const;

export default function BillingTransactionsView({ payments, onRefresh }: BillingTransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [detailTx, setDetailTx] = useState<any | null>(null);
  const [refundTx, setRefundTx] = useState<any | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [processingRefund, setProcessingRefund] = useState(false);

  const clientOptions = useMemo(() => {
    const s = new Set<string>();
    payments.forEach((p) => p.clientName && s.add(p.clientName));
    return Array.from(s).sort();
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = payments.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (methodFilter !== 'All' && p.paymentMethod !== methodFilter) return false;
      if (clientFilter !== 'All' && p.clientName !== clientFilter) return false;
      if (dateFrom && (p.paymentDate || '') < dateFrom) return false;
      if (dateTo && (p.paymentDate || '') > dateTo) return false;
      if (q) {
        const hay = `${p.paymentCode} ${p.invoiceNumber || ''} ${p.clientName || ''} ${p.transactionId || ''} ${p.bankReference || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return list.sort((a, b) => {
      if (sortBy === 'amount') {
        return sortDir === 'asc'
          ? Number(a.amount || 0) - Number(b.amount || 0)
          : Number(b.amount || 0) - Number(a.amount || 0);
      }
      return sortDir === 'asc'
        ? String(a.paymentDate || '').localeCompare(String(b.paymentDate || ''))
        : String(b.paymentDate || '').localeCompare(String(a.paymentDate || ''));
    });
  }, [payments, search, statusFilter, methodFilter, clientFilter, dateFrom, dateTo, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (col: 'date' | 'amount') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTx) return;
    setProcessingRefund(true);
    try {
      await api.post(`/finance/payments/${refundTx.id}/refund`, {
        refundAmount: Number(refundAmount),
        reason: refundReason,
        remarks: refundReason,
      });
      setRefundTx(null);
      setRefundReason('');
      await onRefresh({ type: 'success', text: `Refund processed for ${refundTx.paymentCode}.` });
    } catch (err: any) {
      await onRefresh({ type: 'error', text: err?.response?.data?.message || 'Refund processing failed.' });
    } finally {
      setProcessingRefund(false);
    }
  };

  const headers = ['Transaction ID', 'Invoice #', 'Client', 'Date', 'Method', 'Gateway', 'Amount', 'Refunded', 'Reference ID', 'Status'];
  const rows = filtered.map((p) => [
    p.paymentCode,
    p.invoiceNumber || 'Direct',
    p.clientName,
    p.paymentDate,
    p.paymentMethod,
    p.paymentGateway || 'Manual',
    p.amount,
    p.refundedAmount || 0,
    p.transactionId || p.bankReference || '-',
    p.status,
  ]);

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Immutable Transaction &amp; Refund Ledger</h3>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
            Unique gateway references, linked partial/full refunds &amp; tamper-resistant audit records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => exportToExcelCSV('sr-webworks-transactions', headers, rows)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold cursor-pointer">
            <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> CSV
          </button>
          <button type="button" onClick={() => exportToExcelSheet('sr-webworks-transactions', headers, rows)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search ID, invoice, client, ref..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
            {TX_STATUSES.map((s) => <option key={s} value={s}>Status: {s}</option>)}
          </select>
          <select value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
            {TX_METHODS.map((m) => <option key={m} value={m}>Method: {m}</option>)}
          </select>
          <select value={clientFilter} onChange={(e) => { setClientFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
            <option value="All">Client: All</option>
            {clientOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex gap-1">
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="w-1/2 px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] text-[var(--text-primary)]" />
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="w-1/2 px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] text-[var(--text-primary)]" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
                <th className="py-3 px-3">Transaction ID</th>
                <th className="py-3 px-3">Invoice #</th>
                <th className="py-3 px-3">Client Name</th>
                <th className="py-3 px-3 cursor-pointer" onClick={() => toggleSort('date')}>
                  Date <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
                </th>
                <th className="py-3 px-3">Method / Gateway</th>
                <th className="py-3 px-3 cursor-pointer" onClick={() => toggleSort('amount')}>
                  Amount <ArrowUpDown className="w-3 h-3 inline ml-0.5" />
                </th>
                <th className="py-3 px-3">Reference ID</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {paginated.length === 0 ? (
                <tr><td colSpan={9} className="py-10 text-center text-[var(--text-tertiary)]">No transactions match filters.</td></tr>
              ) : (
                paginated.map((p) => {
                  const maxRefundable = Math.max(0, Number(p.amount || 0) - Number(p.refundedAmount || 0));
                  const canRefund = (p.status === 'Successful' || p.status === 'Partially Refunded') && maxRefundable > 0;
                  return (
                    <tr key={p.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="py-3 px-3 font-mono font-bold text-[var(--color-primary)]">{p.paymentCode}</td>
                      <td className="py-3 px-3 font-mono text-[var(--text-secondary)]">{p.invoiceNumber || 'Direct'}</td>
                      <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{p.clientName}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{p.paymentDate}</td>
                      <td className="py-3 px-3 text-[var(--text-secondary)]">{p.paymentMethod} • <span className="text-[var(--text-primary)]">{p.paymentGateway || 'Manual'}</span></td>
                      <td className="py-3 px-3 font-bold text-[var(--text-primary)]">
                        {formatINR(p.amount)}
                        {Number(p.refundedAmount || 0) > 0 && <div className="text-[10px] text-rose-300">Refunded: {formatINR(p.refundedAmount)}</div>}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[var(--text-tertiary)]">{p.transactionId || p.bankReference || '—'}</td>
                      <td className="py-3 px-3"><span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${billingStatusBadge(p.status)}`}>{p.status}</span></td>
                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1">
                        <button type="button" onClick={() => setDetailTx(p)} title="View Details & Refund History" className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                        {canRefund && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundTx(p);
                              setRefundAmount(String(maxRefundable));
                            }}
                            title="Issue Linked Refund"
                            className="p-1.5 rounded-lg bg-amber-500/15 text-amber-300 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 text-[11px] text-[var(--text-secondary)]">
          <span>Showing {paginated.length} of {filtered.length} transactions</span>
          <div className="flex gap-1.5">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] disabled:opacity-40 cursor-pointer">Prev</button>
            <span className="px-2 py-1">Page {safePage} / {totalPages}</span>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] disabled:opacity-40 cursor-pointer">Next</button>
          </div>
        </div>
      </div>

      {/* Transaction Detail Modal */}
      {detailTx && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setDetailTx(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Transaction {detailTx.paymentCode}</h3>
                <button type="button" onClick={() => setDetailTx(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-elevated)] p-3.5">
                <div>Client: <strong>{detailTx.clientName}</strong></div>
                <div>Amount: <strong>{formatINR(detailTx.amount)}</strong></div>
                <div>Gateway: <strong>{detailTx.paymentGateway}</strong></div>
                <div>Ref: <strong className="font-mono">{detailTx.transactionId || '—'}</strong></div>
                {Number(detailTx.refundedAmount || 0) > 0 && (
                  <>
                    <div>Refunded: <strong className="text-rose-300">{formatINR(detailTx.refundedAmount)}</strong></div>
                    <div>Refund Ref: <strong className="font-mono">{detailTx.refundReference || '—'}</strong></div>
                  </>
                )}
              </div>
              <div>
                <div className="font-bold mb-1.5">Audit &amp; Refund History</div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {(detailTx.history || []).map((h: any, idx: number) => (
                    <div key={idx} className="rounded-lg bg-[var(--bg-elevated)] px-3 py-2 text-[11px]">
                      <strong>{h.action}</strong> — {h.details}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Linked Partial/Full Refund Modal */}
      {refundTx && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setRefundTx(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-bold text-amber-300 m-0">Issue Refund — {refundTx.paymentCode}</h3>
                <button type="button" onClick={() => setRefundTx(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleConfirmRefund} className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1">Refund Amount (Max {formatINR(Number(refundTx.amount) - Number(refundTx.refundedAmount || 0))}) *</label>
                  <input type="number" required min="1" max={Number(refundTx.amount) - Number(refundTx.refundedAmount || 0)} step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Refund Reason *</label>
                  <input required value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Customer request / overcharge adjustment" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setRefundTx(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] cursor-pointer">Cancel</button>
                  <button type="submit" disabled={processingRefund} className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold cursor-pointer">
                    {processingRefund ? 'Processing...' : 'Confirm Refund'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
