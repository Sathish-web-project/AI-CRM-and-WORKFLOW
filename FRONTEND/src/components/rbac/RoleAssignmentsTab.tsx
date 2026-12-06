import React, { useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import {
    Search,
    Users,
    Eye,
    UserCheck,
    UserMinus,
    Info,
    X,
    CheckSquare,
    RotateCcw,
} from 'lucide-react';
import { CRMUserRecord, RoleRecord } from './rbacTypes';

interface RoleAssignmentsTabProps {
    users: CRMUserRecord[];
    employees: any[];
    roles: RoleRecord[];
    departments: string[];
    designations: string[];
    onAssignUsers: (userIds: string[], roleName: string) => Promise<void>;
    onRemoveUserRole: (userId: string) => Promise<void>;
    onPreviewRole: (roleName: string) => void;
}

export default function RoleAssignmentsTab({
    users,
    employees,
    roles,
    departments,
    designations,
    onAssignUsers,
    onRemoveUserRole,
    onPreviewRole,
}: RoleAssignmentsTabProps) {
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [desigFilter, setDesigFilter] = useState('All');
    const [roleFilter, setRoleFilter] = useState('All');
    const [empStatusFilter, setEmpStatusFilter] = useState('All');
    const [accessStatusFilter, setAccessStatusFilter] = useState('All');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [bulkRole, setBulkRole] = useState('');
    const [busyId, setBusyId] = useState<string | null>(null);
    const [profileModalUser, setProfileModalUser] = useState<any | null>(null);

    const enrichedUsers = useMemo(() => {
        return users.map((u) => {
            const matchedEmp =
                employees.find((e) => e.id && e.id === u.employeeId) ||
                employees.find((e) => e.email && u.email && e.email.toLowerCase() === u.email.toLowerCase()) ||
                null;
            const accessStatus = u.status || (u.isActive ? 'Active' : 'Inactive');
            const empStatus = matchedEmp?.status || accessStatus;
            const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || matchedEmp?.fullName || u.username || u.email;
            return {
                ...u,
                employeeCode: matchedEmp?.employeeCode || u.employeeId || `USR-${String(u.id).slice(0, 6).toUpperCase()}`,
                displayName: fullName,
                departmentName: u.department || matchedEmp?.department || 'Unassigned',
                designationName: u.designation || matchedEmp?.designation || 'Unassigned',
                empStatus,
                accessStatus,
                assignedBy: 'Admin',
                assignedDate: u.updatedAt || u.createdAt || '',
                matchedEmp,
            };
        });
    }, [users, employees]);

    const filteredRows = useMemo(() => {
        return enrichedUsers.filter((row) => {
            if (search.trim()) {
                const hay = `${row.employeeCode} ${row.displayName} ${row.email} ${row.departmentName} ${row.designationName} ${row.role}`.toLowerCase();
                if (!hay.includes(search.toLowerCase())) return false;
            }
            if (deptFilter !== 'All' && row.departmentName.toLowerCase() !== deptFilter.toLowerCase()) return false;
            if (desigFilter !== 'All' && row.designationName.toLowerCase() !== desigFilter.toLowerCase()) return false;
            if (roleFilter !== 'All' && String(row.role || '').toLowerCase() !== roleFilter.toLowerCase()) return false;
            if (empStatusFilter !== 'All' && row.empStatus.toLowerCase() !== empStatusFilter.toLowerCase()) return false;
            if (accessStatusFilter !== 'All' && row.accessStatus.toLowerCase() !== accessStatusFilter.toLowerCase()) return false;
            return true;
        });
    }, [enrichedUsers, search, deptFilter, desigFilter, roleFilter, empStatusFilter, accessStatusFilter]);

    const activeRoles = useMemo(() => roles.filter((r) => r.status === 'Active'), [roles]);

    const toggleSelectAllVisible = () => {
        const visibleIds = filteredRows.map((r) => r.id);
        const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
        setSelectedIds(allSelected ? [] : visibleIds);
    };

    const toggleOne = (id: string) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleBulkAssign = async () => {
        if (!bulkRole || selectedIds.length === 0) return;
        setBusyId('bulk');
        try {
            await onAssignUsers(selectedIds, bulkRole);
            setSelectedIds([]);
            setBulkRole('');
        } finally {
            setBusyId(null);
        }
    };

    const clearFilters = () => {
        setSearch('');
        setDeptFilter('All');
        setDesigFilter('All');
        setRoleFilter('All');
        setEmpStatusFilter('All');
        setAccessStatusFilter('All');
    };

    return (
        <div className="space-y-4">
            {/* Explicit Role vs Designation Policy Notice */}
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 text-xs text-[var(--text-primary)]">
                <Info className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" />
                <div>
                    <strong className="text-[var(--color-primary)]">Role vs. Designation Separation:</strong> Job titles (e.g., <em>Software Developer</em>) do not automatically grant BMS system privileges. Every employee requires an explicit authorized RBAC role assignment here.
                </div>
            </div>

            {/* Filter Toolbar */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
                    <div className="relative lg:col-span-2">
                        <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search ID, employee, email..."
                            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                    </div>
                    <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        <option value="All">Department: All</option>
                        {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select value={desigFilter} onChange={(e) => setDesigFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        <option value="All">Designation: All</option>
                        {designations.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                        <option value="All">Role: All</option>
                        {roles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                    </select>
                    <div className="flex gap-2">
                        <select value={accessStatusFilter} onChange={(e) => setAccessStatusFilter(e.target.value)} className="flex-1 px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                            <option value="All">Access: All</option>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Pending">Pending</option>
                            <option value="Suspended">Suspended</option>
                        </select>
                        <button type="button" onClick={clearFilters} title="Clear Filters" className="px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                            <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {/* Bulk Assignment Bar */}
                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-color)] text-xs">
                        <div className="flex items-center gap-2 font-semibold text-[var(--color-primary)]">
                            <CheckSquare className="w-4 h-4" /> {selectedIds.length} user(s) selected for batch role assignment
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                value={bulkRole}
                                onChange={(e) => setBulkRole(e.target.value)}
                                className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                            >
                                <option value="">Select role to assign...</option>
                                {activeRoles.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                            </select>
                            <button
                                type="button"
                                disabled={!bulkRole || busyId === 'bulk'}
                                onClick={handleBulkAssign}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-50"
                            >
                                <UserCheck className="w-3.5 h-3.5" /> Assign Role
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Assignments Table */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)]">
                            <tr>
                                <th className="py-3 px-3 w-9">
                                    <input
                                        type="checkbox"
                                        checked={filteredRows.length > 0 && filteredRows.every((r) => selectedIds.includes(r.id))}
                                        onChange={toggleSelectAllVisible}
                                        className="accent-[var(--color-primary)] cursor-pointer"
                                    />
                                </th>
                                <th className="py-3 px-3">Employee ID</th>
                                <th className="py-3 px-3">Employee Name</th>
                                <th className="py-3 px-3">Email</th>
                                <th className="py-3 px-3">Department</th>
                                <th className="py-3 px-3">Designation</th>
                                <th className="py-3 px-3">Assigned Role</th>
                                <th className="py-3 px-3">Access Status</th>
                                <th className="py-3 px-3">Assigned Date</th>
                                <th className="py-3 px-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                            {filteredRows.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="py-10 text-center text-[var(--text-secondary)]">
                                        No users match the selected filters.
                                    </td>
                                </tr>
                            ) : (
                                filteredRows.map((row) => (
                                    <tr key={row.id} className="hover:bg-[var(--bg-elevated)]/40">
                                        <td className="py-3 px-3">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(row.id)}
                                                onChange={() => toggleOne(row.id)}
                                                className="accent-[var(--color-primary)] cursor-pointer"
                                            />
                                        </td>
                                        <td className="py-3 px-3 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap">{row.employeeCode}</td>
                                        <td className="py-3 px-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">{row.displayName}</td>
                                        <td className="py-3 px-3 text-[var(--text-secondary)]">{row.email}</td>
                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">{row.departmentName}</td>
                                        <td className="py-3 px-3 text-[var(--text-secondary)] whitespace-nowrap">{row.designationName}</td>
                                        <td className="py-3 px-3">
                                            <select
                                                disabled={busyId === row.id}
                                                value={roles.find((r) => r.name.toLowerCase() === String(row.role || '').toLowerCase())?.name || row.role}
                                                onChange={async (e) => {
                                                    setBusyId(row.id);
                                                    try {
                                                        await onAssignUsers([row.id], e.target.value);
                                                    } finally {
                                                        setBusyId(null);
                                                    }
                                                }}
                                                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] font-semibold min-w-[145px]"
                                            >
                                                {roles.map((r) => (
                                                    <option key={r.id} value={r.name} disabled={r.status === 'Inactive'}>
                                                        {r.name}{r.status === 'Inactive' ? ' (Inactive)' : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${row.accessStatus === 'Active' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
                                                {row.accessStatus}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3 text-[var(--text-tertiary)] whitespace-nowrap">
                                            {row.assignedDate ? new Date(row.assignedDate).toLocaleDateString() : '—'}
                                        </td>
                                        <td className="py-3 px-3 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => onPreviewRole(row.role)}
                                                    title="View Assigned Role Permissions"
                                                    className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setProfileModalUser(row)}
                                                    title="View Employee & Account Profile"
                                                    className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                                >
                                                    <Users className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyId === row.id}
                                                    onClick={async () => {
                                                        setBusyId(row.id);
                                                        try {
                                                            await onRemoveUserRole(row.id);
                                                        } finally {
                                                            setBusyId(null);
                                                        }
                                                    }}
                                                    title="Revert Access to Guest / Read Only"
                                                    className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-rose-300 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50"
                                                >
                                                    <UserMinus className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Quick Employee Profile Modal */}
            {profileModalUser && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setProfileModalUser(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
                            <div className="px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                                <h3 className="text-sm font-bold text-[var(--text-primary)]">Employee Access Profile</h3>
                                <button type="button" onClick={() => setProfileModalUser(null)} className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="p-5 space-y-3 text-xs">
                                <div className="grid grid-cols-2 gap-2.5">
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Employee ID</div>
                                        <div className="font-mono font-semibold text-[var(--text-primary)] mt-0.5">{profileModalUser.employeeCode}</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">System Role</div>
                                        <div className="font-semibold text-[var(--color-primary)] mt-0.5">{profileModalUser.role}</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Department</div>
                                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">{profileModalUser.departmentName}</div>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Designation</div>
                                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">{profileModalUser.designationName}</div>
                                    </div>
                                </div>
                                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Name:</span><span className="font-semibold text-[var(--text-primary)]">{profileModalUser.displayName}</span></div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Email:</span><span className="text-[var(--text-primary)]">{profileModalUser.email}</span></div>
                                    <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Account Status:</span><span className="text-[var(--text-primary)]">{profileModalUser.accessStatus}</span></div>
                                    {profileModalUser.matchedEmp?.workLocation && (
                                        <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Work Location:</span><span className="text-[var(--text-primary)]">{profileModalUser.matchedEmp.workLocation}</span></div>
                                    )}
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const r = profileModalUser.role;
                                            setProfileModalUser(null);
                                            onPreviewRole(r);
                                        }}
                                        className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                                    >
                                        Preview Role Permissions
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
