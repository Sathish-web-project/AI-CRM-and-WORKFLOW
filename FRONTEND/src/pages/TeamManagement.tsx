import React, { useState, useEffect, useMemo, useRef } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    Users,
    Plus,
    Search,
    ArrowLeft,
    Mail,
    Phone,
    MapPin,
    Calendar,
    Briefcase,
    FileText,
    Upload,
    Clock,
    Award,
    History,
    CheckCircle2,
    Lock,
    X,
    Edit3,
    Trash2
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR, resolveMediaUrl, canSeeFinancials } from '../utils/rbac';

type TeamTab = 'all' | 'active' | 'inactive' | 'on_leave' | 'departments' | 'attendance' | 'performance';
type EmployeeProfileTab =
    | 'overview'
    | 'personal'
    | 'work'
    | 'tasks'
    | 'projects'
    | 'attendance'
    | 'leaves'
    | 'documents'
    | 'history';

type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Intern';
type WorkLocation = 'Office' | 'Remote' | 'Hybrid';
type EmployeeStatus = 'Active' | 'Inactive' | 'On Leave';

interface EmployeeDoc {
    id: string;
    name: string;
    url: string;
    size?: number;
    uploadedAt?: string;
}

interface AttendanceEntry {
    id: string;
    date: string;
    checkIn: string;
    checkOut: string;
    status: 'Present' | 'Remote' | 'Half Day' | 'Absent';
}

interface LeaveEntry {
    id: string;
    type: string;
    fromDate: string;
    toDate: string;
    reason: string;
    status: 'Approved' | 'Pending' | 'Rejected';
}

export interface EmployeeRecord {
    id: string;
    employeeCode: string;
    fullName: string;
    photo?: string;
    email: string;
    phone: string;
    gender?: string;
    dob?: string;
    joiningDate?: string;
    department: string;
    designation: string;
    reportingManager: string;
    employmentType: EmploymentType;
    salary?: number | null;
    salaryRestricted?: boolean;
    workLocation: WorkLocation;
    address?: string;
    emergencyContact?: string;
    status: EmployeeStatus;
    performanceScore?: number;
    documents?: EmployeeDoc[];
    attendance?: AttendanceEntry[];
    leaves?: LeaveEntry[];
    history?: Array<{ id?: string; action: string; details: string; actor?: string; timestamp: string }>;
}

