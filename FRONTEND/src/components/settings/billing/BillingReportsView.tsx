import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Search } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { formatINR, printDocumentHTML } from '../../../utils/rbac';
import { exportToExcelCSV, exportToExcelSheet } from './billingUtils';

interface BillingReportsViewProps {
  reports: any;
}

const REPORT_TYPES = [
  { id: 'monthly', label: 'Monthly Revenue' },
  { id: 'annual', label: 'Annual Revenue' },
  { id: 'client', label: 'Client-wise Revenue' },
  { id: 'collection', label: 'Payment Collection' },
  { id: 'outstanding', label: 'Outstanding Invoices' },
  { id: 'overdue', label: 'Overdue Invoices' },
  { id: 'refunds', label: 'Refund Report' },
  { id: 'gst', label: 'GST Tax Summary' },
  { id: 'subscriptions', label: 'Subscription Revenue' },
] as const;

export default function BillingReportsView({ reports }: BillingReportsViewProps) {
  const [activeReport, setActiveReport] = useState<(typeof REPORT_TYPES)[number]['id']>('monthly');
  const [search, setSearch] = useState('');

  const dataset = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filterRows = (rows: any[], keys: string[]) =>
      !q ? rows : rows.filter((r) => keys.some((k) => String(r[k] || '').toLowerCase().includes(q)));

    switch (activeReport) {
      case 'monthly': {
        const rows = filterRows(reports?.monthlyRevenue || [], ['month']);
        return {
          title: 'Monthly Revenue Report',
          headers: ['Month', 'Received (INR)', 'Invoiced (INR)', 'Subscription (INR)'],
          rows: rows.map((r: any) => [r.month, r.received, r.invoiced, r.subscription || 0]),
          chartData: rows,
          xKey: 'month',
          yKey: 'received',
        };
      }
      case 'annual': {
        const rows = filterRows(reports?.yearlyRevenue || [], ['year']);
        return {
          title: 'Annual Revenue Report',
          headers: ['Year', 'Collected Revenue', 'Total Invoiced', 'Refunded'],
          rows: rows.map((r: any) => [r.year, r.revenue, r.invoiced, r.refunded || 0]),
          chartData: rows,
          xKey: 'year',
          yKey: 'revenue',
        };
      }
      case 'client': {
        const rows = filterRows(reports?.clientRevenue || [], ['clientName', 'companyName']);
        return {
          title: 'Client-wise Revenue Report',
          headers: ['Client', 'Invoices', 'Total Invoiced', 'Total Received', 'Outstanding'],
          rows: rows.map((c: any) => [c.clientName, c.invoiceCount, c.totalInvoiced, c.totalReceived, c.outstandingBalance]),
          chartData: rows.slice(0, 8),
          xKey: 'clientName',
          yKey: 'totalReceived',
        };
      }
      case 'collection': {
        const rows = filterRows(reports?.paymentCollection || [], ['clientName', 'paymentCode', 'paymentGateway']);
        return {
          title: 'Payment Collection Report',
          headers: ['Payment Code', 'Client', 'Date', 'Method', 'Gateway', 'Amount', 'Status'],
          rows: rows.map((p: any) => [p.paymentCode, p.clientName, p.paymentDate, p.paymentMethod, p.paymentGateway, p.amount, p.status]),
          chartData: [],
          xKey: '',
          yKey: '',
        };
      }
      case 'outstanding': {
        const rows = filterRows(reports?.outstandingInvoices || [], ['invoiceNumber', 'clientName']);
        return {
          title: 'Outstanding Invoice Report',
          headers: ['Invoice #', 'Client', 'Due Date', 'Total', 'Paid', 'Balance'],
          rows: rows.map((i: any) => [i.invoiceNumber, i.clientName, i.dueDate || '-', i.totalAmount, i.paidAmount, i.balanceAmount]),
          chartData: rows.slice(0, 8),
          xKey: 'invoiceNumber',
          yKey: 'balanceAmount',
        };
      }
      case 'overdue': {
        const rows = filterRows(reports?.overdueInvoices || [], ['invoiceNumber', 'clientName']);
        return {
          title: 'Overdue Invoice Report',
          headers: ['Invoice #', 'Client', 'Due Date', 'Overdue Balance'],
          rows: rows.map((i: any) => [i.invoiceNumber, i.clientName, i.dueDate || '-', i.balanceAmount]),
          chartData: rows.slice(0, 8),
          xKey: 'invoiceNumber',
          yKey: 'balanceAmount',
        };
      }
      case 'refunds': {
        const rows = filterRows(reports?.refundReport || [], ['paymentCode', 'clientName', 'refundReference']);
        return {
          title: 'Refund & Reversal Report',
          headers: ['Payment Code', 'Client', 'Original Amount', 'Refunded Amount', 'Refund Ref', 'Status'],
          rows: rows.map((r: any) => [r.paymentCode, r.clientName, r.amount, r.refundedAmount ?? r.amount, r.refundReference || '-', r.status]),
          chartData: [],
          xKey: '',
          yKey: '',
        };
      }
      case 'gst': {
        const g = reports?.gstSummary || {};
        return {
          title: 'Indian GST Summary Report',
          headers: ['Component', 'Amount (INR)'],
          rows: [
            ['Taxable Value', g.taxableValue || 0],
            ['CGST Collected', g.cgst || 0],
            ['SGST Collected', g.sgst || 0],
            ['IGST Collected', g.igst || 0],
            ['Total GST Liability', g.totalTax || 0],
            ['Grand Total Invoiced', g.grandTotal || 0],
          ],
          chartData: [
            { name: 'Taxable', value: g.taxableValue || 0 },
            { name: 'CGST', value: g.cgst || 0 },
            { name: 'SGST', value: g.sgst || 0 },
            { name: 'IGST', value: g.igst || 0 },
          ],
          xKey: 'name',
          yKey: 'value',
        };
      }
      case 'subscriptions': {
        const rows = filterRows(reports?.subscriptionRevenue || [], ['invoiceNumber', 'plan']);
        return {
          title: 'Subscription Revenue Report',
          headers: ['Invoice #', 'Date', 'Plan', 'Amount', 'Gateway', 'Status'],
          rows: rows.map((s: any) => [s.invoiceNumber, s.date, s.plan, s.totalAmount ?? s.amount, s.paymentMethod, s.status]),
          chartData: [],
          xKey: '',
          yKey: '',
        };
      }
    }
  }, [activeReport, reports, search]);

  const handlePrintPdf = () => {
    printDocumentHTML(
      dataset.title,
      `<div class="header"><div><div class="brand">SR WEBWORKS — ${dataset.title}</div><div>Generated ${new Date().toLocaleString()}</div></div></div>
       <table><thead><tr>${dataset.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
       <tbody>${dataset.rows.map((r: any[]) => `<tr>${r.map((c) => `<td>${typeof c === 'number' && !String(c).startsWith('20') ? formatINR(c) : c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    );
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[var(--color-primary)]" /> Enterprise Billing &amp; Financial Reports
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handlePrintPdf} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold cursor-pointer"><Download className="w-3.5 h-3.5" /> PDF</button>
            <button type="button" onClick={() => exportToExcelCSV(`report-${activeReport}`, dataset.headers, dataset.rows)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold cursor-pointer"><Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> CSV</button>
            <button type="button" onClick={() => exportToExcelSheet(`report-${activeReport}`, dataset.headers, dataset.rows)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"><Download className="w-3.5 h-3.5" /> Excel</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => setActiveReport(rt.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
                activeReport === rt.id
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
              }`}
            >
              {rt.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search within ${dataset.title}...`} className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
        </div>
      </div>

      {dataset.chartData.length > 0 && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dataset.chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey={dataset.xKey} stroke="#9CA3AF" fontSize={11} />
              <YAxis stroke="#9CA3AF" fontSize={11} />
              <Tooltip contentStyle={{ backgroundColor: '#13241D', border: '1px solid #234235', borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey={dataset.yKey} fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
              {dataset.headers.map((h) => <th key={h} className="py-3 px-3">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {dataset.rows.length === 0 ? (
              <tr><td colSpan={dataset.headers.length} className="py-8 text-center text-[var(--text-tertiary)]">No records found for this report.</td></tr>
            ) : (
              dataset.rows.map((row: any[], idx: number) => (
                <tr key={idx} className="hover:bg-[var(--bg-elevated)]/40">
                  {row.map((cell, ci) => (
                    <td key={ci} className="py-2.5 px-3 text-[var(--text-primary)]">
                      {typeof cell === 'number' && !['2024', '2025', '2026', '2027'].includes(String(cell)) && !dataset.headers[ci].includes('Invoices')
                        ? formatINR(cell)
                        : cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
