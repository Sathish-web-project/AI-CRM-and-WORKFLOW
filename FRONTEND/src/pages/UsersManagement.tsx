import React, { useEffect, useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import PasswordInput from '../components/PasswordInput';
import {
    UserCog,
    Plus,
    Search,
    Download,
    RefreshCw,
    Users,
    UserCheck,
    UserX,
    Clock,
    ShieldAlert,
    ShieldCheck,
    ShieldOff,
    MoreVertical,
    Eye,
    Edit3,
    KeyRound,
    Send,
    Lock,
    Unlock,
    LogOut,
    Trash2,
    RotateCcw,
    X,
    Info,
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    CheckSquare,
} from 'lucide-react';
import api from '../utils/api';
import {
    RolePermissionMatrix,
    exportToExcelCSV,
    hasModulePermission,
    isSuperAdminRole,
    resolveMediaUrl,
} from '../utils/rbac';
import {
    CRMUserRecord,
    LoginActivityRecord,
    UserSessionRecord,
    UserTab,
    getUserFullName,
    getUserInitials,
    resolveAccountStatus,
    statusBadgeClass,
} from '../components/users/userTypes';
import UserFormModal from '../components/users/UserFormModal';
import UserDetailDrawer from '../components/users/UserDetailDrawer';
import LoginActivityTab from '../components/users/LoginActivityTab';

interface UsersManagementProps {
    rbacPermissions?: RolePermissionMatrix | null;
    userRole?: string;
}

const DEFAULT_DEPARTMENTS = ['Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations'];
const PAGE_SIZE = 12;

export default function UsersManagement({ rbacPermissions, userRole }: UsersManagementProps) {
    const [users, setUsers] = useState<CRMUserRecord[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [roles, setRoles] = useState<any[]>([]);
    const [designations, setDesignations] = useState<any[]>([]);
    const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
    const [loginActivities, setLoginActivities] = useState<LoginActivityRecord[]>([]);
    const [auditLogs, setAuditLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Navigation & Filtering
    const [activeTab, setActiveTab] = useState<UserTab>('all');
    const [searchRaw, setSearchRaw] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');
    const [deptFilter, setDeptFilter] = useState('All');
    const [desigFilter, setDesigFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [tfaFilter, setTfaFilter] = useState<'All' | 'Enabled' | 'Disabled'>('All');
    const [lastLoginDate, setLastLoginDate] = useState('');
    const [page, setPage] = useState(1);

    // Bulk Selection & Action
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [bulkRoleTarget, setBulkRoleTarget] = useState('');
    const [confirmDialog, setConfirmDialog] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        danger?: boolean;
        onConfirm: () => Promise<void>;
    } | null>(null);

    // Modals & Drawers
    const [formOpen, setFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<CRMUserRecord | null>(null);
    const [detailUser, setDetailUser] = useState<CRMUserRecord | null>(null);
    const [detailInitialTab, setDetailInitialTab] = useState<'overview' | 'permissions' | 'security' | 'activity' | 'history'>('overview');
    const [detailHistory, setDetailHistory] = useState<LoginActivityRecord[]>([]);
    const [detailSessions, setDetailSessions] = useState<UserSessionRecord[]>([]);
    const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);

    // Reset Password Modal
    const [resetTarget, setResetTarget] = useState<CRMUserRecord | null>(null);
    const [resetNewPass, setResetNewPass] = useState('');
    const [resetForceChange, setResetForceChange] = useState(true);
    const [resetErr, setResetErr] = useState<string | null>(null);

    const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const notify = (text: string, type: 'success' | 'error' = 'success') => {
        setToast({ text, type });
        setTimeout(() => setToast(null), 4000);
    };

    const canCreateUser = hasModulePermission(rbacPermissions, userRole, 'Users', 'create');
    const canEditUser = hasModulePermission(rbacPermissions, userRole, 'Users', 'edit');
    const canDeleteUser = hasModulePermission(rbacPermissions, userRole, 'Users', 'delete');
    const canAssignRole = hasModulePermission(rbacPermissions, userRole, 'Roles & Permission', 'assign') || canEditUser;

    // Debounce search input cleanly (250ms)
    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(searchRaw.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [searchRaw]);

    // Close open three-dot dropdown on outside click
    useEffect(() => {
        const closeMenu = () => setOpenActionMenuId(null);
        window.addEventListener('click', closeMenu);
        return () => window.removeEventListener('click', closeMenu);
    }, []);

    const loadAll = async () => {
        setLoading(true);
        try {
            const [uRes, eRes, rRes, dRes, deptRes, laRes, alRes] = await Promise.allSettled([
                api.get('/admin/users'),
                api.get('/admin/employees'),
                api.get('/admin/roles'),
                api.get('/admin/designations'),
                api.get('/admin/departments'),
                api.get('/admin/login-activity'),
                api.get('/admin/access-logs'),
            ]);
            if (uRes.status === 'fulfilled' && uRes.value.data?.success) setUsers(uRes.value.data.data || []);
            if (eRes.status === 'fulfilled' && eRes.value.data?.success) setEmployees(eRes.value.data.data || []);
            if (rRes.status === 'fulfilled' && rRes.value.data?.success) setRoles(rRes.value.data.data || []);
            if (dRes.status === 'fulfilled' && dRes.value.data?.success) setDesignations(dRes.value.data.data || []);
            if (deptRes.status === 'fulfilled' && deptRes.value.data?.success) {
                const names = (deptRes.value.data.data || []).map((x: any) => x.name).filter(Boolean);
                if (names.length > 0) setDepartments(Array.from(new Set([...DEFAULT_DEPARTMENTS, ...names])));
            }
            if (laRes.status === 'fulfilled' && laRes.value.data?.success) setLoginActivities(laRes.value.data.data || []);
            if (alRes.status === 'fulfilled' && alRes.value.data?.success) setAuditLogs(alRes.value.data.data || []);
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to load user directory.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const stats = useMemo(() => {
        let active = 0;
        let inactive = 0;
        let pending = 0;
        let suspended = 0;
        let locked = 0;
        let tfaEnabled = 0;
        let tfaDisabled = 0;

        for (const u of users) {
            const st = resolveAccountStatus(u);
            if (st === 'Active') active += 1;
            else if (st === 'Inactive') inactive += 1;
            else if (st === 'Suspended') suspended += 1;
            else if (st === 'Locked') locked += 1;
            if (st === 'Pending' || u.invitationSent) pending += 1;
            if (u.twoFactorEnabled) tfaEnabled += 1;
            else tfaDisabled += 1;
        }

        return {
            total: users.length,
            active,
            inactive,
            pending,
            suspended: suspended + locked,
            tfaEnabled,
            tfaDisabled,
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        return users.filter((u) => {
            const st = resolveAccountStatus(u);
            if (activeTab === 'active' && st !== 'Active') return false;
            if (activeTab === 'inactive' && st !== 'Inactive') return false;
            if (activeTab === 'pending' && st !== 'Pending' && !u.invitationSent) return false;
            if (activeTab === 'suspended' && st !== 'Suspended' && st !== 'Locked') return false;
            if (activeTab === 'tfa_enabled' && !u.twoFactorEnabled) return false;
            if (activeTab === 'tfa_disabled' && u.twoFactorEnabled) return false;

            if (roleFilter !== 'All' && String(u.role || '').toLowerCase() !== roleFilter.toLowerCase()) return false;
            if (deptFilter !== 'All' && String(u.department || '').toLowerCase() !== deptFilter.toLowerCase()) return false;
            if (desigFilter !== 'All' && String(u.designation || '').toLowerCase() !== desigFilter.toLowerCase()) return false;
            if (statusFilter !== 'All' && st.toLowerCase() !== statusFilter.toLowerCase()) return false;
            if (tfaFilter === 'Enabled' && !u.twoFactorEnabled) return false;
            if (tfaFilter === 'Disabled' && u.twoFactorEnabled) return false;
            if (lastLoginDate) {
                const loginStr = u.lastLogin ? String(u.lastLogin).slice(0, 10) : '';
                if (!loginStr || loginStr < lastLoginDate) return false;
            }
            if (debouncedSearch) {
                const fullName = getUserFullName(u);
                const hay = `${u.id} ${u.employeeId || ''} ${fullName} ${u.username || ''} ${u.email} ${u.role} ${u.department || ''} ${u.designation || ''}`.toLowerCase();
                if (!hay.includes(debouncedSearch.toLowerCase())) return false;
            }
            return true;
        });
    }, [users, activeTab, roleFilter, deptFilter, desigFilter, statusFilter, tfaFilter, lastLoginDate, debouncedSearch]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const pagedUsers = useMemo(
        () => filteredUsers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
        [filteredUsers, currentPage]
    );

    const activeFilterChips = useMemo(() => {
        const chips: Array<{ key: string; label: string; clear: () => void }> = [];
        if (debouncedSearch) chips.push({ key: 'q', label: `Search: "${debouncedSearch}"`, clear: () => setSearchRaw('') });
        if (roleFilter !== 'All') chips.push({ key: 'role', label: `Role: ${roleFilter}`, clear: () => setRoleFilter('All') });
        if (deptFilter !== 'All') chips.push({ key: 'dept', label: `Department: ${deptFilter}`, clear: () => setDeptFilter('All') });
        if (desigFilter !== 'All') chips.push({ key: 'desig', label: `Designation: ${desigFilter}`, clear: () => setDesigFilter('All') });
        if (statusFilter !== 'All') chips.push({ key: 'status', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') });
        if (tfaFilter !== 'All') chips.push({ key: 'tfa', label: `2FA: ${tfaFilter}`, clear: () => setTfaFilter('All') });
        if (lastLoginDate) chips.push({ key: 'login', label: `Logged since: ${lastLoginDate}`, clear: () => setLastLoginDate('') });
        return chips;
    }, [debouncedSearch, roleFilter, deptFilter, desigFilter, statusFilter, tfaFilter, lastLoginDate]);

    const clearAllFilters = () => {
        setSearchRaw('');
        setDebouncedSearch('');
        setRoleFilter('All');
        setDeptFilter('All');
        setDesigFilter('All');
        setStatusFilter('All');
        setTfaFilter('All');
        setLastLoginDate('');
        setPage(1);
    };

    const openUserDrawer = async (u: CRMUserRecord, initialTab: 'overview' | 'permissions' | 'security' | 'activity' | 'history' = 'overview') => {
        setDetailInitialTab(initialTab);
        setDetailUser(u);
        setDetailHistory([]);
        setDetailSessions([]);
        try {
            const res = await api.get(`/admin/users/${u.id}/login-history`);
            setDetailHistory(res.data?.data || []);
            setDetailSessions(res.data?.sessions || []);
        } catch {
            setDetailHistory([]);
            setDetailSessions([]);
        }
    };

    const handleSaveUserModal = async (payload: Record<string, any>, avatarFile: File | null, mode: 'draft' | 'invite' | 'save') => {
        let userId = payload.id;
        if (userId) {
            await api.put(`/admin/users/${userId}`, payload);
            notify(`Updated account for ${payload.email}.`);
        } else {
            const res = await api.post('/admin/users', payload);
            userId = res.data?.data?.id;
            notify(
                mode === 'invite'
                    ? `User created and invitation sent to ${payload.email}.`
                    : mode === 'draft'
                        ? `Saved draft account for ${payload.email}.`
                        : `User account created for ${payload.email}.`
            );
        }

        if (avatarFile && userId) {
            const fd = new FormData();
            fd.append('avatar', avatarFile);
            await api.post(`/admin/users/${userId}/avatar`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        }

        window.dispatchEvent(new Event('rbac:updated'));
        await loadAll();
    };

    const handleQuickUpdateUser = async (u: CRMUserRecord, patch: Record<string, any>, successMsg: string) => {
        try {
            await api.put(`/admin/users/${u.id}`, patch);
            window.dispatchEvent(new Event('rbac:updated'));
            notify(successMsg);
            if (detailUser?.id === u.id) setDetailUser({ ...detailUser, ...patch });
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Could not update user account.', 'error');
        }
    };

    const handleUnlock = async (u: CRMUserRecord) => {
        try {
            await api.post(`/admin/users/${u.id}/unlock`, {});
            notify(`Unlocked account for ${u.email}.`);
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to unlock account.', 'error');
        }
    };

    const handleRevokeSessions = async (u: CRMUserRecord, sessionId?: string) => {
        try {
            await api.post(`/admin/users/${u.id}/revoke-sessions`, { sessionId });
            notify(sessionId ? 'Session revoked.' : `Revoked all active sessions for ${u.email}.`);
            if (detailUser?.id === u.id) openUserDrawer(u, 'security');
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to revoke sessions.', 'error');
        }
    };

    const handleResendInvite = async (u: CRMUserRecord) => {
        try {
            await api.post(`/admin/users/${u.id}/invite`, {});
            notify(`Invitation dispatched to ${u.email}.`);
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to resend invitation.', 'error');
        }
    };

    const handleExportCSV = (subset: CRMUserRecord[]) => {
        const headers = ['User ID', 'Employee ID', 'Full Name', 'Username', 'Email', 'Department', 'Designation', 'Assigned Role', '2FA', 'Status', 'Last Login', 'Created Date'];
        const rows = subset.map((u) => [
            u.id,
            u.employeeId || '',
            getUserFullName(u),
            u.username || u.email.split('@')[0],
            u.email,
            u.department || 'General',
            u.designation || 'Staff',
            u.role,
            u.twoFactorEnabled ? 'Enabled' : 'Disabled',
            resolveAccountStatus(u),
            u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never',
            u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
        ]);
        exportToExcelCSV('sr-webworks-users-directory.csv', headers, rows);
        notify(`Exported ${subset.length} user record(s) to CSV.`);
    };

    const executeBulkAction = async (action: 'activate' | 'deactivate' | 'suspend' | 'assign_role' | 'send_invitation', label: string, danger = false) => {
        if (selectedIds.length === 0) return;
        setConfirmDialog({
            title: `Confirm Bulk Action: ${label}`,
            message: `Apply "${label}" to ${selectedIds.length} selected user account(s)? This action will be recorded in the security audit trail.`,
            confirmLabel: label,
            danger,
            onConfirm: async () => {
                try {
                    const res = await api.post('/admin/users/bulk-action', {
                        userIds: selectedIds,
                        action,
                        roleName: action === 'assign_role' ? bulkRoleTarget : undefined,
                    });
                    window.dispatchEvent(new Event('rbac:updated'));
                    notify(res.data?.message || 'Bulk action completed.');
                    setSelectedIds([]);
                    setBulkRoleTarget('');
                    await loadAll();
                } catch (err: any) {
                    notify(err?.response?.data?.message || 'Bulk operation failed.', 'error');
                }
            },
        });
    };

    const tabs: Array<{ id: UserTab; label: string; count?: number }> = [
        { id: 'all', label: 'All Users', count: stats.total },
        { id: 'active', label: 'Active Users', count: stats.active },
        { id: 'inactive', label: 'Inactive Users', count: stats.inactive },
        { id: 'pending', label: 'Pending Invitations', count: stats.pending },
        { id: 'suspended', label: 'Suspended Users', count: stats.suspended },
        { id: 'tfa_enabled', label: '2FA Enabled', count: stats.tfaEnabled },
        { id: 'tfa_disabled', label: '2FA Disabled', count: stats.tfaDisabled },
        { id: 'login_activity', label: 'Login Activity', count: loginActivities.length },
    ];

    const statCards = [
        { label: 'Total Users', value: stats.total, sub: 'Registered BMS accounts', icon: Users, accent: 'text-[var(--text-primary)]', tab: 'all' as UserTab },
        { label: 'Active Users', value: stats.active, sub: 'Authorized for login', icon: UserCheck, accent: 'text-emerald-400', tab: 'active' as UserTab },
        { label: 'Inactive Users', value: stats.inactive, sub: 'Deactivated accounts', icon: UserX, accent: 'text-[var(--text-secondary)]', tab: 'inactive' as UserTab },
        { label: 'Pending Invitations', value: stats.pending, sub: 'Awaiting onboarding', icon: Clock, accent: 'text-amber-300', tab: 'pending' as UserTab },
        { label: 'Suspended / Locked', value: stats.suspended, sub: 'Blocked or locked out', icon: ShieldAlert, accent: 'text-rose-300', tab: 'suspended' as UserTab },
        { label: '2FA Enabled', value: stats.tfaEnabled, sub: 'Multi-factor enforced', icon: ShieldCheck, accent: 'text-[var(--color-primary)]', tab: 'tfa_enabled' as UserTab },
        { label: '2FA Disabled', value: stats.tfaDisabled, sub: 'Single-factor only', icon: ShieldOff, accent: 'text-amber-300', tab: 'tfa_disabled' as UserTab },
    ];

    return (
        <div className="space-y-5 animate-slide-up pb-12">
            {toast && (
                <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-2xl ${toast.type === 'error' ? 'bg-[var(--bg-card)] border-rose-500/40 text-rose-300' : 'bg-[var(--bg-card)] border-[var(--color-primary)]/40 text-[var(--color-primary)]'}`}>
                    {toast.text}
                </div>
            )}

            {/* Header + 7 Statistics Summary Cards */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-5">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
                            <UserCog className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">Users &amp; Login Accounts</h1>
                                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] text-xs font-bold">
                                    {stats.total} Registered
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                                Manage user accounts, access permissions, authentication security, invitations and login activity from one centralized workspace.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canCreateUser && (
                            <button
                                type="button"
                                onClick={() => { setEditingUser(null); setFormOpen(true); }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold cursor-pointer shadow-lg shadow-black/15"
                            >
                                <Plus className="w-4 h-4" /> Add / Invite User
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => handleExportCSV(filteredUsers)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                        >
                            <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export CSV
                        </button>
                        <button
                            type="button"
                            onClick={loadAll}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
                        </button>
                    </div>
                </div>

                {/* 7 User Statistics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
                    {statCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <button
                                key={card.label}
                                type="button"
                                onClick={() => { setActiveTab(card.tab); setPage(1); }}
                                className="text-left rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 transition-all px-3.5 py-3 cursor-pointer"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{card.label}</span>
                                    <Icon className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                                </div>
                                <div className={`text-xl font-bold mt-1 ${card.accent}`}>{loading ? '—' : card.value}</div>
                                <div className="text-[10px] text-[var(--text-tertiary)] truncate mt-0.5">{card.sub}</div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Separation of Concerns Architecture Note */}
            <div className="rounded-xl border border-[var(--color-primary)]/25 bg-[var(--color-primary-soft)] px-4 py-3 flex items-start gap-3 text-xs text-[var(--text-primary)]">
                <Info className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 w-full">
                    <div><strong className="text-[var(--color-primary)]">Team Management:</strong> Employee records</div>
                    <div><strong className="text-[var(--color-primary)]">Designation:</strong> Organizational job titles</div>
                    <div><strong className="text-[var(--color-primary)]">Roles &amp; Permission:</strong> Module access rules</div>
                    <div><strong className="text-[var(--color-primary)]">Users:</strong> Credentials, 2FA &amp; sessions</div>
                </div>
            </div>

            {/* Account Management Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => { setActiveTab(t.id); setPage(1); }}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                    >
                        <span>{t.label}</span>
                        {t.count !== undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px]">
                                {t.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {activeTab === 'login_activity' ? (
                <LoginActivityTab activities={loginActivities} users={users} auditLogs={auditLogs} />
            ) : (
                <div className="space-y-4">
                    {/* Advanced Search & Multi-Filter Toolbar */}
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                            <div className="relative lg:col-span-2">
                                <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    value={searchRaw}
                                    onChange={(e) => setSearchRaw(e.target.value)}
                                    placeholder="Search name, email, username, user ID..."
                                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                />
                            </div>
                            <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Role: All</option>
                                {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                            </select>
                            <select value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Department: All</option>
                                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <select value={desigFilter} onChange={(e) => { setDesigFilter(e.target.value); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Designation: All</option>
                                {designations.map((d) => <option key={d.id || d.name} value={d.name}>{d.name}</option>)}
                            </select>
                            <select value={tfaFilter} onChange={(e) => { setTfaFilter(e.target.value as any); setPage(1); }} className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">2FA: All</option>
                                <option value="Enabled">2FA Enabled</option>
                                <option value="Disabled">2FA Disabled</option>
                            </select>
                            <div className="flex gap-1.5">
                                <input
                                    type="date"
                                    value={lastLoginDate}
                                    onChange={(e) => { setLastLoginDate(e.target.value); setPage(1); }}
                                    title="Last Login Since"
                                    className="w-full px-2 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] text-[11px]"
                                />
                                <button
                                    type="button"
                                    onClick={clearAllFilters}
                                    title="Clear All Filters"
                                    className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>

                        {activeFilterChips.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <span className="text-[11px] text-[var(--text-tertiary)] mr-1">Active filters:</span>
                                {activeFilterChips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        onClick={chip.clear}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30 text-[11px] font-semibold cursor-pointer"
                                    >
                                        <span>{chip.label}</span>
                                        <X className="w-3 h-3" />
                                    </button>
                                ))}
                                <button type="button" onClick={clearAllFilters} className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline ml-1 cursor-pointer">
                                    Clear all
                                </button>
                            </div>
                        )}

                        {/* Bulk User Operations Bar */}
                        {selectedIds.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)]">
                                <div className="flex items-center gap-2 font-semibold text-[var(--color-primary)]">
                                    <CheckSquare className="w-4 h-4" /> {selectedIds.length} user(s) selected
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {canEditUser && (
                                        <>
                                            <button type="button" onClick={() => executeBulkAction('activate', 'Activate Accounts')} className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold cursor-pointer">
                                                Activate
                                            </button>
                                            <button type="button" onClick={() => executeBulkAction('deactivate', 'Deactivate Accounts', true)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] font-semibold cursor-pointer">
                                                Deactivate
                                            </button>
                                            <button type="button" onClick={() => executeBulkAction('suspend', 'Suspend Accounts', true)} className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 font-semibold cursor-pointer">
                                                Suspend
                                            </button>
                                            <button type="button" onClick={() => executeBulkAction('send_invitation', 'Send Invitations')} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold cursor-pointer">
                                                Send Invitation
                                            </button>
                                        </>
                                    )}
                                    {canAssignRole && (
                                        <div className="flex items-center gap-1.5">
                                            <select
                                                value={bulkRoleTarget}
                                                onChange={(e) => setBulkRoleTarget(e.target.value)}
                                                className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                            >
                                                <option value="">Assign role...</option>
                                                {roles.filter((r) => r.status === 'Active').map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                                            </select>
                                            <button
                                                type="button"
                                                disabled={!bulkRoleTarget}
                                                onClick={() => executeBulkAction('assign_role', `Assign Role (${bulkRoleTarget})`)}
                                                className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold disabled:opacity-40 cursor-pointer"
                                            >
                                                Apply
                                            </button>
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleExportCSV(users.filter((u) => selectedIds.includes(u.id)))}
                                        className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer"
                                    >
                                        Export Selected
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Data Table */}
                    {loading ? (
                        <div className="space-y-3">
                            {[1, 2, 3, 4].map((n) => (
                                <div key={n} className="h-16 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse" />
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)]">
                                        <tr>
                                            <th className="py-3.5 px-3 w-9">
                                                <input
                                                    type="checkbox"
                                                    checked={pagedUsers.length > 0 && pagedUsers.every((u) => selectedIds.includes(u.id))}
                                                    onChange={() => {
                                                        const ids = pagedUsers.map((u) => u.id);
                                                        const allSel = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
                                                        setSelectedIds(allSel ? selectedIds.filter((id) => !ids.includes(id)) : Array.from(new Set([...selectedIds, ...ids])));
                                                    }}
                                                    className="accent-[var(--color-primary)] cursor-pointer"
                                                />
                                            </th>
                                            <th className="py-3.5 px-3 min-w-[210px]">User Profile</th>
                                            <th className="py-3.5 px-3">Username</th>
                                            <th className="py-3.5 px-3">Email Address</th>
                                            <th className="py-3.5 px-3">Employee ID</th>
                                            <th className="py-3.5 px-3">Department</th>
                                            <th className="py-3.5 px-3">Designation</th>
                                            <th className="py-3.5 px-3">Assigned Role</th>
                                            <th className="py-3.5 px-3">2FA Security</th>
                                            <th className="py-3.5 px-3">Account Status</th>
                                            <th className="py-3.5 px-3">Last Login</th>
                                            <th className="py-3.5 px-3">Created</th>
                                            <th className="py-3.5 px-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border-color)]">
                                        {pagedUsers.length === 0 ? (
                                            <tr>
                                                <td colSpan={13} className="py-12 text-center text-[var(--text-secondary)]">
                                                    No user accounts match your current filters.
                                                </td>
                                            </tr>
                                        ) : (
                                            pagedUsers.map((u) => {
                                                const st = resolveAccountStatus(u);
                                                const fullName = getUserFullName(u);
                                                const avatarUrl = u.avatar ? resolveMediaUrl(u.avatar) : null;
                                                const uname = u.username || u.email.split('@')[0];
                                                return (
                                                    <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/45">
                                                        <td className="py-3 px-3">
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedIds.includes(u.id)}
                                                                onChange={() =>
                                                                    setSelectedIds((prev) => (prev.includes(u.id) ? prev.filter((x) => x !== u.id) : [...prev, u.id]))
                                                                }
                                                                className="accent-[var(--color-primary)] cursor-pointer"
                                                            />
                                                        </td>
                                                        <td className="py-3 px-3">
                                                            <button
                                                                type="button"
                                                                onClick={() => openUserDrawer(u, 'overview')}
                                                                className="flex items-center gap-2.5 text-left group cursor-pointer"
                                                            >
                                                                <div className="w-8 h-8 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center overflow-hidden text-[11px] font-bold text-[var(--color-primary)] shrink-0">
                                                                    {avatarUrl && avatarUrl !== '#' ? (
                                                                        <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                                                                    ) : (
                                                                        getUserInitials(fullName)
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] truncate">
                                                                        {fullName}
                                                                    </div>
                                                                    <div className="text-[10px] text-[var(--text-tertiary)] truncate">
                                                                        {u.activeSessionCount ? `${u.activeSessionCount} active session(s)` : `@${uname}`}
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        </td>
                                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">@{uname}</td>
                                                        <td className="py-3 px-3 text-[var(--text-secondary)]">{u.email}</td>
                                                        <td className="py-3 px-3 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">{u.employeeId || '—'}</td>
                                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">{u.department || 'General'}</td>
                                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">{u.designation || 'Staff'}</td>
                                                        <td className="py-3 px-3">
                                                            {canAssignRole ? (
                                                                <select
                                                                    value={roles.find((r) => r.name.toLowerCase() === String(u.role || '').toLowerCase())?.name || u.role}
                                                                    onChange={(e) =>
                                                                        handleQuickUpdateUser(u, { role: e.target.value }, `Assigned "${e.target.value}" to ${u.email}`)
                                                                    }
                                                                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold min-w-[130px]"
                                                                >
                                                                    {roles.map((r) => (
                                                                        <option key={r.id} value={r.name} disabled={r.status === 'Inactive'}>
                                                                            {r.name}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            ) : (
                                                                <span className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                                                                    {u.role}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-3 px-3 whitespace-nowrap">
                                                            <button
                                                                type="button"
                                                                disabled={!canEditUser}
                                                                onClick={() =>
                                                                    handleQuickUpdateUser(
                                                                        u,
                                                                        { twoFactorEnabled: !u.twoFactorEnabled },
                                                                        `${!u.twoFactorEnabled ? 'Enabled' : 'Disabled'} 2FA for ${u.email}`
                                                                    )
                                                                }
                                                                className={`px-2 py-1 rounded-lg border font-semibold cursor-pointer disabled:cursor-default ${u.twoFactorEnabled ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'}`}
                                                            >
                                                                {u.twoFactorEnabled ? '2FA Enabled' : '2FA Off'}
                                                            </button>
                                                        </td>
                                                        <td className="py-3 px-3 whitespace-nowrap">
                                                            <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${statusBadgeClass(st)}`}>
                                                                {st}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-3 text-[var(--text-tertiary)] whitespace-nowrap">
                                                            {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}
                                                        </td>
                                                        <td className="py-3 px-3 text-[var(--text-tertiary)] whitespace-nowrap">
                                                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                                                        </td>
                                                        <td className="py-3 px-3 text-right relative" onClick={(e) => e.stopPropagation()}>
                                                            <button
                                                                type="button"
                                                                onClick={() => setOpenActionMenuId((cur) => (cur === u.id ? null : u.id))}
                                                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                                                title="Account Actions"
                                                            >
                                                                <MoreVertical className="w-4 h-4" />
                                                            </button>

                                                            {openActionMenuId === u.id && (
                                                                <div className="absolute right-3 top-10 w-52 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl py-1.5 z-40 text-left text-xs">
                                                                    <button type="button" onClick={() => { setOpenActionMenuId(null); openUserDrawer(u, 'overview'); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer">
                                                                        <Eye className="w-3.5 h-3.5 text-[var(--color-primary)]" /> View User Details
                                                                    </button>
                                                                    {canEditUser && (
                                                                        <button type="button" onClick={() => { setOpenActionMenuId(null); setEditingUser(u); setFormOpen(true); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer">
                                                                            <Edit3 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Edit User
                                                                        </button>
                                                                    )}
                                                                    {canEditUser && st !== 'Active' && (
                                                                        <button type="button" onClick={() => { setOpenActionMenuId(null); handleQuickUpdateUser(u, { status: 'Active', isActive: true }, `Activated ${u.email}`); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-emerald-300 flex items-center gap-2 cursor-pointer">
                                                                            <UserCheck className="w-3.5 h-3.5" /> Activate Account
                                                                        </button>
                                                                    )}
                                                                    {canEditUser && st === 'Active' && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setOpenActionMenuId(null);
                                                                                setConfirmDialog({
                                                                                    title: `Deactivate ${u.email}?`,
                                                                                    message: 'The user will no longer be able to sign in and existing active sessions will be revoked.',
                                                                                    confirmLabel: 'Deactivate Account',
                                                                                    danger: true,
                                                                                    onConfirm: () => handleQuickUpdateUser(u, { status: 'Inactive', isActive: false }, `Deactivated ${u.email}`),
                                                                                });
                                                                            }}
                                                                            className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] flex items-center gap-2 cursor-pointer"
                                                                        >
                                                                            <UserX className="w-3.5 h-3.5" /> Deactivate Account
                                                                        </button>
                                                                    )}
                                                                    {canEditUser && st !== 'Suspended' && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setOpenActionMenuId(null);
                                                                                setConfirmDialog({
                                                                                    title: `Suspend ${u.email}?`,
                                                                                    message: 'All sessions will immediately be terminated and login attempts blocked until reactivated.',
                                                                                    confirmLabel: 'Suspend Account',
                                                                                    danger: true,
                                                                                    onConfirm: () => handleQuickUpdateUser(u, { status: 'Suspended', isActive: false }, `Suspended ${u.email}`),
                                                                                });
                                                                            }}
                                                                            className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-rose-300 flex items-center gap-2 cursor-pointer"
                                                                        >
                                                                            <Lock className="w-3.5 h-3.5" /> Suspend Account
                                                                        </button>
                                                                    )}
                                                                    {canEditUser && st === 'Locked' && (
                                                                        <button type="button" onClick={() => { setOpenActionMenuId(null); handleUnlock(u); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-emerald-300 flex items-center gap-2 cursor-pointer">
                                                                            <Unlock className="w-3.5 h-3.5" /> Unlock Account
                                                                        </button>
                                                                    )}
                                                                    {canEditUser && (
                                                                        <>
                                                                            <button type="button" onClick={() => { setOpenActionMenuId(null); setResetErr(null); setResetNewPass(''); setResetTarget(u); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-amber-300 flex items-center gap-2 cursor-pointer">
                                                                                <KeyRound className="w-3.5 h-3.5" /> Reset Password
                                                                            </button>
                                                                            <button type="button" onClick={() => { setOpenActionMenuId(null); handleResendInvite(u); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer">
                                                                                <Send className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Resend Invitation
                                                                            </button>
                                                                            <button type="button" onClick={() => { setOpenActionMenuId(null); handleQuickUpdateUser(u, { twoFactorEnabled: !u.twoFactorEnabled }, `${!u.twoFactorEnabled ? 'Enabled' : 'Disabled'} 2FA`); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer">
                                                                                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {u.twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                    <button type="button" onClick={() => { setOpenActionMenuId(null); openUserDrawer(u, 'activity'); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer">
                                                                        <Clock className="w-3.5 h-3.5 text-[var(--color-primary)]" /> View Login History
                                                                    </button>
                                                                    <button type="button" onClick={() => { setOpenActionMenuId(null); openUserDrawer(u, 'security'); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] flex items-center gap-2 cursor-pointer">
                                                                        <ShieldAlert className="w-3.5 h-3.5 text-[var(--color-primary)]" /> View Active Sessions
                                                                    </button>
                                                                    {canEditUser && (
                                                                        <button type="button" onClick={() => { setOpenActionMenuId(null); handleRevokeSessions(u); }} className="w-full px-3.5 py-2 hover:bg-[var(--bg-elevated)] text-rose-300 flex items-center gap-2 cursor-pointer">
                                                                            <LogOut className="w-3.5 h-3.5" /> Revoke Sessions
                                                                        </button>
                                                                    )}
                                                                    {canDeleteUser && !isSuperAdminRole(u.role) && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setOpenActionMenuId(null);
                                                                                setConfirmDialog({
                                                                                    title: `Delete User ${u.email}?`,
                                                                                    message: 'This permanently deletes the login account and revokes all active tokens. Linked Team Management employee profiles remain intact.',
                                                                                    confirmLabel: 'Delete User',
                                                                                    danger: true,
                                                                                    onConfirm: async () => {
                                                                                        try {
                                                                                            await api.delete(`/admin/users/${u.id}`);
                                                                                            notify(`Deleted user ${u.email}.`);
                                                                                            await loadAll();
                                                                                        } catch (err: any) {
                                                                                            notify(err?.response?.data?.message || 'Cannot delete user.', 'error');
                                                                                        }
                                                                                    },
                                                                                });
                                                                            }}
                                                                            className="w-full px-3.5 py-2 hover:bg-rose-500/10 text-rose-400 flex items-center gap-2 cursor-pointer border-t border-[var(--border-color)] mt-1"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" /> Delete User
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="px-4 py-3 border-t border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                                <span>
                                    Showing {pagedUsers.length} of {filteredUsers.length} filtered accounts
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={currentPage <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                    </button>
                                    <span>Page {currentPage} / {totalPages}</span>
                                    <button
                                        type="button"
                                        disabled={currentPage >= totalPages}
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Modals & Drawers */}
            <UserFormModal
                open={formOpen}
                editingUser={editingUser}
                existingUsers={users}
                employees={employees}
                roles={roles}
                departments={departments}
                designations={designations}
                onClose={() => setFormOpen(false)}
                onSave={handleSaveUserModal}
            />

            <UserDetailDrawer
                user={detailUser}
                roles={roles}
                loginHistory={detailHistory}
                sessions={detailSessions}
                auditLogs={auditLogs}
                initialTab={detailInitialTab}
                onClose={() => setDetailUser(null)}
                onEdit={(u) => { setEditingUser(u); setFormOpen(true); }}
                onToggle2FA={(u) => handleQuickUpdateUser(u, { twoFactorEnabled: !u.twoFactorEnabled }, `${!u.twoFactorEnabled ? 'Enabled' : 'Disabled'} 2FA`)}
                onResetPassword={(u) => { setResetErr(null); setResetNewPass(''); setResetTarget(u); }}
                onUnlock={handleUnlock}
                onResendInvite={handleResendInvite}
                onRevokeSessions={handleRevokeSessions}
            />

            {/* Reset Password Modal */}
            {resetTarget && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setResetTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-bold text-[var(--text-primary)]">Reset User Password</h3>
                                <button type="button" onClick={() => setResetTarget(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"><X className="w-4 h-4" /></button>
                            </div>
                            <p className="text-[var(--text-secondary)]">
                                Setting a new password for <strong className="text-[var(--text-primary)]">{resetTarget.email}</strong> will immediately revoke all active refresh sessions.
                            </p>
                            {resetErr && (
                                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">{resetErr}</div>
                            )}
                            <div>
                                <label className="block font-semibold text-[var(--text-secondary)] mb-1">New Password (minimum 8 characters) *</label>
                                <PasswordInput
                                    placeholder="Enter strong password"
                                    value={resetNewPass}
                                    onChange={(e) => setResetNewPass(e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                />
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer text-[var(--text-secondary)]">
                                <input type="checkbox" checked={resetForceChange} onChange={(e) => setResetForceChange(e.target.checked)} className="accent-[var(--color-primary)]" />
                                Force password change on next login
                            </label>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setResetTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] font-semibold cursor-pointer">Cancel</button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (resetNewPass.trim().length < 8) {
                                            setResetErr('Password must be at least 8 characters long.');
                                            return;
                                        }
                                        try {
                                            await api.post(`/admin/users/${resetTarget.id}/reset-password`, {
                                                newPassword: resetNewPass.trim(),
                                                forcePasswordChange: resetForceChange,
                                            });
                                            notify(`Password reset and sessions revoked for ${resetTarget.email}.`);
                                            setResetTarget(null);
                                            loadAll();
                                        } catch (err: any) {
                                            setResetErr(err?.response?.data?.message || 'Failed to reset password.');
                                        }
                                    }}
                                    className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                                >
                                    Update Password
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* Confirmation Dialog */}
            {confirmDialog && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setConfirmDialog(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${confirmDialog.danger ? 'bg-rose-500/15 border-rose-500/30 text-rose-300' : 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/30 text-[var(--color-primary)]'}`}>
                                    <AlertTriangle className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">{confirmDialog.title}</h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">{confirmDialog.message}</p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2.5 pt-2">
                                <button type="button" onClick={() => setConfirmDialog(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        const fn = confirmDialog.onConfirm;
                                        setConfirmDialog(null);
                                        await fn();
                                    }}
                                    className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${confirmDialog.danger ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30' : 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'}`}
                                >
                                    {confirmDialog.confirmLabel}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
