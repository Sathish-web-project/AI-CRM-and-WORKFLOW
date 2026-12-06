import React, { useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { X, ShieldAlert, PlusCircle, MinusCircle, Users, CheckCircle2 } from 'lucide-react';
import { PermissionDiffSummary, RoleRecord } from './rbacTypes';

interface PermissionDiffModalProps {
    open: boolean;
    role: RoleRecord | null;
    diff: PermissionDiffSummary;
    affectedUserCount: number;
    onClose: () => void;
    onDiscard: () => void;
    onConfirmSave: () => Promise<void>;
}

export default function PermissionDiffModal({
    open,
    role,
    diff,
    affectedUserCount,
    onClose,
    onDiscard,
    onConfirmSave,
}: PermissionDiffModalProps) {
    const [acknowledgedSensitive, setAcknowledgedSensitive] = useState(false);
    const [saving, setSaving] = useState(false);

    if (!open || !role) return null;

    const handleConfirm = async () => {
        if (diff.sensitiveChanged && !acknowledgedSensitive) return;
        setSaving(true);
        try {
            await onConfirmSave();
            setAcknowledgedSensitive(false);
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalPortal>
            <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                    <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-[var(--text-primary)]">Review Permission Changes: {role.name}</h2>
                            <p className="text-xs text-[var(--text-secondary)]">Audit summary before committing security policy changes</p>
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6 space-y-4 text-xs">
                        {/* Impact Summary Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                                <div className="text-[10px] uppercase text-emerald-300">Added</div>
                                <div className="text-lg font-bold text-emerald-300 mt-0.5">+{diff.added.length}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
                                <div className="text-[10px] uppercase text-rose-300">Revoked</div>
                                <div className="text-lg font-bold text-rose-300 mt-0.5">-{diff.removed.length}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Modules</div>
                                <div className="text-lg font-bold text-[var(--text-primary)] mt-0.5">{diff.affectedModules.length}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[10px] uppercase text-[var(--text-tertiary)] flex items-center gap-1"><Users className="w-3 h-3" /> Affected Users</div>
                                <div className="text-lg font-bold text-[var(--color-primary)] mt-0.5">{affectedUserCount}</div>
                            </div>
                        </div>

                        {diff.affectedModules.length > 0 && (
                            <div>
                                <div className="text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">Affected Modules</div>
                                <div className="flex flex-wrap gap-1.5">
                                    {diff.affectedModules.map((m) => (
                                        <span key={m} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-medium">
                                            {m}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {diff.added.length > 0 && (
                            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-1.5">
                                <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                                    <PlusCircle className="w-3.5 h-3.5" /> Permissions to Grant ({diff.added.length})
                                </div>
                                <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                                    {diff.added.map((item, i) => (
                                        <span key={i} className={`px-2 py-0.5 rounded text-[11px] border ${item.sensitive ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'}`}>
                                            {item.module} → <strong className="capitalize">{item.action}</strong>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {diff.removed.length > 0 && (
                            <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3 space-y-1.5">
                                <div className="font-semibold text-rose-300 flex items-center gap-1.5">
                                    <MinusCircle className="w-3.5 h-3.5" /> Permissions to Revoke ({diff.removed.length})
                                </div>
                                <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                                    {diff.removed.map((item, i) => (
                                        <span key={i} className="px-2 py-0.5 rounded text-[11px] bg-rose-500/15 border border-rose-500/30 text-rose-300">
                                            {item.module} → <strong className="capitalize">{item.action}</strong>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {diff.sensitiveChanged && (
                            <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-amber-200 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={acknowledgedSensitive}
                                    onChange={(e) => setAcknowledgedSensitive(e.target.checked)}
                                    className="mt-0.5 accent-[var(--color-primary)]"
                                />
                                <div>
                                    <div className="font-bold flex items-center gap-1.5">
                                        <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" /> Sensitive Security / Financial Change Confirmation
                                    </div>
                                    <div className="text-[11px] mt-0.5">
                                        This update modifies privileged administrative, delete, approval, financial, or salary permissions and will be recorded in the immutable audit trail.
                                    </div>
                                </div>
                            </label>
                        )}

                        <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[var(--border-color)]">
                            <button
                                type="button"
                                onClick={() => { onDiscard(); onClose(); }}
                                className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-rose-300 hover:bg-rose-500/10 font-semibold cursor-pointer"
                            >
                                Discard Changes
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] font-semibold cursor-pointer"
                            >
                                Continue Editing
                            </button>
                            <button
                                type="button"
                                disabled={saving || (diff.sensitiveChanged && !acknowledgedSensitive)}
                                onClick={handleConfirm}
                                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-50"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                {saving ? 'Applying...' : 'Confirm & Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
