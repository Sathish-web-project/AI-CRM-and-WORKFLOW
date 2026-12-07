export type PermissionAction =
    | 'view'
    | 'create'
    | 'edit'
    | 'delete'
    | 'approve'
    | 'export'
    | 'assign'
    | 'manage';

export const PERMISSION_ACTION_DEFS: Array<{
    key: PermissionAction;
    label: string;
    tooltip: string;
}> = [
    { key: 'view', label: 'View', tooltip: 'Read and list records inside this module' },
    { key: 'create', label: 'Create', tooltip: 'Create new records or submit items' },
    { key: 'edit', label: 'Edit', tooltip: 'Modify existing records and metadata' },
    { key: 'delete', label: 'Delete', tooltip: 'Permanently delete or archive records (privileged)' },
    { key: 'approve', label: 'Approve', tooltip: 'Authorize workflows, claims, or sign-offs' },
    { key: 'export', label: 'Export', tooltip: 'Export CSV, Excel, or printable PDF datasets' },
    { key: 'assign', label: 'Assign', tooltip: 'Assign ownership, leads, tasks, or roles to members' },
    { key: 'manage', label: 'Manage', tooltip: 'Configure module policies, settings, and bulk actions' },
];

export type ModuleSection =
    | 'BMS & CRM'
    | 'Work Management'
    | 'Finance'
    | 'Intelligence'
    | 'Analytics'
    | 'System Administration';

export interface BMSModuleDef {
    id: string;
    section: ModuleSection;
    description: string;
    applicableActions: PermissionAction[];
    sensitive?: boolean;
}

