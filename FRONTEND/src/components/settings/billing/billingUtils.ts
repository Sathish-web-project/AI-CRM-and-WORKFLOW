import { exportToExcelCSV } from '../../../utils/rbac';

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export type DatePreset = 'today' | 'week' | 'month' | 'last_month' | 'year' | 'custom';

export function exportToExcelSheet(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
) {
  const esc = (v: any) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const thead = `<tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>`;
  const tbody = rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
    .join('');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"/></head><body><table border="1">${thead}${tbody}</table></body></html>`;
  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export { exportToExcelCSV };

export function billingStatusBadge(status?: string): string {
  switch (String(status || '').toLowerCase()) {
    case 'paid':
    case 'successful':
    case 'active':
    case 'connected':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'partially paid':
    case 'partially refunded':
    case 'sent':
    case 'viewed':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35';
    case 'pending':
    case 'processing':
    case 'cancelling at period end':
    case 'pending payment setup':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'overdue':
    case 'failed':
    case 'cancelled':
    case 'error':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    default:
      return 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]';
  }
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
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
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}
