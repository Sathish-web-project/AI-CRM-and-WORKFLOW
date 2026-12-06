import React, { useEffect, useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { X, Shield, Check, Lock, Copy, Sparkles, AlertTriangle } from 'lucide-react';
import {
    BMS_MODULE_DEFS,
    FINANCIAL_PERMISSION_DEFS,
    PERMISSION_ACTION_DEFS,
    FinancialPermissionMap,
    RolePermissionMatrix,
    RoleTemplateOption,
    buildEmptyFinancialPermissions,
    buildEmptyPermissions,
} from '../../utils/rbac';
import { REPORTING_LEVELS, ROLE_CATEGORIES, RoleRecord } from './rbacTypes';

interface RoleFormModalProps {
    open: boolean;
    editingRole: RoleRecord | null;
    existingRoles: RoleRecord[];
    templates: RoleTemplateOption[];
    departments: string[];
    designations: string[];
    onClose: () => void;
    onSave: (payload: {
        id?: string;
        roleCode: string;
        name: string;
        description: string;
        category: string;
        status: 'Active' | 'Inactive';
        priority: number;
        department: string;
        associatedDesignation: string;
        reportingLevel: string;
        templateId: string;
        permissions: RolePermissionMatrix;
        financialPermissions: FinancialPermissionMap;
    }, openMatrixAfterSave: boolean) => Promise<void>;
}

export default function RoleFormModal({
    open,
    editingRole,
    existingRoles,
    templates,
    departments,
    designations,
    onClose,
    onSave,
}: RoleFormModalProps) {
    const [roleCode, setRoleCode] = useState('');
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState<string>('Custom');
    const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
    const [priority, setPriority] = useState<number>(45);
    const [department, setDepartment] = useState<string>('');
    const [associatedDesignation, setAssociatedDesignation] = useState<string>('');
    const [reportingLevel, setReportingLevel] = useState<string>('Standard');
    const [templateId, setTemplateId] = useState<string>('');
    const [copyFromId, setCopyFromId] = useState<string>('');
    const [permissions, setPermissions] = useState<RolePermissionMatrix>(() => buildEmptyPermissions(false));
    const [financialPermissions, setFinancialPermissions] = useState<FinancialPermissionMap>(() => buildEmptyFinancialPermissions(false));
    const [permSubTab, setPermSubTab] = useState<'modules' | 'financial'>('modules');
    const [sectionFilter, setSectionFilter] = useState<string>('All');
    const [confirmSensitive, setConfirmSensitive] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        setErrorMsg(null);
        setConfirmSensitive(false);
        setCopyFromId('');
        setPermSubTab('modules');
        setSectionFilter('All');

        if (editingRole) {
            setRoleCode(editingRole.roleCode || 'ROLE-CUSTOM');
            setName(editingRole.name || '');
            setDescription(editingRole.description || '');
            setCategory(editingRole.category || 'Custom');
            setStatus(editingRole.status || 'Active');
            setPriority(Number(editingRole.priority ?? 50));
            setDepartment(editingRole.department || '');
            setAssociatedDesignation(editingRole.associatedDesignation || '');
            setReportingLevel(editingRole.reportingLevel || 'Standard');
            setTemplateId(editingRole.templateId || '');
            setPermissions({ ...buildEmptyPermissions(false), ...(editingRole.permissions || {}) });
            setFinancialPermissions({ ...buildEmptyFinancialPermissions(false), ...(editingRole.financialPermissions || {}) });
        } else {
            const maxNum = existingRoles.reduce((acc, r) => {
                const m = String(r.roleCode || '').match(/(\d+)/);
                return m ? Math.max(acc, Number(m[1])) : acc;
            }, 20);
            setRoleCode(`ROLE-${String(maxNum + 1).padStart(3, '0')}`);
            setName('');
            setDescription('');
            setCategory('Custom');
            setStatus('Active');
            setPriority(45);
            setDepartment('');
            setAssociatedDesignation('');
            setReportingLevel('Standard');
            setTemplateId('');
            setPermissions(buildEmptyPermissions(false));
            setFinancialPermissions(buildEmptyFinancialPermissions(false));
        }
    }, [open, editingRole, existingRoles]);

    const duplicateExists = useMemo(() => {
        const trimmed = name.trim().toLowerCase();
        if (!trimmed) return false;
        return existingRoles.some(
            (r) => String(r.id) !== String(editingRole?.id || '') && String(r.name || '').trim().toLowerCase() === trimmed
        );
    }, [name, existingRoles, editingRole]);

    const hasSensitiveAccess = useMemo(() => {
        const hasRestrictedFin = FINANCIAL_PERMISSION_DEFS.some((f) => f.restricted && financialPermissions[f.key]);
        const hasAdminPerms = Boolean(
            permissions['Roles & Permission']?.edit ||
            permissions['Roles & Permission']?.delete ||
            permissions['Users']?.delete ||
            permissions['Settings']?.manage
        );
        return hasRestrictedFin || hasAdminPerms;
    }, [financialPermissions, permissions]);

    const applyTemplate = (id: string) => {
        setTemplateId(id);
        const tpl = templates.find((t) => t.id === id);
        if (!tpl) return;
        setPermissions({ ...buildEmptyPermissions(false), ...JSON.parse(JSON.stringify(tpl.permissions || {})) });
        setFinancialPermissions({ ...buildEmptyFinancialPermissions(false), ...(tpl.financialPermissions || {}) });
        if (!reportingLevel || reportingLevel === 'Standard') {
            setReportingLevel(tpl.reportingLevel || 'Standard');
        }
    };

    const applyCopyFromRole = (id: string) => {
        setCopyFromId(id);
        const src = existingRoles.find((r) => r.id === id);
        if (!src) return;
        setPermissions({ ...buildEmptyPermissions(false), ...JSON.parse(JSON.stringify(src.permissions || {})) });
        setFinancialPermissions({ ...buildEmptyFinancialPermissions(false), ...(src.financialPermissions || {}) });
    };

    const sections = useMemo(() => ['All', ...Array.from(new Set(BMS_MODULE_DEFS.map((m) => m.section)))], []);
    const visibleModules = useMemo(
        () => (sectionFilter === 'All' ? BMS_MODULE_DEFS : BMS_MODULE_DEFS.filter((m) => m.section === sectionFilter)),
        [sectionFilter]
    );

    const handleSubmit = async (openMatrixAfterSave: boolean) => {
        setErrorMsg(null);
        const trimmed = name.trim();
        if (!trimmed) {
            setErrorMsg('Role Name is required.');
            return;
        }
        if (duplicateExists) {
            setErrorMsg(`Role "${trimmed}" already exists. Choose a unique role name.`);
            return;
        }
        if (hasSensitiveAccess && !confirmSensitive && editingRole?.name !== 'Super Admin') {
            setErrorMsg('This role grants sensitive financial, salary, or administrative privileges. Check confirmation below before saving.');
            return;
        }

        setSaving(true);
        try {
            await onSave(
                {
                    id: editingRole?.id,
                    roleCode: roleCode.trim(),
                    name: trimmed,
                    description: description.trim(),
                    category,
                    status,
                    priority,
                    department,
                    associatedDesignation,
                    reportingLevel,
                    templateId,
                    permissions,
                    financialPermissions,
                },
                openMatrixAfterSave
            );
            onClose();
        } catch (err: any) {
            setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to save role.');
        } finally {
            setSaving(false);
        }
    };

    if (!open) return null;

    const isSystemEdit = editingRole?.roleType === 'System';

    return (
        <ModalPortal>
            <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6">
                <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                    <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center border border-[var(--color-primary)]/30">
                                <Shield className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                                    {editingRole ? `Configure Role: ${editingRole.name}` : 'Create Custom RBAC Role'}
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Least-privilege configuration • Deny by default • Backend & UI enforced
                                </p>
                            </div>
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6 space-y-5">
                        {errorMsg && (
                            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* Basic Information */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-4">
                            <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">1. Basic Role Information</div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role ID</label>
                                    <input
                                        value={roleCode}
                                        onChange={(e) => setRoleCode(e.target.value)}
                                        disabled={isSystemEdit}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-mono text-[var(--text-primary)] disabled:opacity-65"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role Name *</label>
                                    <input
                                        value={name}
                                        disabled={isSystemEdit}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="e.g., Audit Reviewer, Regional Sales Lead"
                                        className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border text-xs text-[var(--text-primary)] disabled:opacity-65 ${duplicateExists ? 'border-rose-500' : 'border-[var(--border-color)]'}`}
                                    />
                                    {duplicateExists && <p className="text-[11px] text-rose-400 mt-1">Duplicate role name detected.</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                                    <select
                                        value={status}
                                        disabled={editingRole?.name === 'Super Admin'}
                                        onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] disabled:opacity-65"
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role Category</label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    >
                                        {ROLE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Reporting Level</label>
                                    <select
                                        value={reportingLevel}
                                        onChange={(e) => setReportingLevel(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    >
                                        {REPORTING_LEVELS.map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role Priority (10–100)</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={priority}
                                        onChange={(e) => setPriority(Number(e.target.value) || 10)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Role Description</label>
                                <textarea
                                    rows={2}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Describe responsibilities, security boundaries, and operational scope..."
                                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                />
                            </div>
                        </div>

                        {/* Role Configuration */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">2. Organizational Link & Permission Baseline</span>
                                <span className="text-[11px] text-[var(--text-tertiary)]">Designations are informational only and never auto-grant permissions</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                                    <select
                                        value={department}
                                        onChange={(e) => setDepartment(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    >
                                        <option value="">All / Cross-Department</option>
                                        {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Associated Designation</label>
                                    <select
                                        value={associatedDesignation}
                                        onChange={(e) => setAssociatedDesignation(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    >
                                        <option value="">No fixed designation</option>
                                        {designations.map((des) => <option key={des} value={des}>{des}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1 flex items-center gap-1">
                                        <Sparkles className="w-3 h-3 text-[var(--color-primary)]" /> Apply Template
                                    </label>
                                    <select
                                        value={templateId}
                                        onChange={(e) => applyTemplate(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    >
                                        <option value="">Select permission template...</option>
                                        {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1 flex items-center gap-1">
                                        <Copy className="w-3 h-3 text-[var(--color-primary)]" /> Copy Existing Role
                                    </label>
                                    <select
                                        value={copyFromId}
                                        onChange={(e) => applyCopyFromRole(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    >
                                        <option value="">Copy permissions from...</option>
                                        {existingRoles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Permission Configuration */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPermSubTab('modules')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${permSubTab === 'modules' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)]'}`}
                                    >
                                        Module Action Permissions ({BMS_MODULE_DEFS.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPermSubTab('financial')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${permSubTab === 'financial' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)]'}`}
                                    >
                                        <Lock className="w-3 h-3" /> Financial & Salary Security ({FINANCIAL_PERMISSION_DEFS.length})
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    {permSubTab === 'modules' && (
                                        <select
                                            value={sectionFilter}
                                            onChange={(e) => setSectionFilter(e.target.value)}
                                            className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                        >
                                            {sections.map((s) => <option key={s} value={s}>{s}</option>)}
                                        </select>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPermissions(buildEmptyPermissions(false));
                                            setFinancialPermissions(buildEmptyFinancialPermissions(false));
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                    >
                                        Clear All
                                    </button>
                                </div>
                            </div>

                            {permSubTab === 'modules' ? (
                                <div className="max-h-72 overflow-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)]">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead className="sticky top-0 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-secondary)] z-10">
                                            <tr>
                                                <th className="py-2.5 px-3">Module</th>
                                                {PERMISSION_ACTION_DEFS.map((a) => (
                                                    <th key={a.key} className="py-2.5 px-2 text-center" title={a.tooltip}>{a.label}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--border-color)]">
                                            {visibleModules.map((mod) => (
                                                <tr key={mod.id} className="hover:bg-[var(--bg-elevated)]/40">
                                                    <td className="py-2 px-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                                                        {mod.id}
                                                        {mod.sensitive && <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">Restricted</span>}
                                                    </td>
                                                    {PERMISSION_ACTION_DEFS.map((act) => {
                                                        const applicable = mod.applicableActions.includes(act.key);
                                                        const checked = Boolean(permissions[mod.id]?.[act.key]);
                                                        return (
                                                            <td key={act.key} className="py-2 px-2 text-center">
                                                                {applicable ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setPermissions((prev) => ({
                                                                                ...prev,
                                                                                [mod.id]: { ...prev[mod.id], [act.key]: !checked },
                                                                            }))
                                                                        }
                                                                        className={`w-6 h-6 rounded-md inline-flex items-center justify-center border cursor-pointer ${checked ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-tertiary)]'}`}
                                                                    >
                                                                        {checked ? <Check className="w-3.5 h-3.5" /> : '—'}
                                                                    </button>
                                                                ) : (
                                                                    <span className="text-[10px] text-[var(--text-tertiary)]/50">·</span>
                                                                )}
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="max-h-72 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                    {FINANCIAL_PERMISSION_DEFS.map((fin) => {
                                        const active = Boolean(financialPermissions[fin.key]);
                                        return (
                                            <label
                                                key={fin.key}
                                                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${active ? 'bg-emerald-500/10 border-emerald-500/35' : 'bg-[var(--bg-card)] border-[var(--border-color)]'}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={active}
                                                    onChange={() => setFinancialPermissions((p) => ({ ...p, [fin.key]: !active }))}
                                                    className="mt-0.5 accent-[var(--color-primary)]"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="text-xs font-semibold text-[var(--text-primary)]">{fin.label}</span>
                                                        {fin.restricted && (
                                                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-bold uppercase">Restricted</span>
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{fin.description}</div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {hasSensitiveAccess && editingRole?.name !== 'Super Admin' && (
                            <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={confirmSensitive}
                                    onChange={(e) => setConfirmSensitive(e.target.checked)}
                                    className="accent-[var(--color-primary)]"
                                />
                                <span>I authorize granting sensitive financial, salary, approval, or system administration privileges to this role.</span>
                            </label>
                        )}

                        <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[var(--border-color)]">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSubmit(true)}
                                className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--text-on-primary)] cursor-pointer disabled:opacity-50"
                            >
                                Save &amp; Configure Matrix
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSubmit(false)}
                                className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save Role'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