export const BMS_MODULE_DEFS: BMSModuleDef[] = [
    // BMS & CRM
    { id: 'Client Management', section: 'BMS & CRM', description: 'Client accounts, contracts & onboarding', applicableActions: ['view', 'create', 'edit', 'delete', 'export', 'assign', 'manage'] },
    { id: 'Leads', section: 'BMS & CRM', description: 'Sales enquiries, AI scoring & lead conversion', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'assign', 'manage'] },
    { id: 'Contacts', section: 'BMS & CRM', description: 'Stakeholder directory & outreach logs', applicableActions: ['view', 'create', 'edit', 'delete', 'export', 'assign', 'manage'] },
    { id: 'Meetings', section: 'BMS & CRM', description: 'Calendar scheduling, notes & task follow-ups', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'assign', 'manage'] },
    { id: 'Services', section: 'BMS & CRM', description: 'Service catalog, tiers & proposal quotes', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'] },
    { id: 'Portfolio', section: 'BMS & CRM', description: 'Case studies, media library & website showcase', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'] },
    // Work Management
    { id: 'Tasks', section: 'Work Management', description: 'Work breakdown, priorities & status tracking', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'assign', 'manage'] },
    { id: 'Projects', section: 'Work Management', description: 'Delivery projects, budgets & phase workflows', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'assign', 'manage'] },
    { id: 'Project Milestones', section: 'Work Management', description: 'Phase sign-offs, sprints & delivery gates', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'assign', 'manage'] },
    { id: 'Project Documents', section: 'Work Management', description: 'Technical files, specs & project attachments', applicableActions: ['view', 'create', 'edit', 'delete', 'export', 'manage'] },
    // Finance
    { id: 'Expenses', section: 'Finance', description: 'Expense claims, receipt extraction & reimbursements', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'], sensitive: true },
    { id: 'Invoice', section: 'Finance', description: 'Client invoicing, GST billing & reminders', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'], sensitive: true },
    { id: 'Payment', section: 'Finance', description: 'Payment collections, verification & refunds', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'], sensitive: true },
    { id: 'Receipts', section: 'Finance', description: 'Official payment receipts & settlement slips', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage'], sensitive: true },
    { id: 'Financial Reports', section: 'Finance', description: 'Cash flow, P&L, tax & receivables statements', applicableActions: ['view', 'export', 'manage'], sensitive: true },
    // Intelligence
    { id: 'AI Assistant', section: 'Intelligence', description: 'NEXORA AI workspace queries & action execution', applicableActions: ['view', 'create', 'manage'] },
    { id: 'Notifications', section: 'Intelligence', description: 'System alerts, AI digest & notification rules', applicableActions: ['view', 'create', 'edit', 'delete', 'manage'] },
    // Analytics
    { id: 'Analytics Dashboard', section: 'Analytics', description: 'Cross-module KPIs, trends & funnel analytics', applicableActions: ['view', 'export', 'manage'] },
    { id: 'Business Reports', section: 'Analytics', description: 'Custom revenue, pipeline & client reporting', applicableActions: ['view', 'create', 'export', 'manage'] },
    { id: 'Performance Reports', section: 'Analytics', description: 'Team utilization, SLA velocity & scorecards', applicableActions: ['view', 'export', 'manage'] },
    // System Administration
    { id: 'Team Management', section: 'System Administration', description: 'Employee directory, attendance, leave & HR records', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'assign', 'manage'], sensitive: true },
    { id: 'Designation', section: 'System Administration', description: 'Organizational job titles & reporting hierarchy', applicableActions: ['view', 'create', 'edit', 'delete', 'manage'] },
    { id: 'Roles & Permission', section: 'System Administration', description: 'RBAC policy matrix, role lifecycle & assignments', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'assign', 'manage'], sensitive: true },
    { id: 'Users', section: 'System Administration', description: 'CRM account provisioning, passwords & invites', applicableActions: ['view', 'create', 'edit', 'delete', 'approve', 'assign', 'manage'], sensitive: true },
    { id: 'Settings', section: 'System Administration', description: 'Company profile, integrations, billing & API keys', applicableActions: ['view', 'edit', 'manage'], sensitive: true },
    { id: 'Audit Logs', section: 'System Administration', description: 'Immutable security & authorization access history', applicableActions: ['view', 'export'], sensitive: true },
];

export const CRM_MODULES = BMS_MODULE_DEFS.map((m) => m.id);
export type CRMModule = string;

export type FinancialPermissionKey =
    | 'viewFinancialInfo'
    | 'createExpenses'
    | 'editExpenses'
    | 'approveExpenses'
    | 'viewInvoices'
    | 'createInvoices'
    | 'editInvoices'
    | 'approveInvoices'
    | 'recordPayments'
    | 'verifyPayments'
    | 'manageReceipts'
    | 'exportFinancialReports'
    | 'viewSalaryInfo'
    | 'managePayroll';

export interface FinancialPermissionDef {
    key: FinancialPermissionKey;
    label: string;
    group: 'Overview & Reporting' | 'Expenses' | 'Invoices' | 'Payments & Receipts' | 'Compensation & Payroll';
    description: string;
    restricted: boolean;
}

export const FINANCIAL_PERMISSION_DEFS: FinancialPermissionDef[] = [
    { key: 'viewFinancialInfo', label: 'View Financial Information', group: 'Overview & Reporting', description: 'View revenue summaries, payables, receivables, and financial totals', restricted: false },
    { key: 'exportFinancialReports', label: 'Export Financial Reports', group: 'Overview & Reporting', description: 'Export GST, P&L, cash flow, and ledger datasets to CSV/PDF', restricted: true },
    { key: 'createExpenses', label: 'Create Expenses', group: 'Expenses', description: 'Submit new expense claims and upload receipts', restricted: false },
    { key: 'editExpenses', label: 'Edit Expenses', group: 'Expenses', description: 'Modify pending or draft expense items', restricted: false },
    { key: 'approveExpenses', label: 'Approve Expenses', group: 'Expenses', description: 'Approve or reject submitted expense claims (separated from creator)', restricted: true },
    { key: 'viewInvoices', label: 'View Invoices', group: 'Invoices', description: 'View client invoices, tax breakups, and balance due', restricted: false },
    { key: 'createInvoices', label: 'Create Invoices', group: 'Invoices', description: 'Generate draft client invoices and line items', restricted: false },
    { key: 'editInvoices', label: 'Edit Invoices', group: 'Invoices', description: 'Update invoice line items, terms, and tax details', restricted: false },
    { key: 'approveInvoices', label: 'Approve Invoices', group: 'Invoices', description: 'Authorize final invoice issuance and credit notes', restricted: true },
    { key: 'recordPayments', label: 'Record Payments', group: 'Payments & Receipts', description: 'Log incoming client payments and settlement references', restricted: false },
    { key: 'verifyPayments', label: 'Verify Payments', group: 'Payments & Receipts', description: 'Reconcile bank entries, mark verified, or process refunds', restricted: true },
    { key: 'manageReceipts', label: 'Manage Receipts', group: 'Payments & Receipts', description: 'Issue, regenerate, and manage official receipts', restricted: false },
    { key: 'viewSalaryInfo', label: 'View Salary Information', group: 'Compensation & Payroll', description: 'View employee compensation and CTC structures (Restricted)', restricted: true },
    { key: 'managePayroll', label: 'Manage Payroll', group: 'Compensation & Payroll', description: 'Modify salaries, approve payroll runs, and export compensation (Restricted)', restricted: true },
];

export type RolePermissionMatrix = Record<string, Partial<Record<PermissionAction, boolean>>>;
export type FinancialPermissionMap = Record<FinancialPermissionKey, boolean>;

export interface RoleTemplateOption {
    id: string;
    name: string;
    category: string;
    description: string;
    reportingLevel: string;
    permissions: RolePermissionMatrix;
    financialPermissions: FinancialPermissionMap;
}

export function buildEmptyPermissions(defaultVal = false): RolePermissionMatrix {
    const matrix: RolePermissionMatrix = {};
    for (const mod of BMS_MODULE_DEFS) {
        const row: Partial<Record<PermissionAction, boolean>> = {
            view: false,
            create: false,
            edit: false,
            delete: false,
            approve: false,
            export: false,
            assign: false,
            manage: false,
        };
        if (defaultVal) {
            for (const act of mod.applicableActions) {
                row[act] = true;
            }
        }
        matrix[mod.id] = row;
    }
    return matrix;
}

export function buildEmptyFinancialPermissions(defaultVal = false): FinancialPermissionMap {
    return {
        viewFinancialInfo: defaultVal,
        createExpenses: defaultVal,
        editExpenses: defaultVal,
        approveExpenses: defaultVal,
        viewInvoices: defaultVal,
        createInvoices: defaultVal,
        editInvoices: defaultVal,
        approveInvoices: defaultVal,
        recordPayments: defaultVal,
        verifyPayments: defaultVal,
        manageReceipts: defaultVal,
        exportFinancialReports: defaultVal,
        viewSalaryInfo: defaultVal,
        managePayroll: defaultVal,
    };
}

export function isSuperAdminRole(roleName?: string): boolean {
    const r = String(roleName || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    return r === 'superadmin';
}

export function isAdminRole(roleName?: string): boolean {
    const r = String(roleName || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    return r === 'admin' || r === 'superadmin';
}

export function hasModulePermission(
    permissions: RolePermissionMatrix | null | undefined,
    roleName: string | undefined,
    moduleName: string,
    action: PermissionAction
): boolean {
    if (isSuperAdminRole(roleName)) {
        return true;
    }
    // Before permissions finish initial fetch, only admin-tier roles stay unblocked to avoid UI flicker
    if (!permissions) {
        return isAdminRole(roleName);
    }
    const mod = permissions[moduleName];
    if (!mod) {
        // Explicit Deny-by-Default security posture
        return false;
    }
    // A permission must never be inferred merely because `view` is true
    return Boolean(mod[action]);
}

export function hasFinancialPermission(
    financialPermissions: Partial<FinancialPermissionMap> | null | undefined,
    roleName: string | undefined,
    key: FinancialPermissionKey
): boolean {
    if (isSuperAdminRole(roleName)) return true;
    if (!financialPermissions) return isAdminRole(roleName);
    return Boolean(financialPermissions[key]);
}

export function canSeeFinancials(roleName?: string, financialPermissions?: Partial<FinancialPermissionMap> | null): boolean {
    if (financialPermissions && typeof financialPermissions.viewSalaryInfo === 'boolean') {
        return financialPermissions.viewSalaryInfo || isSuperAdminRole(roleName);
    }
    const r = String(roleName || '').toLowerCase();
    return ['super admin', 'super_admin', 'admin', 'hr manager', 'hr_manager', 'accountant', 'finance manager'].includes(r);
}

export function exportToExcelCSV(filename: string, headers: string[], rows: Array<Array<string | number>>) {
    const escapeCell = (val: string | number) => {
        const s = String(val ?? '');
        if (s.includes(',') || s.includes('"') || s.includes('\n')) {
            return `"${s.replace(/"/g, '""')}"`;
        }
        return s;
    };
    const csvLines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function printDocumentHTML(title: string, bodyHTML: string) {
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) {
        window.print();
        return;
    }
    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #252C29; margin: 28px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #E5E4DB; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 20px; font-weight: 800; color: #174C3C; }
    .meta { text-align: right; font-size: 12px; color: #68746C; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12.5px; }
    th, td { border: 1px solid #E5E4DB; padding: 8px 10px; text-align: left; }
    th { background: #FAF8F3; font-weight: 600; color: #174C3C; }
    .totals { width: 300px; margin-left: auto; margin-top: 16px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { font-weight: 800; font-size: 15px; border-top: 2px solid #252C29; padding-top: 8px; margin-top: 6px; }
    @page { margin: 16mm 14mm 18mm 14mm; @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 10px; color: #68746C; } }
    @media print { body { margin: 8px; } .no-break { break-inside: avoid; } }
  </style>
</head>
<body>${bodyHTML}</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
}

export const formatINR = (val: number | string | undefined) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    }).format(Number(val) || 0);

import { SERVER_ORIGIN } from './api';

export const UPLOAD_BASE_URL = SERVER_ORIGIN;
export const resolveMediaUrl = (url?: string) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) return url;
    return `${SERVER_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};
