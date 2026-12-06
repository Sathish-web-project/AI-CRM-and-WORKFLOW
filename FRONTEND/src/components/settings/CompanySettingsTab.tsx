import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  MapPin,
  Globe,
  Edit3,
  Check,
  X,
  Plus,
  Download,
  FileText,
  Sparkles,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { exportToExcelCSV, printDocumentHTML } from '../../utils/rbac';

interface CompanyBranch {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  country: string;
  address: string;
  manager: string;
  isHeadquarters: boolean;
  status: 'Active' | 'Inactive';
}

interface CompanyConfig {
  logoUrl: string | null;
  faviconUrl: string | null;
  companyName: string;
  legalName: string;
  companyEmail: string;
  phoneNumber: string;
  website: string;
  industry: string;
  businessType: string;
  foundedDate: string;
  registrationNumber: string;
  gstin: string;
  panNumber: string;
  cinNumber: string;
  addressLine1: string;
  addressLine2: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  fullAddress: string;
  timeZone: string;
  dateFormat: string;
  timeFormat: string;
  defaultLanguage: string;
  currency: string;
  financialYearStart: string;
  defaultTaxPercent: number;
  gstMode: string;
  invoicePrefix: string;
  receiptPrefix: string;
  paymentTerms: string;
  invoiceHeaderNote: string;
  emailSignature: string;
  documentFooter: string;
  branches: CompanyBranch[];
}

const DEFAULT_COMPANY: CompanyConfig = {
  logoUrl: null,
  faviconUrl: null,
  companyName: 'SR WEBWORKS',
  legalName: 'SR WEBWORKS Private Limited',
  companyEmail: 'hello@srwebworks.com',
  phoneNumber: '',
  website: '',
  industry: 'Software & Web Development',
  businessType: 'Private Limited',
  foundedDate: '',
  registrationNumber: '',
  gstin: '',
  panNumber: '',
  cinNumber: '',
  addressLine1: '',
  addressLine2: '',
  country: 'India',
  state: 'Tamil Nadu',
  city: 'Chennai',
  pinCode: '',
  fullAddress: '',
  timeZone: 'Asia/Kolkata (IST)',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12-hour (AM/PM)',
  defaultLanguage: 'English (US)',
  currency: 'INR (₹)',
  financialYearStart: 'April',
  defaultTaxPercent: 18,
  gstMode: 'CGST + SGST (Intra-State)',
  invoicePrefix: 'INV-',
  receiptPrefix: 'RCP-',
  paymentTerms: 'Net 15',
  invoiceHeaderNote: 'Thank you for partnering with SR WEBWORKS.',
  emailSignature: 'SR WEBWORKS Enterprise BMS',
  documentFooter: 'This is a computer-generated enterprise document.',
  branches: [],
};

function resolveAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('/uploads/')) return `http://localhost:5001${url}`;
  return url;
}

function broadcastCompanyBranding(config: Partial<CompanyConfig>) {
  const branding = {
    companyName: (config.companyName || 'SR WEBWORKS').trim() || 'SR WEBWORKS',
    logoUrl: resolveAssetUrl(config.logoUrl),
    faviconUrl: resolveAssetUrl(config.faviconUrl),
    currency: config.currency,
    defaultTaxPercent: config.defaultTaxPercent,
    invoicePrefix: config.invoicePrefix,
  };
  try {
    localStorage.setItem('nexora_company_branding', JSON.stringify(branding));
  } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('company:updated', { detail: branding }));
}

