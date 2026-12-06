import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
    FileText,
    Upload,
    Award,
    CheckCircle2,
    Lock,
    X,
    Edit3,
    Trash2,
    Download,
    RefreshCw,
    LayoutGrid,
    List,
    AlertTriangle,
    UserCheck,
    UserMinus,
    Palmtree,
    Building2,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    Check,
    Ban,
    MoreVertical,
    Eye,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    SlidersHorizontal,
    Clock,
    Target,
    UserCog,
    Power
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Legend
} from 'recharts';
import api from '../utils/api';
import { useUser } from '../UserContext';
import {
    formatINR,
    resolveMediaUrl,
    canSeeFinancials,
    exportToExcelCSV,
    hasModulePermission,
    RolePermissionMatrix
} from '../utils/rbac';

type TeamTab = 'all' | 'active' | 'inactive' | 'on_leave' | 'departments' | 'attendance' | 'performance';
type EmployeeProfileTab =
    | 'overview'
    | 'personal'
    | 'work'
    | 'tasks'
    | 'projects'
    | 'attendance'
    | 'leaves'
    | 'performance'
    | 'documents'
    | 'history';

type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Intern';
type WorkLocation = 'Office' | 'Remote' | 'Hybrid';
type EmployeeStatus = 'Active' | 'Inactive' | 'On Leave';
type DirectoryViewMode = 'grid' | 'table';
type SortField = 'fullName' | 'employeeCode' | 'department' | 'designation' | 'joiningDate' | 'performanceScore' | 'status';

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

interface GoalItem {
    id: string;
    title: string;
    completed: boolean;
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
    managerFeedback?: string;
    goals?: GoalItem[];
    performanceHistory?: Array<{ id: string; date: string; score: number; feedback: string; reviewer: string }>;
    accessRole?: string;
    documents?: EmployeeDoc[];
    attendance?: AttendanceEntry[];
    leaves?: LeaveEntry[];
    history?: Array<{ id?: string; action: string; details: string; actor?: string; timestamp: string }>;
}

interface DepartmentRecord {
    id: string;
    name: string;
    head?: string;
    description?: string;
    status?: 'Active' | 'Inactive';
}

interface TeamManagementProps {
    rbacPermissions?: RolePermissionMatrix | null;
    userRole?: string;
}

const DEFAULT_DEPARTMENTS = ['Development', 'Design', 'Marketing', 'Sales', 'Finance', 'HR', 'Management', 'Operations'];
const EMPLOYMENT_TYPES: EmploymentType[] = ['Full-time', 'Part-time', 'Contract', 'Intern'];
const WORK_LOCATIONS: WorkLocation[] = ['Office', 'Remote', 'Hybrid'];
const EMP_STATUSES: EmployeeStatus[] = ['Active', 'Inactive', 'On Leave'];
const ATTENDANCE_STATUSES: AttendanceEntry['status'][] = ['Present', 'Remote', 'Half Day', 'Absent'];
const PAGE_SIZE = 9;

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

