import React, { useEffect, useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import {
    X,
    Shield,
    KeyRound,
    Clock,
    Lock,
    Unlock,
    Check,
    LogOut,
    Edit3,
    User,
    History,
    Send,
} from 'lucide-react';
import { BMS_MODULE_DEFS, FINANCIAL_PERMISSION_DEFS, resolveMediaUrl } from '../../utils/rbac';
import {
    CRMUserRecord,
    LoginActivityRecord,
    UserSessionRecord,
    getUserFullName,
    getUserInitials,
    parseUserAgent,
    resolveAccountStatus,
    statusBadgeClass,
} from './userTypes';

type DetailTab = 'overview' | 'permissions' | 'security' | 'activity' | 'history';

interface UserDetailDrawerProps {
    user: CRMUserRecord | null;
    roles: any[];
    loginHistory: LoginActivityRecord[];
    sessions: UserSessionRecord[];
    auditLogs: any[];
    initialTab?: DetailTab;
    onClose: () => void;
    onEdit: (u: CRMUserRecord) => void;
    onToggle2FA: (u: CRMUserRecord) => Promise<void>;
    onResetPassword: (u: CRMUserRecord) => void;
    onUnlock: (u: CRMUserRecord) => Promise<void>;
    onResendInvite: (u: CRMUserRecord) => Promise<void>;
    onRevokeSessions: (u: CRMUserRecord, sessionId?: string) => Promise<void>;
}

export default function UserDetailDrawer({
    user,
    roles,
    loginHistory,
    sessions,
    auditLogs,
    initialTab = 'overview',
    onClose,
    onEdit,
    onToggle2FA,
    onResetPassword,
    onUnlock,
    onResendInvite,
    onRevokeSessions,
}: UserDetailDrawerProps) {
    const [tab, setTab] = useState<DetailTab>(initialTab);

    useEffect(() => {
        if (user) setTab(initialTab);
    }, [user, initialTab]);

    const roleObj = useMemo(() => {
        if (!user) return null;
        return roles.find((r) => String(r.name || '').toLowerCase() === String(user.role || '').toLowerCase()) || null;
    }, [user, roles]);

    const userAuditLogs = useMemo(() => {
        if (!user) return [];
        const hayEmail = user.email.toLowerCase();
        const hayId = String(user.id).toLowerCase();
        return auditLogs.filter((l) => {
            const targetStr = `${l.target || ''} ${l.affectedEmployee || ''} ${l.details || ''}`.toLowerCase();
            return targetStr.includes(hayEmail) || targetStr.includes(hayId);
        });
    }, [user, auditLogs]);

    if (!user) return null;

    const status = resolveAccountStatus(user);
    const fullName = getUserFullName(user);
    const avatarSrc = user.avatar ? resolveMediaUrl(user.avatar) : null;
    const activeSessions = sessions.filter((s) => s.status === 'Active');

    const tabs: Array<{ id: DetailTab; label: string }> = [
        { id: 'overview', label: 'Profile Overview' },
        { id: 'permissions', label: 'Access & Permissions' },
        { id: 'security', label: 'Security & Sessions' },
        { id: 'activity', label: `Login Activity (${loginHistory.length})` },
        { id: 'history', label: 'Account History' },
    ];

    return (
        <ModalPortal>
            <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex justify-end bg-black/70 backdrop-blur-sm">
                <div className="w-full max-w-2xl h-full overflow-y-auto bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col">
                    {/* Header */}
                    <div className="sticky top-0 z-20 px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)] space-y-4">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 flex items-center justify-center overflow-hidden text-sm font-bold text-[var(--color-primary)] shrink-0">
                                    {avatarSrc && avatarSrc !== '#' ? (
                                        <img src={avatarSrc} alt={fullName} className="w-full h-full object-cover" />
                                    ) : (
                                        getUserInitials(fullName)
                                    )}
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">{fullName}</h2>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${statusBadgeClass(status)}`}>
                                            {status}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold">
                                            {user.role}
                                        </span>
                                    </div>
                                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                                        @{user.username || user.email.split('@')[0]} • {user.email}
                                    </div>
                                </div>
                            </div>
                            <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            {tabs.map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setTab(t.id)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${tab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="p-6 space-y-5 flex-1 text-xs">
                        {tab === 'overview' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap gap-2">
                                    <button type="button" onClick={() => { onClose(); onEdit(user); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
                                        <Edit3 className="w-3.5 h-3.5" /> Edit Account
                                    </button>
                                    <button type="button" onClick={() => onResetPassword(user)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer">
                                        <KeyRound className="w-3.5 h-3.5 text-amber-300" /> Reset Password
                                    </button>
                                    <button type="button" onClick={() => onResendInvite(user)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer">
                                        <Send className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Resend Invitation
                                    </button>
                                    {status === 'Locked' && (
                                        <button type="button" onClick={() => onUnlock(user)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold cursor-pointer">
                                            <Unlock className="w-3.5 h-3.5" /> Unlock Account
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                                        <div className="font-bold text-[var(--color-primary)] uppercase text-[11px] flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Identity</div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">User ID:</span><span className="font-mono text-[var(--text-primary)]">{String(user.id).slice(0, 12)}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Full Name:</span><span className="text-[var(--text-primary)] font-medium">{fullName}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Username:</span><span className="text-[var(--text-primary)]">@{user.username || user.email.split('@')[0]}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Email:</span><span className="text-[var(--text-primary)]">{user.email}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Phone:</span><span className="text-[var(--text-primary)]">{user.phone || '—'}</span></div>
                                    </div>
                                    <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                                        <div className="font-bold text-[var(--color-primary)] uppercase text-[11px] flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" /> Organization &amp; Link</div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Employee ID:</span><span className="font-mono text-[var(--text-primary)]">{user.employeeId || 'Unlinked'}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Department:</span><span className="text-[var(--text-primary)]">{user.department || 'General'}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Designation:</span><span className="text-[var(--text-primary)]">{user.designation || 'Staff'}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Reporting To:</span><span className="text-[var(--text-primary)]">{user.reportingManager || '—'}</span></div>
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Login Access:</span><span className={user.loginAccess !== false ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>{user.loginAccess !== false ? 'Allowed' : 'Disabled'}</span></div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === 'permissions' && (
                            <div className="space-y-4">
                                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between">
                                    <div>
                                        <div className="text-[11px] uppercase text-[var(--text-tertiary)]">Assigned RBAC Role</div>
                                        <div className="text-sm font-bold text-[var(--color-primary)] mt-0.5">{roleObj?.name || user.role}</div>
                                        <div className="text-[var(--text-secondary)] mt-0.5">{roleObj?.description || 'Role permissions governed by RBAC master matrix.'}</div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold">
                                        {roleObj?.roleType || 'System'}
                                    </span>
                                </div>

                                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
                                    <div className="font-bold text-[var(--text-primary)]">Accessible BMS Modules</div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {BMS_MODULE_DEFS.map((mod) => {
                                            const modPerms = roleObj?.permissions?.[mod.id] || {};
                                            const granted = mod.applicableActions.filter((a) => Boolean(modPerms[a]));
                                            if (granted.length === 0) return null;
                                            return (
                                                <div key={mod.id} className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                                                    <div className="font-semibold text-[var(--text-primary)]">{mod.id}</div>
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {granted.map((a) => (
                                                            <span key={a} className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] capitalize">
                                                                {a}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {roleObj?.financialPermissions && (
                                    <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                                        <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                            <Lock className="w-3.5 h-3.5 text-amber-300" /> Financial &amp; Salary Access
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {FINANCIAL_PERMISSION_DEFS.filter((d) => roleObj.financialPermissions?.[d.key]).map((d) => (
                                                <span key={d.key} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border ${d.restricted ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'}`}>
                                                    <Check className="w-3 h-3" /> {d.label}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {tab === 'security' && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] uppercase text-[var(--text-tertiary)]">2FA Protection</div>
                                        <div className={`font-bold mt-1 ${user.twoFactorEnabled ? 'text-emerald-400' : 'text-amber-300'}`}>
                                            {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Failed Attempts</div>
                                        <div className="font-bold text-[var(--text-primary)] mt-1">{user.failedLoginAttempts || 0}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Lock Status</div>
                                        <div className={`font-bold mt-1 ${status === 'Locked' ? 'text-rose-300' : 'text-emerald-400'}`}>
                                            {status === 'Locked' ? 'Locked' : 'Unlocked'}
                                        </div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Active Sessions</div>
                                        <div className="font-bold text-[var(--color-primary)] mt-1">{activeSessions.length}</div>
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <div className="font-semibold text-[var(--text-primary)]">Password Changed: {user.passwordChangedAt ? new Date(user.passwordChangedAt).toLocaleString() : 'Initial'}</div>
                                        <div className="text-[var(--text-secondary)]">Force password rotation on next login: {user.forcePasswordChange ? 'Yes' : 'No'}</div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => onToggle2FA(user)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer">
                                            {user.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                                        </button>
                                        {status === 'Locked' && (
                                            <button type="button" onClick={() => onUnlock(user)} className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold cursor-pointer">
                                                Unlock Now
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Active Sessions List */}
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="font-bold text-[var(--text-primary)]">Session Management</div>
                                        {activeSessions.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => onRevokeSessions(user)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300 font-semibold cursor-pointer"
                                            >
                                                <LogOut className="w-3.5 h-3.5" /> Revoke All Sessions
                                            </button>
                                        )}
                                    </div>
                                    {sessions.length === 0 ? (
                                        <p className="text-[var(--text-secondary)]">No recorded refresh token sessions for this account.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {sessions.map((s) => (
                                                <div key={s.id} className="p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                                                    <div>
                                                        <div className="font-mono text-[11px] text-[var(--text-primary)]">Session #{String(s.id).slice(0, 8).toUpperCase()}</div>
                                                        <div className="text-[10px] text-[var(--text-tertiary)]">
                                                            Created: {new Date(s.createdAt).toLocaleString()} • Expires: {new Date(s.expiresAt).toLocaleDateString()}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${s.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)]'}`}>
                                                            {s.status}
                                                        </span>
                                                        {s.status === 'Active' && (
                                                            <button type="button" onClick={() => onRevokeSessions(user, s.id)} className="px-2 py-1 rounded bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-[10px] font-semibold cursor-pointer">
                                                                Revoke
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {tab === 'activity' && (
                            <div className="space-y-2.5">
                                {loginHistory.length === 0 ? (
                                    <div className="p-8 text-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                                        No login history recorded for this account yet.
                                    </div>
                                ) : (
                                    loginHistory.map((h) => {
                                        const parsed = parseUserAgent(h.userAgent);
                                        return (
                                            <div key={h.id} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${h.success ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                                                            {h.success ? 'Success' : `Failed: ${h.reason || 'Rejected'}`}
                                                        </span>
                                                        <span className="font-semibold text-[var(--text-primary)]">{parsed.browser} • {parsed.device}</span>
                                                    </div>
                                                    <div className="text-[11px] text-[var(--text-tertiary)] mt-1">
                                                        IP Address: {h.ipAddress || 'localhost'}
                                                    </div>
                                                </div>
                                                <div className="text-[11px] text-[var(--text-tertiary)] whitespace-nowrap flex items-center gap-1">
                                                    <Clock className="w-3 h-3" /> {new Date(h.createdAt).toLocaleString()}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}

                        {tab === 'history' && (
                            <div className="space-y-4">
                                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                                    <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5"><History className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Lifecycle Metadata</div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Account Created:</span><span className="text-[var(--text-primary)]">{user.createdAt ? new Date(user.createdAt).toLocaleString() : '—'}</span></div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Last Updated:</span><span className="text-[var(--text-primary)]">{user.updatedAt ? new Date(user.updatedAt).toLocaleString() : '—'}</span></div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Invitation Sent:</span><span className="text-[var(--text-primary)]">{user.invitationSentAt ? new Date(user.invitationSentAt).toLocaleString() : (user.invitationSent ? 'Queued' : 'Not Sent')}</span></div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Created By:</span><span className="text-[var(--text-primary)]">{user.createdBy || 'System'}</span></div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Last Modified By:</span><span className="text-[var(--text-primary)]">{user.modifiedBy || 'System'}</span></div>
                                </div>

                                <div className="space-y-2">
                                    <div className="font-bold text-[var(--text-primary)]">Administrative Audit Events ({userAuditLogs.length})</div>
                                    {userAuditLogs.length === 0 ? (
                                        <p className="text-[var(--text-tertiary)]">No administrative audit entries matching this user yet.</p>
                                    ) : (
                                        userAuditLogs.slice(0, 20).map((l) => (
                                            <div key={l.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                                                <div>
                                                    <div className="font-semibold text-[var(--text-primary)]">{l.actionType || l.action}</div>
                                                    <div className="text-[var(--text-secondary)]">{l.details}</div>
                                                </div>
                                                <div className="text-right text-[10px] text-[var(--text-tertiary)] shrink-0">
                                                    <div>{l.performedBy || l.actor}</div>
                                                    <div>{new Date(l.createdAt).toLocaleString()}</div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