export default function CompanySettingsTab() {
  const [savedConfig, setSavedConfig] = useState<CompanyConfig>(DEFAULT_COMPANY);
  const [form, setForm] = useState<CompanyConfig>(DEFAULT_COMPANY);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const favRef = useRef<HTMLInputElement>(null);

  // Branch Modal
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<CompanyBranch | null>(null);
  const [branchForm, setBranchForm] = useState<Omit<CompanyBranch, 'id'>>({
    name: '',
    code: '',
    city: '',
    state: '',
    country: 'India',
    address: '',
    manager: '',
    isHeadquarters: false,
    status: 'Active',
  });

  useEffect(() => {
    api.get('/settings/company')
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          const loaded = { ...DEFAULT_COMPANY, ...res.data.data };
          setSavedConfig(loaded);
          setForm(loaded);
          broadcastCompanyBranding(loaded);
        }
      })
      .catch(() => { /* fallback defaults */ })
      .finally(() => setLoading(false));
  }, []);

  const handleImageUpload = (field: 'logoUrl' | 'faviconUrl') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setBanner({ type: 'error', text: 'Uploaded asset must be 5MB or smaller.' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        setForm((p) => ({ ...p, [field]: String(ev.target!.result) }));
        setIsEditing(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!form.companyName.trim()) {
      setBanner({ type: 'error', text: 'Company Name is required.' });
      return;
    }
    setSaving(true);
    setBanner(null);
    try {
      const res = await api.put('/settings/company', form);
      const updated = { ...DEFAULT_COMPANY, ...(res.data?.data || form) };
      setSavedConfig(updated);
      setForm(updated);
      setIsEditing(false);
      broadcastCompanyBranding(updated);
      setBanner({ type: 'success', text: 'Company profile, GST & branding settings saved.' });
      setTimeout(() => setBanner(null), 4000);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to save company settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(savedConfig);
    setIsEditing(false);
    setBanner(null);
    if (fileRef.current) fileRef.current.value = '';
    if (favRef.current) favRef.current.value = '';
  };

  const openBranchModal = (b: CompanyBranch | null) => {
    setEditingBranch(b);
    if (b) {
      setBranchForm({
        name: b.name,
        code: b.code,
        city: b.city,
        state: b.state,
        country: b.country,
        address: b.address,
        manager: b.manager,
        isHeadquarters: b.isHeadquarters,
        status: b.status,
      });
    } else {
      setBranchForm({
        name: '',
        code: `BR-${(form.branches?.length || 0) + 1}`,
        city: form.city || '',
        state: form.state || '',
        country: form.country || 'India',
        address: '',
        manager: '',
        isHeadquarters: false,
        status: 'Active',
      });
    }
    setBranchModalOpen(true);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchForm.name.trim()) return;
    try {
      const res = editingBranch
        ? await api.put(`/settings/company/branches/${editingBranch.id}`, branchForm)
        : await api.post('/settings/company/branches', branchForm);
      if (res.data?.data) {
        const updated = { ...DEFAULT_COMPANY, ...res.data.data };
        setSavedConfig(updated);
        setForm(updated);
      }
      setBranchModalOpen(false);
      setBanner({ type: 'success', text: `Branch "${branchForm.name}" saved.` });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to save branch.' });
    }
  };

  const handleDeleteBranch = async (b: CompanyBranch) => {
    try {
      const res = await api.delete(`/settings/company/branches/${b.id}`);
      if (res.data?.data) {
        const updated = { ...DEFAULT_COMPANY, ...res.data.data };
        setSavedConfig(updated);
        setForm(updated);
      }
      setBanner({ type: 'success', text: `Removed branch "${b.name}".` });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to remove branch.' });
    }
  };

  const handleExportCompanyCSV = () => {
    const rows = Object.entries({
      'Company Name': form.companyName,
      'Legal Name': form.legalName,
      GSTIN: form.gstin || '—',
      PAN: form.panNumber || '—',
      CIN: form.cinNumber || '—',
      Email: form.companyEmail,
      Phone: form.phoneNumber,
      Website: form.website,
      Address: `${form.addressLine1} ${form.addressLine2} ${form.city} ${form.state} ${form.country} ${form.pinCode}`.trim(),
      Currency: form.currency,
      'Tax Rate %': `${form.defaultTaxPercent}%`,
      'GST Mode': form.gstMode,
      'Invoice Prefix': form.invoicePrefix,
      'Receipt Prefix': form.receiptPrefix,
    }).map(([k, v]) => [k, v || '']);
    exportToExcelCSV('sr-webworks-company-profile.csv', ['Field', 'Value'], rows);
  };

  const handleExportCompanyPDF = () => {
    printDocumentHTML(
      `${form.companyName} — Corporate Profile`,
      `<div class="header"><div><div class="brand">${form.companyName}</div><div>${form.legalName}</div></div><div class="meta">GSTIN: ${form.gstin || 'N/A'}<br/>PAN: ${form.panNumber || 'N/A'}</div></div>
       <table><tbody>
         <tr><th>Email</th><td>${form.companyEmail}</td><th>Phone</th><td>${form.phoneNumber || '—'}</td></tr>
         <tr><th>Address</th><td colspan="3">${form.addressLine1} ${form.city}, ${form.state}, ${form.country} ${form.pinCode}</td></tr>
         <tr><th>Currency</th><td>${form.currency}</td><th>Default Tax</th><td>${form.defaultTaxPercent}% (${form.gstMode})</td></tr>
         <tr><th>Invoice Prefix</th><td>${form.invoicePrefix}</td><th>Payment Terms</th><td>${form.paymentTerms}</td></tr>
       </tbody></table>`
    );
  };

  const inputCls =
    'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] disabled:opacity-75 disabled:cursor-not-allowed transition-colors';

  if (loading) {
    return (
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center text-xs text-[var(--text-secondary)]">
        Loading company configuration...
      </div>
    );
  }

  return (
    <div className="space-y-5 text-xs">
      {/* Sticky Top Action Bar */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Corporate Identity, GST &amp; Regional Governance</h3>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Connected to Invoices, Receipts, Payments, Clients &amp; Global Header branding</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportCompanyCSV} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer">
            <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> CSV
          </button>
          <button type="button" onClick={handleExportCompanyPDF} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer">
            <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" /> PDF
          </button>
          {!isEditing ? (
            <button type="button" onClick={() => setIsEditing(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
              <Edit3 className="w-3.5 h-3.5" /> Edit Company Details
            </button>
          ) : (
            <>
              <button type="button" onClick={handleCancel} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] font-semibold cursor-pointer">
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button type="button" disabled={saving} onClick={handleSave} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-60">
                <Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Company Details'}
              </button>
            </>
          )}
        </div>
      </div>

      {banner && (
        <div className={`px-4 py-3 rounded-xl font-medium border ${banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
          {banner.text}
        </div>
      )}

      {/* A. Company Information & Branding */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" /> A. Company Identity &amp; Branding Assets
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-5 border-b border-[var(--border-color)]">
          {/* Logo */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--border-color)] flex items-center justify-center overflow-hidden shrink-0">
              {form.logoUrl ? <img src={resolveAssetUrl(form.logoUrl) || ''} alt="Logo" className="w-full h-full object-cover" /> : <Building2 className="w-6 h-6 text-[var(--color-primary)]" />}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="font-semibold text-[var(--text-secondary)]">Company Logo</div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleImageUpload('logoUrl')}
                  className="max-w-[230px] text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1 cursor-pointer file:mr-2.5 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--color-primary-soft)] file:text-[var(--color-primary)] hover:file:bg-[var(--color-primary)] hover:file:text-[var(--text-on-primary)]"
                />
                {form.logoUrl && isEditing && (
                  <button type="button" onClick={() => setForm((p) => ({ ...p, logoUrl: null }))} className="text-rose-400 hover:underline cursor-pointer">
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Favicon */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center overflow-hidden shrink-0">
              {form.faviconUrl ? <img src={resolveAssetUrl(form.faviconUrl) || ''} alt="Favicon" className="w-8 h-8 object-contain" /> : <Sparkles className="w-5 h-5 text-[var(--color-primary)]" />}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="font-semibold text-[var(--text-secondary)]">Portal Favicon</div>
              <input
                ref={favRef}
                type="file"
                accept="image/png,image/jpeg,image/x-icon,image/svg+xml"
                onChange={handleImageUpload('faviconUrl')}
                className="max-w-[230px] text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1 cursor-pointer file:mr-2.5 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--color-primary-soft)] file:text-[var(--color-primary)] hover:file:bg-[var(--color-primary)] hover:file:text-[var(--text-on-primary)]"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Company Display Name *</label>
            <input disabled={!isEditing} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Legal Entity Name</label>
            <input disabled={!isEditing} value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Business Type</label>
            <select disabled={!isEditing} value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })} className={inputCls}>
              <option value="Private Limited">Private Limited</option>
              <option value="LLP">LLP</option>
              <option value="Sole Proprietorship">Sole Proprietorship</option>
              <option value="Partnership">Partnership</option>
              <option value="Public Limited">Public Limited</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Industry</label>
            <input disabled={!isEditing} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Company Email</label>
            <input disabled={!isEditing} type="email" value={form.companyEmail} onChange={(e) => setForm({ ...form, companyEmail: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Contact Number</label>
            <input disabled={!isEditing} value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Website</label>
            <input disabled={!isEditing} value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Registration / UDYAM No.</label>
            <input disabled={!isEditing} value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Founded Date</label>
            <input disabled={!isEditing} type="date" value={form.foundedDate} onChange={(e) => setForm({ ...form, foundedDate: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">GSTIN</label>
            <input disabled={!isEditing} placeholder="e.g. 33AABCS1234F1Z5" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className={`${inputCls} font-mono uppercase`} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">PAN Number</label>
            <input disabled={!isEditing} placeholder="e.g. AABCS1234F" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} className={`${inputCls} font-mono uppercase`} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">CIN Number</label>
            <input disabled={!isEditing} placeholder="Corporate Identity Number" value={form.cinNumber} onChange={(e) => setForm({ ...form, cinNumber: e.target.value.toUpperCase() })} className={`${inputCls} font-mono uppercase`} />
          </div>
        </div>
      </div>

      {/* B. Registered Address */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" /> B. Registered Corporate Address
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Address Line 1</label>
            <input disabled={!isEditing} value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} placeholder="Building, Street, Tech Park" className={inputCls} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Address Line 2</label>
            <input disabled={!isEditing} value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} placeholder="Area, Landmark (optional)" className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">City</label>
            <input disabled={!isEditing} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">State / UT</label>
            <input disabled={!isEditing} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Country</label>
            <input disabled={!isEditing} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">PIN Code</label>
            <input disabled={!isEditing} value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className={inputCls} />
          </div>
        </div>
      </div>

      {/* C. Business & India GST Configuration + Document Branding */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" /> C. Business, India GST &amp; Document Branding
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Default Currency</label>
            <select disabled={!isEditing} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className={inputCls}>
              <option value="INR (₹)">INR (₹)</option>
              <option value="USD ($)">USD ($)</option>
              <option value="EUR (€)">EUR (€)</option>
              <option value="GBP (£)">GBP (£)</option>
              <option value="AED (د.إ)">AED (د.إ)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Financial Year Start</label>
            <select disabled={!isEditing} value={form.financialYearStart} onChange={(e) => setForm({ ...form, financialYearStart: e.target.value })} className={inputCls}>
              <option value="April">April (India FY)</option>
              <option value="January">January (Calendar Year)</option>
              <option value="July">July</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Default GST Rate (%)</label>
            <input disabled={!isEditing} type="number" min={0} max={28} value={form.defaultTaxPercent} onChange={(e) => setForm({ ...form, defaultTaxPercent: Number(e.target.value) })} className={inputCls} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">GST Mode</label>
            <select disabled={!isEditing} value={form.gstMode} onChange={(e) => setForm({ ...form, gstMode: e.target.value })} className={inputCls}>
              <option value="CGST + SGST (Intra-State)">CGST + SGST (Intra-State)</option>
              <option value="IGST (Inter-State)">IGST (Inter-State)</option>
              <option value="Zero Rated / Export">Zero Rated / Export</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Invoice Prefix</label>
            <input disabled={!isEditing} value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Receipt Prefix</label>
            <input disabled={!isEditing} value={form.receiptPrefix} onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Default Payment Terms</label>
            <select disabled={!isEditing} value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} className={inputCls}>
              <option value="Due on Receipt">Due on Receipt</option>
              <option value="Net 7">Net 7</option>
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 45">Net 45</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Timezone</label>
            <select disabled={!isEditing} value={form.timeZone} onChange={(e) => setForm({ ...form, timeZone: e.target.value })} className={inputCls}>
              <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York (EST)">America/New_York (EST)</option>
              <option value="Europe/London (GMT)">Europe/London (GMT)</option>
              <option value="Asia/Dubai (GST)">Asia/Dubai (GST)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Invoice Branding Header Note</label>
            <input disabled={!isEditing} value={form.invoiceHeaderNote} onChange={(e) => setForm({ ...form, invoiceHeaderNote: e.target.value })} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Document / Invoice Legal Footer</label>
            <input disabled={!isEditing} value={form.documentFooter} onChange={(e) => setForm({ ...form, documentFooter: e.target.value })} className={inputCls} />
          </div>
        </div>
      </div>

      {/* D. Branch & Office Management */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> D. Branch &amp; Office Locations ({form.branches?.length || 0})
          </div>
          <button
            type="button"
            onClick={() => openBranchModal(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Branch
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(form.branches || []).length === 0 ? (
            <div className="md:col-span-2 p-6 text-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
              No branch offices added yet. Add your headquarters or regional offices.
            </div>
          ) : (
            (form.branches || []).map((b) => (
              <div key={b.id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]">{b.code}</span>
                      <span className="font-bold text-sm text-[var(--text-primary)]">{b.name}</span>
                      {b.isHeadquarters && (
                        <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold">HQ</span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">{[b.city, b.state, b.country].filter(Boolean).join(', ')}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Branch Lead: {b.manager || 'Unassigned'}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${b.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-300'}`}>
                    {b.status}
                  </span>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => openBranchModal(b)} className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                    Edit
                  </button>
                  <button type="button" onClick={() => handleDeleteBranch(b)} className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-rose-300 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add / Edit Branch Modal */}
      {branchModalOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setBranchModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">{editingBranch ? `Edit Branch: ${editingBranch.name}` : 'Add Office Branch'}</h3>
                <button type="button" onClick={() => setBranchModalOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleSaveBranch} className="p-6 space-y-3.5 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Branch Name *</label>
                    <input required value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Code</label>
                    <input value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">City</label>
                    <input value={branchForm.city} onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">State</label>
                    <input value={branchForm.state} onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Country</label>
                    <input value={branchForm.country} onChange={(e) => setBranchForm({ ...branchForm, country: e.target.value })} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Branch Manager</label>
                    <input value={branchForm.manager} onChange={(e) => setBranchForm({ ...branchForm, manager: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                    <select value={branchForm.status} onChange={(e) => setBranchForm({ ...branchForm, status: e.target.value as any })} className={inputCls}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                  <input type="checkbox" checked={branchForm.isHeadquarters} onChange={(e) => setBranchForm({ ...branchForm, isHeadquarters: e.target.checked })} className="accent-[var(--color-primary)]" />
                  Mark as Corporate Headquarters (HQ)
                </label>
                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setBranchModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Save Branch</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