const DEPARTMENTS = ['Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations'];
const EMPLOYMENT_TYPES: EmploymentType[] = ['Full-time', 'Part-time', 'Contract', 'Intern'];
const WORK_LOCATIONS: WorkLocation[] = ['Office', 'Remote', 'Hybrid'];
const EMP_STATUSES: EmployeeStatus[] = ['Active', 'Inactive', 'On Leave'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

const statusStyle = (status: string) => {
    switch (status) {
        case 'Active':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'On Leave':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        default:
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
};

export default function TeamManagement() {
    const { profile } = useUser();
    const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Sathishkumar A';

    const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
    const [designations, setDesignations] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [salaryVisible, setSalaryVisible] = useState(() => canSeeFinancials(profile.role));
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [activeTab, setActiveTab] = useState<TeamTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');

    // Employee Profile Page
    const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
    const [profileTab, setProfileTab] = useState<EmployeeProfileTab>('overview');

    // Add / Edit Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingEmp, setEditingEmp] = useState<EmployeeRecord | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formFullName, setFormFullName] = useState('');
    const [formEmail, setFormEmail] = useState('');
    const [formPhone, setFormPhone] = useState('');
    const [formGender, setFormGender] = useState('');
    const [formDob, setFormDob] = useState('');
    const [formJoiningDate, setFormJoiningDate] = useState(toDateInput());
    const [formDept, setFormDept] = useState('');
    const [formDesignation, setFormDesignation] = useState('');
    const [formManager, setFormManager] = useState('Sathishkumar A');
    const [formType, setFormType] = useState<EmploymentType | ''>('');
    const [formSalary, setFormSalary] = useState('85000');
    const [formLocation, setFormLocation] = useState<WorkLocation | ''>('');
    const [formAddress, setFormAddress] = useState('');
    const [formEmergency, setFormEmergency] = useState('');
    const [formStatus, setFormStatus] = useState<EmployeeStatus | ''>('');
    const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
    const photoRef = useRef<HTMLInputElement | null>(null);
    const docRef = useRef<HTMLInputElement | null>(null);

    // Quick Attendance & Leave forms
    const [attStatus, setAttStatus] = useState<'Present' | 'Remote' | 'Half Day' | 'Absent'>('Present');
    const [leaveType, setLeaveType] = useState('Casual Leave');
    const [leaveFrom, setLeaveFrom] = useState(toDateInput());
    const [leaveTo, setLeaveTo] = useState(toDateInput());
    const [leaveReason, setLeaveReason] = useState('');

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4000);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [empRes, desRes, taskRes, projRes] = await Promise.allSettled([
                api.get('/admin/employees'),
                api.get('/admin/designations'),
                api.get('/work/tasks'),
                api.get('/work/projects')
            ]);
            if (empRes.status === 'fulfilled' && empRes.value.data?.success) {
                setEmployees(empRes.value.data.data || []);
                if (typeof empRes.value.data.salaryVisible === 'boolean') {
                    setSalaryVisible(empRes.value.data.salaryVisible);
                }
            }
            if (desRes.status === 'fulfilled' && desRes.value.data?.success) {
                setDesignations(desRes.value.data.data || []);
            }
            if (taskRes.status === 'fulfilled' && taskRes.value.data?.success) {
                setTasks(taskRes.value.data.data || []);
            }
            if (projRes.status === 'fulfilled' && projRes.value.data?.success) {
                setProjects(projRes.value.data.data || []);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const selectedEmp = useMemo(
        () => employees.find((e) => String(e.id) === String(selectedEmpId)) || null,
        [employees, selectedEmpId]
    );

    const tabCounts = useMemo(() => {
        return {
            all: employees.length,
            active: employees.filter((e) => e.status === 'Active').length,
            inactive: employees.filter((e) => e.status === 'Inactive').length,
            on_leave: employees.filter((e) => e.status === 'On Leave').length
        };
    }, [employees]);

    const filteredEmployees = useMemo(() => {
        return employees.filter((e) => {
            if (activeTab === 'active' && e.status !== 'Active') return false;
            if (activeTab === 'inactive' && e.status !== 'Inactive') return false;
            if (activeTab === 'on_leave' && e.status !== 'On Leave') return false;
            if (deptFilter !== 'All' && e.department !== deptFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [e.employeeCode, e.fullName, e.email, e.department, e.designation].filter(Boolean).join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [employees, activeTab, deptFilter, searchQuery]);

    const openCreateModal = () => {
        setEditingEmp(null);
        setFormCode(`EMP-${Math.floor(1000 + Math.random() * 9000)}`);
        setFormFullName('');
        setFormEmail('');
        setFormPhone('');
        setFormGender('');
        setFormDob('');
        setFormJoiningDate(toDateInput());
        setFormDept('');
        setFormDesignation('');
        setFormManager(currentUserName);
        setFormType('');
        setFormSalary('75000');
        setFormLocation('');
        setFormAddress('');
        setFormEmergency('');
        setFormStatus('');
        setPendingPhoto(null);
        setIsFormOpen(true);
    };

    const openEditModal = (emp: EmployeeRecord) => {
        setEditingEmp(emp);
        setFormCode(emp.employeeCode);
        setFormFullName(emp.fullName);
        setFormEmail(emp.email || '');
        setFormPhone(emp.phone || '');
        setFormGender(emp.gender || 'Prefer not to say');
        setFormDob(emp.dob || '');
        setFormJoiningDate(emp.joiningDate || toDateInput());
        setFormDept(emp.department || 'Development');
        setFormDesignation(emp.designation || 'Developer');
        setFormManager(emp.reportingManager || currentUserName);
        setFormType(emp.employmentType || 'Full-time');
        setFormSalary(emp.salary !== null && emp.salary !== undefined ? String(emp.salary) : '');
        setFormLocation(emp.workLocation || 'Office');
        setFormAddress(emp.address || '');
        setFormEmergency(emp.emergencyContact || '');
        setFormStatus(emp.status || 'Active');
        setPendingPhoto(null);
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formFullName.trim()) return;
        setSaving(true);
        try {
            const payload: Record<string, any> = {
                employeeCode: formCode,
                fullName: formFullName.trim(),
                email: formEmail.trim(),
                phone: formPhone.trim(),
                gender: formGender || 'Prefer not to say',
                dob: formDob,
                joiningDate: formJoiningDate,
                department: formDept || 'Development',
                designation: formDesignation || designations[0]?.name || 'Developer',
                reportingManager: formManager,
                employmentType: (formType || 'Full-time') as EmploymentType,
                workLocation: (formLocation || 'Hybrid') as WorkLocation,
                address: formAddress,
                emergencyContact: formEmergency,
                status: (formStatus || 'Active') as EmployeeStatus,
                actor: currentUserName
            };
            if (salaryVisible && formSalary !== '') {
                payload.salary = Number(formSalary) || 0;
            }

            let saved: any;
            if (editingEmp) {
                const res = await api.put(`/admin/employees/${editingEmp.id}`, payload);
                saved = res.data?.data;
                showToast(`Updated profile for ${formFullName}.`);
            } else {
                const res = await api.post('/admin/employees', payload);
                saved = res.data?.data;
                showToast(`Added ${formFullName} (${formCode}) to Team Management.`);
            }

            if (pendingPhoto && saved?.id) {
                const fd = new FormData();
                fd.append('photo', pendingPhoto);
                await api.post(`/admin/employees/${saved.id}/photo`, fd, { headers: { 'Content-Type': undefined } });
            }

            setIsFormOpen(false);
            await loadAll();
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not save employee.');
        } finally {
            setSaving(false);
        }
    };

    const handleMarkAttendance = async (emp: EmployeeRecord) => {
        const entry: AttendanceEntry = {
            id: `att-${Date.now()}`,
            date: toDateInput(),
            checkIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            checkOut: '18:30',
            status: attStatus
        };
        const nextAtt = [entry, ...(emp.attendance || [])];
        await api.put(`/admin/employees/${emp.id}`, {
            attendance: nextAtt,
            history: [...(emp.history || []), { id: `hist-${Date.now()}`, action: 'Attendance Marked', details: `${entry.date} (${attStatus})`, actor: currentUserName, timestamp: new Date().toISOString() }]
        });
        await loadAll();
        showToast(`Marked ${attStatus} for ${emp.fullName}.`);
    };

    const handleAddLeave = async (emp: EmployeeRecord) => {
        if (!leaveReason.trim()) return;
        const entry: LeaveEntry = {
            id: `lv-${Date.now()}`,
            type: leaveType,
            fromDate: leaveFrom,
            toDate: leaveTo,
            reason: leaveReason.trim(),
            status: 'Approved'
        };
        const nextLeaves = [entry, ...(emp.leaves || [])];
        await api.put(`/admin/employees/${emp.id}`, {
            leaves: nextLeaves,
            status: 'On Leave',
            history: [...(emp.history || []), { id: `hist-${Date.now()}`, action: 'Leave Recorded', details: `${leaveType} (${leaveFrom} → ${leaveTo})`, actor: currentUserName, timestamp: new Date().toISOString() }]
        });
        setLeaveReason('');
        await loadAll();
        showToast(`Leave logged for ${emp.fullName}.`);
    };

    const handleDocUpload = async (emp: EmployeeRecord, files: FileList | null) => {
        if (!files || !files.length) return;
        const fd = new FormData();
        Array.from(files).forEach((f) => fd.append('files', f));
        await api.post(`/admin/employees/${emp.id}/documents`, fd, { headers: { 'Content-Type': undefined } });
        await loadAll();
        showToast(`Uploaded ${files.length} document(s) for ${emp.fullName}.`);
    };

    // PROFILE VIEW
    const renderEmployeeProfile = (emp: EmployeeRecord) => {
        const empNameLow = emp.fullName.toLowerCase();
        const empTasks = tasks.filter((t) => (t.assignedTo || '').toLowerCase().includes(empNameLow.split(' ')[0]));
        const empProjects = projects.filter(
            (p) =>
                (p.projectManager || '').toLowerCase().includes(empNameLow.split(' ')[0]) ||
                (Array.isArray(p.teamMembers) && p.teamMembers.some((m: string) => m.toLowerCase().includes(empNameLow.split(' ')[0])))
        );

        const profileTabs: Array<{ id: EmployeeProfileTab; label: string }> = [
            { id: 'overview', label: 'Overview' },
            { id: 'personal', label: 'Personal Information' },
            { id: 'work', label: 'Work Information' },
            { id: 'tasks', label: `Assigned Tasks (${empTasks.length})` },
            { id: 'projects', label: `Assigned Projects (${empProjects.length})` },
            { id: 'attendance', label: `Attendance (${(emp.attendance || []).length})` },
            { id: 'leaves', label: `Leave History (${(emp.leaves || []).length})` },
            { id: 'documents', label: `Documents (${(emp.documents || []).length})` },
            { id: 'history', label: `Activity History (${(emp.history || []).length})` }
        ];

        return (
            <div className="space-y-6 animate-slide-up pb-12">
                <button
                    onClick={() => setSelectedEmpId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Team Management
                </button>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        {emp.photo ? (
                            <img src={resolveMediaUrl(emp.photo)} alt={emp.fullName} className="w-16 h-16 rounded-2xl object-cover border border-[var(--border-color)]" />
                        ) : (
                            <div className="w-16 h-16 rounded-2xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center text-xl font-bold">
                                {emp.fullName.slice(0, 2).toUpperCase()}
                            </div>
                        )}
                        <div>
                            <div className="flex items-center gap-2.5">
                                <span className="font-mono text-xs text-[var(--color-primary)]">{emp.employeeCode}</span>
                                <h1 className="text-xl font-bold text-[var(--text-primary)]">{emp.fullName}</h1>
                                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${statusStyle(emp.status)}`}>{emp.status}</span>
                            </div>
                            <p className="text-sm text-[var(--text-secondary)] mt-1">
                                {emp.designation} • {emp.department} ({emp.employmentType})
                            </p>
                            <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)] mt-2">
                                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {emp.email || '—'}</span>
                                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {emp.phone || '—'}</span>
                                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {emp.workLocation}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button onClick={() => openEditModal(emp)} className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                            Edit Employee
                        </button>
                    </div>
                </div>

                {/* 9 Profile Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                    {profileTabs.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setProfileTab(t.id)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${ profileTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {profileTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2 text-xs">
                            <div className="text-[var(--text-secondary)]">Reporting Manager</div>
                            <div className="text-base font-bold text-[var(--text-primary)]">{emp.reportingManager || 'Admin'}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2 text-xs">
                            <div className="text-[var(--text-secondary)]">Performance Score</div>
                            <div className="text-base font-bold text-emerald-400">{emp.performanceScore ?? 92}%</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2 text-xs">
                            <div className="text-[var(--text-secondary)]">Compensation (RBAC Protected)</div>
                            <div className="text-base font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                {emp.salaryRestricted || !salaryVisible ? (
                                    <><Lock className="w-4 h-4 text-amber-400" /> Restricted</>
                                ) : (
                                    formatINR(emp.salary || 0)
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {profileTab === 'personal' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div><span className="text-[var(--text-secondary)] block">Full Name</span><span className="text-[var(--text-primary)] font-semibold">{emp.fullName}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Email</span><span className="text-[var(--text-primary)]">{emp.email || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Phone Number</span><span className="text-[var(--text-primary)]">{emp.phone || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Gender</span><span className="text-[var(--text-primary)]">{emp.gender || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Date of Birth</span><span className="text-[var(--text-primary)]">{emp.dob || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Emergency Contact</span><span className="text-[var(--text-primary)]">{emp.emergencyContact || '—'}</span></div>
                        <div className="md:col-span-2"><span className="text-[var(--text-secondary)] block">Address</span><span className="text-[var(--text-primary)]">{emp.address || '—'}</span></div>
                    </div>
                )}

                {profileTab === 'work' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div><span className="text-[var(--text-secondary)] block">Employee ID</span><span className="text-[var(--color-primary)] font-mono">{emp.employeeCode}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Department</span><span className="text-[var(--text-primary)] font-semibold">{emp.department}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Designation</span><span className="text-[var(--text-primary)] font-semibold">{emp.designation}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Joining Date</span><span className="text-[var(--text-primary)]">{emp.joiningDate || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Employment Type</span><span className="text-[var(--text-primary)]">{emp.employmentType}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Work Location</span><span className="text-[var(--text-primary)]">{emp.workLocation}</span></div>
                    </div>
                )}

                {profileTab === 'tasks' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2.5">
                        {empTasks.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">No tasks assigned to {emp.fullName}.</p>
                        ) : (
                            empTasks.map((t) => (
                                <div key={t.id} className="flex justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                                    <span className="text-[var(--text-primary)] font-medium">{t.title}</span>
                                    <span className="text-[var(--color-primary)]">{t.status}</span>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {profileTab === 'projects' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2.5">
                        {empProjects.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">No projects assigned to {emp.fullName}.</p>
                        ) : (
                            empProjects.map((p) => (
                                <div key={p.id} className="flex justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                                    <span className="text-[var(--text-primary)] font-medium">{p.name}</span>
                                    <span className="text-emerald-400">{p.progress || 0}%</span>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {profileTab === 'attendance' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        <div className="flex items-center gap-2">
                            <select value={attStatus} onChange={(e) => setAttStatus(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                <option value="Present">Present</option>
                                <option value="Remote">Remote</option>
                                <option value="Half Day">Half Day</option>
                                <option value="Absent">Absent</option>
                            </select>
                            <button onClick={() => handleMarkAttendance(emp)} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                                Log Today's Attendance
                            </button>
                        </div>
                        <div className="space-y-2 text-xs">
                            {(emp.attendance || []).map((a) => (
                                <div key={a.id} className="flex justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                    <span className="text-[var(--text-primary)]">{a.date} ({a.checkIn} - {a.checkOut})</span>
                                    <span className="text-emerald-400 font-semibold">{a.status}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {profileTab === 'leaves' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                            <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                <option>Casual Leave</option>
                                <option>Sick Leave</option>
                                <option>Earned Leave</option>
                            </select>
                            <DatePickerField placeholder="Enter from date" value={leaveFrom} onChange={(val) => setLeaveFrom(val)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                            <DatePickerField placeholder="Enter to date" value={leaveTo} onChange={(val) => setLeaveTo(val)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                            <button onClick={() => handleAddLeave(emp)} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold">
                                Record Leave
                            </button>
                        </div>
                        <input value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="Enter leave reason" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                        <div className="space-y-2 text-xs">
                            {(emp.leaves || []).map((l) => (
                                <div key={l.id} className="flex justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                    <div>
                                        <span className="text-[var(--text-primary)] font-semibold">{l.type}</span>
                                        <span className="text-[var(--text-secondary)] ml-2">{l.fromDate} → {l.toDate}</span>
                                        <div className="text-[var(--text-secondary)] mt-0.5">{l.reason}</div>
                                    </div>
                                    <span className="text-amber-300 font-semibold">{l.status}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {profileTab === 'documents' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Employee Documents (IDs, Contracts, Certifications)</h3>
                            <button onClick={() => docRef.current?.click()} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                                <Upload className="w-3.5 h-3.5" /> Upload Documents
                            </button>
                            <input ref={docRef} type="file" multiple className="hidden" onChange={(e) => handleDocUpload(emp, e.target.files)} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            {(emp.documents || []).map((doc) => (
                                <a key={doc.id} href={resolveMediaUrl(doc.url)} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-[var(--text-primary)]">
                                    <FileText className="w-4 h-4 text-[var(--color-primary)]" />
                                    <span className="truncate">{doc.name}</span>
                                </a>
                            ))}
                        </div>
                    </div>
                )}

                {profileTab === 'history' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2.5 text-xs">
                        {(emp.history || []).map((h, i) => (
                            <div key={i} className="flex justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div>
                                    <div className="font-semibold text-[var(--color-primary)]">{h.action}</div>
                                    <div className="text-[var(--text-secondary)]">{h.details}</div>
                                </div>
                                <div className="text-[var(--text-tertiary)]">{new Date(h.timestamp).toLocaleString()}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    const tabs: Array<{ id: TeamTab; label: string; count?: number }> = [
        { id: 'all', label: 'All Employees', count: tabCounts.all },
        { id: 'active', label: 'Active Employees', count: tabCounts.active },
        { id: 'inactive', label: 'Inactive Employees', count: tabCounts.inactive },
        { id: 'on_leave', label: 'On Leave', count: tabCounts.on_leave },
        { id: 'departments', label: 'Departments' },
        { id: 'attendance', label: 'Employee Attendance' },
        { id: 'performance', label: 'Employee Performance' }
    ];

    if (selectedEmp) {
        return (
            <>
                {toast && (
                    <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">
                        {toast}
                    </div>
                )}
                {renderEmployeeProfile(selectedEmp)}
            </>
        );
    }

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && (
                <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">
                    {toast}
                </div>
            )}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shadow-black/15">
                        <Users className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Team Management</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Employee directory, departments, attendance, leave tracking & RBAC salary protection
                        </p>
                    </div>
                </div>
                <button
                    onClick={openCreateModal}
                    className="self-start lg:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold shadow-lg shadow-black/15"
                >
                    <Plus className="w-4 h-4" /> Add Employee
                </button>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${ activeTab === tab.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                    >
                        <span>{tab.label}</span>
                        {tab.count !== undefined && <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px]">{tab.count}</span>}
                    </button>
                ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by employee ID, name, designation..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    />
                </div>
                <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                    <option value="All">Department: All</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">Loading team directory...</div>
            ) : activeTab === 'departments' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {DEPARTMENTS.map((dept) => {
                        const members = employees.filter((e) => e.department === dept);
                        return (
                            <div key={dept} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2">
                                <div className="flex justify-between items-center">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)]">{dept}</h3>
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-xs font-semibold">{members.length}</span>
                                </div>
                                <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-2">
                                    {members.length === 0 ? 'No employees assigned' : members.slice(0, 4).map((m) => <div key={m.id}>{m.fullName} — {m.designation}</div>)}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : activeTab === 'attendance' ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">Daily Attendance Overview</h3>
                    {employees.length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)]">Add employees first to track attendance.</p>
                    ) : (
                        employees.map((emp) => (
                            <div key={emp.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                                <div>
                                    <span className="font-semibold text-[var(--text-primary)]">{emp.fullName}</span>
                                    <span className="text-[var(--text-secondary)] ml-2">({emp.department} • {emp.workLocation})</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[var(--text-secondary)]">Records: {(emp.attendance || []).length}</span>
                                    <button onClick={() => handleMarkAttendance(emp)} className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                                        Check In Present
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            ) : activeTab === 'performance' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {employees.map((emp) => (
                        <div key={emp.id} onClick={() => setSelectedEmpId(emp.id)} className="cursor-pointer rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3 hover:border-[var(--color-primary)]/35">
                            <div className="flex justify-between items-center">
                                <div>
                                    <div className="text-sm font-bold text-[var(--text-primary)]">{emp.fullName}</div>
                                    <div className="text-xs text-[var(--text-secondary)]">{emp.designation}</div>
                                </div>
                                <span className="text-lg font-bold text-emerald-400">{emp.performanceScore ?? 92}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${emp.performanceScore ?? 92}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredEmployees.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/60 p-12 text-center text-[var(--text-secondary)] text-sm">
                    No employees found. Click "Add Employee" to build your organization directory.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredEmployees.map((emp) => (
                        <div
                            key={emp.id}
                            onClick={() => {
                                setSelectedEmpId(emp.id);
                                setProfileTab('overview');
                            }}
                            className="cursor-pointer rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 hover:border-[var(--color-primary)]/35 transition-all space-y-4"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-3">
                                    {emp.photo ? (
                                        <img src={resolveMediaUrl(emp.photo)} alt={emp.fullName} className="w-11 h-11 rounded-xl object-cover" />
                                    ) : (
                                        <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center font-bold text-sm">
                                            {emp.fullName.slice(0, 2).toUpperCase()}
                                        </div>
                                    )}
                                    <div>
                                        <div className="text-[11px] font-mono text-[var(--color-primary)]">{emp.employeeCode}</div>
                                        <h3 className="text-sm font-bold text-[var(--text-primary)]">{emp.fullName}</h3>
                                        <p className="text-xs text-[var(--text-secondary)]">{emp.designation}</p>
                                    </div>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${statusStyle(emp.status)}`}>{emp.status}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-color)]">
                                <div><span className="text-[var(--text-tertiary)] block">Department</span>{emp.department}</div>
                                <div><span className="text-[var(--text-tertiary)] block">Location</span>{emp.workLocation} ({emp.employmentType})</div>
                                <div><span className="text-[var(--text-tertiary)] block">Manager</span>{emp.reportingManager || 'Admin'}</div>
                                <div>
                                    <span className="text-[var(--text-tertiary)] block">Salary</span>
                                    {emp.salaryRestricted || !salaryVisible ? 'Restricted' : formatINR(emp.salary || 0)}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]" onClick={(e) => e.stopPropagation()}>
                                <button onClick={() => openEditModal(emp)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"><Edit3 className="w-4 h-4" /></button>
                                <button
                                    onClick={async () => {
                                        await api.delete(`/admin/employees/${emp.id}`);
                                        loadAll();
                                    }}
                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ADD / EDIT EMPLOYEE MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">{editingEmp ? 'Edit Employee' : 'Add Employee'}</h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Employee ID</label>
                                    <input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Full Name *</label>
                                    <input placeholder="Enter full name" required value={formFullName} onChange={(e) => setFormFullName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Official Email</label>
                                    <input placeholder="Enter official email" type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone Number</label>
                                    <input placeholder="Enter phone number" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Profile Photo</label>
                                    <button type="button" onClick={() => photoRef.current?.click()} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-secondary)] text-left truncate">
                                        {pendingPhoto ? pendingPhoto.name : 'Upload image...'}
                                    </button>
                                    <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={(e) => setPendingPhoto(e.target.files?.[0] || null)} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Gender (Optional)</label>
                                    <select value={formGender} onChange={(e) => setFormGender(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select your gender</option>
                                        <option>Male</option>
                                        <option>Female</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Date of Birth</label>
                                    <DatePickerField placeholder="Enter date of birth" value={formDob} onChange={(val) => setFormDob(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Joining Date</label>
                                    <DatePickerField placeholder="Enter joining date" value={formJoiningDate} onChange={(val) => setFormJoiningDate(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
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
                                    <select value={formDesignation} onChange={(e) => setFormDesignation(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select designation</option>
                                        {designations.map((d) => <option key={d.id || d.name} value={d.name}>{d.name}</option>)}
                                        {formDesignation && !designations.some((d) => d.name === formDesignation) && <option value={formDesignation}>{formDesignation}</option>}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Reporting Manager</label>
                                    <input placeholder="Enter reporting manager" value={formManager} onChange={(e) => setFormManager(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Employment Type</label>
                                    <select value={formType} onChange={(e) => setFormType(e.target.value as EmploymentType | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select employment type</option>
                                        {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Work Location</label>
                                    <select value={formLocation} onChange={(e) => setFormLocation(e.target.value as WorkLocation | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select work location</option>
                                        {WORK_LOCATIONS.map((w) => <option key={w} value={w}>{w}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as EmployeeStatus | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select status</option>
                                        {EMP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Salary (Restricted)</label>
                                    {salaryVisible ? (
                                        <input placeholder="Enter salary" type="number" min="0" value={formSalary} onChange={(e) => setFormSalary(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                    ) : (
                                        <div className="px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-amber-400">Restricted by RBAC</div>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Address</label>
                                    <input placeholder="Enter address" value={formAddress} onChange={(e) => setFormAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Emergency Contact</label>
                                    <input value={formEmergency} onChange={(e) => setFormEmergency(e.target.value)} placeholder="Enter emergency contact" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                                    {saving ? 'Saving...' : editingEmp ? 'Update Employee' : 'Save Employee'}
                                </button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
