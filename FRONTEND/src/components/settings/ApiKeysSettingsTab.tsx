import React, { useEffect, useMemo, useState } from 'react';
import {
  Key,
  Plus,
  Copy,
  Trash2,
  Webhook,
  BookOpen,
  Activity,
  Check,
  X,
  RefreshCw,
  FlaskConical,
  Search,
} from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';

const API_SCOPES = [
  'clients:read',
  'clients:create',
  'clients:update',
  'projects:read',
  'projects:create',
  'projects:update',
  'invoices:read',
  'invoices:create',
  'payments:read',
  'payments:create',
  'team:read',
  'analytics:read',
  'webhooks:access',
];

const WEBHOOK_EVENTS = [
  'lead.created',
  'lead.updated',
  'client.created',
  'project.completed',
  'invoice.paid',
  'payment.received',
];

export default function ApiKeysSettingsTab() {
  const [subTab, setSubTab] = useState<'keys' | 'usage' | 'webhooks' | 'docs'>('keys');
  const [keys, setKeys] = useState<any[]>([]);
  const [usageLogs, setUsageLogs] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalKeys: 0, totalActiveKeys: 0, revokedKeys: 0, requestsToday: 0, monthlyRequests: 0, errorRate: 0 });
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Create API key modal
  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyDesc, setKeyDesc] = useState('');
  const [keyOwner, setKeyOwner] = useState('Admin');
  const [keyExpiry, setKeyExpiry] = useState('');
  const [keyPerms, setKeyPerms] = useState<string[]>(['clients:read', 'projects:read']);

  // Usage filter
  const [usageSearch, setUsageSearch] = useState('');

  // Webhook config
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookEvents, setWebhookEvents] = useState<string[]>(['lead.created', 'invoice.paid']);
  const [webhookActive, setWebhookActive] = useState(false);
  const [webhookSecretOnce, setWebhookSecretOnce] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/api-keys');
      const d = res.data?.data;
      setKeys(d?.keys || []);
      setUsageLogs(d?.usageLogs || []);
      setDeliveries(d?.webhookDeliveries || []);
      setStats(d?.stats || { totalKeys: 0, totalActiveKeys: 0, revokedKeys: 0, requestsToday: 0, monthlyRequests: 0, errorRate: 0 });
      if (d?.webhook) {
        setWebhookUrl(d.webhook.url || '');
        setWebhookEvents(d.webhook.events || ['lead.created', 'invoice.paid']);
        setWebhookActive(Boolean(d.webhook.active));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredUsage = useMemo(() => {
    if (!usageSearch.trim()) return usageLogs;
    return usageLogs.filter((l) =>
      `${l.keyName || ''} ${l.method || ''} ${l.endpoint || ''} ${l.status || ''}`.toLowerCase().includes(usageSearch.toLowerCase())
    );
  }, [usageLogs, usageSearch]);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const res = await api.post('/settings/api-keys', {
        name: keyName,
        description: keyDesc,
        owner: keyOwner,
        expiresAt: keyExpiry || null,
        permissions: keyPerms,
      });
      setRevealedSecret(res.data?.data?.plainTextSecret || null);
      setCopiedSecret(false);
      setCreateOpen(false);
      setKeyName('');
      setKeyDesc('');
      setKeyExpiry('');
      await load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to generate API key.' });
    }
  };

  const handleRegenerate = async (k: any) => {
    setBanner(null);
    try {
      const res = await api.post(`/settings/api-keys/${k.id}/regenerate`);
      setRevealedSecret(res.data?.data?.plainTextSecret || null);
      setCopiedSecret(false);
      setBanner({ type: 'success', text: `Rotated secret for "${k.name}".` });
      await load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to regenerate key.' });
    }
  };

  const handleRevoke = async (k: any) => {
    setBanner(null);
    try {
      await api.delete(`/settings/api-keys/${k.id}`);
      setBanner({ type: 'success', text: `Revoked API key "${k.name}".` });
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to revoke key.' });
    }
  };

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2500);
  };

  const handleSaveWebhook = async (e: React.FormEvent, rotateSecret = false) => {
    e.preventDefault();
    setBanner(null);
    try {
      const res = await api.put('/settings/webhooks', { url: webhookUrl, events: webhookEvents, active: webhookActive, rotateSecret });
      if (res.data?.data?.plainTextSigningSecret) setWebhookSecretOnce(res.data.data.plainTextSigningSecret);
      setBanner({ type: 'success', text: res.data?.message || 'Webhook configuration saved.' });
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to save webhook configuration.' });
    }
  };

  const handleTestWebhook = async () => {
    setBanner(null);
    try {
      const res = await api.post('/settings/webhooks/test', { url: webhookUrl, event: webhookEvents[0] || 'lead.created' });
      setBanner({ type: res.data?.success ? 'success' : 'error', text: res.data?.message || 'Webhook test executed.' });
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Webhook test failed.' });
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Top Bar & 6 Real Stats Cards */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'keys', label: 'Manage API Keys', icon: Key },
              { id: 'usage', label: 'Usage Monitor', icon: Activity },
              { id: 'webhooks', label: 'Webhooks & Deliveries', icon: Webhook },
              { id: 'docs', label: 'API Documentation', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold border cursor-pointer transition-all ${subTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Generate API Key
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total API Keys', val: stats.totalKeys, cls: 'text-[var(--text-primary)]' },
            { label: 'Active Keys', val: stats.totalActiveKeys, cls: 'text-emerald-400' },
            { label: 'Revoked Keys', val: stats.revokedKeys, cls: 'text-rose-300' },
            { label: 'Requests Today', val: stats.requestsToday, cls: 'text-[var(--color-primary)]' },
            { label: 'Monthly API Usage', val: stats.monthlyRequests, cls: 'text-[var(--text-primary)]' },
            { label: 'Error Rate', val: `${stats.errorRate}%`, cls: 'text-amber-300' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-3">
              <div className="text-[11px] text-[var(--text-tertiary)] truncate">{s.label}</div>
              <div className={`text-lg font-bold mt-1 ${s.cls}`}>{loading ? '—' : s.val}</div>
            </div>
          ))}
        </div>

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl font-medium border ${banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
            {banner.text}
          </div>
        )}
      </div>

      {/* One-time revealed secret */}
      {revealedSecret && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-300 uppercase">Copy API Secret Now (Shown Once Only)</span>
            <button type="button" onClick={() => setRevealedSecret(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-emerald-500/30 font-mono text-emerald-300 break-all">{revealedSecret}</code>
            <button type="button" onClick={() => handleCopy(revealedSecret)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
              {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copiedSecret ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      {subTab === 'keys' ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          {keys.length === 0 ? (
            <div className="py-10 text-center text-[var(--text-secondary)]">No API credentials issued yet.</div>
          ) : (
            keys.map((k) => (
              <div key={k.id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-[var(--text-primary)]">{k.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${k.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-300'}`}>{k.status}</span>
                    <span className="text-[11px] text-[var(--text-tertiary)]">Owner: {k.owner || 'Admin'}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--color-primary)]">{k.keyPreview}</div>
                  {k.description && <div className="text-[11px] text-[var(--text-secondary)]">{k.description}</div>}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {(k.permissions || []).map((p: string) => (
                      <span key={p} className="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] text-[var(--text-secondary)]">{p}</span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {k.expiresAt && <span className="text-[11px] text-[var(--text-tertiary)]">Exp: {k.expiresAt}</span>}
                  {k.status === 'Active' && (
                    <>
                      <button type="button" onClick={() => handleRegenerate(k)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                        <RefreshCw className="w-3 h-3" /> Regenerate
                      </button>
                      <button type="button" onClick={() => handleRevoke(k)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold cursor-pointer">
                        <Trash2 className="w-3 h-3" /> Revoke
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : subTab === 'usage' ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="relative max-w-md">
            <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={usageSearch} onChange={(e) => setUsageSearch(e.target.value)} placeholder="Filter endpoint, key, status..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Key</th>
                  <th className="py-2.5 px-3">Method &amp; Endpoint</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {filteredUsage.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-[var(--text-secondary)]">No API requests logged yet.</td></tr>
                ) : (
                  filteredUsage.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-3 text-[var(--text-tertiary)]">{new Date(l.timestamp).toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)]">{l.keyName}</td>
                      <td className="py-2.5 px-3 font-mono text-[var(--text-secondary)]">{l.method || 'GET'} {l.endpoint}</td>
                      <td className="py-2.5 px-3"><span className={`px-2 py-0.5 rounded font-bold ${Number(l.status) >= 400 ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>{l.status}</span></td>
                      <td className="py-2.5 px-3 text-[var(--text-tertiary)]">{l.latencyMs}ms</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : subTab === 'webhooks' ? (
        <div className="space-y-5">
          <form onSubmit={(e) => handleSaveWebhook(e, false)} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="font-bold text-sm text-[var(--text-primary)]">Outbound Webhook Endpoint</div>
            {webhookSecretOnce && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 font-mono text-emerald-300 break-all">
                Signing Secret (shown once): {webhookSecretOnce}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[var(--text-secondary)] mb-1">Webhook Endpoint URL</label>
                <input type="url" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} placeholder="https://api.example.com/webhooks/srwebworks" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] w-full cursor-pointer">
                  <input type="checkbox" checked={webhookActive} onChange={(e) => setWebhookActive(e.target.checked)} className="accent-[var(--color-primary)]" />
                  <span>Enable Webhook</span>
                </label>
              </div>
            </div>
            <div>
              <div className="font-semibold text-[var(--text-secondary)] mb-2">Subscribed Events</div>
              <div className="flex flex-wrap gap-2">
                {WEBHOOK_EVENTS.map((ev) => {
                  const sel = webhookEvents.includes(ev);
                  return (
                    <button
                      key={ev}
                      type="button"
                      onClick={() => setWebhookEvents((p) => (sel ? p.filter((x) => x !== ev) : [...p, ev]))}
                      className={`px-3 py-1 rounded-lg border font-mono cursor-pointer ${sel ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/40 text-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}
                    >
                      {ev}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
              <button type="button" onClick={handleTestWebhook} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                <FlaskConical className="w-3.5 h-3.5" /> Test Webhook
              </button>
              <button type="button" onClick={(e) => handleSaveWebhook(e as any, true)} className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer">
                Rotate Secret
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
                Save Webhook
              </button>
            </div>
          </form>

          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
            <div className="font-bold text-sm text-[var(--text-primary)]">Webhook Delivery History</div>
            {deliveries.length === 0 ? (
              <p className="text-[var(--text-secondary)]">No webhook deliveries dispatched yet.</p>
            ) : (
              <div className="space-y-2">
                {deliveries.map((d) => (
                  <div key={d.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${d.status === 'Delivered' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>{d.status}</span>
                      <span className="font-mono text-[var(--text-primary)]">{d.event}</span>
                      <span className="text-[var(--text-tertiary)] ml-2">({d.latencyMs}ms • HTTP {d.httpStatus || 'ERR'})</span>
                    </div>
                    {d.status === 'Failed' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.post(`/settings/webhooks/retry/${d.id}`);
                          load();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="font-bold text-sm text-[var(--text-primary)]">Developer API Reference (v1)</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Base URL</div>
              <code className="text-[var(--color-primary)] block mt-1">http://localhost:5001/api/v1</code>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Authentication</div>
              <code className="text-[var(--text-primary)] block mt-1">Authorization: Bearer &lt;token&gt;</code>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Rate Limit &amp; Errors</div>
              <div className="text-[var(--text-primary)] mt-1">1,000 req / 15m • 401/403/409/429 JSON</div>
            </div>
          </div>
          <pre className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-mono text-[var(--text-primary)] overflow-x-auto">{`curl -X GET "http://localhost:5001/api/v1/modules/clients" \\
  -H "Authorization: Bearer nx_live_xxxxxxxx" \\
  -H "Content-Type: application/json"

// 200 OK
{ "success": true, "data": [ { "id": "...", "companyName": "..." } ] }`}</pre>
        </div>
      )}

      {/* Generate Key Modal */}
      {createOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setCreateOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Generate Scoped API Key</h2>
                <button type="button" onClick={() => setCreateOpen(false)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleGenerateKey} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Key Name *</label>
                    <input required value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="e.g. ERP Sync Worker" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Owner</label>
                    <input value={keyOwner} onChange={(e) => setKeyOwner(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Description</label>
                  <input value={keyDesc} onChange={(e) => setKeyDesc(e.target.value)} placeholder="Purpose & environment" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Expiration Date</label>
                  <DatePickerField value={keyExpiry} onChange={setKeyExpiry} placeholder="Optional expiry date" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">Least-Privilege API Scopes</label>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                    {API_SCOPES.map((sc) => {
                      const active = keyPerms.includes(sc);
                      return (
                        <button
                          key={sc}
                          type="button"
                          onClick={() => setKeyPerms((p) => (active ? p.filter((x) => x !== sc) : [...p, sc]))}
                          className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border cursor-pointer ${active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/40 text-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}
                        >
                          {sc}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">Generate Key</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
