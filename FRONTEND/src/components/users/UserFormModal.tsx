import React, { useEffect, useMemo, useRef, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import { X, UserCog, AlertTriangle, Shield, Mail, User, Briefcase, KeyRound } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/rbac';
import { AccountStatus, CRMUserRecord, getUserFullName } from './userTypes';

interface UserFormModalProps {
    open: boolean;
    editingUser: CRMUserRecord | null;
    existingUsers: CRMUserRecord[];
    employees: any[];
    roles: any[];
    departments: string[];
    designations: any[];
    onClose: () => void;
    onSave: (payload: Record<string, any>, avatarFile: File | null, mode: 'draft' | 'invite' | 'save') => Promise<void>;
}

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Intern', 'Consultant'];

export default function UserFormModal({
    open,
    editingUser,
    existingUsers,
    employees,
    roles,
    departments,
    designations,
    onClose,
    onSave,
}: UserFormModalProps) {
    const avatarRef = useRef<HTMLInputElement | null>(null);

    // Personal Information
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [phone, setPhone] = useState('');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);

    // Employee Information
    const [employeeId, setEmployeeId] = useState('');
    const [department, setDepartment] = useState('');
    const [designation, setDesignation] = useState('');
    const [reportingManager, setReportingManager] = useState('');
    const [employmentType, setEmploymentType] = useState('Full-time');

    // Account Information
    const [role, setRole] = useState('Employee');
    const [status, setStatus] = useState<AccountStatus>('Active');
    const [loginAccess, setLoginAccess] = useState(true);
    const [invitationExpiresAt, setInvitationExpiresAt] = useState('');

    // Security Information
    const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
    const [passwordSetupMethod, setPasswordSetupMethod] = useState<'manual' | 'auto_invite' | 'reset_link'>('manual');
    const [password, setPassword] = useState('Nexora@2026');
    const [forcePasswordChange, setForcePasswordChange] = useState(true);
    const [accountExpiresAt, setAccountExpiresAt] = useState('');

    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const avatarPreviewUrl = useMemo(() => {
        if (!avatarFile) return null;
        return URL.createObjectURL(avatarFile);
    }, [avatarFile]);

    useEffect(() => {
        return () => {
            if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
        };
    }, [avatarPreviewUrl]);

    useEffect(() => {
        if (!open) return;
        setErrorMsg(null);
        setAvatarFile(null);
        if (avatarRef.current) avatarRef.current.value = '';

        const defaultExp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

        if (editingUser) {
            setFullName(getUserFullName(editingUser));
            setEmail(editingUser.email || '');
            setUsername(editingUser.username || editingUser.email.split('@')[0]);
            setPhone(editingUser.phone || '');
            setEmployeeId(editingUser.employeeId || '');
            setDepartment(editingUser.department || '');
            setDesignation(editingUser.designation || '');
            setReportingManager(editingUser.reportingManager || '');
            setEmploymentType(editingUser.employmentType || 'Full-time');
            setRole(editingUser.role || 'Employee');
            setStatus(editingUser.status || (editingUser.isActive ? 'Active' : 'Inactive'));
            setLoginAccess(editingUser.loginAccess !== false);
            setInvitationExpiresAt(editingUser.invitationExpiresAt ? String(editingUser.invitationExpiresAt).slice(0, 10) : defaultExp);
            setTwoFactorEnabled(Boolean(editingUser.twoFactorEnabled));
            setPasswordSetupMethod('manual');
            setPassword('');
            setForcePasswordChange(Boolean(editingUser.forcePasswordChange));
            setAccountExpiresAt(editingUser.accountExpiresAt ? String(editingUser.accountExpiresAt).slice(0, 10) : '');
        } else {
            setFullName('');
            setEmail('');
            setUsername('');
            setPhone('');
            setEmployeeId('');
            setDepartment('Development');
            setDesignation('');
            setReportingManager('');
            setEmploymentType('Full-time');
            setRole('Employee');
            setStatus('Active');
            setLoginAccess(true);
            setInvitationExpiresAt(defaultExp);
            setTwoFactorEnabled(false);
            setPasswordSetupMethod('auto_invite');
            setPassword('Nexora@2026');
            setForcePasswordChange(true);
            setAccountExpiresAt('');
        }
    }, [open, editingUser]);

    const duplicateEmail = useMemo(() => {
        const norm = email.trim().toLowerCase();
        if (!norm) return false;
        return existingUsers.some(
            (u) => String(u.id) !== String(editingUser?.id || '') && String(u.email || '').trim().toLowerCase() === norm
        );
    }, [email, existingUsers, editingUser]);

    const handleSelectEmployee = (empId: string) => {
        setEmployeeId(empId);
        const emp = employees.find((e) => String(e.id) === empId);
        if (!emp) return;
        if (emp.fullName) {
            setFullName(emp.fullName);
            setUsername(emp.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, ''));
        }
        if (emp.email) setEmail(emp.email);
        if (emp.phone) setPhone(emp.phone);
        if (emp.department) setDepartment(emp.department);
        if (emp.designation) setDesignation(emp.designation);
        if (emp.reportingManager) setReportingManager(emp.reportingManager);
        if (emp.employmentType) setEmploymentType(emp.employmentType);
    };

    const submitMode = async (mode: 'draft' | 'invite' | 'save') => {
        setErrorMsg(null);
        const trimmedName = fullName.trim();
        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedName) {
            setErrorMsg('Full Name is required.');
            return;
        }
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setErrorMsg('A valid Email Address is required.');
            return;
        }
        if (duplicateEmail) {
            setErrorMsg(`An account with email "${trimmedEmail}" already exists.`);
            return;
        }
        if (!editingUser && passwordSetupMethod === 'manual' && password.trim().length < 8) {
            setErrorMsg('Password policy requires at least 8 characters.');
            return;
        }
        if (!role) {
            setErrorMsg('Assign a valid RBAC role.');
            return;
        }

        const effectiveStatus: AccountStatus =
            mode === 'draft' ? 'Inactive' : mode === 'invite' && !editingUser ? 'Pending' : status;

        const payload: Record<string, any> = {
            id: editingUser?.id,
            fullName: trimmedName,
            email: trimmedEmail,
            username: username.trim() || trimmedEmail.split('@')[0],
            phone: phone.trim(),
            employeeId: employeeId || null,
            department: department || 'Operations',
            designation: designation || '',
            reportingManager: reportingManager.trim(),
            employmentType,
            role,
            status: effectiveStatus,
            loginAccess,
            invitationExpiresAt: invitationExpiresAt || null,
            twoFactorEnabled,
            passwordSetupMethod,
            forcePasswordChange,
            accountExpiresAt: accountExpiresAt || null,
            sendInvitation: mode === 'invite',
        };
        if (!editingUser && passwordSetupMethod === 'manual' && password.trim()) {
            payload.password = password.trim();
        }

        setSaving(true);
        try {
            await onSave(payload, avatarFile, mode);
            onClose();
        } catch (err: any) {
            setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to save user account.');
        } finally {
            setSaving(false);
        }
    };

    if (!open) return null;

    const previewSrc = avatarPreviewUrl || (editingUser?.avatar ? resolveMediaUrl(editingUser.avatar) : null);

    return (
        <ModalPortal>
            <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6">
                <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                    <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center border border-[var(--color-primary)]/30">
                                <UserCog className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                                    {editingUser ? `Edit User Account: ${getUserFullName(editingUser)}` : 'Add / Invite BMS User'}
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Configure authentication credentials, employee link, RBAC role &amp; 2FA security policy
                                </p>
                            </div>
                        </div>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6 space-y-5 text-xs">
                        {errorMsg && (
                            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* 1. Personal Information */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-3.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5" /> Personal Information
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <div className="sm:col-span-2">
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
                                    <input
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="Enter employee full name"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Email Address *</label>
                                    <input
                                        type="email"
                                        value={email}
                                        disabled={Boolean(editingUser)}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="name@srwebworks.com"
                                        className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border text-[var(--text-primary)] disabled:opacity-65 ${duplicateEmail ? 'border-rose-500' : 'border-[var(--border-color)]'}`}
                                    />
                                    {duplicateEmail && <p className="text-[11px] text-rose-400 mt-1">Email already registered in BMS.</p>}
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Username</label>
                                    <input
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        placeholder="e.g. sathish.a"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Phone Number</label>
                                    <input
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="+91 98765 43210"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Profile Image</label>
                                    <div className="flex items-center gap-2.5">
                                        {previewSrc && previewSrc !== '#' && (
                                            <img src={previewSrc} alt="Preview" className="w-9 h-9 rounded-lg object-cover border border-[var(--border-color)] shrink-0" />
                                        )}
                                        <input
                                            ref={avatarRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                                            className="w-full min-w-0 text-xs text-[var(--text-secondary)] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-1.5 cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--color-primary-soft)] file:text-[var(--color-primary)] hover:file:bg-[var(--color-primary)] hover:file:text-[var(--text-on-primary)] file:cursor-pointer file:transition-colors"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Employee Information */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-3.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
                                <Briefcase className="w-3.5 h-3.5" /> Employee Directory Association
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Link Employee Record</label>
                                    <select
                                        value={employeeId}
                                        onChange={(e) => handleSelectEmployee(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        <option value="">Optional employee link...</option>
                                        {employees.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.fullName} ({emp.employeeCode})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                                    <select
                                        value={department}
                                        onChange={(e) => setDepartment(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        <option value="">Select department</option>
                                        {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Designation (Position)</label>
                                    <select
                                        value={designation}
                                        onChange={(e) => setDesignation(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        <option value="">Select designation</option>
                                        {designations.map((d) => <option key={d.id || d.name} value={d.name}>{d.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reporting Manager</label>
                                    <input
                                        value={reportingManager}
                                        onChange={(e) => setReportingManager(e.target.value)}
                                        placeholder="e.g. Project Manager"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Employment Type</label>
                                    <select
                                        value={employmentType}
                                        onChange={(e) => setEmploymentType(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* 3. Account Information */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-3.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5" /> Account &amp; RBAC Role Information
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned RBAC Role *</label>
                                    <select
                                        value={role}
                                        onChange={(e) => setRole(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        {roles.map((r) => (
                                            <option key={r.id} value={r.name} disabled={r.status === 'Inactive'}>
                                                {r.name}{r.status === 'Inactive' ? ' (Inactive)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Account Status</label>
                                    <select
                                        value={status}
                                        onChange={(e) => setStatus(e.target.value as AccountStatus)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Pending">Pending Invitation</option>
                                        <option value="Inactive">Inactive</option>
                                        <option value="Suspended">Suspended</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Invitation Expiry Date</label>
                                    <input
                                        type="date"
                                        value={invitationExpiresAt}
                                        onChange={(e) => setInvitationExpiresAt(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                </div>
                                <div className="flex items-end pb-1">
                                    <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] w-full">
                                        <input
                                            type="checkbox"
                                            checked={loginAccess}
                                            onChange={(e) => setLoginAccess(e.target.checked)}
                                            className="accent-[var(--color-primary)]"
                                        />
                                        <span className="font-semibold text-[var(--text-primary)]">Allow BMS Login</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* 4. Security Information */}
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)]/60 p-4 space-y-3.5">
                            <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)] flex items-center gap-1.5">
                                <Shield className="w-3.5 h-3.5" /> Authentication &amp; Security Policy
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                {!editingUser && (
                                    <div>
                                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Password Setup Method</label>
                                        <select
                                            value={passwordSetupMethod}
                                            onChange={(e) => setPasswordSetupMethod(e.target.value as any)}
                                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                        >
                                            <option value="auto_invite">Auto-Generate + Send Invite</option>
                                            <option value="manual">Set Initial Password Now</option>
                                            <option value="reset_link">Send Setup Reset Link</option>
                                        </select>
                                    </div>
                                )}
                                {!editingUser && passwordSetupMethod === 'manual' && (
                                    <div>
                                        <label className="block font-semibold text-[var(--text-secondary)] mb-1 flex items-center gap-1">
                                            <KeyRound className="w-3 h-3" /> Initial Password * (min 8)
                                        </label>
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Minimum 8 characters"
                                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                        />
                                    </div>
                                )}
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Account Expiry (Optional)</label>
                                    <input
                                        type="date"
                                        value={accountExpiresAt}
                                        onChange={(e) => setAccountExpiresAt(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] w-full">
                                        <input
                                            type="checkbox"
                                            checked={twoFactorEnabled}
                                            onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                                            className="accent-[var(--color-primary)]"
                                        />
                                        <span className="font-semibold text-[var(--text-primary)]">Require 2FA Verification</span>
                                    </label>
                                </div>
                                <div className="flex items-end">
                                    <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] w-full">
                                        <input
                                            type="checkbox"
                                            checked={forcePasswordChange}
                                            onChange={(e) => setForcePasswordChange(e.target.checked)}
                                            className="accent-[var(--color-primary)]"
                                        />
                                        <span className="font-semibold text-[var(--text-primary)]">Force Password Change</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[var(--border-color)]">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold cursor-pointer"
                            >
                                Cancel
                            </button>
                            {!editingUser && (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => submitMode('draft')}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--hover-bg)] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                    Save as Draft
                                </button>
                            )}
                            {editingUser ? (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => submitMode('save')}
                                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => submitMode('invite')}
                                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-50"
                                >
                                    {saving ? 'Creating...' : 'Create & Send Invitation'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </ModalPortal>
    );
}