const leaveStatusStyle = (status: string) => {
    switch (status) {
        case 'Approved':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Rejected':
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        default:
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
};

const attendanceStatusStyle = (status: string) => {
    switch (status) {
        case 'Present':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Remote':
            return 'bg-teal-500/15 text-teal-400 border-teal-500/30';
        case 'Half Day':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        default:
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isValidPhone = (phone: string) => /^[+\d\s()-]{7,20}$/.test(phone);

export default function TeamManagement({ rbacPermissions, userRole }: TeamManagementProps) {
    const { profile } = useUser();
    const effectiveRole = userRole || profile.role || 'Staff';
    const currentUserName =
        `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || profile.email || 'Workspace User';

    const canCreate = hasModulePermission(rbacPermissions, effectiveRole, 'Team Management', 'create');
    const canEdit = hasModulePermission(rbacPermissions, effectiveRole, 'Team Management', 'edit');
    const canDelete = hasModulePermission(rbacPermissions, effectiveRole, 'Team Management', 'delete');
    const isAdminOrHr = canSeeFinancials(effectiveRole);

    const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
    const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
    const [designations, setDesignations] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [salaryVisible, setSalaryVisible] = useState(() => isAdminOrHr);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorState, setErrorState] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
    const [uploadingDocs, setUploadingDocs] = useState(false);

    // Navigation, Filters & Sorting
    const [activeTab, setActiveTab] = useState<TeamTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [typeFilter, setTypeFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [locationFilter, setLocationFilter] = useState('All');
    const [designationFilter, setDesignationFilter] = useState('All');
    const [joiningFromFilter, setJoiningFromFilter] = useState('');
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [viewMode, setViewMode] = useState<DirectoryViewMode>('grid');
    const [sortField, setSortField] = useState<SortField>('fullName');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
    const [currentPage, setCurrentPage] = useState(1);
    const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);

    // Attendance tab filters & correction modal
    const [attDateFilter, setAttDateFilter] = useState(toDateInput());
    const [attStatus, setAttStatus] = useState<AttendanceEntry['status']>('Present');
    const [correctingAtt, setCorrectingAtt] = useState<{ emp: EmployeeRecord; entry: AttendanceEntry } | null>(null);
    const [corrStatus, setCorrStatus] = useState<AttendanceEntry['status']>('Present');
    const [corrCheckIn, setCorrCheckIn] = useState('09:30');
    const [corrCheckOut, setCorrCheckOut] = useState('18:30');

    // Employee Profile Page & Performance Goal forms
    const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
    const [profileTab, setProfileTab] = useState<EmployeeProfileTab>('overview');
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [perfEditModalEmp, setPerfEditModalEmp] = useState<EmployeeRecord | null>(null);
    const [perfEditScore, setPerfEditScore] = useState('92');
    const [perfEditFeedback, setPerfEditFeedback] = useState('');

    // Leave form inside Profile
    const [leaveType, setLeaveType] = useState('Casual Leave');
    const [leaveFrom, setLeaveFrom] = useState(toDateInput());
    const [leaveTo, setLeaveTo] = useState(toDateInput());
    const [leaveReason, setLeaveReason] = useState('');
    const [leaveApprovalStatus, setLeaveApprovalStatus] = useState<LeaveEntry['status']>('Approved');

    // Delete / Deactivate Confirmation Modals
    const [confirmDeleteEmp, setConfirmDeleteEmp] = useState<EmployeeRecord | null>(null);
    const [confirmDeactivateEmp, setConfirmDeactivateEmp] = useState<EmployeeRecord | null>(null);

    // Department Management Modal & Drawer
    const [deptModalOpen, setDeptModalOpen] = useState(false);
    const [editingDept, setEditingDept] = useState<DepartmentRecord | null>(null);
    const [deptFormName, setDeptFormName] = useState('');
    const [deptFormHead, setDeptFormHead] = useState('');
    const [deptFormDesc, setDeptFormDesc] = useState('');
    const [deptFormStatus, setDeptFormStatus] = useState<'Active' | 'Inactive'>('Active');
    const [viewingDept, setViewingDept] = useState<DepartmentRecord | null>(null);
    const [confirmDeleteDept, setConfirmDeleteDept] = useState<DepartmentRecord | null>(null);

    // Add / Edit Employee Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingEmp, setEditingEmp] = useState<EmployeeRecord | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formFullName, setFormFullName] = useState('');
    const [formEmail, setFormEmail] = useState('');
    const [formPhone, setFormPhone] = useState('');
    const [formGender, setFormGender] = useState('');
    const [formDob, setFormDob] = useState('');
    const [formJoiningDate, setFormJoiningDate] = useState(toDateInput());
    const [formDept, setFormDept] = useState('');
    const [formDesignation, setFormDesignation] = useState('');
    const [formManager, setFormManager] = useState('');
    const [formType, setFormType] = useState<EmploymentType | ''>('');
    const [formSalary, setFormSalary] = useState('');
    const [formLocation, setFormLocation] = useState<WorkLocation | ''>('');
    const [formAddress, setFormAddress] = useState('');
    const [formEmergency, setFormEmergency] = useState('');
    const [formStatus, setFormStatus] = useState<EmployeeStatus | ''>('');
    const [formPerfScore, setFormPerfScore] = useState('92');
    const [formAccessRole, setFormAccessRole] = useState('Employee');
    const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
    const photoRef = useRef<HTMLInputElement | null>(null);
    const docRef = useRef<HTMLInputElement | null>(null);

    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setToast({ message, type });
        toastTimerRef.current = setTimeout(() => setToast(null), 4000);
    }, []);

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        };
    }, []);

    const loadAll = useCallback(async (silent = false) => {
        if (silent) setRefreshing(true);
        else {
            setLoading(true);
            setErrorState(null);
        }
        try {
            const [empRes, deptRes, desRes, taskRes, projRes] = await Promise.allSettled([
                api.get('/admin/employees'),
                api.get('/admin/departments'),
                api.get('/admin/designations'),
                api.get('/work/tasks'),
                api.get('/work/projects')
            ]);
            if (empRes.status === 'fulfilled' && empRes.value.data?.success) {
                setEmployees(empRes.value.data.data || []);
                if (typeof empRes.value.data.salaryVisible === 'boolean') {
                    setSalaryVisible(empRes.value.data.salaryVisible);
                }
            } else if (empRes.status === 'rejected' && !silent) {
                setErrorState('Unable to load employee directory. Please try again.');
            }
            if (deptRes.status === 'fulfilled' && deptRes.value.data?.success) {
                setDepartments(deptRes.value.data.data || []);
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
        } catch {
            if (!silent) setErrorState('Unexpected error loading Team Management.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadAll(false);
    }, [loadAll]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery, deptFilter, typeFilter, statusFilter, locationFilter, designationFilter, joiningFromFilter]);

    const photoPreviewUrl = useMemo(() => {
        if (!pendingPhoto) return null;
        return URL.createObjectURL(pendingPhoto);
    }, [pendingPhoto]);

    useEffect(() => {
        return () => {
            if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
        };
    }, [photoPreviewUrl]);

    const selectedEmp = useMemo(
        () => employees.find((e) => String(e.id) === String(selectedEmpId)) || null,
        [employees, selectedEmpId]
    );

    const departmentNames = useMemo(() => {
        const fromApi = departments.map((d) => d.name).filter(Boolean);
        const fromEmps = employees.map((e) => e.department).filter(Boolean);
        return Array.from(new Set([...DEFAULT_DEPARTMENTS, ...fromApi, ...fromEmps]));
    }, [departments, employees]);

    const availableDesignations = useMemo(() => {
        const fromDes = designations.map((d) => d.name).filter(Boolean);
        const fromEmps = employees.map((e) => e.designation).filter(Boolean);
        return Array.from(new Set([...fromDes, ...fromEmps]));
    }, [designations, employees]);

    const tabCounts = useMemo(
        () => ({
            all: employees.length,
            active: employees.filter((e) => e.status === 'Active').length,
            inactive: employees.filter((e) => e.status === 'Inactive').length,
            on_leave: employees.filter((e) => e.status === 'On Leave').length
        }),
        [employees]
    );

    const avgPerformance = useMemo(() => {
        if (employees.length === 0) return 0;
        const sum = employees.reduce((acc, e) => acc + (Number(e.performanceScore) || 92), 0);
        return Math.round(sum / employees.length);
    }, [employees]);

    const filteredEmployees = useMemo(() => {
        const list = employees.filter((e) => {
            if (activeTab === 'active' && e.status !== 'Active') return false;
            if (activeTab === 'inactive' && e.status !== 'Inactive') return false;
            if (activeTab === 'on_leave' && e.status !== 'On Leave') return false;
            if (deptFilter !== 'All' && e.department !== deptFilter) return false;
            if (typeFilter !== 'All' && e.employmentType !== typeFilter) return false;
            if (statusFilter !== 'All' && e.status !== statusFilter) return false;
            if (locationFilter !== 'All' && e.workLocation !== locationFilter) return false;
            if (designationFilter !== 'All' && e.designation !== designationFilter) return false;
            if (joiningFromFilter && String(e.joiningDate || '') < joiningFromFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [
                    e.employeeCode,
                    e.fullName,
                    e.email,
                    e.phone,
                    e.department,
                    e.designation,
                    e.reportingManager
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        return [...list].sort((a, b) => {
            const va = a[sortField] ?? '';
            const vb = b[sortField] ?? '';
            if (typeof va === 'number' && typeof vb === 'number') {
                return sortDir === 'asc' ? va - vb : vb - va;
            }
            return sortDir === 'asc'
                ? String(va).localeCompare(String(vb))
                : String(vb).localeCompare(String(va));
        });
    }, [
        employees,
        activeTab,
        deptFilter,
        typeFilter,
        statusFilter,
        locationFilter,
        designationFilter,
        joiningFromFilter,
        searchQuery,
        sortField,
        sortDir
    ]);

    const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedEmployees = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return filteredEmployees.slice(start, start + PAGE_SIZE);
    }, [filteredEmployees, safePage]);

    const activeFilterCount = [
        Boolean(searchQuery.trim()),
        deptFilter !== 'All',
        typeFilter !== 'All',
        statusFilter !== 'All',
        locationFilter !== 'All',
        designationFilter !== 'All',
        Boolean(joiningFromFilter)
    ].filter(Boolean).length;

    const resetFilters = () => {
        setSearchQuery('');
        setDeptFilter('All');
        setTypeFilter('All');
        setStatusFilter('All');
        setLocationFilter('All');
        setDesignationFilter('All');
        setJoiningFromFilter('');
        setCurrentPage(1);
    };

    const handleSortToggle = (field: SortField) => {
        if (sortField === field) {
            setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir(field === 'performanceScore' ? 'desc' : 'asc');
        }
    };

    const getEmpWorkload = (emp: EmployeeRecord) => {
        const empNameLow = (emp.fullName || '').toLowerCase();
        const firstToken = empNameLow.split(' ')[0];
        if (!firstToken) return { empTasks: [] as any[], empProjects: [] as any[], completedTasks: 0 };
        const empTasks = tasks.filter((t) => {
            const assigned = (t.assignedTo || '').toLowerCase();
            return assigned === empNameLow || assigned.includes(firstToken);
        });
        const empProjects = projects.filter((p) => {
            const pm = (p.projectManager || '').toLowerCase();
            const teamMatch =
                Array.isArray(p.teamMembers) &&
                p.teamMembers.some((m: string) => m.toLowerCase() === empNameLow || m.toLowerCase().includes(firstToken));
            return pm === empNameLow || pm.includes(firstToken) || teamMatch;
        });
        const completedTasks = empTasks.filter((t) => t.status === 'Completed').length;
        return { empTasks, empProjects, completedTasks };
    };

    const handleExportCSV = () => {
        const source = activeTab === 'departments' || activeTab === 'attendance' || activeTab === 'performance' ? employees : filteredEmployees;
        if (source.length === 0) {
            showToast('No employee records available to export.', 'error');
            return;
        }
        const headers = [
            'Employee ID',
            'Full Name',
            'Email',
            'Phone',
            'Department',
            'Designation',
            'Reporting Manager',
            'Employment Type',
            'Work Location',
            'Status',
            'Joining Date',
            'Performance (%)',
            ...(salaryVisible ? ['Salary (INR)'] : [])
        ];
        const rows = source.map((e) => [
            e.employeeCode,
            e.fullName,
            e.email || '',
            e.phone || '',
            e.department,
            e.designation,
            e.reportingManager || '',
            e.employmentType,
            e.workLocation,
            e.status,
            e.joiningDate || '',
            String(e.performanceScore ?? 92),
            ...(salaryVisible ? [e.salaryRestricted ? 'Restricted' : String(e.salary ?? 0)] : [])
        ]);
        exportToExcelCSV(`team-employees-${toDateInput()}.csv`, headers, rows);
        showToast(`Exported ${source.length} employee record(s) to CSV.`);
    };

    const handleExportAttendanceCSV = () => {
        const rows: Array<Array<string | number>> = [];
        filteredEmployees.forEach((emp) => {
            const logs = (emp.attendance || []).filter((a) => !attDateFilter || a.date === attDateFilter);
            if (logs.length === 0) {
                rows.push([emp.employeeCode, emp.fullName, emp.department, attDateFilter || 'All', '—', '—', 'Not Logged']);
            } else {
                logs.forEach((a) => {
                    rows.push([emp.employeeCode, emp.fullName, emp.department, a.date, a.checkIn, a.checkOut, a.status]);
                });
            }
        });
        exportToExcelCSV(
            `team-attendance-${attDateFilter || toDateInput()}.csv`,
            ['Employee ID', 'Full Name', 'Department', 'Date', 'Check In', 'Check Out', 'Status'],
            rows
        );
        showToast('Exported attendance report to CSV.');
    };

    const resetCreateFields = () => {
        setEditingEmp(null);
        setFormError(null);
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
        setFormSalary('');
        setFormLocation('');
        setFormAddress('');
        setFormEmergency('');
        setFormStatus('');
        setFormPerfScore('92');
        setFormAccessRole('Employee');
        setPendingPhoto(null);
        if (photoRef.current) photoRef.current.value = '';
    };

    const openCreateModal = () => {
        resetCreateFields();
        setIsFormOpen(true);
    };

    const openEditModal = (emp: EmployeeRecord) => {
        setEditingEmp(emp);
        setFormError(null);
        setFormCode(emp.employeeCode);
        setFormFullName(emp.fullName);
        setFormEmail(emp.email || '');
        setFormPhone(emp.phone || '');
        setFormGender(emp.gender || '');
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
        setFormPerfScore(String(emp.performanceScore ?? 92));
        setFormAccessRole(emp.accessRole || 'Employee');
        setPendingPhoto(null);
        if (photoRef.current) photoRef.current.value = '';
        setIsFormOpen(true);
    };

    const submitEmployeeForm = async (addAnother = false) => {
        setFormError(null);
        const trimmedCode = formCode.trim();
        const trimmedName = formFullName.trim();
        const trimmedEmail = formEmail.trim();
        const trimmedPhone = formPhone.trim();

        if (!trimmedCode) {
            setFormError('Employee ID is required.');
            return;
        }
        const dup = employees.some(
            (emp) =>
                String(emp.employeeCode || '').toLowerCase() === trimmedCode.toLowerCase() &&
                (!editingEmp || String(emp.id) !== String(editingEmp.id))
        );
        if (dup) {
            setFormError(`Employee ID "${trimmedCode}" already exists. Please use a unique ID.`);
            return;
        }
        if (!trimmedName) {
            setFormError('Full name is required.');
            return;
        }
        if (trimmedEmail && !isValidEmail(trimmedEmail)) {
            setFormError('Please enter a valid official email address.');
            return;
        }
        if (trimmedPhone && !isValidPhone(trimmedPhone)) {
            setFormError('Please enter a valid phone number (7–20 digits).');
            return;
        }
        const parsedPerf = Number(formPerfScore);
        if (formPerfScore !== '' && (Number.isNaN(parsedPerf) || parsedPerf < 0 || parsedPerf > 100)) {
            setFormError('Performance score must be between 0 and 100.');
            return;
        }
        if (salaryVisible && formSalary !== '' && (Number.isNaN(Number(formSalary)) || Number(formSalary) < 0)) {
            setFormError('Salary must be a valid non-negative number.');
            return;
        }

        setSaving(true);
        try {
            const payload: Record<string, any> = {
                employeeCode: trimmedCode,
                fullName: trimmedName,
                email: trimmedEmail,
                phone: trimmedPhone,
                gender: formGender || 'Prefer not to say',
                dob: formDob,
                joiningDate: formJoiningDate,
                department: formDept || 'Development',
                designation: formDesignation || designations[0]?.name || 'Developer',
                reportingManager: formManager.trim() || currentUserName,
                employmentType: (formType || 'Full-time') as EmploymentType,
                workLocation: (formLocation || 'Office') as WorkLocation,
                address: formAddress.trim(),
                emergencyContact: formEmergency.trim(),
                status: (formStatus || 'Active') as EmployeeStatus,
                performanceScore: formPerfScore !== '' ? Math.min(100, Math.max(0, Math.round(parsedPerf))) : 92,
                accessRole: formAccessRole,
                actor: currentUserName
            };
            if (salaryVisible && formSalary !== '') {
                payload.salary = Number(formSalary) || 0;
            }

            let saved: any;
            if (editingEmp) {
                const res = await api.put(`/admin/employees/${editingEmp.id}`, payload);
                saved = res.data?.data;
            } else {
                const res = await api.post('/admin/employees', payload);
                saved = res.data?.data;
            }

            let photoFailed = false;
            if (pendingPhoto && saved?.id) {
                try {
                    const fd = new FormData();
                    fd.append('photo', pendingPhoto);
                    await api.post(`/admin/employees/${saved.id}/photo`, fd, { headers: { 'Content-Type': undefined } });
                } catch {
                    photoFailed = true;
                }
            }

            await loadAll(true);
            if (addAnother && !editingEmp) {
                resetCreateFields();
                showToast(
                    photoFailed ? `Added ${trimmedName}, but photo upload failed.` : `Added ${trimmedName} (${trimmedCode}). Ready for next entry.`,
                    photoFailed ? 'error' : 'success'
                );
            } else {
                setIsFormOpen(false);
                showToast(
                    photoFailed
                        ? `${editingEmp ? 'Updated' : 'Added'} ${trimmedName}, but photo upload failed.`
                        : editingEmp
                        ? `Updated profile for ${trimmedName}.`
                        : `Added ${trimmedName} (${trimmedCode}) to Team Management.`,
                    photoFailed ? 'error' : 'success'
                );
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Could not save employee.';
            setFormError(msg);
            showToast(msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDeactivate = async () => {
        if (!confirmDeactivateEmp) return;
        const nextStatus: EmployeeStatus = confirmDeactivateEmp.status === 'Inactive' ? 'Active' : 'Inactive';
        setDeletingId(confirmDeactivateEmp.id);
        try {
            await api.put(`/admin/employees/${confirmDeactivateEmp.id}`, {
                status: nextStatus,
                actor: currentUserName,
                history: [
                    ...(confirmDeactivateEmp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: nextStatus === 'Inactive' ? 'Employee Deactivated' : 'Employee Reactivated',
                        details: `Status changed to ${nextStatus}`,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            setConfirmDeactivateEmp(null);
            await loadAll(true);
            showToast(`${confirmDeactivateEmp.fullName} marked as ${nextStatus}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not update employee status.', 'error');
        } finally {
            setDeletingId(null);
        }
    };

    const handleConfirmDelete = async () => {
        if (!confirmDeleteEmp) return;
        setDeletingId(confirmDeleteEmp.id);
        try {
            await api.delete(`/admin/employees/${confirmDeleteEmp.id}`);
            const deletedName = confirmDeleteEmp.fullName;
            if (selectedEmpId && String(selectedEmpId) === String(confirmDeleteEmp.id)) {
                setSelectedEmpId(null);
            }
            setConfirmDeleteEmp(null);
            await loadAll(true);
            showToast(`Removed ${deletedName} from Team Management.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not delete employee.', 'error');
        } finally {
            setDeletingId(null);
        }
    };

    // Department Management handlers
    const openCreateDept = () => {
        setEditingDept(null);
        setDeptFormName('');
        setDeptFormHead('');
        setDeptFormDesc('');
        setDeptFormStatus('Active');
        setDeptModalOpen(true);
    };

    const openEditDept = (dept: DepartmentRecord) => {
        setEditingDept(dept);
        setDeptFormName(dept.name);
        setDeptFormHead(dept.head || '');
        setDeptFormDesc(dept.description || '');
        setDeptFormStatus(dept.status || 'Active');
        setDeptModalOpen(true);
    };

    const handleSaveDepartment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!deptFormName.trim()) {
            showToast('Department name is required.', 'error');
            return;
        }
        setSaving(true);
        try {
            if (editingDept) {
                await api.put(`/admin/departments/${editingDept.id}`, {
                    name: deptFormName.trim(),
                    head: deptFormHead.trim(),
                    description: deptFormDesc.trim(),
                    status: deptFormStatus
                });
                showToast(`Updated department "${deptFormName.trim()}".`);
            } else {
                await api.post('/admin/departments', {
                    name: deptFormName.trim(),
                    head: deptFormHead.trim(),
                    description: deptFormDesc.trim(),
                    status: deptFormStatus
                });
                showToast(`Created department "${deptFormName.trim()}".`);
            }
            setDeptModalOpen(false);
            await loadAll(true);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to save department.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDeleteDept = async () => {
        if (!confirmDeleteDept) return;
        setDeletingId(confirmDeleteDept.id);
        try {
            await api.delete(`/admin/departments/${confirmDeleteDept.id}`);
            setConfirmDeleteDept(null);
            if (viewingDept?.id === confirmDeleteDept.id) setViewingDept(null);
            await loadAll(true);
            showToast(`Removed department "${confirmDeleteDept.name}".`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not remove department.', 'error');
        } finally {
            setDeletingId(null);
        }
    };

    // Attendance & Leave handlers
    const handleMarkAttendance = async (emp: EmployeeRecord, overrideStatus?: AttendanceEntry['status']) => {
        const chosenStatus = overrideStatus || attStatus;
        setActionLoadingId(`att-${emp.id}`);
        try {
            const targetDate = attDateFilter || toDateInput();
            const entry: AttendanceEntry = {
                id: `att-${Date.now()}`,
                date: targetDate,
                checkIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                checkOut: '18:30',
                status: chosenStatus
            };
            const nextAtt = [entry, ...(emp.attendance || [])];
            await api.put(`/admin/employees/${emp.id}`, {
                attendance: nextAtt,
                history: [
                    ...(emp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Attendance Marked',
                        details: `${entry.date} (${chosenStatus})`,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            await loadAll(true);
            showToast(`Marked ${chosenStatus} for ${emp.fullName} on ${targetDate}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not mark attendance.', 'error');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleSaveAttendanceCorrection = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!correctingAtt) return;
        const { emp, entry } = correctingAtt;
        setSaving(true);
        try {
            const nextAtt = (emp.attendance || []).map((a) =>
                a.id === entry.id ? { ...a, status: corrStatus, checkIn: corrCheckIn, checkOut: corrCheckOut } : a
            );
            await api.put(`/admin/employees/${emp.id}`, {
                attendance: nextAtt,
                history: [
                    ...(emp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Attendance Corrected',
                        details: `${entry.date}: ${entry.status} -> ${corrStatus} (${corrCheckIn} - ${corrCheckOut})`,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            setCorrectingAtt(null);
            await loadAll(true);
            showToast(`Updated attendance entry for ${emp.fullName}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not update attendance.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleAddLeave = async (emp: EmployeeRecord) => {
        if (!leaveReason.trim()) {
            showToast('Please enter a leave reason.', 'error');
            return;
        }
        if (leaveTo < leaveFrom) {
            showToast('Leave "To Date" cannot be earlier than "From Date".', 'error');
            return;
        }
        setActionLoadingId(`leave-${emp.id}`);
        try {
            const entry: LeaveEntry = {
                id: `lv-${Date.now()}`,
                type: leaveType,
                fromDate: leaveFrom,
                toDate: leaveTo,
                reason: leaveReason.trim(),
                status: leaveApprovalStatus
            };
            const nextLeaves = [entry, ...(emp.leaves || [])];
            await api.put(`/admin/employees/${emp.id}`, {
                leaves: nextLeaves,
                status: leaveApprovalStatus === 'Approved' ? 'On Leave' : emp.status,
                history: [
                    ...(emp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Leave Recorded',
                        details: `${leaveType} (${leaveFrom} -> ${leaveTo}) • ${leaveApprovalStatus}`,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            setLeaveReason('');
            await loadAll(true);
            showToast(`Leave logged (${leaveApprovalStatus}) for ${emp.fullName}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not record leave.', 'error');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleLeaveDecision = async (emp: EmployeeRecord, leaveId: string, decision: 'Approved' | 'Rejected') => {
        setActionLoadingId(`lv-dec-${leaveId}`);
        try {
            const target = (emp.leaves || []).find((l) => l.id === leaveId);
            const nextLeaves = (emp.leaves || []).map((l) => (l.id === leaveId ? { ...l, status: decision } : l));
            const nextStatus: EmployeeStatus =
                decision === 'Approved'
                    ? 'On Leave'
                    : emp.status === 'On Leave' && !nextLeaves.some((l) => l.status === 'Approved')
                    ? 'Active'
                    : emp.status;
            await api.put(`/admin/employees/${emp.id}`, {
                leaves: nextLeaves,
                status: nextStatus,
                history: [
                    ...(emp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: `Leave ${decision}`,
                        details: target ? `${target.type} (${target.fromDate} -> ${target.toDate})` : leaveId,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            await loadAll(true);
            showToast(`Leave marked as ${decision}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not update leave.', 'error');
        } finally {
            setActionLoadingId(null);
        }
    };

    // Performance & Goals handlers
    const handleAddGoal = async (emp: EmployeeRecord) => {
        if (!newGoalTitle.trim()) return;
        const nextGoals: GoalItem[] = [...(emp.goals || []), { id: `goal-${Date.now()}`, title: newGoalTitle.trim(), completed: false }];
        setActionLoadingId(`goal-${emp.id}`);
        try {
            await api.put(`/admin/employees/${emp.id}`, { goals: nextGoals });
            setNewGoalTitle('');
            await loadAll(true);
            showToast('Added performance objective.');
        } catch {
            showToast('Could not add goal.', 'error');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleToggleGoal = async (emp: EmployeeRecord, goalId: string) => {
        const nextGoals = (emp.goals || []).map((g) => (g.id === goalId ? { ...g, completed: !g.completed } : g));
        try {
            await api.put(`/admin/employees/${emp.id}`, { goals: nextGoals });
            await loadAll(true);
        } catch {
            showToast('Could not update goal.', 'error');
        }
    };

    const handleSavePerfReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!perfEditModalEmp) return;
        const num = Math.min(100, Math.max(0, Number(perfEditScore) || 92));
        setSaving(true);
        try {
            const nextHist = [
                {
                    id: `pr-${Date.now()}`,
                    date: toDateInput(),
                    score: num,
                    feedback: perfEditFeedback.trim() || 'Performance rating updated.',
                    reviewer: currentUserName
                },
                ...(perfEditModalEmp.performanceHistory || [])
            ];
            await api.put(`/admin/employees/${perfEditModalEmp.id}`, {
                performanceScore: num,
                managerFeedback: perfEditFeedback.trim(),
                performanceHistory: nextHist,
                history: [
                    ...(perfEditModalEmp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Performance Review Logged',
                        details: `Score: ${num}%`,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            setPerfEditModalEmp(null);
            await loadAll(true);
            showToast(`Updated performance review for ${perfEditModalEmp.fullName}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not save review.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDocUpload = async (emp: EmployeeRecord, files: FileList | null) => {
        if (!files || !files.length) return;
        setUploadingDocs(true);
        try {
            const fd = new FormData();
            Array.from(files).forEach((f) => fd.append('files', f));
            await api.post(`/admin/employees/${emp.id}/documents`, fd, { headers: { 'Content-Type': undefined } });
            await loadAll(true);
            showToast(`Uploaded ${files.length} document(s) for ${emp.fullName}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Document upload failed.', 'error');
        } finally {
            setUploadingDocs(false);
            if (docRef.current) docRef.current.value = '';
        }
    };

    const handleDeleteDocument = async (emp: EmployeeRecord, docId: string) => {
        setActionLoadingId(`doc-${docId}`);
        try {
            const target = (emp.documents || []).find((d) => d.id === docId);
            const nextDocs = (emp.documents || []).filter((d) => d.id !== docId);
            await api.put(`/admin/employees/${emp.id}`, {
                documents: nextDocs,
                history: [
                    ...(emp.history || []),
                    {
                        id: `hist-${Date.now()}`,
                        action: 'Document Removed',
                        details: target?.name || docId,
                        actor: currentUserName,
                        timestamp: new Date().toISOString()
                    }
                ]
            });
            await loadAll(true);
            showToast('Document removed.');
        } catch {
            showToast('Could not remove document.', 'error');
        } finally {
            setActionLoadingId(null);
        }
    };

    // EMPLOYEE PROFILE DETAILS VIEW
    const renderEmployeeProfile = (emp: EmployeeRecord) => {
        const { empTasks, empProjects, completedTasks } = getEmpWorkload(emp);
        const presentDays = (emp.attendance || []).filter((a) => a.status === 'Present' || a.status === 'Remote').length;
        const absentDays = (emp.attendance || []).filter((a) => a.status === 'Absent').length;
        const halfDays = (emp.attendance || []).filter((a) => a.status === 'Half Day').length;
        const compGoals = (emp.goals || []).filter((g) => g.completed).length;

        const profileTabs: Array<{ id: EmployeeProfileTab; label: string }> = [
            { id: 'overview', label: 'Overview' },
            { id: 'personal', label: 'Personal Information' },
            { id: 'work', label: 'Work Information' },
            { id: 'tasks', label: `Assigned Tasks (${empTasks.length})` },
            { id: 'projects', label: `Assigned Projects (${empProjects.length})` },
            { id: 'attendance', label: `Attendance (${(emp.attendance || []).length})` },
            { id: 'leaves', label: `Leave History (${(emp.leaves || []).length})` },
            { id: 'performance', label: 'Performance & Goals' },
            { id: 'documents', label: `Documents (${(emp.documents || []).length})` },
            { id: 'history', label: `Activity History (${(emp.history || []).length})` }
        ];

        return (
            <div className="space-y-6 animate-slide-up pb-12">
                <div className="flex items-center justify-between gap-3">
                    <button
                        onClick={() => setSelectedEmpId(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to Team Management
                    </button>
                    <button
                        onClick={() => loadAll(true)}
                        disabled={refreshing}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                </div>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                        {emp.photo ? (
                            <img src={resolveMediaUrl(emp.photo)} alt={emp.fullName} className="w-16 h-16 rounded-2xl object-cover border border-[var(--border-color)] shrink-0" />
                        ) : (
                            <div className="w-16 h-16 rounded-2xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center text-xl font-bold shrink-0">
                                {emp.fullName.slice(0, 2).toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                                    {emp.employeeCode}
                                </span>
                                <h1 className="text-xl font-bold text-[var(--text-primary)] truncate">{emp.fullName}</h1>
                                <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${statusStyle(emp.status)}`}>{emp.status}</span>
                            </div>
                            <p className="text-sm text-[var(--text-secondary)] mt-1">
                                {emp.designation} • {emp.department} ({emp.employmentType})
                            </p>
                            <div className="flex flex-wrap gap-4 text-xs text-[var(--text-secondary)] mt-2">
                                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {emp.email || '—'}</span>
                                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {emp.phone || '—'}</span>
                                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {emp.workLocation}</span>
                                <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Joined {emp.joiningDate || '—'}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canEdit && (
                            <>
                                <button
                                    onClick={() => openEditModal(emp)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--text-primary)]"
                                >
                                    <Edit3 className="w-3.5 h-3.5" /> Edit Employee
                                </button>
                                <button
                                    onClick={() => setConfirmDeactivateEmp(emp)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-amber-400 hover:border-amber-500/40"
                                >
                                    <Power className="w-3.5 h-3.5" /> {emp.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                                </button>
                            </>
                        )}
                        {canDelete && (
                            <button
                                onClick={() => setConfirmDeleteEmp(emp)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 text-xs font-semibold text-rose-400"
                            >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                        )}
                    </div>
                </div>

                {/* Horizontally Scrollable Profile Tabs */}
                <div className="overflow-x-auto pb-1">
                    <div className="flex items-center gap-2 min-w-max border-b border-[var(--border-color)] pb-3">
                        {profileTabs.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => setProfileTab(t.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all ${
                                    profileTab === t.id
                                        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>

                {profileTab === 'overview' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2 text-xs">
                            <div className="text-[var(--text-secondary)]">Reporting Manager</div>
                            <div className="text-base font-bold text-[var(--text-primary)]">{emp.reportingManager || 'Unassigned'}</div>
                            <div className="text-[11px] text-[var(--text-tertiary)]">Joined: {emp.joiningDate || '—'}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2 text-xs">
                            <div className="text-[var(--text-secondary)]">Performance Score</div>
                            <div className="text-base font-bold text-emerald-400">{emp.performanceScore ?? 92}%</div>
                            <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${emp.performanceScore ?? 92}%` }} />
                            </div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2 text-xs">
                            <div className="text-[var(--text-secondary)]">Workload &amp; Delivery</div>
                            <div className="text-base font-bold text-[var(--text-primary)]">
                                {completedTasks}/{empTasks.length} Tasks Done • {empProjects.length} Projects
                            </div>
                            <div className="text-[11px] text-[var(--text-tertiary)]">{compGoals}/{(emp.goals || []).length} Objectives Met</div>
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
                        <div><span className="text-[var(--text-secondary)] block mb-1">Full Name</span><span className="text-[var(--text-primary)] font-semibold">{emp.fullName}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Employee ID</span><span className="font-mono text-[var(--color-primary)]">{emp.employeeCode}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Official Email</span><span className="text-[var(--text-primary)]">{emp.email || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Phone Number</span><span className="text-[var(--text-primary)]">{emp.phone || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Gender</span><span className="text-[var(--text-primary)]">{emp.gender || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Date of Birth</span><span className="text-[var(--text-primary)]">{emp.dob || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Emergency Contact</span><span className="text-[var(--text-primary)]">{emp.emergencyContact || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Access Role</span><span className="text-[var(--text-primary)]">{emp.accessRole || 'Employee'}</span></div>
                        <div className="md:col-span-2"><span className="text-[var(--text-secondary)] block mb-1">Address</span><span className="text-[var(--text-primary)]">{emp.address || '—'}</span></div>
                    </div>
                )}

                {profileTab === 'work' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div><span className="text-[var(--text-secondary)] block mb-1">Employee ID</span><span className="text-[var(--color-primary)] font-mono">{emp.employeeCode}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Department</span><span className="text-[var(--text-primary)] font-semibold">{emp.department}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Designation</span><span className="text-[var(--text-primary)] font-semibold">{emp.designation}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Reporting Manager</span><span className="text-[var(--text-primary)]">{emp.reportingManager || 'Unassigned'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Joining Date</span><span className="text-[var(--text-primary)]">{emp.joiningDate || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Employment Type</span><span className="text-[var(--text-primary)]">{emp.employmentType}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Work Location</span><span className="text-[var(--text-primary)]">{emp.workLocation}</span></div>
                        <div><span className="text-[var(--text-secondary)] block mb-1">Status</span><span className="text-[var(--text-primary)]">{emp.status}</span></div>
                        <div>
                            <span className="text-[var(--text-secondary)] block mb-1">Compensation</span>
                            {emp.salaryRestricted || !salaryVisible ? (
                                <span className="inline-flex items-center gap-1 text-amber-400"><Lock className="w-3.5 h-3.5" /> Restricted</span>
                            ) : (
                                <span className="text-emerald-400 font-bold">{formatINR(emp.salary || 0)}</span>
                            )}
                        </div>
                    </div>
                )}

                {profileTab === 'tasks' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2.5">
                        {empTasks.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">No tasks assigned to {emp.fullName}.</p>
                        ) : (
                            empTasks.map((t) => (
                                <div key={t.id} className="flex flex-wrap justify-between items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                                    <div>
                                        <span className="text-[var(--text-primary)] font-medium">{t.title}</span>
                                        {t.dueDate && <span className="text-[var(--text-tertiary)] ml-2">Due: {String(t.dueDate).slice(0, 10)}</span>}
                                    </div>
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">{t.status}</span>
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
                                <div key={p.id} className="flex justify-between items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                                    <div>
                                        <span className="text-[var(--text-primary)] font-medium">{p.name}</span>
                                        {p.status && <span className="text-[var(--text-tertiary)] ml-2">• {p.status}</span>}
                                    </div>
                                    <span className="text-emerald-400 font-semibold">{p.progress || 0}%</span>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {profileTab === 'attendance' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <span className="text-[var(--text-secondary)]">Present / Remote Days</span>
                                <div className="text-lg font-bold text-emerald-400 mt-0.5">{presentDays}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <span className="text-[var(--text-secondary)]">Absent Days</span>
                                <div className="text-lg font-bold text-rose-400 mt-0.5">{absentDays}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <span className="text-[var(--text-secondary)]">Half Days / Late</span>
                                <div className="text-lg font-bold text-amber-400 mt-0.5">{halfDays}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <span className="text-[var(--text-secondary)]">Leave Records</span>
                                <div className="text-lg font-bold text-[var(--color-primary)] mt-0.5">{(emp.leaves || []).length}</div>
                            </div>
                        </div>

                        {canEdit && (
                            <div className="flex flex-wrap items-center gap-2">
                                <select
                                    value={attStatus}
                                    onChange={(e) => setAttStatus(e.target.value as AttendanceEntry['status'])}
                                    className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                >
                                    {ATTENDANCE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                                </select>
                                <button
                                    onClick={() => handleMarkAttendance(emp)}
                                    disabled={actionLoadingId === `att-${emp.id}`}
                                    className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold disabled:opacity-60"
                                >
                                    {actionLoadingId === `att-${emp.id}` ? 'Logging...' : "Log Today's Attendance"}
                                </button>
                            </div>
                        )}

                        <div className="space-y-2 text-xs">
                            {(emp.attendance || []).length === 0 ? (
                                <p className="text-[var(--text-secondary)]">No attendance logs recorded yet.</p>
                            ) : (
                                (emp.attendance || []).map((a) => (
                                    <div key={a.id} className="flex flex-wrap justify-between items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-primary)]">{a.date} ({a.checkIn} - {a.checkOut})</span>
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${attendanceStatusStyle(a.status)}`}>{a.status}</span>
                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCorrectingAtt({ emp, entry: a });
                                                        setCorrStatus(a.status);
                                                        setCorrCheckIn(a.checkIn);
                                                        setCorrCheckOut(a.checkOut);
                                                    }}
                                                    className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
                                                >
                                                    Correct
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {profileTab === 'leaves' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        {canEdit && (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                                    <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                        <option value="Casual Leave">Casual Leave</option>
                                        <option value="Sick Leave">Sick Leave</option>
                                        <option value="Earned Leave">Earned Leave</option>
                                    </select>
                                    <DatePickerField placeholder="Enter from date" value={leaveFrom} onChange={(val) => setLeaveFrom(val)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                                    <DatePickerField placeholder="Enter to date" value={leaveTo} onChange={(val) => setLeaveTo(val)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                                    <select value={leaveApprovalStatus} onChange={(e) => setLeaveApprovalStatus(e.target.value as LeaveEntry['status'])} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                        <option value="Approved">Approved</option>
                                        <option value="Pending">Pending</option>
                                    </select>
                                    <button onClick={() => handleAddLeave(emp)} disabled={actionLoadingId === `leave-${emp.id}`} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-60">
                                        {actionLoadingId === `leave-${emp.id}` ? 'Saving...' : 'Record Leave'}
                                    </button>
                                </div>
                                <input value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} placeholder="Enter leave reason" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            </>
                        )}
                        <div className="space-y-2 text-xs">
                            {(emp.leaves || []).length === 0 ? (
                                <p className="text-[var(--text-secondary)]">No leave history recorded.</p>
                            ) : (
                                (emp.leaves || []).map((l) => (
                                    <div key={l.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div>
                                            <span className="text-[var(--text-primary)] font-semibold">{l.type}</span>
                                            <span className="text-[var(--text-secondary)] ml-2">{l.fromDate} -&gt; {l.toDate}</span>
                                            <div className="text-[var(--text-secondary)] mt-0.5">{l.reason}</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${leaveStatusStyle(l.status)}`}>{l.status}</span>
                                            {canEdit && l.status === 'Pending' && (
                                                <>
                                                    <button onClick={() => handleLeaveDecision(emp, l.id, 'Approved')} disabled={actionLoadingId === `lv-dec-${l.id}`} title="Approve" className="p-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"><Check className="w-3.5 h-3.5" /></button>
                                                    <button onClick={() => handleLeaveDecision(emp, l.id, 'Rejected')} disabled={actionLoadingId === `lv-dec-${l.id}`} title="Reject" className="p-1 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30"><Ban className="w-3.5 h-3.5" /></button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {profileTab === 'performance' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-4">
                            <div>
                                <div className="text-[var(--text-secondary)]">Current Performance Rating</div>
                                <div className="text-2xl font-bold text-emerald-400 mt-0.5">{emp.performanceScore ?? 92}%</div>
                                {emp.managerFeedback && (
                                    <p className="text-[var(--text-secondary)] mt-1">
                                        <strong className="text-[var(--text-primary)]">Manager Feedback:</strong> {emp.managerFeedback}
                                    </p>
                                )}
                            </div>
                            {canEdit && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPerfEditModalEmp(emp);
                                        setPerfEditScore(String(emp.performanceScore ?? 92));
                                        setPerfEditFeedback(emp.managerFeedback || '');
                                    }}
                                    className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold"
                                >
                                    Log Performance Review
                                </button>
                            )}
                        </div>

                        <div className="space-y-3">
                            <div className="font-bold text-[var(--text-primary)] flex items-center gap-2">
                                <Target className="w-4 h-4 text-[var(--color-primary)]" /> Goals &amp; Completed Objectives ({compGoals}/{(emp.goals || []).length})
                            </div>
                            {canEdit && (
                                <div className="flex gap-2">
                                    <input
                                        value={newGoalTitle}
                                        onChange={(e) => setNewGoalTitle(e.target.value)}
                                        placeholder="Enter new goal or objective..."
                                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleAddGoal(emp)}
                                        disabled={!newGoalTitle.trim() || actionLoadingId === `goal-${emp.id}`}
                                        className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] font-semibold disabled:opacity-50"
                                    >
                                        Add Goal
                                    </button>
                                </div>
                            )}
                            {(emp.goals || []).length === 0 ? (
                                <p className="text-[var(--text-secondary)]">No objectives assigned yet.</p>
                            ) : (
                                <div className="space-y-2">
                                    {(emp.goals || []).map((g) => (
                                        <label key={g.id} className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <input type="checkbox" checked={g.completed} disabled={!canEdit} onChange={() => handleToggleGoal(emp, g.id)} />
                                            <span className={g.completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)] font-medium'}>
                                                {g.title}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        {(emp.performanceHistory || []).length > 0 && (
                            <div className="space-y-2 pt-2 border-t border-[var(--border-color)]">
                                <div className="font-bold text-[var(--text-primary)]">Performance History</div>
                                {(emp.performanceHistory || []).map((ph) => (
                                    <div key={ph.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                                        <div>
                                            <div className="font-semibold text-[var(--color-primary)]">{ph.score}% • Reviewed by {ph.reviewer}</div>
                                            <div className="text-[var(--text-secondary)] mt-0.5">{ph.feedback}</div>
                                        </div>
                                        <div className="text-[var(--text-tertiary)]">{ph.date}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {profileTab === 'documents' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        <div className="flex flex-wrap justify-between items-center gap-3">
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Employee Documents (IDs, Contracts, Certifications)</h3>
                            {canEdit && (
                                <>
                                    <button onClick={() => docRef.current?.click()} disabled={uploadingDocs} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold disabled:opacity-60">
                                        <Upload className="w-3.5 h-3.5" /> {uploadingDocs ? 'Uploading...' : 'Upload Documents'}
                                    </button>
                                    <input ref={docRef} type="file" multiple className="hidden" onChange={(e) => handleDocUpload(emp, e.target.files)} />
                                </>
                            )}
                        </div>
                        {(emp.documents || []).length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">No documents uploaded for {emp.fullName} yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                {(emp.documents || []).map((doc) => (
                                    <div key={doc.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <a href={resolveMediaUrl(doc.url)} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 text-[var(--text-primary)] min-w-0 flex-1">
                                            <FileText className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                                            <span className="truncate">{doc.name}</span>
                                        </a>
                                        {canEdit && (
                                            <button onClick={() => handleDeleteDocument(emp, doc.id)} disabled={actionLoadingId === `doc-${doc.id}`} className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-rose-400">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {profileTab === 'history' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2.5 text-xs">
                        {(emp.history || []).length === 0 ? (
                            <p className="text-[var(--text-secondary)]">No activity history logged yet.</p>
                        ) : (
                            [...(emp.history || [])].reverse().map((h, i) => (
                                <div key={h.id || i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                    <div>
                                        <div className="font-semibold text-[var(--color-primary)]">{h.action}</div>
                                        <div className="text-[var(--text-secondary)]">{h.details}{h.actor ? ` • by ${h.actor}` : ''}</div>
                                    </div>
                                    <div className="text-[var(--text-tertiary)] shrink-0">{new Date(h.timestamp).toLocaleString()}</div>
                                </div>
                            ))
                        )}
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
        { id: 'departments', label: 'Departments', count: departmentNames.length },
        { id: 'attendance', label: 'Employee Attendance' },
        { id: 'performance', label: 'Employee Performance' }
    ];

    const renderModalsAndToast = () => (
        <>
            {toast && (
                <div className={`fixed bottom-6 right-6 z-[10000] px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl flex items-center gap-2 ${toast.type === 'error' ? 'border-rose-500/40 text-rose-400' : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'}`}>
                    {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* DEACTIVATE CONFIRMATION MODAL */}
            {confirmDeactivateEmp && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !deletingId && setConfirmDeactivateEmp(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                                    <Power className="w-5 h-5 text-amber-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                                        {confirmDeactivateEmp.status === 'Inactive' ? 'Reactivate Employee?' : 'Deactivate Employee?'}
                                    </h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        {confirmDeactivateEmp.status === 'Inactive'
                                            ? `Restore ${confirmDeactivateEmp.fullName} to Active directory status?`
                                            : `Deactivating ${confirmDeactivateEmp.fullName} (${confirmDeactivateEmp.employeeCode}) preserves historical tasks, attendance, and payroll records.`}
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2.5 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setConfirmDeactivateEmp(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]">Cancel</button>
                                <button type="button" disabled={Boolean(deletingId)} onClick={handleConfirmDeactivate} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-60">
                                    {deletingId ? 'Updating...' : confirmDeactivateEmp.status === 'Inactive' ? 'Activate Employee' : 'Deactivate Employee'}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* DELETE EMPLOYEE CONFIRMATION MODAL */}
            {confirmDeleteEmp && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !deletingId && setConfirmDeleteEmp(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Employee Record?</h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        Permanently remove <span className="font-semibold text-[var(--text-primary)]">{confirmDeleteEmp.fullName}</span> (<span className="font-mono text-[var(--color-primary)]">{confirmDeleteEmp.employeeCode}</span>)? This action cannot be undone.
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2.5 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" disabled={Boolean(deletingId)} onClick={() => setConfirmDeleteEmp(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]">Cancel</button>
                                <button type="button" disabled={Boolean(deletingId)} onClick={handleConfirmDelete} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-60">
                                    {deletingId ? 'Deleting...' : 'Delete Employee'}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* ADD / EDIT DEPARTMENT MODAL */}
            {deptModalOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !saving && setDeptModalOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <form onSubmit={handleSaveDepartment} className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
                            <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3">
                                <h3 className="text-base font-bold text-[var(--text-primary)]">{editingDept ? 'Edit Department' : 'Add Department'}</h3>
                                <button type="button" onClick={() => setDeptModalOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                            </div>
                            <div>
                                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Department Name *</label>
                                <input required value={deptFormName} onChange={(e) => setDeptFormName(e.target.value)} placeholder="Enter department name" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Department Head</label>
                                    <select value={deptFormHead} onChange={(e) => setDeptFormHead(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                        <option value="">Select department head</option>
                                        {employees.map((e) => <option key={e.id} value={e.fullName}>{e.fullName}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Department Status</label>
                                    <select value={deptFormStatus} onChange={(e) => setDeptFormStatus(e.target.value as 'Active' | 'Inactive')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Description</label>
                                <textarea rows={3} value={deptFormDesc} onChange={(e) => setDeptFormDesc(e.target.value)} placeholder="Enter department scope and responsibilities..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] resize-none" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setDeptModalOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold">{saving ? 'Saving...' : 'Save Department'}</button>
                            </div>
                        </form>
                    </div>
                </ModalPortal>
            )}

            {/* VIEW DEPARTMENT & MANAGE EMPLOYEES MODAL */}
            {viewingDept && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setViewingDept(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
                            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] pb-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-bold text-[var(--text-primary)]">{viewingDept.name}</h3>
                                        <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusStyle(viewingDept.status || 'Active')}`}>{viewingDept.status || 'Active'}</span>
                                    </div>
                                    <p className="text-[var(--text-secondary)] mt-1">{viewingDept.description || 'Department team and functional ownership.'}</p>
                                    <p className="text-[var(--text-tertiary)] mt-1">Department Head: <strong className="text-[var(--color-primary)]">{viewingDept.head || 'Unassigned'}</strong></p>
                                </div>
                                <button type="button" onClick={() => setViewingDept(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                            </div>
                            <div className="space-y-2">
                                <div className="font-semibold text-[var(--text-primary)]">Assigned Team Members</div>
                                {employees.filter((e) => e.department === viewingDept.name).length === 0 ? (
                                    <p className="text-[var(--text-secondary)]">No employees assigned to {viewingDept.name} yet.</p>
                                ) : (
                                    employees
                                        .filter((e) => e.department === viewingDept.name)
                                        .map((m) => (
                                            <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                                <div>
                                                    <div className="font-semibold text-[var(--text-primary)]">{m.fullName} <span className="font-mono text-[10px] text-[var(--color-primary)]">({m.employeeCode})</span></div>
                                                    <div className="text-[var(--text-secondary)]">{m.designation} • {m.workLocation}</div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setViewingDept(null);
                                                        setSelectedEmpId(m.id);
                                                        setProfileTab('overview');
                                                    }}
                                                    className="px-3 py-1.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold"
                                                >
                                                    View Profile
                                                </button>
                                            </div>
                                        ))
                                )}
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* DELETE DEPARTMENT CONFIRMATION */}
            {confirmDeleteDept && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !deletingId && setConfirmDeleteDept(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Department?</h3>
                            <p className="text-xs text-[var(--text-secondary)]">Remove department <strong className="text-[var(--text-primary)]">{confirmDeleteDept.name}</strong> from department directory?</p>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setConfirmDeleteDept(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">Cancel</button>
                                <button type="button" onClick={handleConfirmDeleteDept} disabled={Boolean(deletingId)} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">Delete</button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* ATTENDANCE CORRECTION MODAL */}
            {correctingAtt && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !saving && setCorrectingAtt(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <form onSubmit={handleSaveAttendanceCorrection} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Correct Attendance ({correctingAtt.emp.fullName})</h3>
                            <div className="text-[var(--text-secondary)]">Date: <strong className="text-[var(--text-primary)]">{correctingAtt.entry.date}</strong></div>
                            <div>
                                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Attendance Status</label>
                                <select value={corrStatus} onChange={(e) => setCorrStatus(e.target.value as AttendanceEntry['status'])} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                    {ATTENDANCE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Check In</label>
                                    <input value={corrCheckIn} onChange={(e) => setCorrCheckIn(e.target.value)} placeholder="Enter check-in" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Check Out</label>
                                    <input value={corrCheckOut} onChange={(e) => setCorrCheckOut(e.target.value)} placeholder="Enter check-out" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setCorrectingAtt(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold">{saving ? 'Saving...' : 'Apply Correction'}</button>
                            </div>
                        </form>
                    </div>
                </ModalPortal>
            )}

            {/* PERFORMANCE REVIEW MODAL */}
            {perfEditModalEmp && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !saving && setPerfEditModalEmp(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                        <form onSubmit={handleSavePerfReview} className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4 text-xs">
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Performance Review: {perfEditModalEmp.fullName}</h3>
                            <div>
                                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Performance Score (0-100%)</label>
                                <input type="number" min="0" max="100" value={perfEditScore} onChange={(e) => setPerfEditScore(e.target.value)} placeholder="Enter performance score" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                            </div>
                            <div>
                                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Manager Feedback</label>
                                <textarea rows={3} value={perfEditFeedback} onChange={(e) => setPerfEditFeedback(e.target.value)} placeholder="Enter manager feedback and review notes..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] resize-none" />
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setPerfEditModalEmp(null)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold">{saving ? 'Saving...' : 'Save Review'}</button>
                            </div>
                        </form>
                    </div>
                </ModalPortal>
            )}

            {/* ADD / EDIT EMPLOYEE MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => !saving && setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                                <div>
                                    <h2 className="text-lg font-bold text-[var(--text-primary)]">{editingEmp ? 'Edit Employee Profile' : 'Add New Employee'}</h2>
                                    <p className="text-xs text-[var(--text-secondary)]">Structured personal, employment, compensation &amp; RBAC onboarding</p>
                                </div>
                                <button type="button" onClick={() => !saving && setIsFormOpen(false)} className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    submitEmployeeForm(false);
                                }}
                                className="p-6 space-y-5"
                            >
                                {formError && (
                                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 shrink-0" />
                                        <span>{formError}</span>
                                    </div>
                                )}

                                {/* Section 1: Personal & Contact */}
                                <div className="space-y-4">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] border-b border-[var(--border-color)] pb-1.5">
                                        1. Personal Details &amp; Contact Information
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Employee ID *</label>
                                            <input
                                                placeholder="Enter employee ID"
                                                value={formCode}
                                                onChange={(e) => setFormCode(e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]"
                                            />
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
                                            <div className="flex items-center gap-2.5">
                                                {(photoPreviewUrl || editingEmp?.photo) && (
                                                    <img src={photoPreviewUrl || resolveMediaUrl(editingEmp?.photo || '')} alt="Preview" className="w-9 h-9 rounded-lg object-cover border border-[var(--border-color)] shrink-0" />
                                                )}
                                                <input
                                                    ref={photoRef}
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => setPendingPhoto(e.target.files?.[0] || null)}
                                                    className="w-full min-w-0 text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1.5 cursor-pointer file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--color-primary-soft)] file:text-[var(--color-primary)] hover:file:bg-[var(--color-primary)] hover:file:text-[var(--text-on-primary)] file:cursor-pointer file:transition-colors"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Gender (Optional)</label>
                                            <select value={formGender} onChange={(e) => setFormGender(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select gender</option>
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                                <option value="Prefer not to say">Prefer not to say</option>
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
                                </div>

                                {/* Section 2: Employment, Department & Reporting Manager */}
                                <div className="space-y-4">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] border-b border-[var(--border-color)] pb-1.5">
                                        2. Employment Details, Department &amp; Reporting Manager
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                                            <select value={formDept} onChange={(e) => setFormDept(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select department</option>
                                                {departmentNames.map((d) => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Designation</label>
                                            <select value={formDesignation} onChange={(e) => setFormDesignation(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="">Select designation</option>
                                                {availableDesignations.map((d) => <option key={d} value={d}>{d}</option>)}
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
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Access Role</label>
                                            <select value={formAccessRole} onChange={(e) => setFormAccessRole(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                                <option value="Employee">Employee</option>
                                                <option value="Team Leader">Team Leader</option>
                                                <option value="Department Manager">Department Manager</option>
                                                <option value="HR Manager">HR Manager</option>
                                                <option value="Admin">Admin</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Section 3: Compensation, Performance & Address */}
                                <div className="space-y-4">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)] border-b border-[var(--border-color)] pb-1.5">
                                        3. Compensation (RBAC), Performance &amp; Emergency Contact
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Salary (Restricted)</label>
                                            {salaryVisible ? (
                                                <input placeholder="Enter salary" type="number" min="0" value={formSalary} onChange={(e) => setFormSalary(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                            ) : (
                                                <div className="px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-xs text-amber-400 flex items-center gap-1.5">
                                                    <Lock className="w-3.5 h-3.5" /> Restricted by RBAC
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Performance (%)</label>
                                            <input placeholder="Enter score" type="number" min="0" max="100" value={formPerfScore} onChange={(e) => setFormPerfScore(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Address</label>
                                            <input placeholder="Enter address" value={formAddress} onChange={(e) => setFormAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Emergency Contact</label>
                                            <input value={formEmergency} onChange={(e) => setFormEmergency(e.target.value)} placeholder="Enter emergency contact" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-[var(--border-color)]">
                                    <button type="button" disabled={saving} onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs sm:text-sm text-[var(--text-secondary)]">
                                        Cancel
                                    </button>
                                    {!editingEmp && (
                                        <button
                                            type="button"
                                            disabled={saving}
                                            onClick={() => submitEmployeeForm(true)}
                                            className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs sm:text-sm font-semibold disabled:opacity-60"
                                        >
                                            Save &amp; Add Another
                                        </button>
                                    )}
                                    <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold disabled:opacity-60">
                                        {saving ? 'Saving...' : editingEmp ? 'Update Employee' : 'Save Employee'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </>
    );

    // Department chart data for Performance tab
    const deptPerfChartData = useMemo(() => {
        const map = new Map<string, { department: string; avgScore: number; count: number; total: number }>();
        employees.forEach((e) => {
            const dept = e.department || 'General';
            const cur = map.get(dept) || { department: dept, avgScore: 0, count: 0, total: 0 };
            cur.count += 1;
            cur.total += Number(e.performanceScore ?? 92);
            cur.avgScore = Math.round(cur.total / cur.count);
            map.set(dept, cur);
        });
        return Array.from(map.values());
    }, [employees]);

    // Attendance tab summary counts for selected date
    const attendanceTabStats = useMemo(() => {
        let present = 0;
        let remote = 0;
        let halfDay = 0;
        let absent = 0;
        let leavesTotal = 0;
        filteredEmployees.forEach((emp) => {
            leavesTotal += (emp.leaves || []).length;
            const entry = (emp.attendance || []).find((a) => !attDateFilter || a.date === attDateFilter);
            if (entry) {
                if (entry.status === 'Present') present += 1;
                else if (entry.status === 'Remote') remote += 1;
                else if (entry.status === 'Half Day') halfDay += 1;
                else if (entry.status === 'Absent') absent += 1;
            }
        });
        return { present, remote, halfDay, absent, leavesTotal };
    }, [filteredEmployees, attDateFilter]);

    if (selectedEmp) {
        return (
            <>
                {renderModalsAndToast()}
                {renderEmployeeProfile(selectedEmp)}
            </>
        );
    }

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {renderModalsAndToast()}

            {/* Header */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">Team Management</h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30">
                                {employees.length} {employees.length === 1 ? 'Employee' : 'Employees'}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                            Enterprise directory, departments, attendance, performance tracking &amp; RBAC access control
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)]">
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export CSV
                    </button>
                    <button type="button" onClick={() => loadAll(true)} disabled={refreshing} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                    {canCreate && (
                        <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs sm:text-sm font-semibold shadow-lg shadow-black/15">
                            <Plus className="w-4 h-4" /> Add Employee
                        </button>
                    )}
                </div>
            </div>

            {/* 5 Clickable KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <button type="button" onClick={() => setActiveTab('all')} className={`text-left rounded-2xl border p-4 transition-all ${activeTab === 'all' ? 'bg-[var(--bg-card)] border-[var(--color-primary)]/45' : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/30'}`}>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Total Employees</span>
                        <Users className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5">{tabCounts.all}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{departmentNames.length} departments</div>
                </button>
                <button type="button" onClick={() => setActiveTab('active')} className={`text-left rounded-2xl border p-4 transition-all ${activeTab === 'active' ? 'bg-[var(--bg-card)] border-emerald-500/45' : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-emerald-500/30'}`}>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Active Staff</span>
                        <UserCheck className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1.5">{tabCounts.active}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Currently active</div>
                </button>
                <button type="button" onClick={() => setActiveTab('on_leave')} className={`text-left rounded-2xl border p-4 transition-all ${activeTab === 'on_leave' ? 'bg-[var(--bg-card)] border-amber-500/45' : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-amber-500/30'}`}>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>On Leave</span>
                        <Palmtree className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400 mt-1.5">{tabCounts.on_leave}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Approved leave</div>
                </button>
                <button type="button" onClick={() => setActiveTab('inactive')} className={`text-left rounded-2xl border p-4 transition-all ${activeTab === 'inactive' ? 'bg-[var(--bg-card)] border-rose-500/45' : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-rose-500/30'}`}>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Inactive Employees</span>
                        <UserMinus className="w-4 h-4 text-rose-400" />
                    </div>
                    <div className="text-2xl font-bold text-rose-400 mt-1.5">{tabCounts.inactive}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Deactivated profiles</div>
                </button>
                <button type="button" onClick={() => setActiveTab('performance')} className={`col-span-2 sm:col-span-1 text-left rounded-2xl border p-4 transition-all ${activeTab === 'performance' ? 'bg-[var(--bg-card)] border-[var(--color-primary)]/45' : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/30'}`}>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Average Performance</span>
                        <Award className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--color-primary)] mt-1.5">{avgPerformance}%</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Team rating index</div>
                </button>
            </div>

            {/* Horizontally Scrollable Navigation Tabs */}
            <div className="overflow-x-auto pb-1">
                <div className="flex items-center gap-2 min-w-max border-b border-[var(--border-color)] pb-3">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all ${
                                activeTab === tab.id
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <span>{tab.label}</span>
                            {tab.count !== undefined && <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[11px]">{tab.count}</span>}
                        </button>
                    ))}
                </div>
            </div>

            {/* Search & Multi-Criteria Filter Toolbar */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Enter ID, name, email, phone, designation, department, or manager to search..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                            <option value="All">Select department (All)</option>
                            {departmentNames.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                            <option value="All">Select type (All)</option>
                            {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <button
                            type="button"
                            onClick={() => setShowAdvancedFilters((v) => !v)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold ${
                                showAdvancedFilters
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                            }`}
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>Filters</span>
                            {activeFilterCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[10px]">
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>
                        {activeFilterCount > 0 && (
                            <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]">
                                <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                            </button>
                        )}
                        {(activeTab === 'all' || activeTab === 'active' || activeTab === 'inactive' || activeTab === 'on_leave') && (
                            <div className="flex items-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-0.5">
                                <button type="button" onClick={() => setViewMode('grid')} title="Grid View" className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'}`}>
                                    <LayoutGrid className="w-4 h-4" />
                                </button>
                                <button type="button" onClick={() => setViewMode('table')} title="List View" className={`p-1.5 rounded-lg ${viewMode === 'table' ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'}`}>
                                    <List className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {showAdvancedFilters && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[var(--border-color)] text-xs">
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">Employment Status</label>
                            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Select status (All)</option>
                                {EMP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">Work Location</label>
                            <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Select location (All)</option>
                                {WORK_LOCATIONS.map((w) => <option key={w} value={w}>{w}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">Designation</label>
                            <select value={designationFilter} onChange={(e) => setDesignationFilter(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option value="All">Select designation (All)</option>
                                {availableDesignations.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">Joined On / After</label>
                            <DatePickerField placeholder="Enter joining date" value={joiningFromFilter} onChange={setJoiningFromFilter} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)] pt-1">
                    <span>
                        Showing <strong className="text-[var(--text-primary)]">{filteredEmployees.length}</strong> of <strong className="text-[var(--text-primary)]">{employees.length}</strong> employees
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <Lock className="w-3 h-3 text-[var(--color-primary)]" /> Confidential salary details hidden in directory view
                    </span>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className="h-48 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 animate-pulse space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)]" />
                                <div className="space-y-2 flex-1">
                                    <div className="h-3 w-20 rounded bg-[var(--bg-elevated)]" />
                                    <div className="h-4 w-36 rounded bg-[var(--bg-elevated)]" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : errorState ? (
                <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] p-10 text-center space-y-3">
                    <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
                    <p className="text-xs text-[var(--text-secondary)]">{errorState}</p>
                    <button type="button" onClick={() => loadAll(false)} className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">Retry</button>
                </div>
            ) : activeTab === 'departments' ? (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-[var(--text-primary)]">Department Directory &amp; Governance</h2>
                            <p className="text-xs text-[var(--text-secondary)]">Assign department heads, manage team structure &amp; inspect active headcount</p>
                        </div>
                        {canCreate && (
                            <button type="button" onClick={openCreateDept} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                                <Plus className="w-3.5 h-3.5" /> Add Department
                            </button>
                        )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {departmentNames.map((deptName) => {
                            const deptRec = departments.find((d) => d.name === deptName) || { id: deptName, name: deptName, head: '', description: '', status: 'Active' as const };
                            const members = employees.filter((e) => e.department === deptName);
                            const activeCount = members.filter((m) => m.status === 'Active').length;
                            return (
                                <div key={deptName} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/35 p-5 flex flex-col justify-between gap-3 transition-all">
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between items-start gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Building2 className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                                                <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">{deptName}</h3>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusStyle(deptRec.status || 'Active')}`}>
                                                {deptRec.status || 'Active'}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                                            {deptRec.description || `${deptName} team operations & delivery.`}
                                        </p>
                                        <div className="text-[11px] text-[var(--text-tertiary)] space-y-1 pt-1">
                                            <div>Head: <strong className="text-[var(--text-primary)]">{deptRec.head || 'Unassigned'}</strong></div>
                                            <div>Employees: <strong className="text-[var(--color-primary)]">{activeCount} active</strong> / {members.length} total</div>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-3 border-t border-[var(--border-color)] text-[11px]">
                                        <button type="button" onClick={() => setViewingDept(deptRec)} className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                                            Manage ({members.length})
                                        </button>
                                        <div className="flex items-center gap-1">
                                            {canEdit && (
                                                <button type="button" onClick={() => openEditDept(deptRec)} title="Edit Department" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-elevated)]">
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                            {canDelete && departments.some((d) => d.name === deptName) && (
                                                <button type="button" onClick={() => setConfirmDeleteDept(deptRec)} title="Delete Department" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10">
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : activeTab === 'attendance' ? (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                            <span className="text-[var(--text-secondary)]">Present</span>
                            <div className="text-xl font-bold text-emerald-400 mt-1">{attendanceTabStats.present}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                            <span className="text-[var(--text-secondary)]">Remote</span>
                            <div className="text-xl font-bold text-teal-400 mt-1">{attendanceTabStats.remote}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                            <span className="text-[var(--text-secondary)]">Half Day / Late</span>
                            <div className="text-xl font-bold text-amber-400 mt-1">{attendanceTabStats.halfDay}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                            <span className="text-[var(--text-secondary)]">Absent</span>
                            <div className="text-xl font-bold text-rose-400 mt-1">{attendanceTabStats.absent}</div>
                        </div>
                        <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                            <span className="text-[var(--text-secondary)]">Total Leave Logs</span>
                            <div className="text-xl font-bold text-[var(--color-primary)] mt-1">{attendanceTabStats.leavesTotal}</div>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div>
                                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Daily &amp; Monthly Attendance Control</h3>
                                <p className="text-xs text-[var(--text-secondary)]">Log, inspect, correct, and export employee attendance</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <DatePickerField placeholder="Enter attendance date" value={attDateFilter} onChange={setAttDateFilter} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                                {canEdit && (
                                    <select value={attStatus} onChange={(e) => setAttStatus(e.target.value as AttendanceEntry['status'])} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                        {ATTENDANCE_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                                    </select>
                                )}
                                <button type="button" onClick={handleExportAttendanceCSV} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold">
                                    <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export Attendance
                                </button>
                            </div>
                        </div>

                        {filteredEmployees.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">No employees match your current filter.</p>
                        ) : (
                            <div className="overflow-x-auto rounded-xl border border-[var(--border-color)]">
                                <table className="w-full text-left border-collapse text-xs min-w-[640px]">
                                    <thead>
                                        <tr className="border-b border-[var(--border-color)] bg-[var(--bg-elevated)] text-[11px] uppercase text-[var(--text-tertiary)]">
                                            <th className="py-3 px-4">Employee</th>
                                            <th className="py-3 px-4">Department</th>
                                            <th className="py-3 px-4">Selected Date Status</th>
                                            <th className="py-3 px-4">Total Records</th>
                                            <th className="py-3 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border-color)]">
                                        {filteredEmployees.map((emp) => {
                                            const entry = (emp.attendance || []).find((a) => !attDateFilter || a.date === attDateFilter);
                                            const isBusy = actionLoadingId === `att-${emp.id}`;
                                            return (
                                                <tr key={emp.id} className="hover:bg-[var(--hover-bg)]">
                                                    <td className="py-3 px-4 cursor-pointer" onClick={() => { setSelectedEmpId(emp.id); setProfileTab('attendance'); }}>
                                                        <div className="font-semibold text-[var(--text-primary)]">{emp.fullName}</div>
                                                        <div className="text-[11px] text-[var(--text-tertiary)]">{emp.employeeCode} • {emp.designation}</div>
                                                    </td>
                                                    <td className="py-3 px-4 text-[var(--text-secondary)]">{emp.department}</td>
                                                    <td className="py-3 px-4">
                                                        {entry ? (
                                                            <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${attendanceStatusStyle(entry.status)}`}>
                                                                {entry.status} ({entry.checkIn})
                                                            </span>
                                                        ) : (
                                                            <span className="text-[var(--text-tertiary)]">Not logged</span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-4 text-[var(--text-secondary)]">{(emp.attendance || []).length} log(s)</td>
                                                    <td className="py-3 px-4 text-right">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            {canEdit && entry && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setCorrectingAtt({ emp, entry });
                                                                        setCorrStatus(entry.status);
                                                                        setCorrCheckIn(entry.checkIn);
                                                                        setCorrCheckOut(entry.checkOut);
                                                                    }}
                                                                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                                                >
                                                                    Correct
                                                                </button>
                                                            )}
                                                            {canEdit && (
                                                                <button onClick={() => handleMarkAttendance(emp, attStatus)} disabled={isBusy} className="px-3 py-1 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] text-[11px] font-semibold disabled:opacity-60">
                                                                    {isBusy ? 'Saving...' : `Log ${attStatus}`}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            ) : activeTab === 'performance' ? (
                <div className="space-y-6">
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-[var(--text-primary)]">Department Performance Comparison</h3>
                                <p className="text-xs text-[var(--text-secondary)]">Average employee rating score by department</p>
                            </div>
                        </div>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={deptPerfChartData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                    <XAxis dataKey="department" stroke="var(--text-tertiary)" fontSize={11} />
                                    <YAxis domain={[0, 100]} stroke="var(--text-tertiary)" fontSize={11} />
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: 12, fontSize: 12 }} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Bar dataKey="avgScore" name="Avg Performance (%)" fill="#269B76" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[...filteredEmployees]
                            .sort((a, b) => (b.performanceScore ?? 92) - (a.performanceScore ?? 92))
                            .map((emp) => {
                                const { empTasks, empProjects, completedTasks } = getEmpWorkload(emp);
                                const score = emp.performanceScore ?? 92;
                                const completionRate = empTasks.length > 0 ? Math.round((completedTasks / empTasks.length) * 100) : 100;
                                return (
                                    <div key={emp.id} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3 hover:border-[var(--color-primary)]/35 transition-all">
                                        <div className="flex justify-between items-start gap-2 cursor-pointer" onClick={() => { setSelectedEmpId(emp.id); setProfileTab('performance'); }}>
                                            <div className="min-w-0">
                                                <div className="text-[11px] font-mono text-[var(--color-primary)]">{emp.employeeCode}</div>
                                                <div className="text-sm font-bold text-[var(--text-primary)] truncate">{emp.fullName}</div>
                                                <div className="text-xs text-[var(--text-secondary)] truncate">{emp.designation} • {emp.department}</div>
                                            </div>
                                            <span className="text-lg font-bold text-emerald-400 shrink-0">{score}%</span>
                                        </div>
                                        <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${score}%` }} />
                                        </div>
                                        <div className="flex justify-between text-[11px] text-[var(--text-tertiary)]">
                                            <span>Task Completion: {completionRate}% ({completedTasks}/{empTasks.length})</span>
                                            <span>{empProjects.length} Projects</span>
                                        </div>
                                        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)] text-[11px]">
                                            <span className="text-[var(--text-secondary)] truncate max-w-[180px]">{emp.managerFeedback || 'No review notes yet'}</span>
                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setPerfEditModalEmp(emp);
                                                        setPerfEditScore(String(score));
                                                        setPerfEditFeedback(emp.managerFeedback || '');
                                                    }}
                                                    className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold shrink-0"
                                                >
                                                    Review
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                    </div>
                </div>
            ) : filteredEmployees.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/60 p-12 text-center space-y-3">
                    <div className="text-[var(--text-secondary)] text-sm">
                        {activeFilterCount > 0 ? 'No employees match your current search or filter criteria.' : 'No employees found. Click "Add Employee" to build your directory.'}
                    </div>
                    {activeFilterCount > 0 && (
                        <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]">
                            <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {viewMode === 'table' ? (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs min-w-[760px]">
                                    <thead>
                                        <tr className="border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/80 text-[11px] uppercase tracking-wider text-[var(--text-tertiary)]">
                                            {(
                                                [
                                                    ['fullName', 'Employee'],
                                                    ['department', 'Department'],
                                                    ['designation', 'Designation'],
                                                    ['joiningDate', 'Joining Date'],
                                                    ['performanceScore', 'Performance'],
                                                    ['status', 'Status']
                                                ] as Array<[SortField, string]>
                                            ).map(([f, lbl]) => (
                                                <th key={f} onClick={() => handleSortToggle(f)} className="py-3.5 px-4 font-semibold cursor-pointer hover:text-[var(--text-primary)]">
                                                    <span className="inline-flex items-center gap-1">
                                                        {lbl}
                                                        {sortField === f ? (
                                                            sortDir === 'asc' ? <ArrowUp className="w-3 h-3 text-[var(--color-primary)]" /> : <ArrowDown className="w-3 h-3 text-[var(--color-primary)]" />
                                                        ) : (
                                                            <ArrowUpDown className="w-3 h-3 opacity-40" />
                                                        )}
                                                    </span>
                                                </th>
                                            ))}
                                            <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border-color)]">
                                        {paginatedEmployees.map((emp) => (
                                            <tr key={emp.id} onClick={() => { setSelectedEmpId(emp.id); setProfileTab('overview'); }} className="cursor-pointer hover:bg-[var(--hover-bg)] transition-colors">
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-3">
                                                        {emp.photo ? (
                                                            <img src={resolveMediaUrl(emp.photo)} alt={emp.fullName} className="w-9 h-9 rounded-xl object-cover shrink-0" />
                                                        ) : (
                                                            <div className="w-9 h-9 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center font-bold text-xs shrink-0">
                                                                {emp.fullName.slice(0, 2).toUpperCase()}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <div className="font-mono text-[11px] text-[var(--color-primary)]">{emp.employeeCode}</div>
                                                            <div className="font-semibold text-[var(--text-primary)]">{emp.fullName}</div>
                                                            <div className="text-[11px] text-[var(--text-tertiary)]">Mgr: {emp.reportingManager || 'Unassigned'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-[var(--text-secondary)]">{emp.department}</td>
                                                <td className="py-3.5 px-4">
                                                    <div className="font-medium text-[var(--text-primary)]">{emp.designation}</div>
                                                    <div className="text-[11px] text-[var(--text-tertiary)]">{emp.workLocation} • {emp.employmentType}</div>
                                                </td>
                                                <td className="py-3.5 px-4 text-[var(--text-secondary)]">{emp.joiningDate || '—'}</td>
                                                <td className="py-3.5 px-4 font-semibold text-emerald-400">{emp.performanceScore ?? 92}%</td>
                                                <td className="py-3.5 px-4"><span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${statusStyle(emp.status)}`}>{emp.status}</span></td>
                                                <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button type="button" onClick={() => { setSelectedEmpId(emp.id); setProfileTab('overview'); }} title="View Profile" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"><Eye className="w-4 h-4" /></button>
                                                        {canEdit && <button type="button" onClick={() => openEditModal(emp)} title="Edit Employee" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"><Edit3 className="w-4 h-4" /></button>}
                                                        {canDelete && <button type="button" onClick={() => setConfirmDeleteEmp(emp)} title="Delete Employee" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {paginatedEmployees.map((emp) => {
                                const score = emp.performanceScore ?? 92;
                                return (
                                    <div key={emp.id} onClick={() => { setSelectedEmpId(emp.id); setProfileTab('overview'); }} className="relative cursor-pointer rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 hover:border-[var(--color-primary)]/40 transition-all space-y-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {emp.photo ? (
                                                    <img src={resolveMediaUrl(emp.photo)} alt={emp.fullName} className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[var(--border-color)]" />
                                                ) : (
                                                    <div className="w-11 h-11 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center font-bold text-sm shrink-0">
                                                        {emp.fullName.slice(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <div className="text-[11px] font-mono text-[var(--color-primary)]">{emp.employeeCode}</div>
                                                    <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">{emp.fullName}</h3>
                                                    <p className="text-xs text-[var(--text-secondary)] truncate">{emp.designation}</p>
                                                </div>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border shrink-0 ${statusStyle(emp.status)}`}>{emp.status}</span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5 text-xs text-[var(--text-secondary)] pt-2.5 border-t border-[var(--border-color)]">
                                            <div><span className="text-[var(--text-tertiary)] block">Department</span>{emp.department}</div>
                                            <div><span className="text-[var(--text-tertiary)] block">Location</span>{emp.workLocation} ({emp.employmentType})</div>
                                            <div><span className="text-[var(--text-tertiary)] block">Reporting Manager</span>{emp.reportingManager || 'Unassigned'}</div>
                                            <div><span className="text-[var(--text-tertiary)] block">Joining Date</span>{emp.joiningDate || '—'}</div>
                                        </div>

                                        <div className="space-y-1.5 pt-1">
                                            <div className="flex items-center justify-between text-[11px]">
                                                <span className="text-[var(--text-tertiary)]">Performance Score</span>
                                                <span className="font-semibold text-emerald-400">{score}%</span>
                                            </div>
                                            <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                                <div className="h-full bg-emerald-500" style={{ width: `${score}%` }} />
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-color)]" onClick={(e) => e.stopPropagation()}>
                                            <button type="button" onClick={() => { setSelectedEmpId(emp.id); setProfileTab('overview'); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] text-xs font-semibold">
                                                <Eye className="w-3.5 h-3.5" /> View Profile
                                            </button>
                                            <div className="flex items-center gap-1 relative">
                                                {canEdit && (
                                                    <button type="button" onClick={() => openEditModal(emp)} title="Edit Employee" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-elevated)]">
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                )}
                                                <button type="button" onClick={() => setOpenCardMenuId((c) => (c === emp.id ? null : emp.id))} title="More Actions" className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">
                                                    <MoreVertical className="w-4 h-4" />
                                                </button>
                                                {openCardMenuId === emp.id && (
                                                    <div className="absolute right-0 bottom-9 w-44 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl py-1.5 z-30 text-xs">
                                                        <button type="button" onClick={() => { setOpenCardMenuId(null); setSelectedEmpId(emp.id); setProfileTab('overview'); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                                            <Eye className="w-3.5 h-3.5 text-[var(--color-primary)]" /> View Profile
                                                        </button>
                                                        {canEdit && (
                                                            <>
                                                                <button type="button" onClick={() => { setOpenCardMenuId(null); handleMarkAttendance(emp, 'Present'); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]">
                                                                    <Clock className="w-3.5 h-3.5 text-emerald-400" /> Log Present Today
                                                                </button>
                                                                <button type="button" onClick={() => { setOpenCardMenuId(null); setConfirmDeactivateEmp(emp); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-amber-400 hover:bg-[var(--hover-bg)]">
                                                                    <Power className="w-3.5 h-3.5" /> {emp.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                                                                </button>
                                                            </>
                                                        )}
                                                        {canDelete && (
                                                            <button type="button" onClick={() => { setOpenCardMenuId(null); setConfirmDeleteEmp(emp); }} className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-400 hover:bg-rose-500/10">
                                                                <Trash2 className="w-3.5 h-3.5" /> Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Clean Pagination Bar (without rows-per-page selector) */}
                    {totalPages > 1 && (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <span className="text-[var(--text-secondary)]">
                                Showing <span className="font-semibold text-[var(--text-primary)]">{(safePage - 1) * PAGE_SIZE + 1}</span>–
                                <span className="font-semibold text-[var(--text-primary)]">{Math.min(safePage * PAGE_SIZE, filteredEmployees.length)}</span> of <span className="font-semibold text-[var(--text-primary)]">{filteredEmployees.length}</span> employees
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button type="button" disabled={safePage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40">
                                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                </button>
                                {Array.from({ length: totalPages }).map((_, idx) => {
                                    const page = idx + 1;
                                    return (
                                        <button key={page} type="button" onClick={() => setCurrentPage(page)} className={`w-8 h-8 rounded-xl border font-semibold ${safePage === page ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}>
                                            {page}
                                        </button>
                                    );
                                })}
                                <button type="button" disabled={safePage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40">
                                    Next <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
