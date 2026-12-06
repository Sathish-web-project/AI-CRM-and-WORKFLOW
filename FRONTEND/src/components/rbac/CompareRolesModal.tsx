import React, { useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { X, GitCompare, Check, Lock } from 'lucide-react';
import { BMS_MODULE_DEFS, FINANCIAL_PERMISSION_DEFS, PermissionAction, buildEmptyFinancialPermissions } from '../../utils/rbac';
import { RoleRecord } from './rbacTypes';

interface CompareRolesModalProps {
    open: boolean;
    roles: RoleRecord[];
    initialSelectedIds?: string[];
    onClose: () => void;
}

export default function CompareRolesModal({ open, roles, initialSelectedIds, onClose }: CompareRolesModalProps) {
    const [selectedIds, setSelectedIds] = useState<string[]>(() => {
        if (initialSelectedIds && initialSelectedIds.length >= 2) return initialSelectedIds.slice(0, 4);
        return roles.slice(0, 2).map((r) => r.id);
    });
    const [viewFilter, setViewFilter] = useState<'all' | 'diff' | 'restricted'>('all');

    const comparedRoles = useMemo(() => {
        const chosen = selectedIds.map((id) => roles.find((r) => r.id === id)).filter(Boolean) as RoleRecord[];
        return chosen.length > 0 ? chosen : roles.slice(0, 2);
    }, [selectedIds, roles]);

    const toggleRoleSelection = (id: string) => {
        setSelectedIds((prev) => {
            if (prev.includes(id)) {
                return prev.length <= 2 ? prev : prev.filter((x) => x !== id);
            }
            if (prev.length >= 4) return [...prev.slice(1), id];
            return [...prev, id];
        });
    };

    const comparisonRows = useMemo(() => {
        return BMS_MODULE_DEFS.filter((mod) => {
            if (viewFilter === 'restricted' && !mod.sensitive) return false;
            if (viewFilter === 'diff' && comparedRoles.length >= 2) {
                const signatures = comparedRoles.map((r) =>
                    mod.applicableActions.map((a) => Boolean(r.permissions?.[mod.id]?.[a]) ? '1' : '0').join('')
                );
                return new Set(signatures).size > 1;
            }
            return true;
        });
    }, [comparedRoles, viewFilter]);

    if (!open) return null;

    return (
        <ModalPortal>
            <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6">
                <div className="w-full max-w-6xl max-h-[92vh] overflow-hidden rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl flex flex-col">
                    <div className="px-6 py-4 bg-[var(--bg-card)] border-b border-[var(--border-color)] flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center border border-[var(--color-primary)]/30">
                                <GitCompare className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">Compare Role Permissions Side by Side</h2>
                                <p className="text-xs text-[var(--text-secondary)]">Select 2 to 4 roles to inspect shared access, unique rights, and restricted financial differences</p>
                            </div>
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Role Selection Bar */}
                    <div className="px-6 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-secondary)]">Comparing {comparedRoles.length} Roles (max 4):</span>
                            <div className="flex items-center gap-1.5">
                                {(['all', 'diff', 'restricted'] as const).map((f) => (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => setViewFilter(f)}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${viewFilter === f ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)]'}`}
                                    >
                                        {f === 'all' ? 'All Modules' : f === 'diff' ? 'Differences Only' : 'Restricted Only'}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                            {roles.map((r) => {
                                const selected = comparedRoles.some((c) => c.id === r.id);
                                return (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => toggleRoleSelection(r.id)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-all ${selected ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]' : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}
                                    >
                                        {r.name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Comparison Table */}
                    <div className="flex-1 overflow-auto p-6 space-y-6">
                        <div className="rounded-xl border border-[var(--border-color)] overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-color)]">
                                    <tr>
                                        <th className="py-3 px-4 font-bold text-[var(--text-secondary)] sticky left-0 bg-[var(--bg-elevated)] z-10 min-w-[190px]">BMS Module</th>
                                        {comparedRoles.map((r) => (
                                            <th key={r.id} className="py-3 px-4 font-bold text-[var(--text-primary)] min-w-[200px]">
                                                <div>{r.name}</div>
                                                <div className="text-[10px] font-normal text-[var(--text-tertiary)]">{r.category || r.roleType} • P{r.priority ?? 50}</div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border-color)]">
                                    {comparisonRows.map((mod) => {
                                        const sigs = comparedRoles.map((r) =>
                                            mod.applicableActions.map((a) => Boolean(r.permissions?.[mod.id]?.[a]) ? '1' : '0').join('')
                                        );
                                        const hasDifference = new Set(sigs).size > 1;
                                        return (
                                            <tr key={mod.id} className={hasDifference ? 'bg-[var(--color-primary-soft)]/15' : ''}>
                                                <td className="py-3 px-4 sticky left-0 bg-[var(--bg-card)] z-10 border-r border-[var(--border-color)]">
                                                    <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                                                        {mod.id}
                                                        {mod.sensitive && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
                                                    </div>
                                                    <div className="text-[10px] text-[var(--text-tertiary)]">
                                                        {hasDifference ? 'Differs across roles' : 'Identical access'}
                                                    </div>
                                                </td>
                                                {comparedRoles.map((r) => {
                                                    const granted: PermissionAction[] = mod.applicableActions.filter((a) => Boolean(r.permissions?.[mod.id]?.[a]));
                                                    return (
                                                        <td key={r.id} className="py-3 px-4">
                                                            {granted.length === 0 ? (
                                                                <span className="text-[11px] text-[var(--text-tertiary)]">Denied</span>
                                                            ) : (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {granted.map((a) => (
                                                                        <span key={a} className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold capitalize">
                                                                            {a}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Financial Comparison */}
                        <div className="rounded-xl border border-[var(--border-color)] overflow-x-auto">
                            <div className="px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
                                <Lock className="w-3.5 h-3.5 text-amber-300" /> Financial &amp; Salary Privilege Comparison
                            </div>
                            <table className="w-full text-left border-collapse text-xs">
                                <tbody className="divide-y divide-[var(--border-color)]">
                                    {FINANCIAL_PERMISSION_DEFS.map((def) => {
                                        const vals = comparedRoles.map((r) => Boolean((r.financialPermissions || buildEmptyFinancialPermissions(false))[def.key]));
                                        const diff = new Set(vals).size > 1;
                                        if (viewFilter === 'diff' && !diff) return null;
                                        return (
                                            <tr key={def.key} className={diff ? 'bg-amber-500/5' : ''}>
                                                <td className="py-2.5 px-4 font-medium text-[var(--text-primary)] min-w-[210px]">
                                                    {def.label}
                                                    {def.restricted && <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">Restricted</span>}
                                                </td>
                                                {comparedRoles.map((r, i) => (
                                                    <td key={r.id} className="py-2.5 px-4 text-center">
                                                        {vals[i] ? (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                                                                <Check className="w-3 h-3" /> Granted
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] text-[var(--text-tertiary)]">—</span>
                                                        )}
                                                    </td>
                                                ))}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
