import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, Monitor, History, FileWarning, Plus, Trash2 } from 'lucide-react';
import api from '../../utils/api';

function calcStrength(pwd: string): { label: string; score: number; color: string } {
  if (!pwd) return { label: 'Enter password', score: 0, color: '#64748B' };
  let score = 0;
  if (pwd.length >= 8) score += 25;
  if (/[A-Z]/.test(pwd)) score += 25;
  if (/\d/.test(pwd)) score += 25;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 25;
  if (score <= 25) return { label: 'Weak', score, color: '#EF4444' };
  if (score <= 50) return { label: 'Fair', score, color: '#F59E0B' };
  if (score <= 75) return { label: 'Good', score, color: '#38BDF8' };
  return { label: 'Strong', score, color: '#10B981' };
}

export default function SecuritySettingsTab() {
  const [subTab, setSubTab] = useState<'controls' | 'sessions' | 'login' | 'audit'>('controls');
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>({
    twoFactorEnabled: false,
    twoFactorMethod: 'Authenticator App (TOTP)',
    allowedIps: [],
    passwordPolicy: { minLength: 8, requireUppercase: true, requireNumber: true, requireSpecialChar: true, expiryDays: 90 }
  });
  const [sessions, setSessions] = useState<any[]>([]);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [newIp, setNewIp] = useState('');

  // Change password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings/security');
      const d = res.data?.data;
      if (d?.settings) setSettings(d.settings);
      setSessions(d?.sessions || []);
      setLoginHistory(d?.loginHistory || []);
      setAuditLogs(d?.auditLogs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const strength = calcStrength(newPassword);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    if (newPassword !== confirmPassword) {
      setBanner({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    const minLen = Number(settings.passwordPolicy?.minLength || 8);
    if (newPassword.length < minLen) {
      setBanner({ type: 'error', text: `Password must be at least ${minLen} characters long.` });
      return;
    }
    setChangingPwd(true);
    try {
      const res = await api.post('/auth/change-password', { currentPassword, newPassword, confirmPassword });
      setBanner({ type: 'success', text: res.data?.message || 'Password updated securely.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to change password.' });
    } finally {
      setChangingPwd(false);
    }
  };

  const saveSecurityPrefs = async (nextSettings: any) => {
    setBanner(null);
    try {
      const res = await api.put('/settings/security', nextSettings);
      setSettings(res.data?.data?.settings || nextSettings);
      setAuditLogs(res.data?.data?.auditLogs || auditLogs);
      setBanner({ type: 'success', text: 'Security configuration updated.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to update security settings.' });
    }
  };

  const handleAddIp = () => {
    const ip = newIp.trim();
    if (!ip) return;
    if ((settings.allowedIps || []).includes(ip)) return;
    const next = { ...settings, allowedIps: [...(settings.allowedIps || []), ip] };
    setNewIp('');
    saveSecurityPrefs(next);
  };

  const handleRevokeSession = async (id: string) => {
    setBanner(null);
    try {
      const res = await api.delete(`/settings/sessions/${id}`);
      setSessions(res.data?.data?.sessions || []);
      setAuditLogs(res.data?.data?.auditLogs || auditLogs);
      setBanner({ type: 'success', text: id === 'all' ? 'All active refresh sessions terminated.' : 'Session terminated.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to terminate session.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'controls', label: 'Password, 2FA & Policies' },
            { id: 'sessions', label: `Active Sessions (${sessions.length})` },
            { id: 'login', label: `Login History (${loginHistory.length})` },
            { id: 'audit', label: `Security Audit Logs (${auditLogs.length})` }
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

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl text-xs font-medium border ${ banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300' }`}>
            {banner.text}
          </div>
        )}
      </div>

      {subTab === 'controls' && (
        <div className="space-y-5">
          {/* Change Password */}
          <form onSubmit={handleChangePassword} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Lock className="w-4 h-4 text-[var(--color-primary)]" /> Change Password
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Current Password *</label>
                <input placeholder="Enter current password" required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">New Password *</label>
                <input placeholder="Enter new password" required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">Confirm New Password *</label>
                <input placeholder="Enter confirm new password" required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]" />
              </div>
            </div>
            {newPassword && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-tertiary)]">Password Strength</span>
                  <span style={{ color: strength.color, fontWeight: 600 }}>{strength.label}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${strength.score}%`, backgroundColor: strength.color }} />
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <button type="submit" disabled={changingPwd} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer disabled:opacity-60">
                {changingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          {/* 2FA & Password Policy */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" /> Two-Factor Authentication
                </div>
                <button
                  onClick={() => saveSecurityPrefs({ ...settings, twoFactorEnabled: !settings.twoFactorEnabled })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${ settings.twoFactorEnabled ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--color-primary)]' }`}
                >
                  {settings.twoFactorEnabled ? '2FA Enabled (Disable)' : 'Enable 2FA'}
                </button>
              </div>
              <p className="text-xs text-[var(--text-tertiary)] m-0">
                Protect BMS accounts with an extra verification step during login.
              </p>
              <div>
                <label className="block text-xs text-[var(--text-secondary)] mb-1">2FA Verification Method</label>
                <select
                  value={settings.twoFactorMethod || 'Authenticator App (TOTP)'}
                  onChange={(e) => saveSecurityPrefs({ ...settings, twoFactorMethod: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                  <option value="Authenticator App (TOTP)">Authenticator App (TOTP)</option>
                  <option value="Email OTP Verification">Email OTP Verification</option>
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
              <div className="text-sm font-semibold text-[var(--text-primary)]">Password Policy</div>
              {[
                { key: 'requireUppercase', label: 'Require uppercase letter (A-Z)' },
                { key: 'requireNumber', label: 'Require numeric digit (0-9)' },
                { key: 'requireSpecialChar', label: 'Require special character (!@#$)' }
              ].map((p) => (
                <label key={p.key} className="flex items-center justify-between text-xs text-[var(--text-secondary)] cursor-pointer">
                  <span>{p.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.passwordPolicy?.[p.key])}
                    onChange={(e) =>
                      saveSecurityPrefs({
                        ...settings,
                        passwordPolicy: { ...settings.passwordPolicy, [p.key]: e.target.checked }
                      })
                    }
                  />
                </label>
              ))}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] text-[var(--text-tertiary)] mb-1">Minimum Length</label>
                  <input placeholder="Enter minimum length"
                    type="number"
                    min={6}
                    max={32}
                    value={settings.passwordPolicy?.minLength || 8}
                    onChange={(e) =>
                      saveSecurityPrefs({
                        ...settings,
                        passwordPolicy: { ...settings.passwordPolicy, minLength: Number(e.target.value) }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-tertiary)] mb-1">Expiry (Days)</label>
                  <input placeholder="Enter expiry"
                    type="number"
                    min={30}
                    max={365}
                    value={settings.passwordPolicy?.expiryDays || 90}
                    onChange={(e) =>
                      saveSecurityPrefs({
                        ...settings,
                        passwordPolicy: { ...settings.passwordPolicy, expiryDays: Number(e.target.value) }
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* IP Restrictions */}
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
            <div className="text-sm font-semibold text-[var(--text-primary)]">IP Restrictions (Allowlist)</div>
            <div className="flex gap-2">
              <input
                value={newIp}
                onChange={(e) => setNewIp(e.target.value)}
                placeholder="Enter 168.1.0/24 or 103.21.58.12"
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
              />
              <button onClick={handleAddIp} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold border-none cursor-pointer">
                <Plus className="w-3.5 h-3.5" /> Add IP
              </button>
            </div>
            {(settings.allowedIps || []).length === 0 ? (
              <div className="text-xs text-[var(--text-tertiary)]">No IP restrictions active (all verified logins allowed).</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {settings.allowedIps.map((ip: string) => (
                  <span key={ip} className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] text-xs font-mono text-[var(--text-primary)]">
                    {ip}
                    <button
                      onClick={() => saveSecurityPrefs({ ...settings, allowedIps: settings.allowedIps.filter((x: string) => x !== ip) })}
                      className="text-rose-400 bg-transparent border-none cursor-pointer p-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE SESSIONS */}
      {subTab === 'sessions' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <Monitor className="w-4 h-4 text-[var(--color-primary)]" /> Active Sessions
            </div>
            {sessions.length > 0 && (
              <button onClick={() => handleRevokeSession('all')} className="px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer">
                Terminate All Sessions
              </button>
            )}
          </div>
          {loading ? (
            <div className="text-xs text-[var(--text-tertiary)]">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="text-xs text-[var(--text-tertiary)] py-6 text-center">No active refresh sessions recorded.</div>
          ) : (
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">Session #{String(s.id).slice(0, 8)}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                      Created: {new Date(s.createdAt).toLocaleString()} • Expires: {new Date(s.expiresAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button onClick={() => handleRevokeSession(s.id)} className="px-3 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/30 text-xs cursor-pointer">
                    Terminate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LOGIN HISTORY */}
      {subTab === 'login' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <History className="w-4 h-4 text-[var(--color-primary)]" /> Login History
          </div>
          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-main)] text-[var(--text-secondary)] border-b border-[var(--border-color)] uppercase text-[11px]">
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">IP Address</th>
                  <th className="py-2.5 px-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {loginHistory.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-[var(--text-tertiary)]">No login records found.</td></tr>
                ) : loginHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 px-4 text-[var(--text-primary)]">{h.emailAttempt || '-'}</td>
                    <td className="py-2.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${h.success ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                        {h.success ? 'Success' : h.reason || 'Failed'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[var(--text-secondary)]">{h.ipAddress || 'localhost'}</td>
                    <td className="py-2.5 px-4 text-[var(--text-tertiary)]">{new Date(h.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECURITY AUDIT LOGS */}
      {subTab === 'audit' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <FileWarning className="w-4 h-4 text-[var(--color-primary)]" /> Security Audit Logs
          </div>
          <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-main)] text-[var(--text-secondary)] border-b border-[var(--border-color)] uppercase text-[11px]">
                  <th className="py-2.5 px-4">Module</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {auditLogs.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-[var(--text-tertiary)]">No audit events logged yet.</td></tr>
                ) : auditLogs.map((log, idx) => (
                  <tr key={log.id || idx}>
                    <td className="py-2.5 px-4 font-semibold text-[var(--color-primary)]">{log.module}</td>
                    <td className="py-2.5 px-4 uppercase text-[11px] text-[var(--text-secondary)]">{log.action}</td>
                    <td className="py-2.5 px-4 text-[var(--text-primary)]">{log.details || log.target}</td>
                    <td className="py-2.5 px-4 text-[var(--text-tertiary)]">{log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
