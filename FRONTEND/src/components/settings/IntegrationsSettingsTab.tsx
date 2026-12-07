import React, { useEffect, useMemo, useState } from 'react';
import {
  Plug,
  CheckCircle2,
  XCircle,
  Settings2,
  FlaskConical,
  Unplug,
  X,
  Search,
  Clock,
  ShieldCheck,
  BookOpen,
  ExternalLink,
  ChevronRight,
  Upload,
} from 'lucide-react';
import api from '../../utils/api';
import { resolveMediaUrl } from '../../utils/rbac';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import PasswordInput from '../PasswordInput';

const CATEGORIES = [
  'All',
  'Connected Apps',
  'Communication Integrations',
  'Payment Integrations',
  'Storage Integrations',
  'Development & Productivity Integrations',
  'AI Integrations',
] as const;

export default function IntegrationsSettingsTab() {
  const [items, setItems] = useState<any[]>([]);
  const [activeCat, setActiveCat] = useState<(typeof CATEGORIES)[number]>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'connected' | 'disconnected' | 'error'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [configTarget, setConfigTarget] = useState<any | null>(null);
  const [configValues, setConfigValues] = useState<Record<string, string>>({});
  const [savingConfig, setSavingConfig] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/integrations');
      setItems(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (activeCat === 'Connected Apps' && !item.connected) return false;
      if (activeCat !== 'All' && activeCat !== 'Connected Apps' && item.category !== activeCat) return false;
      if (statusFilter === 'connected' && !item.connected) return false;
      if (statusFilter === 'disconnected' && item.connected) return false;
      if (statusFilter === 'error' && item.lastTestStatus !== 'Failed') return false;
      if (search.trim()) {
        const hay = `${item.name} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [items, activeCat, statusFilter, search]);

  const handleGoogleDriveJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.client_email || !parsed.private_key) {
        setModalError('Selected JSON file is not a valid Google Service Account key (missing client_email or private_key).');
        return;
      }
      setConfigValues((prev) => ({
        ...prev,
        serviceAccountEmail: String(parsed.client_email),
        privateKey: String(parsed.private_key),
      }));
      setModalError(null);
    } catch {
      setModalError('Could not read Service Account JSON file. Select the .json key downloaded from Google Cloud Console.');
    } finally {
      e.target.value = '';
    }
  };

  const openConfigure = (item: any, connectOnSave = false) => {
    setConfigTarget({ ...item, _connectOnSave: connectOnSave });
    const defaults: Record<string, string> = {};
    for (const f of item.fields || []) {
      defaults[f.key] = item.config?.[f.key] || f.defaultValue || '';
    }
    setConfigValues(defaults);
    setModalError(null);
    setBanner(null);
  };

  const saveIntegration = async (runTestAfter: boolean) => {
    if (!configTarget) return;
    setSavingConfig(true);
    setModalError(null);
    try {
      const res = await api.put(`/settings/integrations/${configTarget.id}/connect`, {
        config: configValues,
        connect: configTarget._connectOnSave !== false,
      });

      if (runTestAfter) {
        try {
          const testRes = await api.post(`/settings/integrations/${configTarget.id}/test`);
          await load();
          setBanner({
            type: testRes.data?.success ? 'success' : 'error',
            text: testRes.data?.message || `Tested ${configTarget.name}.`,
          });
          setConfigTarget(null);
        } catch (testErr: any) {
          await load();
          setModalError(testErr?.response?.data?.message || `Saved credentials, but connection test failed for ${configTarget.name}.`);
        }
      } else {
        setItems(res.data?.data || []);
        setBanner({
          type: 'success',
          text: configTarget._connectOnSave !== false ? `${configTarget.name} connected with encrypted credentials.` : `Saved settings for ${configTarget.name}.`,
        });
        setConfigTarget(null);
      }
    } catch (err: any) {
      setModalError(err?.response?.data?.message || `Unable to save ${configTarget.name}.`);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveIntegration(false);
  };

  const handleDisconnect = async (item: any) => {
    try {
      const res = await api.post(`/settings/integrations/${item.id}/disconnect`);
      setItems(res.data?.data || []);
      setBanner({ type: 'success', text: `Disconnected ${item.name}.` });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to disconnect integration.' });
    }
  };

  const handleTest = async (item: any) => {
    setTestingId(item.id);
    setBanner(null);
    try {
      const res = await api.post(`/settings/integrations/${item.id}/test`);
      setBanner({ type: res.data?.success ? 'success' : 'error', text: res.data?.message || 'Test completed.' });
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || `Connection test failed for ${item.name}.` });
    } finally {
      setTestingId(null);
    }
  };

  const getBadge = (item: any) => {
    if (item.lastTestStatus === 'Failed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-semibold">
          <XCircle className="w-3 h-3" /> Error
        </span>
      );
    }
    if (item.connected) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
          <CheckCircle2 className="w-3 h-3" /> Connected
        </span>
      );
    }
    if (item.configured) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
          <Clock className="w-3 h-3" /> Pending Test
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-tertiary)] border border-[var(--border-color)] text-[10px] font-semibold">
        <XCircle className="w-3 h-3" /> Disconnected
      </span>
    );
  };

  const connectedCount = items.filter((i) => i.connected).length;

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Enterprise Integrations Hub</h3>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
              All API secrets remain server-side &amp; masked. Connections stay inactive until valid credentials pass verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--color-primary)]/40 font-semibold cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Setup Guide ({items.length} Apps)
            </button>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> {connectedCount} / {items.length} Connected
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search Gmail, Razorpay, OpenAI, Drive, Slack..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
            <option value="all">Status: All</option>
            <option value="connected">Connected Only</option>
            <option value="disconnected">Disconnected</option>
            <option value="error">Errors</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCat(cat)}
              className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer transition-all ${activeCat === cat ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl font-medium border ${banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
            {banner.text}
          </div>
        )}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-[var(--text-secondary)]">
          Loading integrations catalog...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-[var(--text-secondary)]">
          <Plug className="w-8 h-8 text-[var(--color-primary)] mx-auto mb-2 opacity-60" />
          No integrations match this category or status filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25">
                  {item.logo}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">{item.name}</div>
                    {getBadge(item)}
                  </div>
                  <div className="text-[11px] text-[var(--color-primary)] mt-0.5">{item.category}</div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1.5 leading-relaxed">{item.description}</p>
                  {item.lastTestedAt && (
                    <div className="text-[10px] text-[var(--text-tertiary)] mt-1.5">
                      Last check: {new Date(item.lastTestedAt).toLocaleString()}
                    </div>
                  )}
                  {item.lastTestMessage && (
                    <div className={`text-[11px] mt-1 ${item.lastTestStatus === 'Passed' ? 'text-emerald-400' : 'text-rose-300'}`}>
                      {item.lastTestMessage}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-color)]">
                {!item.connected ? (
                  <button type="button" onClick={() => openConfigure(item, true)} className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
                    Connect
                  </button>
                ) : (
                  <button type="button" onClick={() => handleDisconnect(item)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold cursor-pointer">
                    <Unplug className="w-3 h-3" /> Disconnect
                  </button>
                )}

                <button type="button" onClick={() => openConfigure(item, item.connected)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer">
                  <Settings2 className="w-3 h-3" /> Configure
                </button>

                <button
                  type="button"
                  onClick={() => handleTest(item)}
                  disabled={testingId === item.id}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer ml-auto disabled:opacity-50"
                >
                  <FlaskConical className="w-3 h-3" /> {testingId === item.id ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Configure Integration Modal */}
      {configTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setConfigTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <span>{configTarget.logo}</span> Configure {configTarget.name}
                  </h2>
                  <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{configTarget.category}</p>
                </div>
                <button type="button" onClick={() => setConfigTarget(null)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <form onSubmit={handleSaveConfig} autoComplete="off" className="p-6 space-y-4">
                {configTarget.id === 'upi-qr' && (
                  <div className="rounded-xl border border-dashed border-[var(--color-primary)]/40 bg-[var(--bg-elevated)]/60 p-4 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-28 h-28 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden border border-[var(--border-color)]">
                      {configValues.qrImageUrl ? (
                        <img
                          src={configValues.qrImageUrl.startsWith('data:') ? configValues.qrImageUrl : resolveMediaUrl(configValues.qrImageUrl)}
                          alt="UPI QR Preview"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-[10px] text-slate-500 text-center">No QR image</span>
                      )}
                    </div>
                    <div className="flex-1 space-y-2 text-center sm:text-left">
                      <div className="font-bold text-[var(--text-primary)]">Merchant Scan &amp; Pay QR Code</div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">
                        Used in <strong>Payments → Pay Invoice Bill</strong> for <strong>Gpay</strong>, <strong>PAYTM</strong>, <strong>PhonePe</strong> &amp; <strong>BHIM</strong>.
                      </div>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer hover:opacity-90">
                        <Upload className="w-3.5 h-3.5" /> Upload / Replace QR Image
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                setConfigValues((p) => ({ ...p, qrImageUrl: reader.result as string }));
                              }
                            };
                            reader.readAsDataURL(f);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {configTarget.id === 'google-drive' && (
                  <div className="rounded-xl border border-dashed border-[var(--color-primary)]/40 bg-[var(--bg-elevated)]/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">Quick Import from Google Cloud JSON Key</div>
                      <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
                        Select the <code className="text-[var(--color-primary)]">.json</code> key downloaded from Service Account → Keys to auto-fill Email &amp; Private Key cleanly.
                      </div>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer shrink-0 hover:opacity-90">
                      <Upload className="w-3.5 h-3.5" /> Import JSON Key
                      <input type="file" accept=".json,application/json" onChange={handleGoogleDriveJsonUpload} className="hidden" />
                    </label>
                  </div>
                )}

                {modalError && (
                  <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
                    {modalError}
                  </div>
                )}

                {(configTarget.fields || []).map((f: any) => {
                  const val = configValues[f.key] || '';
                  const isServerMasked = f.type === 'password' && val.startsWith('••••');

                  return (
                    <div key={f.key}>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-[var(--text-secondary)]">
                          {f.label} {f.required && '*'}
                        </label>
                        {isServerMasked && (
                          <button
                            type="button"
                            onClick={() => setConfigValues((p) => ({ ...p, [f.key]: '' }))}
                            className="text-[10px] font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                          >
                            Replace saved secret
                          </button>
                        )}
                      </div>

                      {f.type === 'password' ? (
                        <PasswordInput
                          name={`integration-${configTarget.id}-${f.key}`}
                          autoComplete="new-password"
                          required={Boolean(f.required)}
                          placeholder={f.placeholder}
                          value={val}
                          onChange={(e) => setConfigValues((p) => ({ ...p, [f.key]: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      ) : (
                        <input
                          name={`integration-${configTarget.id}-${f.key}`}
                          autoComplete="off"
                          type={f.type}
                          required={Boolean(f.required)}
                          placeholder={f.placeholder}
                          value={val}
                          onChange={(e) => {
                            let nextVal = e.target.value;
                            if (configTarget.id === 'google-drive' && f.key === 'folderId') {
                              const m = nextVal.match(/\/folders\/([a-zA-Z0-9_-]+)/);
                              if (m) nextVal = m[1];
                            }
                            setConfigValues((p) => ({ ...p, [f.key]: nextVal }));
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      )}

                      {(f.helpText || isServerMasked) && (
                        <p className="text-[10px] text-[var(--text-tertiary)] mt-1">
                          {isServerMasked
                            ? 'Encrypted secret saved on server (masked for security). Leave untouched to preserve, or click "Replace saved secret" to type & reveal a new value.'
                            : f.helpText}
                        </p>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-wrap justify-end gap-2.5 pt-4 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setConfigTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={savingConfig}
                    onClick={() => saveIntegration(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <FlaskConical className="w-3.5 h-3.5" /> {savingConfig ? 'Verifying...' : 'Save & Test Connection'}
                  </button>
                  <button type="submit" disabled={savingConfig} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-60">
                    {savingConfig ? 'Saving...' : configTarget._connectOnSave !== false ? 'Save & Connect' : 'Save Config'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* All Integrations Setup Checklist Modal */}
      {showGuideModal && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setShowGuideModal(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[var(--color-primary)]" /> All Integrations Configuration Checklist
                  </h2>
                  <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                    {connectedCount} of {items.length} integrations connected. Select any service below to open its credentials &amp; setup steps.
                  </p>
                </div>
                <button type="button" onClick={() => setShowGuideModal(false)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <div className="p-6 space-y-5">
                {CATEGORIES.filter((c) => c !== 'All' && c !== 'Connected Apps').map((cat) => {
                  const catItems = items.filter((i) => i.category === cat);
                  if (catItems.length === 0) return null;
                  return (
                    <div key={cat} className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-[var(--color-primary)] uppercase tracking-wider text-[11px]">{cat}</h4>
                        <span className="text-[10px] text-[var(--text-tertiary)]">
                          {catItems.filter((i) => i.connected).length} / {catItems.length} connected
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {catItems.map((item) => (
                          <div key={item.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span>{item.logo}</span>
                                <span className="font-bold text-[var(--text-primary)]">{item.name}</span>
                                {getBadge(item)}
                              </div>
                              <div className="text-[10px] text-[var(--text-tertiary)]">
                                Required credentials:{' '}
                                <span className="text-[var(--text-secondary)]">
                                  {(item.fields || []).filter((f: any) => f.required).map((f: any) => f.label).join(', ')}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.guide?.docsUrl && (
                                <a
                                  href={item.guide.docsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                  Console <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setShowGuideModal(false);
                                  openConfigure(item, true);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                              >
                                {item.connected ? 'Update' : 'Configure'} <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
