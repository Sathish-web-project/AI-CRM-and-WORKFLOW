import React, { useEffect, useState } from 'react';
import { Key, Plus, Copy, Trash2, Webhook, BookOpen, Activity, Check, X } from 'lucide-react';
import api from '../../utils/api';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';

const API_PERMISSIONS = [
  'leads:read',
  'leads:write',
  'clients:read',
  'clients:write',
  'projects:read',
  'invoices:read',
  'webhooks:write'
];

const WEBHOOK_EVENTS = [
  'lead.created',
  'lead.updated',
  'client.created',
  'project.completed',
  'invoice.paid'
];

export default function ApiKeysSettingsTab() {
  const [subTab, setSubTab] = useState<'keys' | 'usage' | 'webhooks' | 'docs'>('keys');
  const [keys, setKeys] = useState<any[]>([]);
  const [usageLogs, setUsageLogs] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalActiveKeys: 0, totalRequests: 0, revokedKeys: 0 });
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // One-time revealed secret
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Generate modal
  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyDesc, setKeyDesc] = useState('');
  const [keyExpiry, setKeyExpiry] = useState('');
  const [keyPerms, setKeyPerms] = useState<string[]>(['leads:read', 'clients:read']);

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
      setStats(d?.stats || { totalActiveKeys: 0, totalRequests: 0, revokedKeys: 0 });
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

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const res = await api.post('/settings/api-keys', {
        name: keyName,
        description: keyDesc,
        expiresAt: keyExpiry || null,
        permissions: keyPerms
      });
      const secret = res.data?.data?.plainTextSecret;
      setRevealedSecret(secret || null);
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
      const res = await api.put('/settings/webhooks', {
        url: webhookUrl,
        events: webhookEvents,
        active: webhookActive,
        rotateSecret
      });
      if (res.data?.data?.plainTextSigningSecret) {
        setWebhookSecretOnce(res.data.data.plainTextSigningSecret);
      }
      setBanner({ type: 'success', text: res.data?.message || 'Webhook configuration saved.' });
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to save webhook configuration.' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Stats + Subtabs */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'keys', label: 'Manage API Keys' },
              { id: 'usage', label: 'API Usage History' },
              { id: 'webhooks', label: 'Webhook Configuration' },
              { id: 'docs', label: 'API Documentation' }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all ${ subTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer shadow-lg shadow-black/15"
          >
            <Plus className="w-3.5 h-3.5" /> Generate API Key
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] p-3.5">
            <div className="text-[11px] text-[var(--text-tertiary)]">Active Keys</div>
            <div className="text-xl font-bold text-[var(--text-primary)] mt-1">{stats.totalActiveKeys}</div>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] p-3.5">
            <div className="text-[11px] text-[var(--text-tertiary)]">API Requests</div>
            <div className="text-xl font-bold text-[var(--color-primary)] mt-1">{stats.totalRequests}</div>
          </div>
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] p-3.5">
            <div className="text-[11px] text-[var(--text-tertiary)]">Revoked Keys</div>
            <div className="text-xl font-bold text-rose-400 mt-1">{stats.revokedKeys}</div>
          </div>
        </div>

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl text-xs font-medium border ${ banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300' }`}>
            {banner.text}
          </div>
        )}
      </div>

      {/* ONE-TIME SECRET BANNER */}
      {revealedSecret && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wide">New API Key Generated — Copy Secret Now</span>
            <button onClick={() => setRevealedSecret(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <p className="text-xs text-[var(--text-secondary)] m-0">For your security, this full secret key will not be displayed again once you dismiss this notice.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-emerald-500/30 text-xs font-mono text-emerald-300 break-all">
              {revealedSecret}
            </code>
            <button onClick={() => handleCopy(revealedSecret)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold border-none cursor-pointer">
              {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSecret ? 'Copied' : 'Copy Key'}
            </button>
          </div>
        </div>
      )}

      {/* KEYS LIST */}
      {subTab === 'keys' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Key className="w-4 h-4 text-[var(--color-primary)]" /> API Keys
          </div>
          {loading ? (
            <div className="text-xs text-[var(--text-tertiary)] py-6 text-center">Loading API keys...</div>
          ) : keys.length === 0 ? (
            <div className="text-xs text-[var(--text-tertiary)] py-8 text-center">No API keys generated yet. Click "Generate API Key" to create one.</div>
          ) : (
            <div className="space-y-3">
              {keys.map((k) => (
                <div key={k.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-main)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">{k.name}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${k.status === 'Active' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                        {k.status}
                      </span>
                    </div>
                    {k.description && <div className="text-xs text-[var(--text-tertiary)]">{k.description}</div>}
                    <div className="text-xs font-mono text-[var(--color-primary)]">{k.keyPreview}</div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(k.permissions || []).map((p: string) => (
                        <span key={p} className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)] font-mono">{p}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right text-[11px] text-[var(--text-tertiary)] mr-2">
                      <div>Expires: {k.expiresAt ? new Date(k.expiresAt).toLocaleDateString() : 'Never'}</div>
                      <div>Created: {new Date(k.createdAt).toLocaleDateString()}</div>
                    </div>
                    {k.status === 'Active' && (
                      <button onClick={() => handleRevoke(k)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" /> Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* API USAGE */}
      {subTab === 'usage' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Activity className="w-4 h-4 text-[var(--color-primary)]" /> API Usage History
          </div>
          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-main)] text-[var(--text-secondary)] border-b border-[var(--border-color)] uppercase text-[11px]">
                  <th className="py-2.5 px-4">Key Name</th>
                  <th className="py-2.5 px-4">Endpoint</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {usageLogs.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-[var(--text-tertiary)]">No API usage events recorded yet.</td></tr>
                ) : usageLogs.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-4 font-semibold text-[var(--text-primary)]">{u.keyName}</td>
                    <td className="py-2.5 px-4 font-mono text-[var(--color-primary)]">{u.endpoint}</td>
                    <td className="py-2.5 px-4"><span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{u.status}</span></td>
                    <td className="py-2.5 px-4 text-[var(--text-tertiary)]">{new Date(u.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* WEBHOOKS */}
      {subTab === 'webhooks' && (
        <form onSubmit={(e) => handleSaveWebhook(e, false)} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Webhook className="w-4 h-4 text-[var(--color-primary)]" /> Outbound Webhook Configuration
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input type="checkbox" checked={webhookActive} onChange={(e) => setWebhookActive(e.target.checked)} />
              Active
            </label>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Webhook Endpoint URL</label>
            <input type="url" placeholder="https://api.yourapp.com/webhooks/nexora" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-2">Subscribed Events</label>
            <div className="flex flex-wrap gap-2">
              {WEBHOOK_EVENTS.map((ev) => {
                const selected = webhookEvents.includes(ev);
                return (
                  <button
                    type="button"
                    key={ev}
                    onClick={() => setWebhookEvents((p) => (p.includes(ev) ? p.filter((x) => x !== ev) : [...p, ev]))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${ selected ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--color-primary)]' : 'bg-[var(--bg-main)] border-[var(--border-color)] text-[var(--text-tertiary)]' }`}
                  >
                    {ev}
                  </button>
                );
              })}
            </div>
          </div>
          {webhookSecretOnce && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-mono break-all">
              Signing Secret (copy once): {webhookSecretOnce}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={(e) => handleSaveWebhook(e as any, true)} className="px-4 py-2 rounded-xl border border-[var(--border-color)] bg-transparent text-[var(--text-secondary)] text-xs font-semibold cursor-pointer">
              Rotate Signing Secret
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer">
              Save Webhook
            </button>
          </div>
        </form>
      )}

      {/* API DOCUMENTATION */}
      {subTab === 'docs' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <BookOpen className="w-4 h-4 text-[var(--color-primary)]" /> API Documentation Quickstart
          </div>
          <p className="text-xs text-[var(--text-secondary)] m-0">
            Authenticate requests by passing your generated key in the <code className="text-[var(--color-primary)]">X-API-Key</code> or <code className="text-[var(--color-primary)]">Authorization: Bearer</code> header.
          </p>
          <pre className="p-4 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs font-mono text-[var(--text-secondary)] overflow-x-auto">{`curl -X GET "http://localhost:5001/api/v1/crm/leads" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json"`}</pre>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              { method: 'GET', path: '/api/v1/crm/leads', desc: 'List leads & project brief submissions' },
              { method: 'POST', path: '/api/v1/crm/public/leads', desc: 'Submit external website lead briefs' },
              { method: 'GET', path: '/api/v1/modules/clients', desc: 'Fetch registered BMS clients' },
              { method: 'GET', path: '/api/v1/work/projects', desc: 'List active & completed projects' }
            ].map((ep) => (
              <div key={ep.path} className="p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)]">
                <span className="font-mono font-bold text-emerald-400 mr-2">{ep.method}</span>
                <span className="font-mono text-[var(--color-primary)]">{ep.path}</span>
                <div className="text-[11px] text-[var(--text-tertiary)] mt-1">{ep.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GENERATE API KEY MODAL */}
      {createOpen && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setCreateOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                <h2 className="text-lg font-bold text-[var(--text-primary)]">Generate API Key</h2>
                <button onClick={() => setCreateOpen(false)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleGenerateKey} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Key Name *</label>
                    <input required placeholder="e.g. Website Intake Sync" value={keyName} onChange={(e) => setKeyName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Expiration Date (Optional)</label>
                    <DatePickerField value={keyExpiry} onChange={(val) => setKeyExpiry(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description</label>
                  <input placeholder="Where this API key will be used..." value={keyDesc} onChange={(e) => setKeyDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">API Permissions</label>
                  <div className="flex flex-wrap gap-2">
                    {API_PERMISSIONS.map((perm) => {
                      const active = keyPerms.includes(perm);
                      return (
                        <button
                          type="button"
                          key={perm}
                          onClick={() => setKeyPerms((p) => (p.includes(perm) ? p.filter((x) => x !== perm) : [...p, perm]))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${ active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/40 text-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]' }`}
                        >
                          {perm}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-color)]">
                  <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)] border-none cursor-pointer">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold border-none cursor-pointer">Generate Key</button>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
