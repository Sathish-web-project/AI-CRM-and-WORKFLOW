import React, { useEffect, useRef, useState } from 'react';
import { Building2, MapPin, Globe, Upload, Edit3, Check, X } from 'lucide-react';
import api from '../../utils/api';

interface CompanyConfig {
  logoUrl: string | null;
  companyName: string;
  companyEmail: string;
  phoneNumber: string;
  website: string;
  industry: string;
  registrationNumber: string;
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
}

const DEFAULT_COMPANY: CompanyConfig = {
  logoUrl: null,
  companyName: 'SR WEBWORKS',
  companyEmail: 'hello@srwebworks.com',
  phoneNumber: '',
  website: '',
  industry: 'Software & Web Development',
  registrationNumber: '',
  country: 'India',
  state: 'Tamil Nadu',
  city: 'Chennai',
  pinCode: '',
  fullAddress: '',
  timeZone: 'Asia/Kolkata (IST)',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12-hour (AM/PM)',
  defaultLanguage: 'English (US)',
  currency: 'INR (₹)'
};

function resolveAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('/uploads/')) return `http://localhost:5001${url}`;
  return url;
}

function broadcastCompanyBranding(config: Partial<CompanyConfig>) {
  const branding = {
    companyName: (config.companyName || 'SR WEBWORKS').trim() || 'SR WEBWORKS',
    logoUrl: resolveAssetUrl(config.logoUrl)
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
      .catch(() => { /* fallback default */ })
      .finally(() => setLoading(false));
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setBanner({ type: 'error', text: 'Logo file size must be 5MB or smaller.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        setForm((p) => ({ ...p, logoUrl: String(ev.target!.result) }));
        setIsEditing(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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
      setBanner({ type: 'success', text: 'Company settings saved successfully.' });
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
  };

  const inputCls =
    'w-full px-3 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] disabled:opacity-75 disabled:cursor-not-allowed transition-colors';

  if (loading) {
    return (
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--text-secondary)]">
        Loading company settings...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)] m-0">Company Profile</h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-1 m-0">Manage your organization identity, branding, address and regional defaults.</p>
          </div>
          <div className="flex items-center gap-2.5">
            {!isEditing ? (
              <button
                type="button"
                onClick={() => { setIsEditing(true); setBanner(null); }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--color-primary)] text-[var(--color-primary)] text-xs font-semibold hover:bg-[var(--color-primary-soft)] cursor-pointer bg-transparent"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-color)] text-[var(--text-secondary)] text-xs font-semibold hover:bg-[var(--hover-bg)] cursor-pointer bg-transparent"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold shadow-lg shadow-black/15 cursor-pointer border-none disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </>
            )}
          </div>
        </div>

        {banner && (
          <div className={`mb-5 px-4 py-2.5 rounded-xl text-xs font-medium border ${ banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300' }`}>
            {banner.text}
          </div>
        )}

        {/* Company Logo Upload */}
        <div className="flex items-center gap-5 pb-6 border-b border-[var(--border-color)]">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center overflow-hidden shrink-0 border border-[var(--border-color)]">
            {form.logoUrl ? (
              <img src={resolveAssetUrl(form.logoUrl) || ''} alt="Company Logo" className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-7 h-7 text-[var(--text-primary)]" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleLogoUpload} />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--color-primary)] text-[var(--color-primary)] text-xs font-semibold hover:bg-[var(--color-primary-soft)] cursor-pointer bg-transparent"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Company Logo
            </button>
            {form.logoUrl && isEditing && (
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, logoUrl: null }))}
                className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs text-rose-400 hover:bg-rose-500/10 border-none cursor-pointer"
              >
                Remove
              </button>
            )}
            <span className="text-xs text-[var(--text-tertiary)]">PNG, JPG, WebP up to 5MB</span>
          </div>
        </div>

        {/* Company Information */}
        <div className="pt-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-4">
            <Building2 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Company Information
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Company Name *</label>
              <input placeholder="Enter company name" disabled={!isEditing} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Company Email</label>
              <input placeholder="Enter company email" disabled={!isEditing} type="email" value={form.companyEmail} onChange={(e) => setForm({ ...form, companyEmail: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Phone Number</label>
              <input disabled={!isEditing} value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} placeholder="Enter phone number" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Website</label>
              <input disabled={!isEditing} value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="Enter website URL" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Industry</label>
              <input placeholder="Enter industry" disabled={!isEditing} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Registration Number</label>
              <input disabled={!isEditing} value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} placeholder="Enter registration number" className={inputCls} />
            </div>
          </div>
        </div>
      </div>

      {/* Business Address */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-4">
          <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Business Address
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Country</label>
            <input placeholder="Enter country" disabled={!isEditing} value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">State</label>
            <input placeholder="Enter state" disabled={!isEditing} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">City</label>
            <input placeholder="Enter city" disabled={!isEditing} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">PIN Code</label>
            <input placeholder="Enter PIN code" disabled={!isEditing} value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} className={inputCls} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Full Address</label>
            <textarea disabled={!isEditing} rows={2} value={form.fullAddress} onChange={(e) => setForm({ ...form, fullAddress: e.target.value })} placeholder="Enter full address" className={`${inputCls} resize-y`} />
          </div>
        </div>
      </div>

      {/* Regional Preferences */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-4">
          <Globe className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Regional Preferences
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Time Zone</label>
            <select disabled={!isEditing} value={form.timeZone} onChange={(e) => setForm({ ...form, timeZone: e.target.value })} className={inputCls}>
              <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York (EST)">America/New_York (EST)</option>
              <option value="Europe/London (GMT)">Europe/London (GMT)</option>
              <option value="Asia/Dubai (GST)">Asia/Dubai (GST)</option>
              <option value="Asia/Singapore (SGT)">Asia/Singapore (SGT)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Date Format</label>
            <select disabled={!isEditing} value={form.dateFormat} onChange={(e) => setForm({ ...form, dateFormat: e.target.value })} className={inputCls}>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Time Format</label>
            <select disabled={!isEditing} value={form.timeFormat} onChange={(e) => setForm({ ...form, timeFormat: e.target.value })} className={inputCls}>
              <option value="12-hour (AM/PM)">12-hour (AM/PM)</option>
              <option value="24-hour">24-hour</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Default Language</label>
            <select disabled={!isEditing} value={form.defaultLanguage} onChange={(e) => setForm({ ...form, defaultLanguage: e.target.value })} className={inputCls}>
              <option value="English (US)">English (US)</option>
              <option value="English (UK)">English (UK)</option>
              <option value="English (India)">English (India)</option>
              <option value="Hindi">Hindi</option>
              <option value="Tamil">Tamil</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Currency</label>
            <select disabled={!isEditing} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className={inputCls}>
              <option value="INR (₹)">INR (₹)</option>
              <option value="USD ($)">USD ($)</option>
              <option value="EUR (€)">EUR (€)</option>
              <option value="GBP (£)">GBP (£)</option>
              <option value="AED (د.إ)">AED (د.إ)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
