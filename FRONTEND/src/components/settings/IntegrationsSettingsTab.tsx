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
} from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';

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

  const openConfigure = (item: any, connectOnSave = false) => {
    setConfigTarget({ ...item, _connectOnSave: connectOnSave });
    const defaults: Record<string, string> =
      item.id === 'smtp-email'
        ? {
            smtpHost: item.config?.smtpHost || 'smtp.gmail.com',
            smtpPort: item.config?.smtpPort || '587',
            ...(item.config || {}),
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
        connect: configTarget._connectOnSave !== false,
      });
      setItems(res.data?.data || []);
      setBanner({
        type: 'success',
        text: configTarget._connectOnSave !== false ? `${configTarget.name} connected with encrypted credentials.` : `Saved settings for ${configTarget.name}.`,
      });
      setConfigTarget(null);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || `Unable to connect ${configTarget.name}.` });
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
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> {items.filter((i) => i.connected).length} Connected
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

      {configTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setConfigTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <span>{configTarget.logo}</span> Configure {configTarget.name}
                </h2>
                <button type="button" onClick={() => setConfigTarget(null)} className="p-1.5 rounded-lg text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <form onSubmit={handleSaveConfig} className="p-6 space-y-4">
                {(configTarget.fields || []).map((f: any) => (
                  <div key={f.key}>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">{f.label} {f.required && '*'}</label>
                    <input
                      type={f.type}
                      required={Boolean(f.required)}
                      placeholder={f.placeholder}
                      value={configValues[f.key] || ''}
                      onChange={(e) => setConfigValues((p) => ({ ...p, [f.key]: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                ))}

                <div className="flex justify-end gap-3 pt-4 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setConfigTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                  <button type="submit" disabled={savingConfig} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-60">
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
