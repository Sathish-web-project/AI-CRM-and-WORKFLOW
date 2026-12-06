import React, { useEffect, useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import {
    Shield,
    Plus,
    Check,
    Trash2,
    Edit3,
    Users,
    Lock,
    Download,
    RefreshCw,
    MoreVertical,
    Search,
    Copy,
    GitCompare,
    RotateCcw,
    Save,
    Eye,
    Power,
    ChevronDown,
    AlertTriangle,
    Sparkles,
    FileText,
    CheckSquare,
    Square,
} from 'lucide-react';
import api from '../utils/api';
import {
    BMS_MODULE_DEFS,
    FINANCIAL_PERMISSION_DEFS,
    FinancialPermissionKey,
    FinancialPermissionMap,
    PERMISSION_ACTION_DEFS,
    PermissionAction,
    RolePermissionMatrix,
    RoleTemplateOption,
    buildEmptyFinancialPermissions,
    buildEmptyPermissions,
    exportToExcelCSV,
    printDocumentHTML,
} from '../utils/rbac';
import {
    AccessLogRecord,
    CRMUserRecord,
    ROLE_CATEGORIES,
    RoleRecord,
    computePermissionDiff,
    countRolePermissions,
} from '../components/rbac/rbacTypes';
import RoleFormModal from '../components/rbac/RoleFormModal';
import RoleDetailDrawer from '../components/rbac/RoleDetailDrawer';
import CompareRolesModal from '../components/rbac/CompareRolesModal';
import PermissionDiffModal from '../components/rbac/PermissionDiffModal';
import RoleAssignmentsTab from '../components/rbac/RoleAssignmentsTab';
import AccessHistoryTab from '../components/rbac/AccessHistoryTab';

type RoleTab = 'all' | 'system' | 'custom' | 'matrix' | 'assignments' | 'history';
type SortKey = 'priority' | 'name' | 'created' | 'users';

export default function RolesPermissions() {
    const [roles, setRoles] = useState<RoleRecord[]>([]);
    const [users, setUsers] = useState<CRMUserRecord[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [departments, setDepartments] = useState<string[]>([
        'Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations',
    ]);
    const [designations, setDesignations] = useState<string[]>([]);
    const [templates, setTemplates] = useState<RoleTemplateOption[]>([]);
    const [accessLogs, setAccessLogs] = useState<AccessLogRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<RoleTab>('matrix');

    // Directory toolbar state
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
    const [categoryFilter, setCategoryFilter] = useState<string>('All');
    const [deptFilter, setDeptFilter] = useState<string>('All');
    const [sortBy, setSortBy] = useState<SortKey>('priority');

    // Permission Matrix editing buffer state
    const [selectedRoleId, setSelectedRoleId] = useState<string>('');
    const [rolePickerQuery, setRolePickerQuery] = useState('');
    const [sectionFilter, setSectionFilter] = useState<string>('All');
    const [draftPermissions, setDraftPermissions] = useState<RolePermissionMatrix>(() => buildEmptyPermissions(false));
    const [draftFinancial, setDraftFinancial] = useState<FinancialPermissionMap>(() => buildEmptyFinancialPermissions(false));
    const [diffModalOpen, setDiffModalOpen] = useState(false);

    // Modals & Drawers
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
    const [drawerRole, setDrawerRole] = useState<RoleRecord | null>(null);
    const [compareOpen, setCompareOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<RoleRecord | null>(null);
    const [moreMenuOpen, setMoreMenuOpen] = useState(false);
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const notify = (text: string, type: 'success' | 'error' = 'success') => {
        setToast({ text, type });
        setTimeout(() => setToast(null), 4000);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [rRes, tRes, uRes, eRes, dRes, desRes, lRes] = await Promise.allSettled([
                api.get('/admin/roles'),
                api.get('/admin/roles/templates'),
                api.get('/admin/users'),
                api.get('/admin/employees'),
                api.get('/admin/departments'),
                api.get('/admin/designations'),
                api.get('/admin/access-logs'),
            ]);

            if (rRes.status === 'fulfilled' && rRes.value.data?.success) {
                const list: RoleRecord[] = rRes.value.data.data || [];
                setRoles(list);
                setSelectedRoleId((prev) => (prev && list.some((r) => r.id === prev) ? prev : list[0]?.id || ''));
            }
            if (tRes.status === 'fulfilled' && tRes.value.data?.success) {
                setTemplates(tRes.value.data.data?.templates || []);
            }
            if (uRes.status === 'fulfilled' && uRes.value.data?.success) {
                setUsers(uRes.value.data.data || []);
            }
            if (eRes.status === 'fulfilled' && eRes.value.data?.success) {
                setEmployees(eRes.value.data.data || []);
            }
            if (dRes.status === 'fulfilled' && dRes.value.data?.success) {
                const deptNames = (dRes.value.data.data || []).map((d: any) => d.name).filter(Boolean);
                if (deptNames.length > 0) {
                    setDepartments((prev) => Array.from(new Set([...prev, ...deptNames])));
                }
            }
            if (desRes.status === 'fulfilled' && desRes.value.data?.success) {
                const desNames = (desRes.value.data.data || []).map((d: any) => d.name).filter(Boolean);
                setDesignations(Array.from(new Set(desNames)));
            }
            if (lRes.status === 'fulfilled' && lRes.value.data?.success) {
                setAccessLogs(lRes.value.data.data || []);
            }
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to load RBAC configuration.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const selectedMatrixRole = useMemo(
        () => roles.find((r) => r.id === selectedRoleId) || roles[0] || null,
        [roles, selectedRoleId]
    );

    // Sync matrix draft whenever selected role switches or roles reload
    useEffect(() => {
        if (!selectedMatrixRole) return;
        setDraftPermissions({ ...buildEmptyPermissions(false), ...JSON.parse(JSON.stringify(selectedMatrixRole.permissions || {})) });
        setDraftFinancial({ ...buildEmptyFinancialPermissions(false), ...(selectedMatrixRole.financialPermissions || {}) });
    }, [selectedMatrixRole]);

    const liveDiff = useMemo(
        () =>
            computePermissionDiff(
                selectedMatrixRole?.permissions,
                draftPermissions,
                selectedMatrixRole?.financialPermissions,
                draftFinancial
            ),
        [selectedMatrixRole, draftPermissions, draftFinancial]
    );

    const hasUnsavedMatrixChanges = liveDiff.added.length > 0 || liveDiff.removed.length > 0;

    // Dashboard KPI Stats calculated strictly from loaded records
    const kpiStats = useMemo(() => {
        const systemCount = roles.filter((r) => r.roleType === 'System').length;
        const customCount = roles.filter((r) => r.roleType === 'Custom').length;
        const activeUsersCount = users.filter((u) => {
            const eff = u.status || (u.isActive ? 'Active' : 'Inactive');
            return eff === 'Active';
        }).length;
        const restrictedCount = roles
            .filter((r) => r.status === 'Active')
            .reduce((sum, r) => sum + countRolePermissions(r).restrictedEnabled, 0);

        return [
            { label: 'Total Roles', value: roles.length, sub: `${roles.filter((r) => r.status === 'Active').length} active`, accent: 'text-[var(--text-primary)]' },
            { label: 'System Roles', value: systemCount, sub: 'Protected master roles', accent: 'text-[var(--color-primary)]' },
            { label: 'Custom Roles', value: customCount, sub: 'Tailored policy roles', accent: 'text-emerald-300' },
            { label: 'Total Users Assigned', value: users.length, sub: 'Mapped BMS accounts', accent: 'text-[var(--text-primary)]' },
            { label: 'Active Users', value: activeUsersCount, sub: `${Math.max(0, users.length - activeUsersCount)} inactive/pending`, accent: 'text-emerald-400' },
            { label: 'Restricted Permissions', value: restrictedCount, sub: 'Financial, salary & admin', accent: 'text-amber-300' },
        ];
    }, [roles, users]);

    const getRoleUserCount = (role: RoleRecord): number => {
        if (typeof role.userCount === 'number' && users.length === 0) return role.userCount;
        const matched = users.filter((u) => String(u.role || '').toLowerCase() === role.name.toLowerCase()).length;
        return Math.max(matched, role.userCount ?? 0);
    };

    // Filtered & Sorted Role Directory
    const directoryRoles = useMemo(() => {
        const list = roles.filter((r) => {
            if (activeTab === 'system' && r.roleType !== 'System') return false;
            if (activeTab === 'custom' && r.roleType !== 'Custom') return false;
            if (statusFilter !== 'All' && r.status !== statusFilter) return false;
            if (categoryFilter !== 'All' && String(r.category || 'Custom') !== categoryFilter) return false;
            if (deptFilter !== 'All' && String(r.department || '').toLowerCase() !== deptFilter.toLowerCase()) return false;
            if (searchQuery.trim()) {
                const hay = `${r.name} ${r.roleCode || ''} ${r.description || ''} ${r.department || ''} ${r.category || ''}`.toLowerCase();
                if (!hay.includes(searchQuery.toLowerCase())) return false;
            }
            return true;
        });

        return [...list].sort((a, b) => {
            if (sortBy === 'name') return a.name.localeCompare(b.name);
            if (sortBy === 'created') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
            if (sortBy === 'users') return getRoleUserCount(b) - getRoleUserCount(a);
            return Number(b.priority ?? 50) - Number(a.priority ?? 50) || a.name.localeCompare(b.name);
        });
    }, [roles, activeTab, statusFilter, categoryFilter, deptFilter, searchQuery, sortBy, users]);

    const filteredMatrixRolePills = useMemo(() => {
        if (!rolePickerQuery.trim()) return roles;
        return roles.filter((r) => r.name.toLowerCase().includes(rolePickerQuery.toLowerCase()));
    }, [roles, rolePickerQuery]);

    const sections = useMemo(() => ['All', ...Array.from(new Set(BMS_MODULE_DEFS.map((m) => m.section)))], []);

    const matrixModules = useMemo(() => {
        return sectionFilter === 'All' ? BMS_MODULE_DEFS : BMS_MODULE_DEFS.filter((m) => m.section === sectionFilter);
    }, [sectionFilter]);

    // Matrix Mutation Helpers
    const toggleDraftCell = (moduleName: string, action: PermissionAction) => {
        setDraftPermissions((prev) => ({
            ...prev,
            [moduleName]: { ...prev[moduleName], [action]: !prev[moduleName]?.[action] },
        }));
    };

    const setModuleRowAll = (moduleId: string, applicableActions: PermissionAction[], val: boolean) => {
        setDraftPermissions((prev) => {
            const nextRow: Partial<Record<PermissionAction, boolean>> = { ...(prev[moduleId] || {}) };
            for (const act of applicableActions) {
                nextRow[act] = val;
            }
            return { ...prev, [moduleId]: nextRow };
        });
    };

    const setAllVisibleModules = (val: boolean) => {
        setDraftPermissions((prev) => {
            const next = { ...prev };
            for (const mod of matrixModules) {
                const row: Partial<Record<PermissionAction, boolean>> = { ...(next[mod.id] || {}) };
                for (const act of mod.applicableActions) {
                    row[act] = val;
                }
                next[mod.id] = row;
            }
            return next;
        });
        if (sectionFilter === 'All') {
            setDraftFinancial(buildEmptyFinancialPermissions(val));
        }
    };

    const copyIntoDraftFromRole = (sourceId: string) => {
        const src = roles.find((r) => r.id === sourceId);
        if (!src) return;
        setDraftPermissions({ ...buildEmptyPermissions(false), ...JSON.parse(JSON.stringify(src.permissions || {})) });
        setDraftFinancial({ ...buildEmptyFinancialPermissions(false), ...(src.financialPermissions || {}) });
        notify(`Loaded permissions from "${src.name}" into review buffer. Save Changes to apply.`);
    };

    const applyTemplateToDraft = (tplId: string) => {
        const tpl = templates.find((t) => t.id === tplId);
        if (!tpl) return;
        setDraftPermissions({ ...buildEmptyPermissions(false), ...JSON.parse(JSON.stringify(tpl.permissions || {})) });
        setDraftFinancial({ ...buildEmptyFinancialPermissions(false), ...(tpl.financialPermissions || {}) });
        notify(`Applied template "${tpl.name}" to review buffer. Save Changes to persist.`);
    };

    const discardMatrixDraft = () => {
        if (!selectedMatrixRole) return;
        setDraftPermissions({ ...buildEmptyPermissions(false), ...JSON.parse(JSON.stringify(selectedMatrixRole.permissions || {})) });
        setDraftFinancial({ ...buildEmptyFinancialPermissions(false), ...(selectedMatrixRole.financialPermissions || {}) });
        notify('Discarded unsaved matrix changes.');
    };

    const commitMatrixSave = async () => {
        if (!selectedMatrixRole) return;
        try {
            await api.put(`/admin/roles/${selectedMatrixRole.id}`, {
                permissions: draftPermissions,
                financialPermissions: draftFinancial,
            });
            window.dispatchEvent(new Event('rbac:updated'));
            notify(`Saved permission policy updates for "${selectedMatrixRole.name}".`);
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to save permission matrix.', 'error');
        }
    };

    // Role CRUD Actions
    const handleSaveRoleModal = async (payload: any, openMatrixAfterSave: boolean) => {
        let savedRole: RoleRecord | null = null;
        if (payload.id) {
            const res = await api.put(`/admin/roles/${payload.id}`, payload);
            savedRole = res.data?.data;
            notify(`Updated role "${payload.name}".`);
        } else {
            const res = await api.post('/admin/roles', payload);
            savedRole = res.data?.data;
            notify(`Created custom role "${payload.name}".`);
        }
        window.dispatchEvent(new Event('rbac:updated'));
        await loadAll();
        if (openMatrixAfterSave && savedRole?.id) {
            setSelectedRoleId(savedRole.id);
            setActiveTab('matrix');
        }
    };

    const handleDuplicateRole = async (role: RoleRecord) => {
        try {
            const res = await api.post(`/admin/roles/${role.id}/duplicate`, {});
            notify(`Duplicated "${role.name}" as "${res.data?.data?.name || 'Custom Copy'}".`);
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to duplicate role.', 'error');
        }
    };

    const handleToggleRoleStatus = async (role: RoleRecord) => {
        const nextStatus = role.status === 'Active' ? 'Inactive' : 'Active';
        try {
            await api.put(`/admin/roles/${role.id}`, { status: nextStatus });
            window.dispatchEvent(new Event('rbac:updated'));
            notify(`Role "${role.name}" marked ${nextStatus}.`);
            if (drawerRole?.id === role.id) setDrawerRole({ ...role, status: nextStatus });
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Could not update role status.', 'error');
        }
    };

    const confirmDeleteRole = async () => {
        if (!deleteTarget) return;
        try {
            await api.delete(`/admin/roles/${deleteTarget.id}`);
            notify(`Deleted custom role "${deleteTarget.name}".`);
            setDeleteTarget(null);
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to delete role.', 'error');
        }
    };

    // Role Assignment Handlers
    const handleAssignUsers = async (userIds: string[], roleName: string) => {
        try {
            const res = await api.post('/admin/roles/bulk-assign', { userIds, roleName });
            window.dispatchEvent(new Event('rbac:updated'));
            notify(res.data?.message || `Assigned "${roleName}" cleanly.`);
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to assign role.', 'error');
        }
    };

    const handleRemoveUserRole = async (userId: string) => {
        try {
            const res = await api.post('/admin/roles/remove-assignment', { userId, fallbackRole: 'Guest / Read Only' });
            window.dispatchEvent(new Event('rbac:updated'));
            notify(res.data?.message || 'User reverted to Guest / Read Only access.');
            await loadAll();
        } catch (err: any) {
            notify(err?.response?.data?.message || 'Failed to remove elevated role.', 'error');
        }
    };

    // Exports
    const handleExportPermissionsCSV = () => {
        const headers = ['Role Code', 'Role Name', 'Category', 'Type', 'Status', 'Module', ...PERMISSION_ACTION_DEFS.map((a) => a.label)];
        const rows: Array<Array<string | number>> = [];
        for (const role of roles) {
            for (const mod of BMS_MODULE_DEFS) {
                const modPerms = role.permissions?.[mod.id] || {};
                rows.push([
                    role.roleCode || '',
                    role.name,
                    role.category || role.roleType,
                    role.roleType,
                    role.status,
                    mod.id,
                    ...PERMISSION_ACTION_DEFS.map((a) => (mod.applicableActions.includes(a.key) ? (modPerms[a.key] ? 'YES' : 'NO') : 'N/A')),
                ]);
            }
        }
        exportToExcelCSV('sr-webworks-rbac-permissions.csv', headers, rows);
        setExportMenuOpen(false);
        notify('Exported complete RBAC permission matrix to CSV.');
    };

    const handleExportPermissionsPDF = () => {
        const target = selectedMatrixRole || roles[0];
        if (!target) return;
        const rowsHtml = BMS_MODULE_DEFS.map((mod) => {
            const row = target.permissions?.[mod.id] || {};
            const cols = PERMISSION_ACTION_DEFS.map((a) =>
                mod.applicableActions.includes(a.key) ? (row[a.key] ? '✓' : '—') : '·'
            );
            return `<tr><td><strong>${mod.id}</strong><br/><small>${mod.section}</small></td>${cols.map((c) => `<td style="text-align:center;">${c}</td>`).join('')}</tr>`;
        }).join('');
        printDocumentHTML(
            `RBAC Matrix — ${target.name}`,
            `
              <div class="header">
                <div>
                  <div class="brand">SR WEBWORKS — ENTERPRISE RBAC</div>
                  <div style="font-size:13px;color:#4a5568;">Permission Specification: ${target.name} (${target.roleCode || ''})</div>
                </div>
                <div class="meta">
                  <div>Type: ${target.roleType} • Status: ${target.status}</div>
                  <div>Exported: ${new Date().toLocaleString()}</div>
                </div>
              </div>
              <table>
                <thead>
                  <tr><th>BMS Module</th>${PERMISSION_ACTION_DEFS.map((a) => `<th style="text-align:center;">${a.label}</th>`).join('')}</tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            `
        );
        setExportMenuOpen(false);
    };

    const tabs: Array<{ id: RoleTab; label: string; count?: number }> = [
        { id: 'all', label: 'All Roles', count: roles.length },
        { id: 'system', label: 'System Roles', count: roles.filter((r) => r.roleType === 'System').length },
        { id: 'custom', label: 'Custom Roles', count: roles.filter((r) => r.roleType === 'Custom').length },
        { id: 'matrix', label: 'Permission Management' },
        { id: 'assignments', label: 'Role Assignments', count: users.length },
        { id: 'history', label: 'Access History', count: accessLogs.length },
    ];

    return (
        <div className="space-y-5 animate-slide-up pb-12">
            {toast && (
                <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-2xl ${toast.type === 'error' ? 'bg-[var(--bg-card)] border-rose-500/40 text-rose-300' : 'bg-[var(--bg-card)] border-[var(--color-primary)]/40 text-[var(--color-primary)]'}`}>
                    {toast.text}
                </div>
            )}

            {/* Page Header */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-5">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
                            <Shield className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                                Roles &amp; Permissions (RBAC)
                            </h1>
                            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                                Manage system roles, module-level permissions, employee access, security policies, and administrative privileges from one centralized location.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => { setEditingRole(null); setIsFormOpen(true); }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold cursor-pointer shadow-lg shadow-black/15"
                        >
                            <Plus className="w-4 h-4" /> Add Custom Role
                        </button>

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => { setExportMenuOpen((v) => !v); setMoreMenuOpen(false); }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                            >
                                <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export Permissions <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            {exportMenuOpen && (
                                <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl py-1.5 z-30 text-xs">
                                    <button type="button" onClick={handleExportPermissionsCSV} className="w-full px-3.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer">
                                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export Full Matrix (CSV)
                                    </button>
                                    <button type="button" onClick={handleExportPermissionsPDF} className="w-full px-3.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer">
                                        <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Print / PDF Role Matrix
                                    </button>
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={loadAll}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
                        </button>

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => { setMoreMenuOpen((v) => !v); setExportMenuOpen(false); }}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                title="More Actions"
                            >
                                <MoreVertical className="w-4 h-4" /> More
                            </button>
                            {moreMenuOpen && (
                                <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl py-1.5 z-30 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => { setCompareOpen(true); setMoreMenuOpen(false); }}
                                        className="w-full px-3.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer"
                                    >
                                        <GitCompare className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Compare Roles Side-by-Side
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setActiveTab('assignments'); setMoreMenuOpen(false); }}
                                        className="w-full px-3.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer"
                                    >
                                        <Users className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Manage Role Assignments
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery('');
                                            setStatusFilter('All');
                                            setCategoryFilter('All');
                                            setDeptFilter('All');
                                            setSectionFilter('All');
                                            setMoreMenuOpen(false);
                                        }}
                                        className="w-full px-3.5 py-2 text-left text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2 cursor-pointer"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* 6 Compact Dashboard KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {kpiStats.map((stat) => (
                        <div key={stat.label} className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3.5 py-3">
                            <div className="text-[11px] font-medium text-[var(--text-secondary)] truncate">{stat.label}</div>
                            <div className={`text-xl font-bold mt-1 ${stat.accent}`}>{loading ? '—' : stat.value}</div>
                            <div className="text-[10px] text-[var(--text-tertiary)] truncate mt-0.5">{stat.sub}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40 shadow-sm' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                    >
                        <span>{t.label}</span>
                        {t.count !== undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[10px] border border-[var(--border-color)]">
                                {t.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Content States */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div key={n} className="h-36 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse" />
                    ))}
                </div>
            ) : activeTab === 'matrix' ? (
                <div className="space-y-4">
                    {/* Role Selector & Toolbar */}
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="relative flex-1 min-w-[200px] max-w-xs text-xs">
                                <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    value={rolePickerQuery}
                                    onChange={(e) => setRolePickerQuery(e.target.value)}
                                    placeholder="Quick find role..."
                                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <select
                                    value=""
                                    onChange={(e) => { if (e.target.value) copyIntoDraftFromRole(e.target.value); }}
                                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                >
                                    <option value="">Copy Permissions From Role...</option>
                                    {roles.filter((r) => r.id !== selectedMatrixRole?.id).map((r) => (
                                        <option key={r.id} value={r.id}>{r.name}</option>
                                    ))}
                                </select>
                                <select
                                    value=""
                                    onChange={(e) => { if (e.target.value) applyTemplateToDraft(e.target.value); }}
                                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                >
                                    <option value="">Apply Role Template...</option>
                                    {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </select>
                                <button
                                    type="button"
                                    onClick={() => setCompareOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--hover-bg)] font-semibold cursor-pointer"
                                >
                                    <GitCompare className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Compare Roles
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto pt-1">
                            {filteredMatrixRolePills.map((r) => {
                                const active = selectedMatrixRole?.id === r.id;
                                return (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => setSelectedRoleId(r.id)}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${active ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                                    >
                                        <span>{r.name}</span>
                                        {r.status === 'Inactive' && <span className="text-[9px] opacity-75">(Off)</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Unsaved Permission Change Banner */}
                    {hasUnsavedMatrixChanges && selectedMatrixRole && (
                        <div className="sticky top-2 z-30 rounded-2xl border border-[var(--color-primary)]/45 bg-[var(--bg-card)] shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2.5 text-xs">
                                <span className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold">
                                    Unsaved Policy Changes
                                </span>
                                <span className="text-[var(--text-primary)] font-semibold">{selectedMatrixRole.name}:</span>
                                <span className="text-emerald-300 font-semibold">+{liveDiff.added.length} added</span>
                                <span className="text-rose-300 font-semibold">-{liveDiff.removed.length} removed</span>
                                <span className="text-[var(--text-secondary)]">across {liveDiff.affectedModules.length} area(s)</span>
                                {liveDiff.sensitiveChanged && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                                        <AlertTriangle className="w-3 h-3" /> Sensitive Change
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                                <button
                                    type="button"
                                    onClick={discardMatrixDraft}
                                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer"
                                >
                                    Reset Changes
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDiffModalOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                                >
                                    <Save className="w-3.5 h-3.5" /> Review &amp; Save Changes
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Main Permission Matrix Card */}
                    {selectedMatrixRole && (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                            <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-elevated)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                                            {selectedMatrixRole.roleCode || 'ROLE'}
                                        </span>
                                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                                            Permission Matrix: {selectedMatrixRole.name}
                                        </h3>
                                        <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">
                                            {selectedMatrixRole.roleType}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${draftFinancial.viewSalaryInfo ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border-amber-500/30'}`}>
                                            <Lock className="w-3 h-3 inline mr-1" />
                                            {draftFinancial.viewSalaryInfo ? 'Salary & Sensitive Financials: Authorized' : 'Salary & Sensitive Financials: Restricted'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">{selectedMatrixRole.description}</p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <select
                                        value={sectionFilter}
                                        onChange={(e) => setSectionFilter(e.target.value)}
                                        className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        {sections.map((s) => <option key={s} value={s}>{s === 'All' ? 'All BMS Sections' : s}</option>)}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => setAllVisibleModules(true)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--hover-bg)] font-semibold cursor-pointer"
                                    >
                                        <CheckSquare className="w-3.5 h-3.5" /> Select All
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAllVisibleModules(false)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-rose-300 font-semibold cursor-pointer"
                                    >
                                        <Square className="w-3.5 h-3.5" /> Clear
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDrawerRole(selectedMatrixRole)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer"
                                    >
                                        <Eye className="w-3.5 h-3.5" /> Role Profile
                                    </button>
                                </div>
                            </div>

                            {/* Responsive Scrollable Sticky Matrix Table */}
                            <div className="overflow-auto max-h-[540px]">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="sticky top-0 z-20 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)]">
                                        <tr>
                                            <th className="py-3 px-4 sticky left-0 z-30 bg-[var(--bg-elevated)] border-r border-[var(--border-color)] min-w-[230px]">
                                                BMS Module
                                            </th>
                                            {PERMISSION_ACTION_DEFS.map((a) => (
                                                <th key={a.key} className="py-3 px-3 text-center whitespace-nowrap" title={a.tooltip}>
                                                    <span className="cursor-help border-b border-dotted border-[var(--text-tertiary)]/50">{a.label}</span>
                                                </th>
                                            ))}
                                            <th className="py-3 px-3 text-right whitespace-nowrap">Row</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border-color)]">
                                        {matrixModules.map((mod, idx) => {
                                            const prevSection = idx > 0 ? matrixModules[idx - 1].section : null;
                                            const showSectionHeader = mod.section !== prevSection;
                                            const modPerms = draftPermissions[mod.id] || {};
                                            const allRowChecked = mod.applicableActions.every((a) => Boolean(modPerms[a]));
                                            return (
                                                <React.Fragment key={mod.id}>
                                                    {showSectionHeader && (
                                                        <tr className="bg-[var(--bg-main)]/75">
                                                            <td colSpan={10} className="py-2 px-4 text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                                                {mod.section}
                                                            </td>
                                                        </tr>
                                                    )}
                                                    <tr className="hover:bg-[var(--bg-elevated)]/40 group">
                                                        <td className="py-2.5 px-4 sticky left-0 z-10 bg-[var(--bg-card)] group-hover:bg-[var(--bg-elevated)]/90 border-r border-[var(--border-color)]">
                                                            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                                                                <span>{mod.id}</span>
                                                                {mod.sensitive && (
                                                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[9px] font-bold uppercase">
                                                                        Restricted
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[10px] text-[var(--text-tertiary)] truncate max-w-[220px]" title={mod.description}>
                                                                {mod.description}
                                                            </div>
                                                        </td>
                                                        {PERMISSION_ACTION_DEFS.map((act) => {
                                                            const applicable = mod.applicableActions.includes(act.key);
                                                            const enabled = Boolean(modPerms[act.key]);
                                                            return (
                                                                <td key={act.key} className="py-2.5 px-3 text-center">
                                                                    {applicable ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => toggleDraftCell(mod.id, act.key)}
                                                                            title={`${mod.id} • ${act.label}: ${act.tooltip}`}
                                                                            aria-label={`${mod.id} ${act.label}`}
                                                                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center border transition-all cursor-pointer ${enabled ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-tertiary)] hover:border-white/25'}`}
                                                                        >
                                                                            {enabled ? <Check className="w-4 h-4" /> : '—'}
                                                                        </button>
                                                                    ) : (
                                                                        <span title="Not applicable to this module" className="text-[11px] text-[var(--text-tertiary)]/40 select-none">
                                                                            ·
                                                                        </span>
                                                                    )}
                                                                </td>
                                                            );
                                                        })}
                                                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                            <button
                                                                type="button"
                                                                onClick={() => setModuleRowAll(mod.id, mod.applicableActions, !allRowChecked)}
                                                                className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                                                            >
                                                                {allRowChecked ? 'Clear' : 'All'}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                </React.Fragment>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Granular Financial & Salary Security Controls */}
                    {selectedMatrixRole && (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-color)]">
                                <div>
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                                        <Lock className="w-4 h-4 text-amber-300" /> Advanced Financial, Payroll &amp; Segregation Controls
                                    </h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                        Enforces least-privilege separation between transaction creators and financial approvers, plus strict salary visibility locks.
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold shrink-0">
                                    Segregation of Duties Enforced
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                                {FINANCIAL_PERMISSION_DEFS.map((def) => {
                                    const active = Boolean(draftFinancial[def.key as FinancialPermissionKey]);
                                    return (
                                        <button
                                            key={def.key}
                                            type="button"
                                            onClick={() =>
                                                setDraftFinancial((prev) => ({ ...prev, [def.key]: !active }))
                                            }
                                            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${active ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] hover:border-white/20'}`}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-xs font-semibold text-[var(--text-primary)]">{def.label}</span>
                                                    {def.restricted && (
                                                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[9px] font-bold uppercase">
                                                            Restricted
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-[var(--text-secondary)] mt-1">{def.description}</p>
                                            </div>
                                            <span className={`w-6 h-6 rounded-lg shrink-0 inline-flex items-center justify-center border ${active ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-tertiary)]'}`}>
                                                {active ? <Check className="w-3.5 h-3.5" /> : '—'}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            ) : activeTab === 'assignments' ? (
                <RoleAssignmentsTab
                    users={users}
                    employees={employees}
                    roles={roles}
                    departments={departments}
                    designations={designations}
                    onAssignUsers={handleAssignUsers}
                    onRemoveUserRole={handleRemoveUserRole}
                    onPreviewRole={(roleName) => {
                        const match = roles.find((r) => r.name.toLowerCase() === String(roleName || '').toLowerCase());
                        if (match) setDrawerRole(match);
                        else notify(`No detailed role profile found for "${roleName}".`, 'error');
                    }}
                />
            ) : activeTab === 'history' ? (
                <AccessHistoryTab logs={accessLogs} roles={roles} />
            ) : (
                <div className="space-y-4">
                    {/* Directory Search, Filters & Sort Bar */}
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
                            <div className="relative lg:col-span-2">
                                <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search role name, ID, department..."
                                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                />
                            </div>
                            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Category: All</option>
                                {ROLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Status: All</option>
                                <option value="Active">Active Only</option>
                                <option value="Inactive">Inactive Only</option>
                            </select>
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="priority">Sort: Priority</option>
                                <option value="name">Sort: Name (A–Z)</option>
                                <option value="users">Sort: Assigned Users</option>
                                <option value="created">Sort: Created Date</option>
                            </select>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCompareOpen(true)}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--hover-bg)] font-semibold cursor-pointer"
                                >
                                    <GitCompare className="w-3.5 h-3.5" /> Compare
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setStatusFilter('All');
                                        setCategoryFilter('All');
                                        setDeptFilter('All');
                                    }}
                                    title="Clear Filters"
                                    className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {directoryRoles.length === 0 ? (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center space-y-3">
                            <Sparkles className="w-8 h-8 text-[var(--color-primary)] mx-auto" />
                            <div className="text-sm font-bold text-[var(--text-primary)]">
                                {activeTab === 'custom' ? 'No custom roles matching your filters yet' : 'No roles match these filters'}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                                {activeTab === 'custom'
                                    ? 'Create a tailored custom role or clone any predefined system role to customize permissions cleanly.'
                                    : 'Try adjusting your search or clearing active filters.'}
                            </p>
                            <button
                                type="button"
                                onClick={() => { setEditingRole(null); setIsFormOpen(true); }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
                            >
                                <Plus className="w-4 h-4" /> Create Custom Role
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {directoryRoles.map((role) => {
                                const stats = countRolePermissions(role);
                                const assignedCount = getRoleUserCount(role);
                                return (
                                    <div key={role.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/40 transition-all p-5 flex flex-col justify-between space-y-4">
                                        <div className="space-y-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                                                        {role.roleCode || 'ROLE'}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">
                                                        {role.roleType}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[10px]">
                                                        {role.category || 'Custom'}
                                                    </span>
                                                </div>
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border shrink-0 ${role.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
                                                    {role.status}
                                                </span>
                                            </div>

                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => setDrawerRole(role)}
                                                    className="text-left text-base font-bold text-[var(--text-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                                                >
                                                    {role.name}
                                                </button>
                                                <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                                                    {role.description || 'Custom enterprise permission profile'}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                                                <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                                    <div className="text-[10px] text-[var(--text-tertiary)]">Users</div>
                                                    <div className="font-bold text-[var(--text-primary)]">{assignedCount}</div>
                                                </div>
                                                <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                                    <div className="text-[10px] text-[var(--text-tertiary)]">Modules</div>
                                                    <div className="font-bold text-[var(--color-primary)]">{stats.modulesEnabled}/{BMS_MODULE_DEFS.length}</div>
                                                </div>
                                                <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                                    <div className="text-[10px] text-[var(--text-tertiary)]">Restricted</div>
                                                    <div className="font-bold text-amber-300">{stats.restrictedEnabled}</div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between pt-3 border-t border-[var(--border-color)] text-xs">
                                            <button
                                                type="button"
                                                onClick={() => setDrawerRole(role)}
                                                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer"
                                            >
                                                <Eye className="w-3.5 h-3.5" /> Inspect
                                            </button>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => { setSelectedRoleId(role.id); setActiveTab('matrix'); }}
                                                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--hover-bg)] font-semibold cursor-pointer"
                                                >
                                                    Matrix
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDuplicateRole(role)}
                                                    title="Duplicate as Custom Role"
                                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                                                >
                                                    <Copy className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => { setEditingRole(role); setIsFormOpen(true); }}
                                                    title="Edit Role"
                                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                                {role.name !== 'Super Admin' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleRoleStatus(role)}
                                                        title={role.status === 'Active' ? 'Deactivate Role' : 'Activate Role'}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-amber-300 hover:bg-[var(--bg-elevated)] cursor-pointer"
                                                    >
                                                        <Power className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {role.roleType !== 'System' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(role)}
                                                        title="Delete Custom Role"
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 hover:bg-[var(--bg-elevated)] cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Modals & Drawers */}
            <RoleFormModal
                open={isFormOpen}
                editingRole={editingRole}
                existingRoles={roles}
                templates={templates}
                departments={departments}
                designations={designations}
                onClose={() => setIsFormOpen(false)}
                onSave={handleSaveRoleModal}
            />

            <RoleDetailDrawer
                role={drawerRole}
                users={users}
                onClose={() => setDrawerRole(null)}
                onEdit={(r) => { setEditingRole(r); setIsFormOpen(true); }}
                onOpenMatrix={(r) => { setSelectedRoleId(r.id); setActiveTab('matrix'); }}
                onDuplicate={handleDuplicateRole}
                onToggleStatus={handleToggleRoleStatus}
            />

            <CompareRolesModal
                open={compareOpen}
                roles={roles}
                initialSelectedIds={selectedMatrixRole ? [selectedMatrixRole.id, roles.find((r) => r.id !== selectedMatrixRole.id)?.id || ''].filter(Boolean) : undefined}
                onClose={() => setCompareOpen(false)}
            />

            <PermissionDiffModal
                open={diffModalOpen}
                role={selectedMatrixRole}
                diff={liveDiff}
                affectedUserCount={selectedMatrixRole ? getRoleUserCount(selectedMatrixRole) : 0}
                onClose={() => setDiffModalOpen(false)}
                onDiscard={discardMatrixDraft}
                onConfirmSave={commitMatrixSave}
            />

            {/* Safe Delete Confirmation Modal */}
            {deleteTarget && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setDeleteTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center shrink-0">
                                    <AlertTriangle className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Custom Role?</h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        You are about to permanently remove <strong className="text-[var(--text-primary)]">{deleteTarget.name}</strong> ({deleteTarget.roleCode}). This action is logged in the immutable security audit history.
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2.5 pt-2">
                                <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
                                    Cancel
                                </button>
                                <button type="button" onClick={confirmDeleteRole} className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-xs font-semibold text-rose-300 hover:bg-rose-500/30 cursor-pointer">
                                    Delete Role
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
