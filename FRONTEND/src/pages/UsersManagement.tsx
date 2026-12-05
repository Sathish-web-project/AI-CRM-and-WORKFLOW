import React, { useState, useEffect, useMemo } from 'react';
import { backdropCloseProps } from '../components/ModalPortal';
import {
    UserCog,
    Plus,
    Search,
    Mail,
    KeyRound,
    ShieldCheck,
    ShieldAlert,
    UserCheck,
    UserX,
    Clock,
    X,
    Trash2,
    Send,
    Info
} from 'lucide-react';
import api from '../utils/api';

type UserTab = 'all' | 'active' | 'inactive' | 'pending' | 'suspended';

interface CRMUserRecord {
    id: string;
    email: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    role: string;
    isActive: boolean;
    employeeId?: string;
    department?: string;
    designation?: string;
    twoFactorEnabled?: boolean;
    status?: 'Active' | 'Inactive' | 'Pending' | 'Suspended';
    invitationSent?: boolean;
    lastLogin?: string;
    createdAt?: string;
}

const DEPARTMENTS = ['Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations'];

export default function UsersManagement() {
    const [users, setUsers] = useState<CRMUserRecord[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [roles, setRoles] = useState<any[]>([]);
    const [designations, setDesignations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [activeTab, setActiveTab] = useState<UserTab>('all');
    const [searchQuery, setSearchQuery] = useState('');

    // Add User Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [formEmployeeId, setFormEmployeeId] = useState('');
    const [formUsername, setFormUsername] = useState('');
    const [formEmail, setFormEmail] = useState('');
    const [formPassword, setFormPassword] = useState('Nexora@123');
    const [formRole, setFormRole] = useState('');
    const [formDept, setFormDept] = useState('');
    const [formDesig, setFormDesig] = useState('');
    const [formStatus, setFormStatus] = useState<'Active' | 'Inactive' | 'Suspended' | ''>('');
    const [formSendInvite, setFormSendInvite] = useState(true);

    // Modals: Reset Password + Login History
    const [resetTarget, setResetTarget] = useState<CRMUserRecord | null>(null);
    const [resetNewPass, setResetNewPass] = useState('Nexora@2026');
    const [historyTarget, setHistoryTarget] = useState<CRMUserRecord | null>(null);
    const [loginHistory, setLoginHistory] = useState<any[]>([]);

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4000);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [uRes, eRes, rRes, dRes] = await Promise.allSettled([
                api.get('/admin/users'),
                api.get('/admin/employees'),
                api.get('/admin/roles'),
                api.get('/admin/designations')
            ]);
            if (uRes.status === 'fulfilled' && uRes.value.data?.success) setUsers(uRes.value.data.data || []);
            if (eRes.status === 'fulfilled' && eRes.value.data?.success) setEmployees(eRes.value.data.data || []);
            if (rRes.status === 'fulfilled' && rRes.value.data?.success) setRoles(rRes.value.data.data || []);
            if (dRes.status === 'fulfilled' && dRes.value.data?.success) setDesignations(dRes.value.data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const resolveAccountStatus = (u: CRMUserRecord): 'Active' | 'Inactive' | 'Pending' | 'Suspended' => {
        if (u.status) return u.status;
        return u.isActive ? 'Active' : 'Inactive';
    };

    const tabCounts = useMemo(() => {
        return {
            all: users.length,
            active: users.filter((u) => resolveAccountStatus(u) === 'Active').length,
            inactive: users.filter((u) => resolveAccountStatus(u) === 'Inactive').length,
            pending: users.filter((u) => resolveAccountStatus(u) === 'Pending' || u.invitationSent).length,
            suspended: users.filter((u) => resolveAccountStatus(u) === 'Suspended').length
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            const st = resolveAccountStatus(u);
            if (activeTab === 'active' && st !== 'Active') return false;
            if (activeTab === 'inactive' && st !== 'Inactive') return false;
            if (activeTab === 'pending' && st !== 'Pending' && !u.invitationSent) return false;
            if (activeTab === 'suspended' && st !== 'Suspended') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${u.email} ${u.username || ''} ${u.firstName || ''} ${u.lastName || ''} ${u.role}`.toLowerCase().includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [users, activeTab, searchQuery]);

    const handleSelectEmployee = (empId: string) => {
        setFormEmployeeId(empId);
        const emp = employees.find((e) => String(e.id) === empId);
        if (emp) {
            setFormUsername(emp.fullName.toLowerCase().replace(/\s+/g, '.'));
            if (emp.email) setFormEmail(emp.email);
            if (emp.department) setFormDept(emp.department);
            if (emp.designation) setFormDesig(emp.designation);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formEmail.trim()) return;
        setSaving(true);
        try {
            const linkedEmp = employees.find((emp) => String(emp.id) === formEmployeeId);
            await api.post('/admin/users', {
                employeeId: formEmployeeId || undefined,
                fullName: linkedEmp?.fullName || formUsername,
                username: formUsername || formEmail.split('@')[0],
                email: formEmail.trim(),
                password: formPassword,
                role: formRole || 'EMPLOYEE',
                department: formDept || 'Development',
                designation: formDesig || 'Developer',
                status: formStatus || 'Active',
                sendInvitation: formSendInvite
            });
            setIsFormOpen(false);
            await loadAll();
            showToast(`BMS login account created for ${formEmail}${formSendInvite ? ' and invitation queued' : ''}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to create user.');
        } finally {
            setSaving(false);
        }
    };

    const handleOpenHistory = async (u: CRMUserRecord) => {
        setHistoryTarget(u);
        try {
            const res = await api.get(`/admin/users/${u.id}/login-history`);
            setLoginHistory(res.data?.data || []);
        } catch {
            setLoginHistory([]);
        }
    };

    const tabs: Array<{ id: UserTab; label: string; count: number }> = [
        { id: 'all', label: 'All Users', count: tabCounts.all },
        { id: 'active', label: 'Active Users', count: tabCounts.active },
        { id: 'inactive', label: 'Inactive Users', count: tabCounts.inactive },
        { id: 'pending', label: 'Pending Invitations', count: tabCounts.pending },
        { id: 'suspended', label: 'Suspended Users', count: tabCounts.suspended }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg">
                        <UserCog className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Users & Login Accounts</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Manage BMS credentials, invitations, RBAC role assignments, 2FA, password resets & login activity
                        </p>
                    </div>
                </div>
                <button onClick={() => setIsFormOpen(true)} className="self-start lg:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add / Invite User
                </button>
            </div>

            <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-4 flex items-start gap-3 text-xs text-[var(--text-primary)]">
                <Info className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
                    <div><strong className="text-[var(--text-primary)]">Team Management:</strong> Employee records</div>
                    <div><strong className="text-[var(--text-primary)]">Designation:</strong> Organizational job positions</div>
                    <div><strong className="text-[var(--text-primary)]">Roles & Permission:</strong> Access rights</div>
                    <div><strong className="text-[var(--text-primary)]">Users:</strong> BMS login accounts & sessions</div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border ${ activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                    >
                        <span>{t.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px]">{t.count}</span>
                    </button>
                ))}
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search by email, username, name or role..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">Loading BMS users...</div>
            ) : (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                                    <th className="py-3.5 px-4">User / Email</th>
                                    <th className="py-3.5 px-4">Role</th>
                                    <th className="py-3.5 px-4">Dept & Designation</th>
                                    <th className="py-3.5 px-4">2FA Security</th>
                                    <th className="py-3.5 px-4">Account Status</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)] text-xs">
                                {filteredUsers.map((u) => {
                                    const status = resolveAccountStatus(u);
                                    return (
                                        <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/40">
                                            <td className="py-3.5 px-4">
                                                <div className="font-semibold text-[var(--text-primary)]">
                                                    {u.firstName || ''} {u.lastName || ''} {u.username ? `(@${u.username})` : ''}
                                                </div>
                                                <div className="text-[var(--text-secondary)] flex items-center gap-1 mt-0.5"><Mail className="w-3 h-3" /> {u.email}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <select
                                                    value={u.role}
                                                    onChange={async (e) => {
                                                        await api.put(`/admin/users/${u.id}`, { role: e.target.value });
                                                        showToast(`Updated role for ${u.email}`);
                                                        loadAll();
                                                    }}
                                                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold"
                                                >
                                                    <option value="ADMIN">ADMIN</option>
                                                    {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                                                </select>
                                            </td>
                                            <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                                                <div>{u.department || 'General'}</div>
                                                <div className="text-[var(--text-secondary)]">{u.designation || 'Staff'}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <button
                                                    onClick={async () => {
                                                        await api.put(`/admin/users/${u.id}`, { twoFactorEnabled: !u.twoFactorEnabled });
                                                        showToast(`${!u.twoFactorEnabled ? 'Enabled' : 'Disabled'} 2FA for ${u.email}`);
                                                        loadAll();
                                                    }}
                                                    className={`px-2 py-1 rounded-lg border font-semibold ${u.twoFactorEnabled ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}
                                                >
                                                    {u.twoFactorEnabled ? '2FA Enabled' : '2FA Off'}
                                                </button>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <select
                                                    value={status}
                                                    onChange={async (e) => {
                                                        await api.put(`/admin/users/${u.id}`, { status: e.target.value });
                                                        showToast(`Status changed to ${e.target.value}`);
                                                        loadAll();
                                                    }}
                                                    className={`px-2 py-1 rounded-lg border font-semibold bg-[var(--bg-elevated)] ${ status === 'Active' ? 'border-emerald-500/30 text-emerald-400' : status === 'Suspended' ? 'border-rose-500/30 text-rose-400' : 'border-amber-500/30 text-amber-300' }`}
                                                >
                                                    <option value="Active">Active</option>
                                                    <option value="Inactive">Inactive</option>
                                                    <option value="Pending">Pending</option>
                                                    <option value="Suspended">Suspended</option>
                                                </select>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button onClick={() => setResetTarget(u)} className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/10" title="Reset Password"><KeyRound className="w-4 h-4" /></button>
                                                    <button
                                                        onClick={async () => {
                                                            await api.post(`/admin/users/${u.id}/invite`, {});
                                                            showToast(`Invitation email sent to ${u.email}`);
                                                        }}
                                                        className="p-1.5 rounded-lg text-sky-400 hover:bg-sky-500/10"
                                                        title="Send Invitation"
                                                    >
                                                        <Send className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={() => handleOpenHistory(u)} className="p-1.5 rounded-lg text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]" title="Login Activity"><Clock className="w-4 h-4" /></button>
                                                    <button
                                                        onClick={async () => {
                                                            try {
                                                                await api.delete(`/admin/users/${u.id}`);
                                                                loadAll();
                                                            } catch (err: any) {
                                                                showToast(err?.response?.data?.message || 'Cannot delete user.');
                                                            }
                                                        }}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ADD USER MODAL */}
            {isFormOpen && (
                <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">Create / Invite BMS User</h2>
                            <button onClick={() => setIsFormOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Link Existing Employee (Optional)</label>
                                <select value={formEmployeeId} onChange={(e) => handleSelectEmployee(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                    <option value="">Select linked employee</option>
                                    {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName} ({emp.employeeCode})</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Username</label>
                                    <input value={formUsername} onChange={(e) => setFormUsername(e.target.value)} placeholder="Enter username" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Login Email *</label>
                                    <input required type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="Enter login email" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Initial Password *</label>
                                    <input placeholder="Enter initial password" required value={formPassword} onChange={(e) => setFormPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Assign Role</label>
                                    <select value={formRole} onChange={(e) => setFormRole(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select role</option>
                                        {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                                    <select value={formDept} onChange={(e) => setFormDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select department</option>
                                        {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Designation</label>
                                    <select value={formDesig} onChange={(e) => setFormDesig(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select designation</option>
                                        {designations.map((d) => <option key={d.id || d.name} value={d.name}>{d.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Account Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select account status</option>
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                        <option value="Suspended">Suspended</option>
                                    </select>
                                </div>
                            </div>
                            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                                <input type="checkbox" checked={formSendInvite} onChange={(e) => setFormSendInvite(e.target.checked)} />
                                Send email invitation link upon creation
                            </label>
                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                                    {saving ? 'Creating...' : 'Create BMS User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* RESET PASSWORD MODAL */}
            {resetTarget && (
                <div {...backdropCloseProps(() => setResetTarget(null))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <h3 className="text-base font-bold text-[var(--text-primary)]">Reset Password: {resetTarget.email}</h3>
                        <input placeholder="Enter new password" value={resetNewPass} onChange={(e) => setResetNewPass(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setResetTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">Cancel</button>
                            <button
                                onClick={async () => {
                                    await api.post(`/admin/users/${resetTarget.id}/reset-password`, { newPassword: resetNewPass });
                                    showToast(`Password reset for ${resetTarget.email}`);
                                    setResetTarget(null);
                                }}
                                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold"
                            >
                                Update Password
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* LOGIN ACTIVITY MODAL */}
            {historyTarget && (
                <div {...backdropCloseProps(() => setHistoryTarget(null))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Login Activity: {historyTarget.email}</h3>
                            <button onClick={() => setHistoryTarget(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                            {loginHistory.length === 0 ? (
                                <p className="text-[var(--text-secondary)]">No login records found for this user yet.</p>
                            ) : (
                                loginHistory.map((h, i) => (
                                    <div key={i} className="flex justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div>
                                            <span className={h.success ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                                                {h.success ? 'Successful Login' : `Failed: ${h.reason}`}
                                            </span>
                                            <div className="text-[var(--text-secondary)] mt-0.5">{h.ipAddress || 'localhost'}</div>
                                        </div>
                                        <span className="text-[var(--text-tertiary)]">{new Date(h.createdAt).toLocaleString()}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
