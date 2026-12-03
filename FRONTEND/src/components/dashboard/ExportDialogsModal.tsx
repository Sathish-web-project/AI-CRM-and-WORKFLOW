import React, { useState } from 'react';
import {
  Download,
  Printer,
  X,
  FileSpreadsheet,
  CheckCircle2,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { exportToExcelCSV, formatINR, printDocumentHTML } from '../../utils/rbac';
import {
  AnalyticsInput,
  BusinessHealthReport,
  RealIntelligenceReport,
  isDateInBounds,
} from './dashboardAnalytics';

interface ExportDialogsModalProps {
  mode: 'csv' | 'pdf' | null;
  onClose: () => void;
  data: AnalyticsInput;
  report: RealIntelligenceReport;
  health: BusinessHealthReport;
  canViewFinancials: boolean;
  onNotify: (msg: string) => void;
}

type CsvReportType = 'complete' | 'financial' | 'sales' | 'projects' | 'tasks' | 'clients';

const CSV_OPTIONS: Array<{ id: CsvReportType; label: string; desc: string; financialOnly?: boolean }> = [
  { id: 'complete', label: 'Complete Dashboard Summary', desc: 'Combined executive KPIs, period comparisons & health score pillars.' },
  { id: 'financial', label: 'Financial Reports', desc: 'Period payments collected, operating expenses & invoice balances.', financialOnly: true },
  { id: 'sales', label: 'Sales Reports', desc: 'Lead inquiries, conversion status, pipeline deals & stage values.' },
  { id: 'projects', label: 'Project Reports', desc: 'Active & completed projects, progress %, budgets & deadlines.' },
  { id: 'tasks', label: 'Task Reports', desc: 'Tasks scoped to reporting range with assignee, priority & status.' },
  { id: 'clients', label: 'Client Reports', desc: 'Registered clients, industries, statuses & contact details.' },
];

const PDF_SECTIONS = [
  { id: 'executive', label: 'Executive Summary & Health Score' },
  { id: 'kpis', label: 'KPI Summary Cards' },
  { id: 'financialChart', label: 'Financial Cash Flow Chart & Monthly Comparison', financialOnly: true },
  { id: 'sales', label: 'Sales & Pipeline Analysis' },
  { id: 'projects', label: 'Project Performance & Deadlines' },
  { id: 'outstanding', label: 'Outstanding Payments & Overdue Invoices', financialOnly: true },
  { id: 'insights', label: 'Key Insights & Recommended Actions' },
] as const;

function readCompanyBranding(): { companyName: string; logoUrl: string | null } {
  try {
    const raw = localStorage.getItem('nexora_company_branding');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        companyName: (parsed.companyName || 'SR WEBWORKS').trim() || 'SR WEBWORKS',
        logoUrl: parsed.logoUrl || null,
      };
    }
  } catch {
    /* ignore */
  }
  return { companyName: 'SR WEBWORKS', logoUrl: null };
}

