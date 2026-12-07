import React, { useState } from 'react';
import { Building2, Upload, CheckCircle2 } from 'lucide-react';
import api from '../../../utils/api';
import { resolveMediaUrl } from '../../../utils/rbac';
import { GSTIN_REGEX } from './billingUtils';

interface BillingEntityTaxViewProps {
  billingInfo: any;
  onDataUpdated: (nextData: any, banner?: { type: 'success' | 'error'; text: string }) => void;
}

export default function BillingEntityTaxView({ billingInfo, onDataUpdated }: BillingEntityTaxViewProps) {
  const [form, setForm] = useState({
    billingName: billingInfo?.billingName || 'SR WEBWORKS',
    billingEmail: billingInfo?.billingEmail || '',
    billingPhone: billingInfo?.billingPhone || '',
    gstNumber: billingInfo?.gstNumber || '',
    country: billingInfo?.country || 'India',
    state: billingInfo?.state || 'Tamil Nadu',
    city: billingInfo?.city || '',
    pincode: billingInfo?.pincode || '',
    billingAddress: billingInfo?.billingAddress || '',
    logoUrl: billingInfo?.logoUrl || '',
    gstEnabled: billingInfo?.gstEnabled !== false,
    gstRegistrationType: billingInfo?.gstRegistrationType || 'Regular',
    defaultGstPercent: String(billingInfo?.defaultGstPercent ?? 18),
    cgstPercent: String(billingInfo?.cgstPercent ?? 9),
    sgstPercent: String(billingInfo?.sgstPercent ?? 9),
    igstPercent: String(billingInfo?.igstPercent ?? 18),
    taxMode: billingInfo?.taxMode || 'exclusive',
    currency: 'INR',
    invoicePrefix: billingInfo?.invoicePrefix || 'INV',
    nextInvoiceSequence: String(billingInfo?.nextInvoiceSequence ?? 1001),
  });
  const [saving, setSaving] = useState(false);

  const gstValid = !form.gstNumber.trim() || GSTIN_REGEX.test(form.gstNumber.trim().toUpperCase());

  const handleDefaultRateChange = (val: string) => {
    const rate = Math.max(0, Math.min(28, Number(val) || 0));
    setForm((p) => ({
      ...p,
      defaultGstPercent: val,
      cgstPercent: String(rate / 2),
      sgstPercent: String(rate / 2),
      igstPercent: String(rate),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.gstEnabled && form.gstNumber.trim() && !gstValid) {
      onDataUpdated(null, { type: 'error', text: 'Invalid Indian GSTIN format (expected 15-character code like 33AABCU9603R1ZM).' });
      return;
    }
    setSaving(true);
    try {
      const res = await api.put('/settings/billing/info', {
        ...form,
        defaultGstPercent: Number(form.defaultGstPercent || 0),
        cgstPercent: Number(form.cgstPercent || 0),
        sgstPercent: Number(form.sgstPercent || 0),
        igstPercent: Number(form.igstPercent || 0),
        nextInvoiceSequence: Number(form.nextInvoiceSequence || 1001),
      });
      onDataUpdated(res.data?.data, { type: 'success', text: 'Billing Entity & Indian GST configuration saved cleanly.' });
    } catch (err: any) {
      onDataUpdated(null, { type: 'error', text: err?.response?.data?.message || 'Failed to save billing entity & tax settings.' });
    } finally {
      setSaving(false);
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]';

  return (
    <form onSubmit={handleSave} className="space-y-5 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--color-primary)]" /> Billing Entity Profile
            </h3>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
              Printed on every PDF invoice header, tax summary, and client statement.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {form.logoUrl && (
              <img
                src={form.logoUrl.startsWith('data:') ? form.logoUrl : resolveMediaUrl(form.logoUrl)}
                alt="Billing Logo"
                className="h-10 rounded-lg border border-[var(--border-color)] bg-white p-1 object-contain"
              />
            )}
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--color-primary)] cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Business Logo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => typeof reader.result === 'string' && setForm((p) => ({ ...p, logoUrl: reader.result as string }));
                  reader.readAsDataURL(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Business Name *</label><input required value={form.billingName} onChange={(e) => setForm({ ...form, billingName: e.target.value })} className={inputCls} /></div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Billing Email *</label><input required type="email" value={form.billingEmail} onChange={(e) => setForm({ ...form, billingEmail: e.target.value })} className={inputCls} /></div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Billing Phone</label><input value={form.billingPhone} onChange={(e) => setForm({ ...form, billingPhone: e.target.value })} className={inputCls} /></div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">GSTIN / Tax ID</label>
            <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} placeholder="e.g. 33AABCU9603R1ZM" className={inputCls} />
            {form.gstNumber && !gstValid && <div className="text-[10px] text-rose-300 mt-1">Must match 15-character GSTIN format.</div>}
          </div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Country</label><input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputCls} /></div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">State (For Intra/Inter GST)</label><input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls} /></div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">City</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} /></div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Pincode</label><input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className={inputCls} /></div>
          <div><label className="block font-semibold text-[var(--text-secondary)] mb-1">Default Currency</label><input disabled value="INR (₹)" className={`${inputCls} opacity-75`} /></div>
          <div className="sm:col-span-2 lg:col-span-3"><label className="block font-semibold text-[var(--text-secondary)] mb-1">Registered Billing Address</label><input value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} className={inputCls} /></div>
        </div>
      </div>

      {/* Indian GST & Invoice Numbering */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Indian GST &amp; Invoice Numbering Configuration</h3>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
              Applies CGST+SGST for intra-state clients and IGST for inter-state transactions only when GST is enabled.
            </p>
          </div>
          <label className="flex items-center gap-2 font-bold text-[var(--color-primary)] cursor-pointer">
            <input type="checkbox" checked={form.gstEnabled} onChange={(e) => setForm({ ...form, gstEnabled: e.target.checked })} className="accent-[var(--color-primary)] w-4 h-4" />
            Enable GST
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">GST Registration Type</label>
            <select disabled={!form.gstEnabled} value={form.gstRegistrationType} onChange={(e) => setForm({ ...form, gstRegistrationType: e.target.value })} className={inputCls}>
              <option value="Regular">Regular GST</option>
              <option value="Composition">Composition Scheme</option>
              <option value="Unregistered">Unregistered</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Default GST Slab (%)</label>
            <select disabled={!form.gstEnabled} value={form.defaultGstPercent} onChange={(e) => handleDefaultRateChange(e.target.value)} className={inputCls}>
              <option value="0">0%</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Pricing Tax Mode</label>
            <select disabled={!form.gstEnabled} value={form.taxMode} onChange={(e) => setForm({ ...form, taxMode: e.target.value })} className={inputCls}>
              <option value="exclusive">Tax Exclusive (+ GST)</option>
              <option value="inclusive">Tax Inclusive (Included in Price)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Split: CGST / SGST / IGST</label>
            <div className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono text-[var(--color-primary)]">
              {form.gstEnabled ? `${form.cgstPercent}% + ${form.sgstPercent}% | ${form.igstPercent}%` : 'Disabled (0%)'}
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Invoice Prefix</label>
            <input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })} placeholder="INV" className={inputCls} />
          </div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Next Sequence #</label>
            <input type="number" min="1" value={form.nextInvoiceSequence} onChange={(e) => setForm({ ...form, nextInvoiceSequence: e.target.value })} className={inputCls} />
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[var(--border-color)]">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer disabled:opacity-60">
            <CheckCircle2 className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Billing Entity & Tax Rules'}
          </button>
        </div>
      </div>
    </form>
  );
}
