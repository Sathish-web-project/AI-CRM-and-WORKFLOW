export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve';

export const CRM_MODULES = [
    'Leads',
    'Contacts',
    'Meetings',
    'Tasks',
    'Projects',
    'Expenses',
    'Invoice',
    'Payment',
    'Team Management',
    'Designation',
    'Roles & Permission',
    'Users',
    'Settings'
] as const;

export type CRMModule = (typeof CRM_MODULES)[number];

export type RolePermissionMatrix = Record<string, Record<PermissionAction, boolean>>;

export function hasModulePermission(
    permissions: RolePermissionMatrix | null | undefined,
    roleName: string | undefined,
    moduleName: string,
    action: PermissionAction
): boolean {
    const r = String(roleName || '').toUpperCase();
    if (!permissions || r === 'ADMIN' || r === 'SUPER_ADMIN' || r === 'SUPER ADMIN') {
        return true;
    }
    const mod = permissions[moduleName];
    if (!mod) return true;
    return Boolean(mod[action]);
}

export function isAdminRole(roleName?: string): boolean {
    const r = String(roleName || '').trim().toLowerCase();
    return r === 'admin' || r === 'super admin' || r === 'super_admin' || r === 'superadmin';
}

export function canSeeFinancials(roleName?: string): boolean {
    const r = String(roleName || '').toLowerCase();
    return ['super admin', 'super_admin', 'admin', 'hr manager', 'hr_manager', 'accountant'].includes(r);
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

export const UPLOAD_BASE_URL = 'http://localhost:5001';
export const resolveMediaUrl = (url?: string) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
    return `${UPLOAD_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};
