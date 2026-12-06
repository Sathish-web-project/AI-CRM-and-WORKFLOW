import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  ShieldCheck,
  Monitor,
  History,
  FileWarning,
  Plus,
  Trash2,
  Search,
  KeyRound,
  Copy,
  Check,
  X,
} from 'lucide-react';
import api from '../../utils/api';
import PasswordInput from '../PasswordInput';

function calcStrength(pwd: string): { label: string; score: number } {
  if (!pwd) return { label: 'Enter password', score: 0 };
  let score = 0;
  if (pwd.length >= 8) score += 25;
  if (/[A-Z]/.test(pwd)) score += 25;
  if (/\d/.test(pwd)) score += 25;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 25;
  if (score <= 25) return { label: 'Weak', score };
  if (score <= 50) return { label: 'Fair', score };
  if (score <= 75) return { label: 'Good', score };
  return { label: 'Strong', score };
}

export default function SecuritySettingsTab() {
  const [subTab, setSubTab] = useState<'controls' | 'sessions' | 'login' | 'audit'>('controls');
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>({
    twoFactorEnabled: false,
    twoFactorMethod: 'Authenticator App (TOTP)',
    twoFactorSetupDate: null,
    recoveryCodesCount: 0,
    allowedIps: [],
    suspiciousLoginAlerts: true,
    loginNotifications: true,
    bruteForceProtection: true,
    lockoutMinutes: 15,
    sessionExpiryMinutes: 480,
    passwordPolicy: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumber: true,
      requireSpecialChar: true,
      passwordHistoryCount: 5,
      maxFailedAttempts: 5,
      expiryDays: 90,
    },
  });
  const [sessions, setSessions] = useState<any[]>([]);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [recoveryCodesOnce, setRecoveryCodesOnce] = useState<string[] | null>(null);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [newIp, setNewIp] = useState('');

  // Search / date filters for Login & Audit logs
  const [logSearch, setLogSearch] = useState('');
  const [logDate, setLogDate] = useState('');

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

  const filteredLoginHistory = useMemo(() => {
    return loginHistory.filter((h) => {
      if (logDate && !String(h.createdAt || '').startsWith(logDate)) return false;
      if (logSearch.trim() && !`${h.emailAttempt || ''} ${h.ipAddress || ''} ${h.userAgent || ''} ${h.reason || ''}`.toLowerCase().includes(logSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [loginHistory, logSearch, logDate]);

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((l) => {
      if (logDate && !String(l.createdAt || '').startsWith(logDate)) return false;
      if (logSearch.trim() && !`${l.module || ''} ${l.actionType || l.action || ''} ${l.details || ''} ${l.performedBy || l.actor || ''}`.toLowerCase().includes(logSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [auditLogs, logSearch, logDate]);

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
      setBanner({ type: 'success', text: res.data?.message || 'Password updated cleanly.' });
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
      setBanner({ type: 'success', text: 'Organization security policy saved.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to update security settings.' });
    }
  };

  const handleGenerateRecoveryCodes = async () => {
    setBanner(null);
    try {
      const res = await api.post('/settings/security/recovery-codes');
      setRecoveryCodesOnce(res.data?.data?.codes || []);
      setCopiedCodes(false);
      load();
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Unable to generate recovery codes.' });
    }
  };

  const handleRevokeSession = async (id: string) => {
    setBanner(null);
    try {
      const res = await api.delete(`/settings/sessions/${id}`);
      setSessions(res.data?.data?.sessions || []);
      setAuditLogs(res.data?.data?.auditLogs || auditLogs);
      setBanner({ type: 'success', text: id === 'all' ? 'Signed out from all active refresh sessions.' : 'Session terminated.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.response?.data?.message || 'Failed to terminate session.' });
    }
  };

  const inputCls = 'w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]';

  return (
    <div className="space-y-5 text-xs">
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'controls', label: 'Password, 2FA & Policies', icon: Lock },
            { id: 'sessions', label: `Active Sessions (${sessions.length})`, icon: Monitor },
            { id: 'login', label: `Login History (${loginHistory.length})`, icon: History },
            { id: 'audit', label: `Security Audit Logs (${auditLogs.length})`, icon: FileWarning },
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

        {banner && (
          <div className={`px-4 py-2.5 rounded-xl font-medium border ${banner.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
            {banner.text}
          </div>
        )}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-10 text-center text-[var(--text-secondary)]">
          Loading enterprise security policies...
        </div>
      ) : subTab === 'controls' ? (
        <div className="space-y-5">
          {/* Change Password */}
          <form onSubmit={handleChangePassword} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
            <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[var(--color-primary)]" /> Change Account Password
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Current Password *</label>
                <PasswordInput required placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">New Password *</label>
                <PasswordInput required placeholder="Min length & complexity" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-[var(--text-secondary)] mb-1">Confirm New Password *</label>
                <PasswordInput required placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputCls} />
              </div>
            </div>
            {newPassword && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-tertiary)]">Strength</span>
                  <span className="font-semibold text-[var(--color-primary)]">{strength.label}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] transition-all" style={{ width: `${strength.score}%` }} />
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <button type="submit" disabled={changingPwd} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-60">
                {changingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          {/* 2FA & Organization Password Policy */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" /> Two-Factor Authentication
                </div>
                <button
                  type="button"
                  onClick={() => saveSecurityPrefs({ ...settings, twoFactorEnabled: !settings.twoFactorEnabled })}
                  className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${settings.twoFactorEnabled ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--color-primary)]'}`}
                >
                  {settings.twoFactorEnabled ? '2FA Enabled (Disable)' : 'Enable 2FA'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <div className="text-[var(--text-tertiary)]">Verification Method</div>
                  <select
                    value={settings.twoFactorMethod}
                    onChange={(e) => saveSecurityPrefs({ ...settings, twoFactorMethod: e.target.value })}
                    className="mt-1 w-full bg-transparent text-[var(--text-primary)] font-semibold"
                  >
                    <option value="Authenticator App (TOTP)">Authenticator App (TOTP)</option>
                    <option value="Email OTP">Email OTP</option>
                  </select>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <div className="text-[var(--text-tertiary)]">Setup Date / Recovery</div>
                  <div className="font-semibold text-[var(--text-primary)] mt-1">
                    {settings.twoFactorSetupDate ? new Date(settings.twoFactorSetupDate).toLocaleDateString() : 'Not Enrolled'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[var(--text-secondary)]">Backup Recovery Codes ({settings.recoveryCodesCount || 0} stored hashed)</span>
                <button type="button" onClick={handleGenerateRecoveryCodes} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                  Generate New Codes
                </button>
              </div>

              {recoveryCodesOnce && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">Single-Use Recovery Codes (Save Now)</span>
                    <button type="button" onClick={() => setRecoveryCodesOnce(null)} className="text-[var(--text-secondary)] cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-emerald-200">
                    {recoveryCodesOnce.map((c) => (
                      <div key={c} className="px-2 py-1 rounded bg-[var(--bg-card)] border border-emerald-500/20 text-center">{c}</div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(recoveryCodesOnce.join('\n')); setCopiedCodes(true); }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                  >
                    {copiedCodes ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} {copiedCodes ? 'Copied' : 'Copy All'}
                  </button>
                </div>
              )}

              {/* IP Allowlist */}
              <div className="pt-3 border-t border-[var(--border-color)] space-y-2">
                <div className="font-semibold text-[var(--text-primary)]">Allowed IP Addresses (Whitelist)</div>
                <div className="flex gap-2">
                  <input value={newIp} onChange={(e) => setNewIp(e.target.value)} placeholder="e.g. 203.0.113.10" className={inputCls} />
                  <button
                    type="button"
                    onClick={() => {
                      const ip = newIp.trim();
                      if (!ip || (settings.allowedIps || []).includes(ip)) return;
                      setNewIp('');
                      saveSecurityPrefs({ ...settings, allowedIps: [...(settings.allowedIps || []), ip] });
                    }}
                    className="px-3 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] font-semibold cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(settings.allowedIps || []).map((ip: string) => (
                    <span key={ip} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono">
                      {ip}
                      <button type="button" onClick={() => saveSecurityPrefs({ ...settings, allowedIps: (settings.allowedIps || []).filter((x: string) => x !== ip) })} className="text-rose-400 cursor-pointer">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Password & Brute-force Policy */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3.5">
              <div className="font-bold text-sm text-[var(--text-primary)]">Organization Password &amp; Lockout Policy</div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Min Password Length</label>
                  <input type="number" min={6} max={32} value={settings.passwordPolicy?.minLength ?? 8} onChange={(e) => setSettings({ ...settings, passwordPolicy: { ...settings.passwordPolicy, minLength: Number(e.target.value) } })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Password Expiry (Days)</label>
                  <input type="number" min={0} max={365} value={settings.passwordPolicy?.expiryDays ?? 90} onChange={(e) => setSettings({ ...settings, passwordPolicy: { ...settings.passwordPolicy, expiryDays: Number(e.target.value) } })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Password History Count</label>
                  <input type="number" min={0} max={24} value={settings.passwordPolicy?.passwordHistoryCount ?? 5} onChange={(e) => setSettings({ ...settings, passwordPolicy: { ...settings.passwordPolicy, passwordHistoryCount: Number(e.target.value) } })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[var(--text-secondary)] mb-1">Max Failed Attempts</label>
                  <input type="number" min={3} max={15} value={settings.passwordPolicy?.maxFailedAttempts ?? 5} onChange={(e) => setSettings({ ...settings, passwordPolicy: { ...settings.passwordPolicy, maxFailedAttempts: Number(e.target.value) } })} className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {[
                  { key: 'requireUppercase', label: 'Require Uppercase (A–Z)' },
                  { key: 'requireLowercase', label: 'Require Lowercase (a–z)' },
                  { key: 'requireNumber', label: 'Require Number (0–9)' },
                  { key: 'requireSpecialChar', label: 'Require Special Character' },
                ].map((rule) => (
                  <label key={rule.key} className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.passwordPolicy?.[rule.key])}
                      onChange={(e) => setSettings({ ...settings, passwordPolicy: { ...settings.passwordPolicy, [rule.key]: e.target.checked } })}
                      className="accent-[var(--color-primary)]"
                    />
                    <span className="text-[var(--text-primary)]">{rule.label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                  <input type="checkbox" checked={Boolean(settings.suspiciousLoginAlerts)} onChange={(e) => setSettings({ ...settings, suspiciousLoginAlerts: e.target.checked })} className="accent-[var(--color-primary)]" />
                  <span>Suspicious Login Alerts</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                  <input type="checkbox" checked={Boolean(settings.bruteForceProtection)} onChange={(e) => setSettings({ ...settings, bruteForceProtection: e.target.checked })} className="accent-[var(--color-primary)]" />
                  <span>Brute-Force Lockout</span>
                </label>
              </div>

              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => saveSecurityPrefs(settings)} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
                  Save Security Policy
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : subTab === 'sessions' ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--text-primary)]">Active Sessions Management</div>
              <div className="text-[var(--text-tertiary)]">Refresh token sessions active for your current BMS account</div>
            </div>
            {sessions.length > 0 && (
              <button type="button" onClick={() => handleRevokeSession('all')} className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 font-semibold cursor-pointer">
                Sign Out From All Devices
              </button>
            )}
          </div>
          {sessions.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No other active refresh sessions found.</p>
          ) : (
            <div className="space-y-2.5">
              {sessions.map((s, idx) => (
                <div key={s.id} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">Session #{String(s.id).slice(0, 8).toUpperCase()} {idx === 0 ? '(Latest)' : ''}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">Created: {new Date(s.createdAt).toLocaleString()} • Expires: {new Date(s.expiresAt).toLocaleDateString()}</div>
                  </div>
                  <button type="button" onClick={() => handleRevokeSession(s.id)} className="px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold cursor-pointer">
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="Search email, IP, action, module..." className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
            </div>
            <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>

          {subTab === 'login' ? (
            <div className="space-y-2">
              {filteredLoginHistory.length === 0 ? (
                <p className="text-[var(--text-secondary)]">No matching login records found.</p>
              ) : (
                filteredLoginHistory.map((h: any) => (
                  <div key={h.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                    <div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${h.success ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                        {h.success ? 'Success' : `Failed: ${h.reason}`}
                      </span>
                      <strong className="text-[var(--text-primary)]">{h.emailAttempt}</strong>
                      <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{h.ipAddress || 'localhost'} • {h.userAgent?.slice(0, 60) || 'Browser'}</div>
                    </div>
                    <span className="text-[var(--text-tertiary)] shrink-0">{new Date(h.createdAt).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredAuditLogs.length === 0 ? (
                <p className="text-[var(--text-secondary)]">No audit events match your filter.</p>
              ) : (
                filteredAuditLogs.map((l: any) => (
                  <div key={l.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--color-primary)] mr-2">{l.module}</span>
                      <strong className="text-[var(--text-primary)]">{l.actionType || l.action}</strong>
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{l.details}</div>
                    </div>
                    <span className="text-[var(--text-tertiary)] shrink-0">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
