import React, { useEffect, useMemo, useState } from 'react';
import { Plug, CheckCircle2, XCircle, Settings2, FlaskConical, Unplug, X } from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';

const CATEGORIES = [
  'All',
  'Connected Apps',
  'Email Integration',
  'WhatsApp Integration',
  'Payment Gateway',
  'Third-party Apps',
  'Webhooks'
] as const;

export default function IntegrationsSettingsTab() {
  const [items, setItems] = useState<any[]>([]);
  const [activeCat, setActiveCat] = useState<(typeof CATEGORIES)[number]>('All');
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [configTarget, setConfigTarget] = useState<any | null>(null);
  const [configValues, setConfigValues] = useState<Record<string, string>>({});
  const [savingConfig, setSavingConfig] = useState(false);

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
    if (activeCat === 'All') return items;
    if (activeCat === 'Connected Apps') return items.filter((i) => i.connected);
    return items.filter((i) => i.category === activeCat);
  }, [items, activeCat]);

  const openConfigure = (item: any, connectOnSave = false) => {
    setConfigTarget({ ...item, _connectOnSave: connectOnSave });
    const defaults: Record<string, string> =
      item.id === 'smtp-email'
        ? {
            smtpHost: item.config?.smtpHost || 'smtp.gmail.com',
            smtpPort: item.config?.smtpPort || '587',
            ...(item.config || {})
          }
        : { ...(item.config || {}) };
    setConfigValues(defaults);
    setBanner(null);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configTarget) return;
    setSavingConfig(true);
    try {
      const res = await api.put(`/settings/integrations/${configTarget.id}/connect`, {
        config: configValues,
        connect: configTarget._connectOnSave !== false
      });
      setItems(res.data?.data || []);
      setBanner({
        type: 'success',
        text: configTarget._connectOnSave !== false
          ? `${configTarget.name} configured and connected.`
          : `Saved configuration for ${configTarget.name}.`
      });
      setConfigTarget(null);
    } catch (err: any) {
      setBanner({
        type: 'error',
        text: err?.response?.data?.message || `Unable to connect ${configTarget.name}.`
      });
    } finally {
      setSavingConfig(false);
    }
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
      setBanner({
        type: res.data?.success ? 'success' : 'error',
        text: res.data?.message || 'Test completed.'
      });
      load();
    } catch (err: any) {
      setBanner({
        type: 'error',
        text: err?.response?.data?.message || `Connection test failed for ${item.name}.`
      });
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)] m-0">Integrations & Connected Apps</h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-1 m-0">
              Configure real API credentials before connecting. Integrations stay disconnected until verified.
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]">
            {items.filter((i) => i.connected).length} Connected
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCat(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${ activeCat === cat ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl text-xs font-medium border ${ banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300' }`}>
            {banner.text}
          </div>
        )}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-secondary)]">
          Loading integrations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--text-secondary)]">
          <Plug className="w-8 h-8 text-[var(--color-primary)] mx-auto mb-2 opacity-60" />
          No integrations connected in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div key={item.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
                  style={{ background: `${item.accent}1A`, border: `1px solid ${item.accent}33` }}
                >
                  {item.logo}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">{item.name}</div>
                    {item.connected ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> Connected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-tertiary)] border border-[var(--border-color)] text-[10px] font-semibold shrink-0">
                        <XCircle className="w-3 h-3" /> Not Connected
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[var(--color-primary)] mt-0.5">{item.category}</div>
                  <p className="text-xs text-[var(--text-tertiary)] mt-1.5 leading-relaxed m-0">{item.description}</p>
                  {item.lastTestMessage && (
                    <div className={`text-[11px] mt-2 ${item.lastTestStatus === 'Passed' ? 'text-emerald-400' : 'text-[var(--text-secondary)]'}`}>
                      {item.lastTestMessage}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-color)]">
                {!item.connected ? (
                  <button
                    onClick={() => openConfigure(item, true)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer"
                  >
                    Connect
                  </button>
                ) : (
                  <button
                    onClick={() => handleDisconnect(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                  >
                    <Unplug className="w-3 h-3" /> Disconnect
                  </button>
                )}

                <button
                  onClick={() => openConfigure(item, item.connected)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold cursor-pointer"
                >
                  <Settings2 className="w-3 h-3" /> Configure
                </button>

                <button
                  onClick={() => handleTest(item)}
                  disabled={testingId === item.id}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-[var(--color-primary)] hover:border-[var(--color-primary)]/40 text-xs font-semibold cursor-pointer ml-auto disabled:opacity-50"
                >
                  <FlaskConical className="w-3 h-3" /> {testingId === item.id ? 'Testing...' : 'Test Connection'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {configTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setConfigTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <span>{configTarget.logo}</span> Configure {configTarget.name}
                </h2>
                <button onClick={() => setConfigTarget(null)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveConfig} className="p-6 space-y-4">
                {configTarget.id === 'smtp-email' && (
                  <div className="p-3 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-xs text-[var(--text-secondary)] leading-relaxed">
                    For <strong className="text-[var(--text-primary)]">Gmail</strong>: keep host <code className="text-[var(--color-primary)]">smtp.gmail.com</code> and port <code className="text-[var(--color-primary)]">587</code>, enter your Gmail address, and paste your 16-character <strong className="text-[var(--text-primary)]">Google App Password</strong> (not your regular Gmail login password).
                  </div>
                )}
                {(configTarget.fields || []).map((f: any) => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      {f.label} {f.required && '*'}
                    </label>
                    <input
                      type={f.type}
                      required={Boolean(f.required)}
                      placeholder={f.placeholder}
                      value={configValues[f.key] || ''}
                      onChange={(e) => setConfigValues((p) => ({ ...p, [f.key]: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                ))}

                <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setConfigTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)] border-none cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingConfig}
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold border-none cursor-pointer disabled:opacity-60"
                  >
                    {savingConfig ? 'Saving...' : configTarget._connectOnSave !== false ? 'Save & Connect' : 'Save Config'}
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
