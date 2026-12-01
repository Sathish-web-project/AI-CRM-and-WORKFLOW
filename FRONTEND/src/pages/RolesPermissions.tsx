import React, { useState, useEffect, useMemo } from 'react';
import ModalPortal from '../components/ModalPortal';
import { Shield, Plus, Check, X, Trash2, Edit3, Users, History, Lock } from 'lucide-react';
import api from '../utils/api';
import { CRM_MODULES, PermissionAction, RolePermissionMatrix } from '../utils/rbac';

type RoleTab = 'all' | 'system' | 'custom' | 'matrix' | 'assignments' | 'history';

interface RoleRecord {
    id: string;
    name: string;
    description: string;
    roleType: 'System' | 'Custom';
    permissions: RolePermissionMatrix;
    assignedUsers: string[];
    status: 'Active' | 'Inactive';
}

const ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'approve'];

function buildEmptyMatrix(defaultVal = false): RolePermissionMatrix {
    const m: RolePermissionMatrix = {};
    CRM_MODULES.forEach((mod) => {
        m[mod] = { view: defaultVal, create: defaultVal, edit: defaultVal, delete: defaultVal, approve: false };
    });
    return m;
}

export default function RolesPermissions() {
    const [roles, setRoles] = useState<RoleRecord[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [accessLogs, setAccessLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<RoleTab>('matrix');
    const [selectedRoleId, setSelectedRoleId] = useState<string>('');

    // Add / Edit Role modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
    const [formName, setFormName] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formType, setFormType] = useState<'System' | 'Custom'>('Custom');
    const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Active');
    const [formPermissions, setFormPermissions] = useState<RolePermissionMatrix>(() => buildEmptyMatrix(false));
    const [formAssignedUsers, setFormAssignedUsers] = useState<string[]>([]);
    const [toast, setToast] = useState<string | null>(null);

    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 3500);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [rRes, uRes, lRes] = await Promise.allSettled([
                api.get('/admin/roles'),
                api.get('/admin/users'),
                api.get('/admin/access-logs')
            ]);
            if (rRes.status === 'fulfilled' && rRes.value.data?.success) {
                const list = rRes.value.data.data || [];
                setRoles(list);
                if (!selectedRoleId && list.length > 0) setSelectedRoleId(list[0].id);
            }
            if (uRes.status === 'fulfilled' && uRes.value.data?.success) setUsers(uRes.value.data.data || []);
            if (lRes.status === 'fulfilled' && lRes.value.data?.success) setAccessLogs(lRes.value.data.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedMatrixRole = useMemo(
        () => roles.find((r) => r.id === selectedRoleId) || roles[0] || null,
        [roles, selectedRoleId]
    );

    const filteredRoles = useMemo(() => {
        if (activeTab === 'system') return roles.filter((r) => r.roleType === 'System');
        if (activeTab === 'custom') return roles.filter((r) => r.roleType === 'Custom');
        return roles;
    }, [roles, activeTab]);

    const handleToggleMatrixCell = async (role: RoleRecord, moduleName: string, action: PermissionAction) => {
        const currentMod = role.permissions?.[moduleName] || { view: false, create: false, edit: false, delete: false, approve: false };
        const nextPermissions: RolePermissionMatrix = {
            ...role.permissions,
            [moduleName]: { ...currentMod, [action]: !currentMod[action] }
        };
        setRoles((prev) => prev.map((r) => (r.id === role.id ? { ...r, permissions: nextPermissions } : r)));
        await api.put(`/admin/roles/${role.id}`, { permissions: nextPermissions });
        showToast(`Updated "${role.name}" permission: ${moduleName} → ${action.toUpperCase()}`);
    };

    const openCreateModal = () => {
        setEditingRole(null);
        setFormName('');
        setFormDesc('');
        setFormType('Custom');
        setFormStatus('Active');
        setFormPermissions(buildEmptyMatrix(false));
        setFormAssignedUsers([]);
        setIsFormOpen(true);
    };

    const openEditModal = (role: RoleRecord) => {
        setEditingRole(role);
        setFormName(role.name);
        setFormDesc(role.description);
        setFormType(role.roleType);
        setFormStatus(role.status);
        setFormPermissions({ ...buildEmptyMatrix(false), ...(role.permissions || {}) });
        setFormAssignedUsers(role.assignedUsers || []);
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formName.trim()) return;
        const payload = {
            name: formName.trim(),
            description: formDesc.trim(),
            roleType: formType,
            status: formStatus,
            permissions: formPermissions,
            assignedUsers: formAssignedUsers
        };
        if (editingRole) {
            await api.put(`/admin/roles/${editingRole.id}`, payload);
            showToast(`Updated role "${formName}".`);
        } else {
            await api.post('/admin/roles', payload);
            showToast(`Created role "${formName}".`);
        }
        setIsFormOpen(false);
        loadAll();
    };

    const tabs: Array<{ id: RoleTab; label: string; count?: number }> = [
        { id: 'all', label: 'All Roles', count: roles.length },
        { id: 'system', label: 'System Roles', count: roles.filter((r) => r.roleType === 'System').length },
        { id: 'custom', label: 'Custom Roles', count: roles.filter((r) => r.roleType === 'Custom').length },
        { id: 'matrix', label: 'Permission Management' },
        { id: 'assignments', label: 'Role Assignments' },
        { id: 'history', label: 'Access History', count: accessLogs.length }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-indigo-950/95 border border-indigo-500/40 text-indigo-100 text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                        <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Roles & Permissions (RBAC)</h1>
                        <p className="text-sm text-slate-400">
                            Module & action-level permission matrix enforced across frontend views and backend APIs
                        </p>
                    </div>
                </div>
                <button onClick={openCreateModal} className="self-start lg:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add Custom Role
                </button>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                            activeTab === t.id ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-[#0D1117] text-slate-400 border-white/5 hover:text-white'
                        }`}
                    >
                        <span>{t.label}</span>
                        {t.count !== undefined && <span className="px-1.5 py-0.5 rounded bg-white/5 text-[11px]">{t.count}</span>}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-12 text-center text-slate-400">Loading RBAC matrix...</div>
            ) : activeTab === 'matrix' ? (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {roles.map((r) => (
                            <button
                                key={r.id}
                                onClick={() => setSelectedRoleId(r.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                                    selectedMatrixRole?.id === r.id
                                        ? 'bg-indigo-600 text-white border-indigo-500'
                                        : 'bg-[#11161F] text-slate-300 border-white/10 hover:border-white/20'
                                }`}
                            >
                                {r.name}
                            </button>
                        ))}
                    </div>

                    {selectedMatrixRole && (
                        <div className="rounded-2xl border border-white/10 bg-[#11161F] overflow-hidden">
                            <div className="p-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0D1117]">
                                <div>
                                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                        Permission Matrix: {selectedMatrixRole.name}
                                        <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-indigo-300">{selectedMatrixRole.roleType}</span>
                                    </h3>
                                    <p className="text-xs text-slate-400">{selectedMatrixRole.description}</p>
                                </div>
                                <div className="text-xs text-amber-300 flex items-center gap-1.5">
                                    <Lock className="w-3.5 h-3.5" />
                                    {['Super Admin', 'Admin', 'HR Manager', 'Accountant'].includes(selectedMatrixRole.name)
                                        ? 'Salary & Financial Data: Visible'
                                        : 'Salary & Sensitive Financials: Restricted'}
                                </div>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400 bg-[#0D1117]">
                                            <th className="py-3 px-4">CRM Module</th>
                                            {ACTIONS.map((a) => (
                                                <th key={a} className="py-3 px-4 text-center capitalize">{a}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5 text-xs">
                                        {CRM_MODULES.map((mod) => {
                                            const modPerms = selectedMatrixRole.permissions?.[mod] || { view: false, create: false, edit: false, delete: false, approve: false };
                                            return (
                                                <tr key={mod} className="hover:bg-white/[0.02]">
                                                    <td className="py-3 px-4 font-semibold text-white">{mod}</td>
                                                    {ACTIONS.map((act) => {
                                                        const enabled = Boolean(modPerms[act]);
                                                        return (
                                                            <td key={act} className="py-3 px-4 text-center">
                                                                <button
                                                                    onClick={() => handleToggleMatrixCell(selectedMatrixRole, mod, act)}
                                                                    className={`w-7 h-7 rounded-lg inline-flex items-center justify-center border transition-all ${
                                                                        enabled
                                                                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                                                            : 'bg-[#0D1117] border-white/10 text-slate-600 hover:border-white/25'
                                                                    }`}
                                                                >
                                                                    {enabled ? <Check className="w-4 h-4" /> : '—'}
                                                                </button>
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            ) : activeTab === 'assignments' ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-white">User-to-Role Assignments</h3>
                    {users.length === 0 ? (
                        <p className="text-xs text-slate-400">No CRM users found yet.</p>
                    ) : (
                        users.map((u) => (
                            <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[#0D1117] border border-white/10 text-xs">
                                <div>
                                    <div className="font-semibold text-white">{u.firstName} {u.lastName} ({u.email})</div>
                                    <div className="text-slate-400">Current Role: <span className="text-indigo-300 font-semibold">{u.role}</span></div>
                                </div>
                                <select
                                    value={u.role}
                                    onChange={async (e) => {
                                        await api.put(`/admin/users/${u.id}`, { role: e.target.value });
                                        showToast(`Assigned "${e.target.value}" to ${u.email}`);
                                        loadAll();
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#11161F] border border-white/10 text-white"
                                >
                                    {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                                </select>
                            </div>
                        ))
                    )}
                </div>
            ) : activeTab === 'history' ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-2.5 text-xs">
                    <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2"><History className="w-4 h-4 text-indigo-400" /> Security & Access Audit Logs</h3>
                    {accessLogs.length === 0 ? (
                        <p className="text-slate-400">No access logs recorded yet.</p>
                    ) : (
                        accessLogs.map((log) => (
                            <div key={log.id} className="flex justify-between p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                <div>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${log.status === 'Denied' ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                                        {log.status}
                                    </span>
                                    <span className="font-semibold text-white">{log.module} • {log.action}</span>
                                    <div className="text-slate-400 mt-1">{log.details}</div>
                                </div>
                                <div className="text-right text-slate-500">
                                    <div>Role: {log.role}</div>
                                    <div>{new Date(log.createdAt).toLocaleString()}</div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredRoles.map((role) => {
                        const enabledModules = Object.entries(role.permissions || {}).filter(([, p]) => p?.view).length;
                        return (
                            <div key={role.id} className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold uppercase">{role.roleType} Role</span>
                                        <h3 className="text-base font-bold text-white mt-1.5">{role.name}</h3>
                                    </div>
                                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">{role.status}</span>
                                </div>
                                <p className="text-xs text-slate-300">{role.description}</p>
                                <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs text-slate-400">
                                    <span>{enabledModules} / {CRM_MODULES.length} modules accessible</span>
                                    <div className="flex gap-1.5">
                                        <button onClick={() => { setSelectedRoleId(role.id); setActiveTab('matrix'); }} className="px-2.5 py-1 rounded bg-white/5 text-indigo-300 hover:bg-white/10">Matrix</button>
                                        <button onClick={() => openEditModal(role)} className="p-1.5 text-slate-400 hover:text-white"><Edit3 className="w-4 h-4" /></button>
                                        {role.roleType !== 'System' && (
                                            <button onClick={async () => { await api.delete(`/admin/roles/${role.id}`); loadAll(); }} className="p-1.5 text-slate-400 hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ADD / EDIT ROLE MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#11161F] border border-white/10 shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#11161F]/95 backdrop-blur border-b border-white/10">
                            <h2 className="text-lg font-bold text-white">{editingRole ? `Edit Role: ${editingRole.name}` : 'Add Custom Role'}</h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Role Name *</label>
                                    <input required value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Regional Operations Lead" className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Inactive')} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1">Role Description</label>
                                <textarea rows={2} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                            </div>

                            <div className="rounded-xl border border-white/10 bg-[#0D1117] p-4">
                                <div className="text-xs font-semibold text-white mb-2">Select Module Permissions</div>
                                <div className="max-h-60 overflow-y-auto space-y-1.5 text-xs">
                                    {CRM_MODULES.map((mod) => (
                                        <div key={mod} className="grid grid-cols-6 items-center py-1.5 border-b border-white/5 last:border-0">
                                            <span className="col-span-1 font-medium text-slate-200 truncate pr-2">{mod}</span>
                                            {ACTIONS.map((act) => (
                                                <label key={act} className="flex items-center justify-center gap-1 cursor-pointer text-slate-400">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(formPermissions[mod]?.[act])}
                                                        onChange={() =>
                                                            setFormPermissions((prev) => ({
                                                                ...prev,
                                                                [mod]: { ...prev[mod], [act]: !prev[mod]?.[act] }
                                                            }))
                                                        }
                                                    />
                                                    <span className="capitalize text-[10px]">{act}</span>
                                                </label>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-slate-300">Cancel</button>
                                <button type="submit" className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-sm font-semibold text-white">Save Role</button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
