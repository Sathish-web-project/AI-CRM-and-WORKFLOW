import React, { useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import {
    X,
    Shield,
    Users,
    Lock,
    Check,
    Copy,
    Edit3,
    Grid3X3,
    Eye,
    Clock,
    Power,
} from 'lucide-react';
import {
    BMS_MODULE_DEFS,
    FINANCIAL_PERMISSION_DEFS,
    PERMISSION_ACTION_DEFS,
    buildEmptyFinancialPermissions,
} from '../../utils/rbac';
import { CRMUserRecord, RoleRecord, countRolePermissions } from './rbacTypes';

interface RoleDetailDrawerProps {
    role: RoleRecord | null;
    users: CRMUserRecord[];
    onClose: () => void;
    onEdit: (role: RoleRecord) => void;
    onOpenMatrix: (role: RoleRecord) => void;
    onDuplicate: (role: RoleRecord) => void;
    onToggleStatus: (role: RoleRecord) => void;
}

export default function RoleDetailDrawer({
    role,
    users,
    onClose,
    onEdit,
    onOpenMatrix,
    onDuplicate,
    onToggleStatus,
}: RoleDetailDrawerProps) {
    const [previewSection, setPreviewSection] = useState<string>('All');
    const [previewModuleFilter, setPreviewModuleFilter] = useState('');

    const assignedUserRecords = useMemo(() => {
        if (!role) return [];
        const rName = role.name.toLowerCase();
        return users.filter(
            (u) =>
                String(u.role || '').toLowerCase() === rName ||
                (role.assignedUsers || []).includes(String(u.id))
        );
    }, [role, users]);

    const stats = useMemo(() => countRolePermissions(role), [role]);

    const sections = useMemo(() => ['All', ...Array.from(new Set(BMS_MODULE_DEFS.map((m) => m.section)))], []);

    const previewModules = useMemo(() => {
        return BMS_MODULE_DEFS.filter((m) => {
            if (previewSection !== 'All' && m.section !== previewSection) return false;
            if (previewModuleFilter.trim() && !m.id.toLowerCase().includes(previewModuleFilter.toLowerCase())) return false;
            return true;
        });
    }, [previewSection, previewModuleFilter]);

    if (!role) return null;
    const fin = role.financialPermissions || buildEmptyFinancialPermissions(false);

    return (
        <ModalPortal>
            <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex justify-end bg-black/70 backdrop-blur-sm">
                <div className="w-full max-w-2xl h-full overflow-y-auto bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col">
                    {/* Drawer Header */}
                    <div className="sticky top-0 z-20 px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)] flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center border border-[var(--color-primary)]/30 shrink-0">
                                <Shield className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                                        {role.roleCode || 'ROLE'}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-bold uppercase">
                                        {role.roleType}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${role.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/15 text-rose-300 border-rose-500/30'}`}>
                                        {role.status}
                                    </span>
                                </div>
                                <h2 className="text-lg font-bold text-[var(--text-primary)] mt-1">{role.name}</h2>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{role.description || 'No description provided.'}</p>
                            </div>
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6 space-y-5 flex-1">
                        {/* Quick Action Buttons */}
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => { onClose(); onOpenMatrix(role); }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
                            >
                                <Grid3X3 className="w-3.5 h-3.5" /> Edit in Matrix
                            </button>
                            <button
                                type="button"
                                onClick={() => { onClose(); onEdit(role); }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--hover-bg)] text-xs font-semibold cursor-pointer"
                            >
                                <Edit3 className="w-3.5 h-3.5" /> Configure Details
                            </button>
                            <button
                                type="button"
                                onClick={() => { onClose(); onDuplicate(role); }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold cursor-pointer"
                            >
                                <Copy className="w-3.5 h-3.5" /> Duplicate Role
                            </button>
                            {role.name !== 'Super Admin' && (
                                <button
                                    type="button"
                                    onClick={() => onToggleStatus(role)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold cursor-pointer"
                                >
                                    <Power className="w-3.5 h-3.5" /> {role.status === 'Active' ? 'Deactivate' : 'Activate'}
                                </button>
                            )}
                        </div>

                        {/* Metadata & Summary */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Category</div>
                                <div className="text-xs font-semibold text-[var(--text-primary)] mt-1">{role.category || 'Custom'}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Priority / Level</div>
                                <div className="text-xs font-semibold text-[var(--text-primary)] mt-1">P{role.priority ?? 50} • {role.reportingLevel || 'Standard'}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Modules Access</div>
                                <div className="text-xs font-semibold text-[var(--color-primary)] mt-1">{stats.modulesEnabled} / {BMS_MODULE_DEFS.length} modules</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Restricted Grants</div>
                                <div className="text-xs font-semibold text-amber-300 mt-1">{stats.restrictedEnabled} sensitive</div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5">
                                <div className="text-[11px] font-bold text-[var(--text-secondary)] uppercase">Organizational Association</div>
                                <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Department:</span><span className="text-[var(--text-primary)] font-medium">{role.department || 'All / Unscoped'}</span></div>
                                <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Designation Link:</span><span className="text-[var(--text-primary)] font-medium">{role.associatedDesignation || 'None'}</span></div>
                                <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Created By:</span><span className="text-[var(--text-primary)] font-medium">{role.createdBy || 'System'}</span></div>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5">
                                <div className="text-[11px] font-bold text-[var(--text-secondary)] uppercase">Audit Metadata</div>
                                <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Created Date:</span><span className="text-[var(--text-primary)]">{role.createdAt ? new Date(role.createdAt).toLocaleDateString() : '—'}</span></div>
                                <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Last Updated:</span><span className="text-[var(--text-primary)]">{role.updatedAt ? new Date(role.updatedAt).toLocaleString() : '—'}</span></div>
                                <div className="flex justify-between"><span className="text-[var(--text-tertiary)]">Total Permissions:</span><span className="text-[var(--color-primary)] font-semibold">{stats.actionsEnabled} grants</span></div>
                            </div>
                        </div>

                        {/* Financial & Salary Access Summary */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                    <Lock className="w-3.5 h-3.5 text-amber-300" /> Financial &amp; Salary Privileges
                                </div>
                                <span className="text-[11px] text-[var(--text-secondary)]">
                                    Salary Visibility: <strong className={fin.viewSalaryInfo ? 'text-emerald-300' : 'text-[var(--text-tertiary)]'}>{fin.viewSalaryInfo ? 'Authorized' : 'Restricted'}</strong>
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {FINANCIAL_PERMISSION_DEFS.filter((f) => fin[f.key]).length === 0 ? (
                                    <span className="text-xs text-[var(--text-tertiary)]">No financial or payroll privileges granted to this role.</span>
                                ) : (
                                    FINANCIAL_PERMISSION_DEFS.filter((f) => fin[f.key]).map((f) => (
                                        <span
                                            key={f.key}
                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${f.restricted ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'}`}
                                        >
                                            <Check className="w-3 h-3" /> {f.label}
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Interactive Permission Preview */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                    <Eye className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Effective Permission Preview
                                </div>
                                <div className="flex items-center gap-2">
                                    <input
                                        value={previewModuleFilter}
                                        onChange={(e) => setPreviewModuleFilter(e.target.value)}
                                        placeholder="Filter module..."
                                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)] w-32"
                                    />
                                    <select
                                        value={previewSection}
                                        onChange={(e) => setPreviewSection(e.target.value)}
                                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] text-[var(--text-primary)]"
                                    >
                                        {sections.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border-color)] rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
                                {previewModules.map((mod) => {
                                    const row = role.permissions?.[mod.id] || {};
                                    const granted = mod.applicableActions.filter((a) => Boolean(row[a]));
                                    return (
                                        <div key={mod.id} className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                            <div>
                                                <div className="font-semibold text-[var(--text-primary)]">{mod.id}</div>
                                                <div className="text-[10px] text-[var(--text-tertiary)]">{mod.section}</div>
                                            </div>
                                            <div className="flex flex-wrap gap-1">
                                                {granted.length === 0 ? (
                                                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-tertiary)]">No Access</span>
                                                ) : (
                                                    granted.map((act) => (
                                                        <span key={act} className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                                                            {PERMISSION_ACTION_DEFS.find((d) => d.key === act)?.label || act}
                                                        </span>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Assigned Users */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2.5">
                            <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                <Users className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Assigned Users ({assignedUserRecords.length})
                            </div>
                            {assignedUserRecords.length === 0 ? (
                                <p className="text-xs text-[var(--text-tertiary)]">No users currently hold this role.</p>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {assignedUserRecords.map((u) => (
                                        <div key={u.id} className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between text-xs">
                                            <div className="min-w-0">
                                                <div className="font-semibold text-[var(--text-primary)] truncate">
                                                    {`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username || u.email}
                                                </div>
                                                <div className="text-[11px] text-[var(--text-tertiary)] truncate">{u.email}</div>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${u.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-300'}`}>
                                                {u.status || (u.isActive ? 'Active' : 'Inactive')}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Role Audit Timeline */}
                        {Array.isArray(role.history) && role.history.length > 0 && (
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2">
                                <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Recent Change Timeline
                                </div>
                                <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                                    {[...role.history].reverse().slice(0, 10).map((h) => (
                                        <div key={h.id} className="flex items-start justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                                            <div>
                                                <span className="font-semibold text-[var(--text-primary)]">{h.action}</span>
                                                <span className="text-[var(--text-secondary)]"> — {h.details}</span>
                                            </div>
                                            <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                                                {h.actor} • {h.timestamp ? new Date(h.timestamp).toLocaleDateString() : ''}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