export default function ExportDialogsModal({
  mode,
  onClose,
  data,
  report,
  health,
  canViewFinancials,
  onNotify,
}: ExportDialogsModalProps) {
  const [selectedCsv, setSelectedCsv] = useState<CsvReportType>('complete');
  const [exporting, setExporting] = useState(false);
  const [pdfSections, setPdfSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PDF_SECTIONS.map((s) => [s.id, true]))
  );

  if (!mode) return null;

  const branding = readCompanyBranding();
  const slugPeriod = report.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const fmtDate = (d?: string) => (d ? String(d).slice(0, 10) : '-');

  const handleRunCsvExport = () => {
    setExporting(true);
    try {
      const { bounds } = data;
      const filename = `bms-${selectedCsv}-${slugPeriod || 'report'}-${new Date().toISOString().slice(0, 10)}`;

      if (selectedCsv === 'complete') {
        const rows: Array<Array<string | number>> = [
          ['Reporting Period', report.periodLabel],
          ['Comparison Period', report.comparisonLabel],
          ['Total Leads', data.leads.length],
          ['Registered Clients', data.clients.length],
          ['Sales Conversion Rate (%)', `${report.salesIntel.conversionRate}%`],
          ['Active Projects', data.projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled').length],
          ['Completed Projects', report.projectIntel.completedCount],
          ['Business Health Score', `${health.overallScore}/100 (${health.gradeLabel})`],
        ];
        if (canViewFinancials) {
          rows.push(
            ['Period Revenue (INR)', report.executive.revenueCurrent],
            ['Period Expenses (INR)', report.executive.expenseCurrent],
            ['Net Cash Profit (INR)', report.executive.netProfitCurrent],
            ['Outstanding Receivables (INR)', report.financialIntel.outstandingBalance]
          );
        }
        exportToExcelCSV(filename, ['Metric', 'Value'], rows);
      } else if (selectedCsv === 'financial' && canViewFinancials) {
        const scopedPayments = data.payments.filter((p) =>
          isDateInBounds(p.paymentDate || p.createdAt, bounds.start, bounds.end)
        );
        const scopedExpenses = data.expenses.filter((e) =>
          isDateInBounds(e.expenseDate || e.createdAt, bounds.start, bounds.end)
        );
        const rows: Array<Array<string | number>> = [
          ...scopedPayments.map((p) => [
            'Payment Inflow',
            p.paymentCode || p.id,
            p.clientName || '-',
            fmtDate(p.paymentDate || p.createdAt),
            p.status || '-',
            formatINR(p.amount),
            p.paymentMethod || '-',
          ]),
          ...scopedExpenses.map((e) => [
            'Operating Expense',
            e.expenseCode || e.id,
            e.vendorName || e.category || '-',
            fmtDate(e.expenseDate || e.createdAt),
            e.status || '-',
            formatINR(e.amount),
            e.paymentMethod || '-',
          ]),
        ];
        exportToExcelCSV(
          filename,
          ['Record Type', 'Reference Code', 'Counterparty', 'Date', 'Status', 'Amount (INR)', 'Method'],
          rows.length ? rows : [['Info', '-', 'No financial transactions in selected range', report.periodLabel, '-', '0', '-']]
        );
      } else if (selectedCsv === 'sales') {
        const rows = data.deals.map((d) => [
          d.dealCode || d.id,
          d.title || '-',
          d.clientName || d.leadName || '-',
          d.stage || '-',
          d.owner || '-',
          canViewFinancials ? formatINR(d.value) : 'Restricted',
          fmtDate(d.expectedCloseDate || d.createdAt),
        ]);
        exportToExcelCSV(
          filename,
          ['Deal ID', 'Deal Title', 'Client / Lead', 'Pipeline Stage', 'Owner', 'Deal Value', 'Target / Created Date'],
          rows.length ? rows : [['-', 'No deals found', '-', '-', '-', '-', '-']]
        );
      } else if (selectedCsv === 'projects') {
        const rows = data.projects.map((p) => [
          p.projectCode || p.id,
          p.name || '-',
          p.clientName || p.client || '-',
          p.status || '-',
          `${p.progress || 0}%`,
          p.isDelayed ? 'Delayed' : 'On Schedule',
          fmtDate(p.dueDate),
        ]);
        exportToExcelCSV(
          filename,
          ['Project ID', 'Project Name', 'Client', 'Status', 'Completion', 'Schedule Health', 'Deadline'],
          rows.length ? rows : [['-', 'No projects found', '-', '-', '-', '-', '-']]
        );
      } else if (selectedCsv === 'tasks') {
        const scopedTasks = data.tasks.filter((t) =>
          isDateInBounds(t.dueDate || t.createdAt, bounds.start, bounds.end)
        );
        const rows = scopedTasks.map((t) => [
          t.taskCode || t.id,
          t.title || '-',
          t.assignedTo || '-',
          t.priority || 'Medium',
          t.status || 'To Do',
          t.isOverdue ? 'Yes' : 'No',
          fmtDate(t.dueDate),
        ]);
        exportToExcelCSV(
          filename,
          ['Task ID', 'Task Title', 'Assigned To', 'Priority', 'Status', 'Overdue', 'Due Date'],
          rows.length ? rows : [['-', 'No tasks in selected range', '-', '-', '-', '-', '-']]
        );
      } else if (selectedCsv === 'clients') {
        const rows = data.clients.map((c) => [
          c.clientCode || c.id,
          c.name || '-',
          c.companyName || '-',
          c.email || '-',
          c.industry || '-',
          c.status || 'Active',
          fmtDate(c.createdAt),
        ]);
        exportToExcelCSV(
          filename,
          ['Client ID', 'Client Name', 'Company', 'Email', 'Industry', 'Status', 'Onboarded Date'],
          rows.length ? rows : [['-', 'No clients found', '-', '-', '-', '-', '-']]
        );
      }

      onNotify(`CSV exported successfully (${filename}.csv).`);
      onClose();
    } finally {
      setExporting(false);
    }
  };

  const handleGeneratePDF = () => {
    const logoHtml = branding.logoUrl
      ? `<img src="${branding.logoUrl}" alt="${branding.companyName}" style="width:48px;height:48px;border-radius:12px;object-fit:cover;border:1px solid #E5E4DB;" />`
      : `<div style="width:48px;height:48px;border-radius:12px;background:#174C3C;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;">${branding.companyName.slice(0, 2).toUpperCase()}</div>`;

    const maxMonthVal = Math.max(
      1,
      ...report.revenueIntel.monthlyComparison.map((m) => Math.max(m.revenue, m.expenses))
    );

    const chartBarsHtml = report.revenueIntel.monthlyComparison
      .map((m) => {
        const revH = Math.max(4, Math.round((m.revenue / maxMonthVal) * 100));
        const expH = Math.max(4, Math.round((m.expenses / maxMonthVal) * 100));
        return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;">
          <div style="height:105px;display:flex;align-items:flex-end;gap:3px;">
            <div style="width:12px;height:${revH}px;background:#269B76;border-radius:3px 3px 0 0;"></div>
            <div style="width:12px;height:${expH}px;background:#D95757;border-radius:3px 3px 0 0;"></div>
          </div>
          <span style="font-size:10px;color:#68746C;">${m.month}</span>
        </div>`;
      })
      .join('');

    const htmlSections: string[] = [];

    htmlSections.push(`
      <div class="header">
        <div style="display:flex;align-items:center;gap:14px;">
          ${logoHtml}
          <div>
            <div class="brand">${branding.companyName} — BMS Executive Report</div>
            <div style="font-size:12px;color:#68746C;">Business Management System Performance &amp; Intelligence Summary</div>
          </div>
        </div>
        <div class="meta">
          <div><strong>Reporting Period:</strong> ${report.periodLabel}</div>
          <div><strong>Prior Window:</strong> ${report.comparisonLabel}</div>
          <div><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
        </div>
      </div>
    `);

    if (pdfSections.executive) {
      htmlSections.push(`
        <div class="no-break" style="background:#FAF8F3;border:1px solid #E5E4DB;border-radius:12px;padding:16px;margin-bottom:18px;">
          <h3 style="margin:0 0 6px 0;color:#174C3C;font-size:15px;">Executive Summary &amp; Business Health (${health.overallScore}/100 — ${health.gradeLabel})</h3>
          <p style="margin:0;font-size:13px;color:#252C29;">${report.executive.summaryText}</p>
        </div>
      `);
    }

    if (pdfSections.kpis) {
      htmlSections.push(`
        <div class="no-break">
          <h3 style="margin:14px 0 8px 0;color:#174C3C;font-size:14px;">KPI Summary</h3>
          <table>
            <tbody>
              <tr>
                <th>Total Leads</th><td>${data.leads.length}</td>
                <th>Total Clients</th><td>${data.clients.length}</td>
                <th>Conversion Rate</th><td>${report.salesIntel.conversionRate}%</td>
              </tr>
              <tr>
                <th>Active Projects</th><td>${data.projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled').length}</td>
                <th>Completed Projects</th><td>${report.projectIntel.completedCount}</td>
                <th>Business Health</th><td>${health.overallScore}/100 (${health.gradeLabel})</td>
              </tr>
              ${
                canViewFinancials
                  ? `<tr>
                      <th>Revenue (Period)</th><td>${formatINR(report.executive.revenueCurrent)} (${report.executive.revenueDelta.label})</td>
                      <th>Expenses (Period)</th><td>${formatINR(report.executive.expenseCurrent)} (${report.executive.expenseDelta.label})</td>
                      <th>Net Cash Profit</th><td>${formatINR(report.executive.netProfitCurrent)} (${report.executive.profitMarginPct}%)</td>
                    </tr>`
                  : ''
              }
            </tbody>
          </table>
        </div>
      `);
    }

    if (pdfSections.financialChart && canViewFinancials) {
      htmlSections.push(`
        <div class="no-break" style="border:1px solid #E5E4DB;border-radius:12px;padding:14px;margin:16px 0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:14px;color:#174C3C;">Monthly Cash Flow (Revenue vs Expenses)</strong>
            <span style="font-size:11px;color:#68746C;">Green = Revenue • Red = Expenses</span>
          </div>
          <div style="display:flex;align-items:flex-end;gap:8px;padding-top:8px;">${chartBarsHtml}</div>
        </div>
      `);
    }

    if (pdfSections.sales) {
      htmlSections.push(`
        <div class="no-break">
          <h3 style="margin:16px 0 8px 0;color:#174C3C;font-size:14px;">Sales Pipeline Analysis</h3>
          <table>
            <thead><tr><th>Stage</th><th>Deals Count</th><th>Stage Value</th></tr></thead>
            <tbody>
              ${report.salesIntel.stageBreakdown
                .map(
                  (s) =>
                    `<tr><td>${s.stage}</td><td>${s.count}</td><td>${canViewFinancials ? formatINR(s.value) : 'Authorized Only'}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `);
    }

    if (pdfSections.projects) {
      htmlSections.push(`
        <div class="no-break">
          <h3 style="margin:16px 0 8px 0;color:#174C3C;font-size:14px;">Project Performance (${report.projectIntel.completionRate}% Completion)</h3>
          <table>
            <thead><tr><th>Project</th><th>Status</th><th>Progress</th><th>Deadline</th></tr></thead>
            <tbody>
              ${
                data.projects.length === 0
                  ? '<tr><td colspan="4">No project records available.</td></tr>'
                  : data.projects
                      .slice(0, 10)
                      .map(
                        (p) =>
                          `<tr><td>${p.name}</td><td>${p.status}${p.isDelayed ? ' (Delayed)' : ''}</td><td>${p.progress || 0}%</td><td>${fmtDate(p.dueDate)}</td></tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      `);
    }

    if (pdfSections.outstanding && canViewFinancials) {
      const openInv = data.invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status));
      htmlSections.push(`
        <div class="no-break">
          <h3 style="margin:16px 0 8px 0;color:#174C3C;font-size:14px;">Outstanding Payments (${formatINR(report.financialIntel.outstandingBalance)})</h3>
          <table>
            <thead><tr><th>Invoice #</th><th>Client</th><th>Due Date</th><th>Status</th><th>Balance</th></tr></thead>
            <tbody>
              ${
                openInv.length === 0
                  ? '<tr><td colspan="5">No outstanding invoices.</td></tr>'
                  : openInv
                      .slice(0, 12)
                      .map(
                        (inv) =>
                          `<tr><td>${inv.invoiceNumber || inv.id}</td><td>${inv.clientName}</td><td>${fmtDate(inv.dueDate)}</td><td>${inv.isOverdue ? 'Overdue' : inv.status}</td><td>${formatINR(inv.balanceAmount)}</td></tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      `);
    }

    if (pdfSections.insights) {
      htmlSections.push(`
        <div class="no-break" style="margin-top:18px;border-top:2px solid #E5E4DB;padding-top:12px;">
          <h3 style="margin:0 0 8px 0;color:#174C3C;font-size:14px;">Key Insights &amp; Recommended Actions</h3>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;color:#252C29;">
            ${report.recommendations.map((r) => `<li style="margin-bottom:4px;"><strong>[${r.priority}] ${r.title}:</strong> ${r.detail}</li>`).join('')}
          </ul>
        </div>
      `);
    }

    htmlSections.push(`
      <div style="margin-top:28px;padding-top:10px;border-top:1px solid #E5E4DB;display:flex;justify-content:space-between;font-size:11px;color:#68746C;">
        <span>${branding.companyName} Business Management System — Confidential</span>
        <span>Period: ${report.periodLabel}</span>
      </div>
    `);

    printDocumentHTML(`${branding.companyName} — Business Report`, htmlSections.join('\n'));
    onNotify('PDF Business Report opened for printing / PDF save.');
    onClose();
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      >
        <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden animate-slide-up">
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                {mode === 'csv' ? <FileSpreadsheet className="w-5 h-5" /> : <Printer className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  {mode === 'csv' ? 'Export BMS Data to CSV / Excel' : 'Generate PDF Business Report'}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] m-0">
                  Scoped to <strong>{report.periodLabel}</strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {mode === 'csv' ? (
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                {CSV_OPTIONS.filter((opt) => canViewFinancials || !opt.financialOnly).map((opt) => {
                  const active = selectedCsv === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedCsv(opt.id)}
                      className={`w-full text-left p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-color)] hover:border-[var(--color-primary)]/40'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">{opt.label}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{opt.desc}</div>
                      </div>
                      {active && <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-color)]">
                <span className="text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-success)]" /> RBAC authorized columns only
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleRunCsvExport}
                    className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> {exporting ? 'Exporting...' : 'Download CSV'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 space-y-4">
              <div className="rounded-xl p-3 bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-center overflow-hidden shrink-0">
                  {branding.logoUrl ? (
                    <img src={branding.logoUrl} alt={branding.companyName} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-4 h-4 text-[var(--color-primary)]" />
                  )}
                </div>
                <div className="text-xs">
                  <div className="font-bold text-[var(--text-primary)]">{branding.companyName} Report Header</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Includes company logo, reporting period, charts, tables &amp; page numbers
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-[var(--text-primary)] mb-2">Select Report Sections:</div>
                <div className="space-y-2">
                  {PDF_SECTIONS.filter((sec) => canViewFinancials || !('financialOnly' in sec && sec.financialOnly)).map((sec) => (
                    <label
                      key={sec.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(pdfSections[sec.id])}
                        onChange={(e) => setPdfSections((prev) => ({ ...prev, [sec.id]: e.target.checked }))}
                      />
                      <span className="font-medium">{sec.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePDF}
                  className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Generate PDF Report
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
