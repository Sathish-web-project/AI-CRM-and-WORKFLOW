import React, { useState, useEffect, useMemo, useRef } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    FolderKanban,
    Plus,
    Search,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Users,
    ListTodo,
    Flag,
    Paperclip,
    MessageSquare,
    History,
    Wallet,
    LayoutDashboard,
    Edit3,
    Trash2,
    X,
    Upload,
    FileText,
    Building2,
    UserCheck,
    Code2,
    Check,
    Layers
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';

export type ProjectCategory = 'all' | 'active' | 'completed';
type SecondaryStatusFilter = 'None' | 'Not Started' | 'On Hold' | 'Delayed' | 'Cancelled';
type ProjectPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
type ProjectStatus = 'Not Started' | 'Active' | 'On Hold' | 'Completed' | 'Cancelled';
type ProjectDetailTab =
    | 'overview'
    | 'tasks'
    | 'team'
    | 'milestones'
    | 'files'
    | 'discussions'
    | 'history'
    | 'budget';

interface ProjectAttachment {
    id?: string;
    name: string;
    url: string;
    size?: number;
    mimeType?: string;
    uploadedAt?: string;
}

interface ProjectMilestone {
    id: string;
    title: string;
    dueDate?: string;
    completed: boolean;
}

interface ProjectDiscussion {
    id: string;
    author: string;
    role?: string;
    text: string;
    createdAt: string;
}

interface ProjectExpense {
    id: string;
    title: string;
    category: string;
    amount: number;
    date: string;
}

interface ProjectHistoryEntry {
    id: string;
    action: string;
    details: string;
    actor?: string;
    timestamp: string;
}

export interface ProjectItem {
    id: string | number;
    projectCode: string;
    name: string;
    client: string;
    projectManager: string;
    teamMembers: string[];
    description: string;
    startDate: string;
    dueDate: string;
    priority: ProjectPriority;
    budget: number;
    status: ProjectStatus;
    progress: number;
    phase: string;
    technologies: string[];
    attachments: ProjectAttachment[];
    milestones: ProjectMilestone[];
    discussions: ProjectDiscussion[];
    expenses: ProjectExpense[];
    history: ProjectHistoryEntry[];
    isDelayed: boolean;
    createdAt?: string;
    updatedAt?: string;
}

interface LinkedTask {
    id: string | number;
    title: string;
    status: string;
    priority: string;
    assignedTo?: string;
    dueDate?: string;
    relatedProject?: string;
    isOverdue?: boolean;
}

interface SelectOption {
    id: string;
    label: string;
    sublabel?: string;
}

interface ToastBanner {
    id: string;
    type: 'success' | 'info' | 'warning';
    title: string;
    message: string;
}

interface ProjectManagementProps {
    defaultCategory?: ProjectCategory;
    onNavigate?: (page: any) => void;
}

const META_STORAGE_KEY = 'nexora_projects_extended_meta';
const UPLOAD_BASE_URL = 'http://localhost:5001';

const PHASES = ['DESIGN', 'DEVELOPMENT', 'TESTING', 'DEPLOYMENT', 'MAINTENANCE'];
const PRIORITIES: ProjectPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const PROJECT_STATUSES: ProjectStatus[] = ['Not Started', 'Active', 'On Hold', 'Completed', 'Cancelled'];
const TECH_PRESETS = ['React', 'Node.js', 'Java', 'TypeScript', 'Python', 'PostgreSQL', 'Supabase', 'Next.js', 'Docker', 'AWS'];

const toDateInput = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const generateProjectCode = () => `PRJ-${Math.floor(1000 + Math.random() * 9000)}`;

const computeIsDelayed = (status?: string, dueDate?: string): boolean => {
    if (!dueDate || status === 'Completed' || status === 'Cancelled') return false;
    const due = new Date(dueDate.length === 10 ? `${dueDate}T23:59:59` : dueDate);
    if (Number.isNaN(due.getTime())) return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return due < todayStart;
};

const parseArray = <T,>(val: unknown): T[] => {
    if (Array.isArray(val)) return val as T[];
    if (typeof val === 'string' && val.trim()) {
        try {
            const parsed = JSON.parse(val);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const loadExtendedMeta = (): Record<string, Partial<ProjectItem>> => {
    try {
        const raw = localStorage.getItem(META_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
};

const saveExtendedMeta = (id: string | number, meta: Partial<ProjectItem>) => {
    try {
        const all = loadExtendedMeta();
        all[String(id)] = { ...(all[String(id)] || {}), ...meta };
        localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
    } catch {
        // ignore quota errors
    }
};

const removeExtendedMeta = (id: string | number) => {
    try {
        const all = loadExtendedMeta();
        delete all[String(id)];
        localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
    } catch {
        // ignore
    }
};

const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

const formatDateShort = (dateStr?: string) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const resolveFileUrl = (url?: string) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
    return `${UPLOAD_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const priorityBadge = (priority: string) => {
    switch (priority) {
        case 'Urgent':
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        case 'High':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        case 'Medium':
            return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35';
        default:
            return 'bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/30';
    }
};

const statusBadge = (status: string) => {
    switch (status) {
        case 'Completed':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Active':
            return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
        case 'On Hold':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        case 'Cancelled':
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        default:
            return 'bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/30';
    }
};

export default function ProjectManagement({ defaultCategory = 'all' }: ProjectManagementProps) {
    const { profile } = useUser();
    const currentUserName = useMemo(() => {
        const full = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
        return full || profile.email || 'Sathishkumar A';
    }, [profile]);

    const [employeesList, setEmployeesList] = useState<string[]>([]);

    const employeeOptions = useMemo(() => {
        return Array.from(new Set([currentUserName, ...employeesList])).filter(Boolean);
    }, [currentUserName, employeesList]);

    const [projects, setProjects] = useState<ProjectItem[]>([]);
    const [allTasks, setAllTasks] = useState<LinkedTask[]>([]);
    const [clients, setClients] = useState<SelectOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Filtering state
    const [activeCategory, setActiveCategory] = useState<ProjectCategory>(defaultCategory);
    const [statusFilter, setStatusFilter] = useState<SecondaryStatusFilter>('None');
    const [priorityFilter, setPriorityFilter] = useState<string>('All');
    const [searchQuery, setSearchQuery] = useState('');

    // Selected Project Detail View
    const [selectedProjectId, setSelectedProjectId] = useState<string | number | null>(null);
    const [detailTab, setDetailTab] = useState<ProjectDetailTab>('overview');

    // Notifications / Toasts
    const [toasts, setToasts] = useState<ToastBanner[]>([]);

    // Add / Edit Modal state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
    const [formProjectCode, setFormProjectCode] = useState(generateProjectCode());
    const [formName, setFormName] = useState('');
    const [formClient, setFormClient] = useState('');
    const [formManager, setFormManager] = useState('');
    const [formTeamMembers, setFormTeamMembers] = useState<string[]>([currentUserName]);
    const [formDescription, setFormDescription] = useState('');
    const [formStartDate, setFormStartDate] = useState(toDateInput(new Date()));
    const [formDueDate, setFormDueDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 30)));
    const [formPriority, setFormPriority] = useState<ProjectPriority | ''>('');
    const [formBudget, setFormBudget] = useState('50000');
    const [formStatus, setFormStatus] = useState<ProjectStatus | ''>('');
    const [formProgress, setFormProgress] = useState<number>(0);
    const [formPhase, setFormPhase] = useState<string>('');
    const [formTechnologies, setFormTechnologies] = useState<string[]>(['React', 'Node.js']);
    const [customTechInput, setCustomTechInput] = useState('');
    const [formAttachments, setFormAttachments] = useState<ProjectAttachment[]>([]);
    const [pendingFiles, setPendingFiles] = useState<File[]>([]);
    const formFileRef = useRef<HTMLInputElement | null>(null);

    // Detail Sub-tabs interactive inputs
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newTaskPriority, setNewTaskPriority] = useState('Medium');
    const [newTaskAssignee, setNewTaskAssignee] = useState(currentUserName);
    const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
    const [newMilestoneDate, setNewMilestoneDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 7)));
    const [newDiscussionText, setNewDiscussionText] = useState('');
    const [newExpenseTitle, setNewExpenseTitle] = useState('');
    const [newExpenseCategory, setNewExpenseCategory] = useState('Infrastructure');
    const [newExpenseAmount, setNewExpenseAmount] = useState('');
    const [uploadingDetailFiles, setUploadingDetailFiles] = useState(false);
    const detailFileRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        setActiveCategory(defaultCategory);
        setStatusFilter('None');
        setSelectedProjectId(null);
    }, [defaultCategory]);

    const pushToast = (type: ToastBanner['type'], title: string, message: string) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setToasts((prev) => [{ id, type, title, message }, ...prev].slice(0, 4));
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 5000);
    };

    const normalizeProject = (raw: any): ProjectItem => {
        const meta = loadExtendedMeta()[String(raw.id)] || {};
        const merged = { ...meta, ...raw };

        // Map legacy backend status like "On Track" cleanly to "Active"
        let status: ProjectStatus = 'Active';
        const rawStatus = String(merged.status || 'Active');
        if (PROJECT_STATUSES.includes(rawStatus as ProjectStatus)) {
            status = rawStatus as ProjectStatus;
        } else if (Number(merged.progress) >= 100) {
            status = 'Completed';
        }

        const progressNum = Number(merged.progress ?? meta.progress ?? 0);
        const progress = status === 'Completed' ? 100 : Math.max(0, Math.min(100, isNaN(progressNum) ? 0 : progressNum));
        const dueDate = merged.dueDate ? String(merged.dueDate).slice(0, 10) : meta.dueDate || '';
        const isDelayed = computeIsDelayed(status, dueDate);

        const manager = merged.projectManager ?? meta.projectManager ?? currentUserName;
        const parsedMembers = parseArray<string>(merged.teamMembers ?? meta.teamMembers);
        const teamMembers = parsedMembers.length > 0 ? parsedMembers : [manager];

        return {
            id: merged.id,
            projectCode: merged.projectCode ?? meta.projectCode ?? `PRJ-${String(merged.id).slice(-4).padStart(4, '0')}`,
            name: merged.name || 'Untitled Project',
            client: merged.client ?? meta.client ?? 'Internal',
            projectManager: manager,
            teamMembers,
            description: merged.description ?? meta.description ?? '',
            startDate: merged.startDate ? String(merged.startDate).slice(0, 10) : meta.startDate || '',
            dueDate,
            priority: PRIORITIES.includes(merged.priority) ? merged.priority : 'Medium',
            budget: Number(merged.budget ?? meta.budget ?? 0) || 0,
            status,
            progress,
            phase: merged.phase || 'DESIGN',
            technologies: parseArray<string>(merged.technologies ?? meta.technologies),
            attachments: parseArray<ProjectAttachment>(merged.attachments ?? meta.attachments),
            milestones: parseArray<ProjectMilestone>(merged.milestones ?? meta.milestones),
            discussions: parseArray<ProjectDiscussion>(merged.discussions ?? meta.discussions),
            expenses: parseArray<ProjectExpense>(merged.expenses ?? meta.expenses),
            history: parseArray<ProjectHistoryEntry>(merged.history ?? meta.history),
            isDelayed,
            createdAt: merged.createdAt,
            updatedAt: merged.updatedAt
        };
    };

    const fetchAllData = async () => {
        setLoading(true);
        try {
            const [projRes, tasksRes, contactsRes, companiesRes, employeesRes] = await Promise.allSettled([
                api.get('/work/projects'),
                api.get('/work/tasks'),
                api.get('/crm/contacts'),
                api.get('/crm/companies'),
                api.get('/admin/employees')
            ]);

            if (employeesRes.status === 'fulfilled' && employeesRes.value.data?.success) {
                const names = (employeesRes.value.data.data || [])
                    .map((e: any) => String(e.fullName || e.name || '').trim())
                    .filter(Boolean);
                setEmployeesList(names);
            }

            if (projRes.status === 'fulfilled' && projRes.value.data?.success) {
                const list = Array.isArray(projRes.value.data.data) ? projRes.value.data.data : [];
                setProjects(list.map(normalizeProject));
            }

            if (tasksRes.status === 'fulfilled' && tasksRes.value.data?.success) {
                setAllTasks(Array.isArray(tasksRes.value.data.data) ? tasksRes.value.data.data : []);
            }

            const clientMap = new Map<string, SelectOption>();
            if (companiesRes.status === 'fulfilled' && companiesRes.value.data?.success) {
                for (const c of companiesRes.value.data.data || []) {
                    const label = c.name || c.companyName;
                    if (label) clientMap.set(label, { id: String(c.id || label), label, sublabel: 'Company' });
                }
            }
            if (contactsRes.status === 'fulfilled' && contactsRes.value.data?.success) {
                for (const c of contactsRes.value.data.data || []) {
                    const label = c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim();
                    if (label) clientMap.set(label, { id: String(c.id || label), label, sublabel: 'Client' });
                }
            }
            setClients(Array.from(clientMap.values()));
        } catch (err) {
            console.error('Failed to fetch projects:', err);
            pushToast('warning', 'Load Issue', 'Could not load all project records.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
        const qa = sessionStorage.getItem('bms_quick_action');
        if (qa === 'projects' || qa === 'projects-all' || qa === 'projects-active') {
            sessionStorage.removeItem('bms_quick_action');
            openCreateModal();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedProject = useMemo(
        () => projects.find((p) => String(p.id) === String(selectedProjectId)) || null,
        [projects, selectedProjectId]
    );

    const getProjectTasks = (project: ProjectItem) => {
        const metaTasksRaw = localStorage.getItem('nexora_tasks_extended_meta');
        let metaTasks: Record<string, any> = {};
        try {
            metaTasks = metaTasksRaw ? JSON.parse(metaTasksRaw) : {};
        } catch {
            metaTasks = {};
        }

        const pName = project.name.toLowerCase().trim();
        return allTasks.filter((t) => {
            const meta = metaTasks[String(t.id)] || {};
            const rel = String(t.relatedProject || meta.relatedProject || '').toLowerCase().trim();
            return rel && rel === pName;
        });
    };

    // Counts for main categories and useful filters
    const categoryCounts = useMemo(() => {
        return {
            all: projects.length,
            active: projects.filter((p) => p.status === 'Active').length,
            completed: projects.filter((p) => p.status === 'Completed' || p.progress >= 100).length,
            notStarted: projects.filter((p) => p.status === 'Not Started').length,
            onHold: projects.filter((p) => p.status === 'On Hold').length,
            delayed: projects.filter((p) => p.isDelayed).length,
            cancelled: projects.filter((p) => p.status === 'Cancelled').length
        };
    }, [projects]);

    // Filtered Projects list
    const filteredProjects = useMemo(() => {
        return projects.filter((p) => {
            if (activeCategory === 'active' && p.status !== 'Active') return false;
            if (activeCategory === 'completed' && p.status !== 'Completed' && p.progress < 100) return false;

            if (statusFilter === 'Not Started' && p.status !== 'Not Started') return false;
            if (statusFilter === 'On Hold' && p.status !== 'On Hold') return false;
            if (statusFilter === 'Delayed' && !p.isDelayed) return false;
            if (statusFilter === 'Cancelled' && p.status !== 'Cancelled') return false;

            if (priorityFilter !== 'All' && p.priority !== priorityFilter) return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [
                    p.name,
                    p.projectCode,
                    p.client,
                    p.projectManager,
                    p.description,
                    ...(p.technologies || [])
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [projects, activeCategory, statusFilter, priorityFilter, searchQuery]);

    // Upload attachments helper
    const uploadFilesForProject = async (projectId: string | number, files: File[]) => {
        if (!files.length) return null;
        const formData = new FormData();
        files.forEach((f) => formData.append('files', f));
        const res = await api.post(`/work/projects/${projectId}/attachments`, formData, {
            headers: { 'Content-Type': undefined }
        });
        return res.data?.data;
    };

    const openCreateModal = () => {
        setEditingProject(null);
        setFormProjectCode(generateProjectCode());
        setFormName('');
        setFormClient('');
        setFormManager('');
        setFormTeamMembers([currentUserName]);
        setFormDescription('');
        setFormStartDate(toDateInput(new Date()));
        setFormDueDate(toDateInput(new Date(Date.now() + 86400000 * 30)));
        setFormPriority('');
        setFormBudget('50000');
        setFormStatus(activeCategory === 'completed' ? 'Completed' : '');
        setFormProgress(activeCategory === 'completed' ? 100 : 0);
        setFormPhase('');
        setFormTechnologies(['React', 'Node.js']);
        setCustomTechInput('');
        setFormAttachments([]);
        setPendingFiles([]);
        setIsFormOpen(true);
    };

    const openEditModal = (project: ProjectItem) => {
        setEditingProject(project);
        setFormProjectCode(project.projectCode);
        setFormName(project.name);
        setFormClient(project.client);
        setFormManager(project.projectManager);
        setFormTeamMembers(project.teamMembers.length ? project.teamMembers : [project.projectManager]);
        setFormDescription(project.description);
        setFormStartDate(project.startDate || toDateInput(new Date()));
        setFormDueDate(project.dueDate || '');
        setFormPriority(project.priority);
        setFormBudget(String(project.budget || 0));
        setFormStatus(project.status);
        setFormProgress(project.progress);
        setFormPhase(project.phase || 'DESIGN');
        setFormTechnologies(project.technologies || []);
        setCustomTechInput('');
        setFormAttachments(project.attachments || []);
        setPendingFiles([]);
        setIsFormOpen(true);
    };

    const toggleTeamMemberInForm = (emp: string) => {
        setFormTeamMembers((prev) =>
            prev.includes(emp) ? prev.filter((m) => m !== emp) : [...prev, emp]
        );
    };

    const toggleTechnologyInForm = (tech: string) => {
        setFormTechnologies((prev) =>
            prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
        );
    };

    const addCustomTechnology = () => {
        const t = customTechInput.trim();
        if (!t) return;
        if (!formTechnologies.includes(t)) {
            setFormTechnologies((prev) => [...prev, t]);
        }
        setCustomTechInput('');
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formName.trim()) {
            pushToast('warning', 'Missing Project Name', 'Please enter a Project Name.');
            return;
        }
        setSaving(true);
        try {
            const normalizedProgress = formStatus === 'Completed' ? 100 : Number(formProgress) || 0;
            const payload: Record<string, any> = {
                projectCode: formProjectCode,
                name: formName.trim(),
                client: formClient.trim() || 'Internal',
                projectManager: formManager || currentUserName,
                teamMembers: formTeamMembers.length ? formTeamMembers : [formManager || currentUserName],
                description: formDescription.trim(),
                startDate: formStartDate,
                dueDate: formDueDate,
                priority: (formPriority || 'Medium') as ProjectPriority,
                budget: Number(formBudget) || 0,
                status: (formStatus || 'Active') as ProjectStatus,
                progress: normalizedProgress,
                phase: formPhase || 'DESIGN',
                technologies: formTechnologies,
                attachments: formAttachments,
                actor: currentUserName
            };

            let savedRaw: any;
            if (editingProject) {
                const res = await api.put(`/work/projects/${editingProject.id}`, payload);
                savedRaw = res.data?.data;

                if (pendingFiles.length > 0) {
                    const updatedWithFiles = await uploadFilesForProject(editingProject.id, pendingFiles);
                    if (updatedWithFiles) savedRaw = updatedWithFiles;
                }

                const normalized = normalizeProject({
                    ...editingProject,
                    ...payload,
                    ...(savedRaw || {}),
                    id: editingProject.id
                });
                saveExtendedMeta(editingProject.id, normalized);
                setProjects((prev) =>
                    prev.map((p) => (String(p.id) === String(editingProject.id) ? normalized : p))
                );
                pushToast('success', 'Project Updated', `"${normalized.name}" saved.`);
            } else {
                const res = await api.post('/work/projects', payload);
                savedRaw = res.data?.data;

                if (savedRaw?.id && pendingFiles.length > 0) {
                    const updatedWithFiles = await uploadFilesForProject(savedRaw.id, pendingFiles);
                    if (updatedWithFiles) savedRaw = updatedWithFiles;
                }

                const normalized = normalizeProject({
                    ...payload,
                    ...(savedRaw || {})
                });
                if (normalized.id !== undefined) {
                    saveExtendedMeta(normalized.id, normalized);
                }
                setProjects((prev) => [normalized, ...prev]);
                pushToast('success', 'Project Created', `"${normalized.name}" (${normalized.projectCode}) added.`);
            }

            setIsFormOpen(false);
        } catch (err: any) {
            console.error('Failed to save project:', err);
            pushToast('warning', 'Save Failed', err?.response?.data?.message || 'Could not save project.');
        } finally {
            setSaving(false);
        }
    };

    const handleProjectUpdate = async (
        project: ProjectItem,
        updates: Partial<ProjectItem>,
        historyAction: string,
        historyDetails: string,
        toastTitle?: string
    ) => {
        const nextStatus = updates.status ?? project.status;
        const nextProgress =
            nextStatus === 'Completed'
                ? 100
                : updates.progress !== undefined
                ? updates.progress
                : project.progress;
        const nextDueDate = updates.dueDate ?? project.dueDate;
        const nextIsDelayed = computeIsDelayed(nextStatus, nextDueDate);

        const entry: ProjectHistoryEntry = {
            id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            action: historyAction,
            details: historyDetails,
            actor: currentUserName,
            timestamp: new Date().toISOString()
        };
        const mergedHistory = [...(project.history || []), entry];

        const optimistic: ProjectItem = {
            ...project,
            ...updates,
            status: nextStatus,
            progress: nextProgress,
            isDelayed: nextIsDelayed,
            history: mergedHistory
        };

        setProjects((prev) => prev.map((p) => (String(p.id) === String(project.id) ? optimistic : p)));
        saveExtendedMeta(project.id, optimistic);

        try {
            const res = await api.put(`/work/projects/${project.id}`, {
                ...updates,
                status: nextStatus,
                progress: nextProgress,
                history: mergedHistory,
                actor: currentUserName
            });
            if (res.data?.data) {
                const synced = normalizeProject({ ...optimistic, ...res.data.data });
                saveExtendedMeta(project.id, synced);
                setProjects((prev) => prev.map((p) => (String(p.id) === String(project.id) ? synced : p)));
            }
            if (toastTitle) {
                pushToast('success', toastTitle, historyDetails);
            }
        } catch (err) {
            console.error('Project update failed:', err);
            pushToast('warning', 'Sync Warning', 'Saved locally; backend sync had an issue.');
        }
    };

    const handleDeleteProject = async (project: ProjectItem) => {
        try {
            await api.delete(`/work/projects/${project.id}`);
            removeExtendedMeta(project.id);
            setProjects((prev) => prev.filter((p) => String(p.id) !== String(project.id)));
            if (String(selectedProjectId) === String(project.id)) setSelectedProjectId(null);
            pushToast('info', 'Project Deleted', `"${project.name}" was removed.`);
        } catch (err) {
            console.error('Delete failed:', err);
            pushToast('warning', 'Delete Failed', 'Could not delete project.');
        }
    };

    // Quick add task directly inside Project Details -> Tasks tab
    const handleAddProjectTask = async (project: ProjectItem) => {
        const title = newTaskTitle.trim();
        if (!title) return;
        try {
            const payload = {
                title,
                relatedClient: project.client,
                company: project.client,
                relatedProject: project.name,
                assignedTo: newTaskAssignee,
                createdBy: profile.role === 'Employee' ? 'Employee' : 'Admin',
                priority: newTaskPriority,
                status: 'To Do',
                dueDate: project.dueDate || toDateInput(new Date(Date.now() + 86400000 * 7)),
                actor: currentUserName
            };
            const res = await api.post('/work/tasks', payload);
            const created = res.data?.data || { id: `task-${Date.now()}`, ...payload };
            setAllTasks((prev) => [created, ...prev]);

            // Mirror extended metadata into task storage so Tasks page sees relatedProject
            try {
                const raw = localStorage.getItem('nexora_tasks_extended_meta');
                const meta = raw ? JSON.parse(raw) : {};
                meta[String(created.id)] = { ...(meta[String(created.id)] || {}), ...payload, id: created.id };
                localStorage.setItem('nexora_tasks_extended_meta', JSON.stringify(meta));
            } catch {
                // ignore
            }

            setNewTaskTitle('');
            await handleProjectUpdate(
                project,
                {},
                'Task Linked',
                `Created task "${title}" assigned to ${newTaskAssignee}`,
                'Task Added'
            );
        } catch (err) {
            console.error('Failed to add project task:', err);
            pushToast('warning', 'Task Error', 'Could not create task.');
        }
    };

    const handleToggleProjectTask = async (task: LinkedTask, project: ProjectItem) => {
        const nextStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
        setAllTasks((prev) =>
            prev.map((t) => (String(t.id) === String(task.id) ? { ...t, status: nextStatus } : t))
        );
        try {
            await api.put(`/work/tasks/${task.id}`, { status: nextStatus, actor: currentUserName });
            pushToast(
                'success',
                nextStatus === 'Completed' ? 'Task Completed' : 'Task Reopened',
                `"${task.title}" marked as ${nextStatus}.`
            );
        } catch (err) {
            console.error('Toggle task error:', err);
        }
        // Recalculate progress if tasks exist
        const linked = getProjectTasks(project).map((t) =>
            String(t.id) === String(task.id) ? { ...t, status: nextStatus } : t
        );
        if (linked.length > 0 && project.status !== 'Completed') {
            const doneCount = linked.filter((t) => t.status === 'Completed').length;
            const autoProgress = Math.round((doneCount / linked.length) * 100);
            await handleProjectUpdate(
                project,
                { progress: autoProgress },
                'Progress Synced',
                `Progress updated to ${autoProgress}% (${doneCount}/${linked.length} tasks complete)`
            );
        }
    };

    // Milestones actions
    const handleAddMilestone = async (project: ProjectItem) => {
        const title = newMilestoneTitle.trim();
        if (!title) return;
        const nextMilestones: ProjectMilestone[] = [
            ...(project.milestones || []),
            { id: `ms-${Date.now()}`, title, dueDate: newMilestoneDate, completed: false }
        ];
        setNewMilestoneTitle('');
        await handleProjectUpdate(
            project,
            { milestones: nextMilestones },
            'Milestone Added',
            `Added milestone "${title}"`,
            'Milestone Added'
        );
    };

    const handleToggleMilestone = async (project: ProjectItem, msId: string) => {
        const nextMilestones = (project.milestones || []).map((m) =>
            m.id === msId ? { ...m, completed: !m.completed } : m
        );
        await handleProjectUpdate(
            project,
            { milestones: nextMilestones },
            'Milestone Updated',
            'Updated milestone completion status'
        );
    };

    // Discussions action
    const handleAddDiscussion = async (project: ProjectItem) => {
        const text = newDiscussionText.trim();
        if (!text) return;
        const post: ProjectDiscussion = {
            id: `disc-${Date.now()}`,
            author: currentUserName,
            role: profile.role || 'Admin',
            text,
            createdAt: new Date().toISOString()
        };
        const nextDiscussions = [...(project.discussions || []), post];
        setNewDiscussionText('');

        const entry: ProjectHistoryEntry = {
            id: `hist-${Date.now()}`,
            action: 'Discussion Posted',
            details: `${currentUserName}: "${text.slice(0, 60)}${text.length > 60 ? '...' : ''}"`,
            actor: currentUserName,
            timestamp: new Date().toISOString()
        };
        const nextHistory = [...(project.history || []), entry];
        const optimistic = { ...project, discussions: nextDiscussions, history: nextHistory };
        setProjects((prev) => prev.map((p) => (String(p.id) === String(project.id) ? optimistic : p)));
        saveExtendedMeta(project.id, optimistic);

        try {
            await api.post(`/work/projects/${project.id}/discussions`, {
                author: currentUserName,
                role: profile.role || 'Admin',
                text
            });
        } catch (err) {
            console.error('Discussion post failed:', err);
        }
    };

    // Files Upload in Project Detail
    const handleDetailFileUpload = async (project: ProjectItem, files: FileList | null) => {
        if (!files || !files.length) return;
        setUploadingDetailFiles(true);
        try {
            const uploaded = await uploadFilesForProject(project.id, Array.from(files));
            if (uploaded) {
                const synced = normalizeProject({ ...project, ...uploaded });
                saveExtendedMeta(project.id, synced);
                setProjects((prev) => prev.map((p) => (String(p.id) === String(project.id) ? synced : p)));
                pushToast('success', 'Documents Uploaded', `${files.length} file(s) attached to project.`);
            }
        } catch (err) {
            console.error('Upload error:', err);
            pushToast('warning', 'Upload Failed', 'Could not upload project files.');
        } finally {
            setUploadingDetailFiles(false);
            if (detailFileRef.current) detailFileRef.current.value = '';
        }
    };

    // Expenses actions
    const handleAddExpense = async (project: ProjectItem) => {
        const title = newExpenseTitle.trim();
        const amount = Number(newExpenseAmount);
        if (!title || isNaN(amount) || amount <= 0) return;
        const item: ProjectExpense = {
            id: `exp-${Date.now()}`,
            title,
            category: newExpenseCategory,
            amount,
            date: toDateInput(new Date())
        };
        const nextExpenses = [...(project.expenses || []), item];
        setNewExpenseTitle('');
        setNewExpenseAmount('');
        await handleProjectUpdate(
            project,
            { expenses: nextExpenses },
            'Expense Logged',
            `${title} (${formatCurrency(amount)}) under ${newExpenseCategory}`,
            'Expense Added'
        );
    };

    const handleDeleteExpense = async (project: ProjectItem, expId: string) => {
        const target = (project.expenses || []).find((e) => e.id === expId);
        const nextExpenses = (project.expenses || []).filter((e) => e.id !== expId);
        await handleProjectUpdate(
            project,
            { expenses: nextExpenses },
            'Expense Removed',
            target ? `Removed ${target.title}` : 'Removed expense item'
        );
    };

    // Category heading copy
    const categoryMeta: Record<ProjectCategory, { title: string; subtitle: string }> = {
        all: {
            title: 'All Projects',
            subtitle: 'Displays every project created in the BMS, including active, completed, on-hold and cancelled projects.'
        },
        active: {
            title: 'Active Projects',
            subtitle: 'Displays projects currently being worked on.'
        },
        completed: {
            title: 'Completed Projects',
            subtitle: 'Displays projects that have successfully reached 100% completion.'
        }
    };

    // DETAIL VIEW RENDER
    const renderProjectDetail = (project: ProjectItem) => {
        const linkedTasks = getProjectTasks(project);
        const totalTasksCount = linkedTasks.length;
        const completedTasksCount = linkedTasks.filter((t) => t.status === 'Completed').length;
        const totalSpent = (project.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
        const remainingBudget = (project.budget || 0) - totalSpent;
        const budgetPct = project.budget > 0 ? Math.min(100, Math.round((totalSpent / project.budget) * 100)) : 0;

        const detailTabs: Array<{ id: ProjectDetailTab; label: string; icon: React.ReactNode }> = [
            { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
            { id: 'tasks', label: `Tasks (${totalTasksCount})`, icon: <ListTodo className="w-3.5 h-3.5" /> },
            { id: 'team', label: `Team Members (${project.teamMembers.length})`, icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'milestones', label: `Milestones (${project.milestones.length})`, icon: <Flag className="w-3.5 h-3.5" /> },
            { id: 'files', label: `Files & Documents (${project.attachments.length})`, icon: <Paperclip className="w-3.5 h-3.5" /> },
            { id: 'discussions', label: `Discussions (${project.discussions.length})`, icon: <MessageSquare className="w-3.5 h-3.5" /> },
            { id: 'history', label: `Activity History (${project.history.length})`, icon: <History className="w-3.5 h-3.5" /> },
            { id: 'budget', label: 'Budget & Expenses', icon: <Wallet className="w-3.5 h-3.5" /> }
        ];

        return (
            <div className="space-y-6 animate-slide-up pb-12">
                {/* Back & Top Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2">
                        <button
                            onClick={() => setSelectedProjectId(null)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)]"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Back to {categoryMeta[activeCategory].title}
                        </button>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/35 text-xs font-mono font-bold">
                                {project.projectCode}
                            </span>
                            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{project.name}</h1>
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusBadge(project.status)}`}>
                                {project.status}
                            </span>
                            {project.isDelayed && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Delayed
                                </span>
                            )}
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${priorityBadge(project.priority)}`}>
                                {project.priority} Priority
                            </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)]">
                            Client: <span className="text-[var(--text-primary)] font-medium">{project.client}</span> • Manager:{' '}
                            <span className="text-[var(--text-primary)] font-medium">{project.projectManager}</span> • Deadline:{' '}
                            <span className={project.isDelayed ? 'text-rose-400 font-semibold' : 'text-[var(--text-primary)] font-medium'}>
                                {formatDateShort(project.dueDate)}
                            </span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={project.status}
                            onChange={(e) =>
                                handleProjectUpdate(
                                    project,
                                    { status: e.target.value as ProjectStatus },
                                    'Status Changed',
                                    `${project.status} → ${e.target.value}`,
                                    'Project Status Updated'
                                )
                            }
                            className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                        >
                            {PROJECT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                    Status: {s}
                                </option>
                            ))}
                        </select>

                        <button
                            onClick={() => openEditModal(project)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--color-primary)]/35"
                        >
                            <Edit3 className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                            Edit Project
                        </button>
                        <button
                            onClick={() => handleDeleteProject(project)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                        </button>
                    </div>
                </div>

                {/* Project Overview 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <span>Progress</span>
                            <Layers className="w-4 h-4 text-[var(--color-primary)]" />
                        </div>
                        <div className="text-3xl font-bold text-[var(--text-primary)] mt-2">{project.progress}%</div>
                        <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] mt-3 overflow-hidden">
                            <div
                                className="h-full bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] transition-all"
                                style={{ width: `${project.progress}%` }}
                            />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <span>Total Tasks</span>
                            <ListTodo className="w-4 h-4 text-sky-400" />
                        </div>
                        <div className="text-3xl font-bold text-[var(--text-primary)] mt-2">{totalTasksCount}</div>
                        <div className="text-xs text-[var(--text-secondary)] mt-2">
                            Linked across Tasks workspace
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <span>Completed Tasks</span>
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="text-3xl font-bold text-emerald-400 mt-2">{completedTasksCount}</div>
                        <div className="text-xs text-[var(--text-secondary)] mt-2">
                            {totalTasksCount > 0
                                ? `${Math.round((completedTasksCount / totalTasksCount) * 100)}% task completion`
                                : 'Add tasks under Tasks tab'}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <span>Team Members</span>
                            <Users className="w-4 h-4 text-[var(--color-primary)]" />
                        </div>
                        <div className="text-3xl font-bold text-[var(--text-primary)] mt-2">{project.teamMembers.length}</div>
                        <div className="text-xs text-[var(--text-secondary)] mt-2 truncate">
                            Lead: {project.projectManager}
                        </div>
                    </div>
                </div>

                {/* 8 Project Tabs Navigation */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] pb-3">
                    {detailTabs.map((tab) => {
                        const active = detailTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setDetailTab(tab.id)}
                                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${ active ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                            >
                                {tab.icon}
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* TAB CONTENT */}
                {detailTab === 'overview' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                            {/* Description */}
                            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
                                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Project Description</h3>
                                <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">
                                    {project.description || 'No project description provided yet. Click Edit Project to add scope & objectives.'}
                                </p>
                            </div>

                            {/* Lifecycle Phases */}
                            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">Project Lifecycle Phase</h3>
                                    <span className="text-xs text-[var(--text-secondary)]">Click any stage to transition</span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                    {PHASES.map((phaseName, idx) => {
                                        const isCurrent = project.phase === phaseName;
                                        const isDone = PHASES.indexOf(project.phase) > idx;
                                        return (
                                            <button
                                                key={phaseName}
                                                onClick={() =>
                                                    handleProjectUpdate(
                                                        project,
                                                        { phase: phaseName },
                                                        'Phase Transition',
                                                        `${project.phase} → ${phaseName}`,
                                                        'Phase Updated'
                                                    )
                                                }
                                                className={`p-3 rounded-xl border text-center transition-all ${ isCurrent ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : isDone ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-color)]' }`}
                                            >
                                                <div className="text-[11px] font-bold">{idx + 1}</div>
                                                <div className="text-xs font-semibold mt-1">{phaseName}</div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Progress Adjuster */}
                            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">Update Completion Progress</h3>
                                    <span className="text-sm font-bold text-[var(--color-primary)]">{project.progress}%</span>
                                </div>
                                <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={project.progress}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        const nextStatus: ProjectStatus = val === 100 ? 'Completed' : project.status === 'Completed' ? 'Active' : project.status;
                                        handleProjectUpdate(
                                            project,
                                            { progress: val, status: nextStatus },
                                            'Progress Updated',
                                            `Progress set to ${val}%`
                                        );
                                    }}
                                    className="w-full accent-[var(--color-primary)] cursor-pointer"
                                />
                            </div>
                        </div>

                        {/* Metadata & Tech Stack */}
                        <div className="space-y-6">
                            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4 text-xs">
                                <h3 className="text-sm font-semibold text-[var(--text-primary)]">Key Project Metadata</h3>
                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-[var(--text-secondary)]">Project ID</span>
                                        <span className="text-[var(--text-primary)] font-mono">{project.projectCode}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[var(--text-secondary)]">Client</span>
                                        <span className="text-[var(--text-primary)] font-medium">{project.client}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[var(--text-secondary)]">Project Manager</span>
                                        <span className="text-[var(--text-primary)] font-medium">{project.projectManager}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[var(--text-secondary)]">Start Date</span>
                                        <span className="text-[var(--text-primary)]">{formatDateShort(project.startDate)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[var(--text-secondary)]">Deadline</span>
                                        <span className={project.isDelayed ? 'text-rose-400 font-semibold' : 'text-white'}>
                                            {formatDateShort(project.dueDate)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[var(--text-secondary)]">Budget</span>
                                        <span className="text-emerald-400 font-semibold">
                                            {formatCurrency(project.budget)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3">
                                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                                    <Code2 className="w-4 h-4 text-[var(--color-primary)]" />
                                    Technologies
                                </h3>
                                {project.technologies.length === 0 ? (
                                    <p className="text-xs text-[var(--text-tertiary)]">No technologies specified.</p>
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {project.technologies.map((tech) => (
                                            <span
                                                key={tech}
                                                className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-xs font-medium text-[var(--color-primary)]"
                                            >
                                                {tech}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {detailTab === 'tasks' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base font-semibold text-[var(--text-primary)]">Project Tasks</h3>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Tasks linked to "{project.name}". Completing tasks syncs project progress.
                                </p>
                            </div>
                        </div>

                        {/* Quick Add Task to Project */}
                        <div className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                            <input
                                type="text"
                                value={newTaskTitle}
                                onChange={(e) => setNewTaskTitle(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddProjectTask(project);
                                    }
                                }}
                                placeholder={`Enter task for ${project.name}`}
                                className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                            />
                            <select
                                value={newTaskAssignee}
                                onChange={(e) => setNewTaskAssignee(e.target.value)}
                                className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                                {employeeOptions.map((emp) => (
                                    <option key={emp} value={emp}>
                                        {emp}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={newTaskPriority}
                                onChange={(e) => setNewTaskPriority(e.target.value)}
                                className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                                {PRIORITIES.map((p) => (
                                    <option key={p} value={p}>
                                        {p}
                                    </option>
                                ))}
                            </select>
                            <button
                                onClick={() => handleAddProjectTask(project)}
                                className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                            >
                                + Add Task
                            </button>
                        </div>

                        {linkedTasks.length === 0 ? (
                            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">
                                No tasks linked to this project yet. Use the form above or select "{project.name}" under Related Project in the Tasks workspace.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {linkedTasks.map((t) => (
                                    <div
                                        key={t.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                                    >
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={t.status === 'Completed'}
                                                onChange={() => handleToggleProjectTask(t, project)}
                                                className="w-4 h-4 accent-[var(--color-primary)]"
                                            />
                                            <div>
                                                <div
                                                    className={`text-sm font-medium ${ t.status === 'Completed' ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]' }`}
                                                >
                                                    {t.title}
                                                </div>
                                                <div className="text-xs text-[var(--text-secondary)]">
                                                    Assigned: {t.assignedTo || 'Unassigned'} • Due:{' '}
                                                    {formatDateShort(t.dueDate)}
                                                </div>
                                            </div>
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${priorityBadge( t.priority )}`}
                                            >
                                                {t.priority}
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                                                {t.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {detailTab === 'team' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                        <div>
                            <h3 className="text-base font-semibold text-[var(--text-primary)]">Team Members & Manager</h3>
                            <p className="text-xs text-[var(--text-secondary)]">
                                Toggle team members assigned to {project.name}.
                            </p>
                        </div>

                        <div className="p-4 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-[var(--text-on-primary)] font-bold text-sm">
                                    {project.projectManager.slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                    <div className="text-sm font-semibold text-[var(--text-primary)]">{project.projectManager}</div>
                                    <div className="text-xs text-[var(--color-primary)]">Project Manager</div>
                                </div>
                            </div>
                            <UserCheck className="w-5 h-5 text-[var(--color-primary)]" />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {employeeOptions.map((emp) => {
                                const assigned = project.teamMembers.includes(emp);
                                return (
                                    <button
                                        key={emp}
                                        onClick={() => {
                                            const next = assigned
                                                ? project.teamMembers.filter((m) => m !== emp)
                                                : [...project.teamMembers, emp];
                                            handleProjectUpdate(
                                                project,
                                                { teamMembers: next },
                                                assigned ? 'Member Removed' : 'Member Added',
                                                `${emp} ${assigned ? 'removed from' : 'added to'} project team`,
                                                'Team Updated'
                                            );
                                        }}
                                        className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${ assigned ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--text-primary)]' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-color)]' }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-xs font-bold">
                                                {emp.slice(0, 2).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="text-xs font-semibold">{emp}</div>
                                                <div className="text-[11px] opacity-75">
                                                    {assigned ? 'Assigned' : 'Available'}
                                                </div>
                                            </div>
                                        </div>
                                        {assigned && <Check className="w-4 h-4 text-[var(--color-primary)]" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {detailTab === 'milestones' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">Milestones</h3>

                        <div className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                            <input
                                type="text"
                                value={newMilestoneTitle}
                                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddMilestone(project);
                                    }
                                }}
                                placeholder="Enter phase 1 UAT sign-off"
                                className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                            />
                            <DatePickerField placeholder="Enter date"
                                value={newMilestoneDate}
                                onChange={(val) => setNewMilestoneDate(val)}
                                className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            />
                            <button
                                onClick={() => handleAddMilestone(project)}
                                className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                            >
                                Add Milestone
                            </button>
                        </div>

                        {project.milestones.length === 0 ? (
                            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">No milestones created yet.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {project.milestones.map((ms) => (
                                    <div
                                        key={ms.id}
                                        className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                                    >
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={ms.completed}
                                                onChange={() => handleToggleMilestone(project, ms.id)}
                                                className="w-4 h-4 accent-emerald-500"
                                            />
                                            <div>
                                                <div
                                                    className={`text-sm font-medium ${ ms.completed ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]' }`}
                                                >
                                                    {ms.title}
                                                </div>
                                                <div className="text-xs text-[var(--text-secondary)]">
                                                    Target Date: {formatDateShort(ms.dueDate)}
                                                </div>
                                            </div>
                                        </label>

                                        <button
                                            onClick={() =>
                                                handleProjectUpdate(
                                                    project,
                                                    { milestones: project.milestones.filter((m) => m.id !== ms.id) },
                                                    'Milestone Removed',
                                                    `Removed milestone "${ms.title}"`
                                                )
                                            }
                                            className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {detailTab === 'files' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-[var(--text-primary)]">Files & Documents</h3>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Project proposals, specs, wireframes, and deliverables
                                </p>
                            </div>
                            <button
                                onClick={() => detailFileRef.current?.click()}
                                disabled={uploadingDetailFiles}
                                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                            >
                                <Upload className="w-4 h-4" />
                                {uploadingDetailFiles ? 'Uploading...' : 'Upload Documents'}
                            </button>
                            <input
                                ref={detailFileRef}
                                type="file"
                                multiple
                                className="hidden"
                                onChange={(e) => handleDetailFileUpload(project, e.target.files)}
                            />
                        </div>

                        {project.attachments.length === 0 ? (
                            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">No documents uploaded yet.</p>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {project.attachments.map((att, idx) => (
                                    <a
                                        key={`${att.url}-${idx}`}
                                        href={resolveFileUrl(att.url)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <FileText className="w-5 h-5 text-[var(--color-primary)] shrink-0" />
                                            <div className="min-w-0">
                                                <div className="text-xs font-semibold text-[var(--text-primary)] truncate">{att.name}</div>
                                                <div className="text-[11px] text-[var(--text-secondary)]">
                                                    {att.size ? `${Math.round(att.size / 1024)} KB` : 'Document'}
                                                </div>
                                            </div>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {detailTab === 'discussions' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">Discussions</h3>

                        <div className="flex gap-2.5">
                            <input
                                type="text"
                                value={newDiscussionText}
                                onChange={(e) => setNewDiscussionText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddDiscussion(project);
                                    }
                                }}
                                placeholder="Enter an update, blocker, or question for the project team"
                                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                            />
                            <button
                                onClick={() => handleAddDiscussion(project)}
                                className="px-4 py-2.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                            >
                                Post
                            </button>
                        </div>

                        {project.discussions.length === 0 ? (
                            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">No discussions started yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {[...project.discussions].reverse().map((post) => (
                                    <div key={post.id} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1.5">
                                            <span className="font-semibold text-[var(--color-primary)]">
                                                {post.author} {post.role ? `(${post.role})` : ''}
                                            </span>
                                            <span>{new Date(post.createdAt).toLocaleString()}</span>
                                        </div>
                                        <p className="text-sm text-[var(--text-primary)]">{post.text}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {detailTab === 'history' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">Activity History</h3>
                        {project.history.length === 0 ? (
                            <p className="text-sm text-[var(--text-secondary)] py-8 text-center">No activity logged yet.</p>
                        ) : (
                            <div className="space-y-2.5">
                                {[...project.history].reverse().map((h) => (
                                    <div
                                        key={h.id}
                                        className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                                    >
                                        <div>
                                            <div className="text-xs font-semibold text-[var(--color-primary)]">{h.action}</div>
                                            <div className="text-sm text-[var(--text-primary)] mt-0.5">{h.details}</div>
                                        </div>
                                        <div className="text-right text-[11px] text-[var(--text-tertiary)] shrink-0">
                                            <div>{h.actor || 'System'}</div>
                                            <div>{new Date(h.timestamp).toLocaleString()}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {detailTab === 'budget' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-xs text-[var(--text-secondary)]">Allocated Budget</div>
                                <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{formatCurrency(project.budget)}</div>
                            </div>
                            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-xs text-[var(--text-secondary)]">Total Expenses Logged</div>
                                <div className="text-2xl font-bold text-amber-400 mt-1">{formatCurrency(totalSpent)}</div>
                            </div>
                            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-xs text-[var(--text-secondary)]">Remaining Budget</div>
                                <div
                                    className={`text-2xl font-bold mt-1 ${ remainingBudget < 0 ? 'text-rose-400' : 'text-emerald-400' }`}
                                >
                                    {formatCurrency(remainingBudget)}
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between text-xs text-[var(--text-secondary)] mb-1.5">
                                <span>Budget Utilization</span>
                                <span>{budgetPct}%</span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                <div
                                    className={`h-full transition-all ${ remainingBudget < 0 ? 'bg-rose-500' : 'bg-emerald-500' }`}
                                    style={{ width: `${budgetPct}%` }}
                                />
                            </div>
                        </div>

                        {/* Add Expense */}
                        <div className="flex flex-col sm:flex-row gap-2.5 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                            <input
                                type="text"
                                value={newExpenseTitle}
                                onChange={(e) => setNewExpenseTitle(e.target.value)}
                                placeholder="Enter expense description"
                                className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            />
                            <select
                                value={newExpenseCategory}
                                onChange={(e) => setNewExpenseCategory(e.target.value)}
                                className="px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                                <option value="Infrastructure">Infrastructure</option>
                                <option value="Software / Licenses">Software / Licenses</option>
                                <option value="Contractor">Contractor</option>
                                <option value="Travel & Client">Travel & Client</option>
                                <option value="Other">Other</option>
                            </select>
                            <input
                                type="number"
                                min="0"
                                value={newExpenseAmount}
                                onChange={(e) => setNewExpenseAmount(e.target.value)}
                                placeholder="Enter amount"
                                className="w-36 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            />
                            <button
                                onClick={() => handleAddExpense(project)}
                                className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                            >
                                + Log Expense
                            </button>
                        </div>

                        {project.expenses.length === 0 ? (
                            <p className="text-sm text-[var(--text-secondary)] py-4 text-center">No expenses logged for this project.</p>
                        ) : (
                            <div className="space-y-2">
                                {project.expenses.map((exp) => (
                                    <div
                                        key={exp.id}
                                        className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs"
                                    >
                                        <div>
                                            <div className="font-semibold text-[var(--text-primary)]">{exp.title}</div>
                                            <div className="text-[var(--text-secondary)] mt-0.5">
                                                {exp.category} • {formatDateShort(exp.date)}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-amber-300">{formatCurrency(exp.amount)}</span>
                                            <button
                                                onClick={() => handleDeleteExpense(project, exp.id)}
                                                className="text-[var(--text-tertiary)] hover:text-rose-400"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    return (
        <>
            {/* Toast Notifications */}
            {toasts.length > 0 && (
                <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
                    {toasts.map((toast) => (
                        <div
                            key={toast.id}
                            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border backdrop-blur-xl shadow-2xl ${ toast.type === 'success' ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100' : toast.type === 'warning' ? 'bg-amber-950/90 border-amber-500/40 text-amber-100' : 'bg-[var(--bg-card)] border-[var(--color-primary)]/35 text-[var(--color-primary)]' }`}
                        >
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold">{toast.title}</p>
                                <p className="text-xs opacity-85 mt-0.5">{toast.message}</p>
                            </div>
                            <button
                                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                                className="opacity-70 hover:opacity-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {selectedProject ? (
                renderProjectDetail(selectedProject)
            ) : (
                <div className="space-y-6 animate-slide-up pb-12">
                    {/* Header */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shadow-black/15">
                                <FolderKanban className="w-5 h-5 text-[var(--text-primary)]" />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                                    {categoryMeta[activeCategory].title}
                                </h1>
                                <p className="text-sm text-[var(--text-secondary)]">
                                    {categoryMeta[activeCategory].subtitle}
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={openCreateModal}
                            className="self-start lg:self-auto flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold shadow-lg shadow-black/15 transition-all"
                        >
                            <Plus className="w-4 h-4" />
                            Add Project
                        </button>
                    </div>

                    {/* Main Project Categories Cards / Tabs */}
                    <div
                        className={
                            defaultCategory === 'all'
                                ? 'grid grid-cols-1 md:grid-cols-3 gap-4'
                                : 'grid grid-cols-1 max-w-md gap-4'
                        }
                    >
                        {[
                            {
                                id: 'all' as ProjectCategory,
                                title: 'All Projects',
                                badge: 'All records',
                                count: categoryCounts.all,
                                desc: 'Every BMS project: active, completed, on-hold and cancelled.'
                            },
                            {
                                id: 'active' as ProjectCategory,
                                title: 'Active Projects',
                                badge: 'In progress',
                                count: categoryCounts.active,
                                desc: 'Projects currently being worked on by the team.'
                            },
                            {
                                id: 'completed' as ProjectCategory,
                                title: 'Completed Projects',
                                badge: 'Finished',
                                count: categoryCounts.completed,
                                desc: 'Projects that have reached 100% completion.'
                            }
                        ]
                            .filter((cat) => defaultCategory === 'all' || cat.id === defaultCategory)
                            .map((cat) => {
                                const active = activeCategory === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        onClick={() => {
                                            setActiveCategory(cat.id);
                                            setStatusFilter('None');
                                        }}
                                        className={`text-left p-4 rounded-2xl border transition-all ${ active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 shadow-lg shadow-black/15' : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--border-color)]' }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-bold text-[var(--text-primary)]">{cat.title}</span>
                                            <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--color-primary)]">
                                                {cat.badge} • {cat.count}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[var(--text-secondary)] mt-1.5">{cat.desc}</p>
                                    </button>
                                );
                            })}
                    </div>

                    {/* Other Useful Filters + Search */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        {defaultCategory === 'all' ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-[var(--text-secondary)] mr-1">Filters:</span>
                                {(
                                    [
                                        { label: 'Not Started', count: categoryCounts.notStarted },
                                        { label: 'On Hold', count: categoryCounts.onHold },
                                        { label: 'Delayed', count: categoryCounts.delayed },
                                        { label: 'Cancelled', count: categoryCounts.cancelled }
                                    ] as Array<{ label: SecondaryStatusFilter; count: number }>
                                ).map((f) => {
                                    const selected = statusFilter === f.label;
                                    return (
                                        <button
                                            key={f.label}
                                            onClick={() => setStatusFilter(selected ? 'None' : f.label)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${ selected ? f.label === 'Delayed' || f.label === 'Cancelled' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                                        >
                                            {f.label} ({f.count})
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div />
                        )}

                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="relative flex-1 sm:w-64">
                                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search project, ID, client, tech..."
                                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder-slate-500 focus:outline-none focus:border-[var(--color-primary)]"
                                />
                            </div>

                            <select
                                value={priorityFilter}
                                onChange={(e) => setPriorityFilter(e.target.value)}
                                className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                            >
                                <option value="All">Priority: All</option>
                                {PRIORITIES.map((p) => (
                                    <option key={p} value={p}>
                                        {p}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Projects Grid */}
                    {loading ? (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">
                            Loading projects workspace...
                        </div>
                    ) : filteredProjects.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/60 p-12 text-center space-y-3">
                            <FolderKanban className="w-9 h-9 text-[var(--color-primary)] mx-auto opacity-80" />
                            <h3 className="text-base font-semibold text-[var(--text-primary)]">No projects match this filter</h3>
                            <p className="text-xs text-[var(--text-secondary)]">
                                Create a new project or switch category/status filters above.
                            </p>
                            <button
                                onClick={openCreateModal}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                            >
                                <Plus className="w-4 h-4" />
                                Add Project
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {filteredProjects.map((project) => {
                                const linkedTasks = getProjectTasks(project);
                                const completedCount = linkedTasks.filter((t) => t.status === 'Completed').length;
                                return (
                                    <div
                                        key={project.id}
                                        onClick={() => {
                                            setSelectedProjectId(project.id);
                                            setDetailTab('overview');
                                        }}
                                        className="group cursor-pointer rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 hover:border-[var(--color-primary)]/45 transition-all flex flex-col justify-between gap-4 shadow-sm"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px] font-mono text-[var(--color-primary)]">
                                                    {project.projectCode}
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <span
                                                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${priorityBadge( project.priority )}`}
                                                    >
                                                        {project.priority}
                                                    </span>
                                                    <span
                                                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${statusBadge( project.status )}`}
                                                    >
                                                        {project.status}
                                                    </span>
                                                    {project.isDelayed && (
                                                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                                            Delayed
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div>
                                                <h3 className="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                                                    {project.name}
                                                </h3>
                                                <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mt-1">
                                                    <Building2 className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                                                    <span>{project.client}</span>
                                                    <span>•</span>
                                                    <span>PM: {project.projectManager}</span>
                                                </div>
                                            </div>

                                            {project.technologies.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {project.technologies.slice(0, 4).map((tech) => (
                                                        <span
                                                            key={tech}
                                                            className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] text-[var(--text-secondary)]"
                                                        >
                                                            {tech}
                                                        </span>
                                                    ))}
                                                    {project.technologies.length > 4 && (
                                                        <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)]">
                                                            +{project.technologies.length - 4}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className="space-y-3 pt-2 border-t border-[var(--border-color)]">
                                            <div>
                                                <div className="flex items-center justify-between text-xs mb-1.5">
                                                    <span className="text-[var(--text-secondary)]">Progress</span>
                                                    <span className="font-bold text-[var(--text-primary)]">{project.progress}%</span>
                                                </div>
                                                <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                                    <div
                                                        className={`h-full transition-all ${ project.status === 'Completed' ? 'bg-emerald-500' : 'bg-[var(--color-primary)]' }`}
                                                        style={{ width: `${project.progress}%` }}
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                                                <div className="flex items-center gap-3">
                                                    <span className="flex items-center gap-1">
                                                        <Users className="w-3.5 h-3.5" />
                                                        {project.teamMembers.length}
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <ListTodo className="w-3.5 h-3.5" />
                                                        {completedCount}/{linkedTasks.length}
                                                    </span>
                                                    <span className="text-emerald-400 font-semibold">
                                                        {formatCurrency(project.budget)}
                                                    </span>
                                                </div>
                                                <span
                                                    className={`flex items-center gap-1 ${ project.isDelayed ? 'text-rose-400 font-semibold' : '' }`}
                                                >
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {formatDateShort(project.dueDate)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ADD / EDIT PROJECT MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">
                                {editingProject ? 'Edit Project' : 'Add Project'}
                            </h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
                            {/* Project Name & Auto-generated Project ID */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Project Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={formName}
                                        onChange={(e) => setFormName(e.target.value)}
                                        placeholder="Enter project name"
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Project ID (Auto-generated)
                                    </label>
                                    <input
                                        type="text"
                                        readOnly
                                        value={formProjectCode}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]"
                                    />
                                </div>
                            </div>

                            {/* Client & Project Manager */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Client
                                    </label>
                                    <select
                                        value={formClient}
                                        onChange={(e) => setFormClient(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        <option value="">Select client</option>
                                        <option value="Internal">Internal</option>
                                        {clients.map((c) => (
                                            <option key={c.id} value={c.label}>
                                                {c.label}
                                            </option>
                                        ))}
                                        {formClient &&
                                            formClient !== 'Internal' &&
                                            !clients.some((c) => c.label === formClient) && (
                                                <option value={formClient}>{formClient}</option>
                                            )}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Project Manager
                                    </label>
                                    <select
                                        value={formManager}
                                        onChange={(e) => setFormManager(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        <option value="">Select project manager</option>
                                        {employeeOptions.map((emp) => (
                                            <option key={emp} value={emp}>
                                                {emp}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Team Members (Multiple selection) */}
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2.5">
                                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                                    Team Members (Multiple selection — {formTeamMembers.length} selected)
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {employeeOptions.map((emp) => {
                                        const selected = formTeamMembers.includes(emp);
                                        return (
                                            <button
                                                type="button"
                                                key={emp}
                                                onClick={() => toggleTeamMemberInForm(emp)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${ selected ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                                            >
                                                {selected && <Check className="w-3 h-3" />}
                                                {emp}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Project Description */}
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                    Project Description
                                </label>
                                <textarea
                                    rows={3}
                                    value={formDescription}
                                    onChange={(e) => setFormDescription(e.target.value)}
                                    placeholder="Enter project description"
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                />
                            </div>

                            {/* Start Date, Deadline, Priority, Budget */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Start Date
                                    </label>
                                    <DatePickerField placeholder="Enter start date"
                                        value={formStartDate}
                                        onChange={(val) => setFormStartDate(val)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Deadline
                                    </label>
                                    <DatePickerField placeholder="Enter deadline"
                                        value={formDueDate}
                                        onChange={(val) => setFormDueDate(val)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Priority
                                    </label>
                                    <select
                                        value={formPriority}
                                        onChange={(e) => setFormPriority(e.target.value as ProjectPriority | '')}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select priority</option>
                                        {PRIORITIES.map((p) => (
                                            <option key={p} value={p}>
                                                {p}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Budget (INR)
                                    </label>
                                    <input placeholder="Enter budget"
                                        type="number"
                                        min="0"
                                        value={formBudget}
                                        onChange={(e) => setFormBudget(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                            </div>

                            {/* Project Status & Progress Percentage */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Project Status
                                    </label>
                                    <select
                                        value={formStatus}
                                        onChange={(e) => {
                                            const val = e.target.value as ProjectStatus | '';
                                            setFormStatus(val);
                                            if (val === 'Completed') setFormProgress(100);
                                            else if (val === 'Not Started') setFormProgress(0);
                                        }}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select project status</option>
                                        {PROJECT_STATUSES.map((s) => (
                                            <option key={s} value={s}>
                                                {s}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Lifecycle Phase
                                    </label>
                                    <select
                                        value={formPhase}
                                        onChange={(e) => setFormPhase(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select lifecycle phase</option>
                                        {PHASES.map((ph) => (
                                            <option key={ph} value={ph}>
                                                {ph}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Progress ({formProgress}%)
                                    </label>
                                    <div className="flex items-center gap-3 pt-2">
                                        <input
                                            type="range"
                                            min={0}
                                            max={100}
                                            value={formProgress}
                                            onChange={(e) => {
                                                const v = Number(e.target.value);
                                                setFormProgress(v);
                                                if (v === 100) setFormStatus('Completed');
                                            }}
                                            className="flex-1 accent-[var(--color-primary)]"
                                        />
                                        <input placeholder="Enter progress (%)"
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={formProgress}
                                            onChange={(e) => setFormProgress(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                                            className="w-16 px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] text-center"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Technologies */}
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                                    Technologies
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {TECH_PRESETS.map((tech) => {
                                        const active = formTechnologies.includes(tech);
                                        return (
                                            <button
                                                type="button"
                                                key={tech}
                                                onClick={() => toggleTechnologyInForm(tech)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${ active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                                            >
                                                {tech}
                                            </button>
                                        );
                                    })}
                                    {formTechnologies
                                        .filter((t) => !TECH_PRESETS.includes(t))
                                        .map((custom) => (
                                            <button
                                                type="button"
                                                key={custom}
                                                onClick={() => toggleTechnologyInForm(custom)}
                                                className="px-2.5 py-1 rounded-lg text-xs font-medium border bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]"
                                            >
                                                {custom} ×
                                            </button>
                                        ))}
                                </div>

                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={customTechInput}
                                        onChange={(e) => setCustomTechInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addCustomTechnology();
                                            }
                                        }}
                                        placeholder="Enter custom technology"
                                        className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    />
                                    <button
                                        type="button"
                                        onClick={addCustomTechnology}
                                        className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                    >
                                        Add Tech
                                    </button>
                                </div>
                            </div>

                            {/* Attachments (Upload Documents) */}
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[var(--text-secondary)]">
                                        Attachments (Upload Documents)
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => formFileRef.current?.click()}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--hover-bg)] text-xs text-[var(--text-primary)] border border-[var(--border-color)]"
                                    >
                                        <Upload className="w-3.5 h-3.5" />
                                        Choose Files
                                    </button>
                                    <input
                                        ref={formFileRef}
                                        type="file"
                                        multiple
                                        className="hidden"
                                        onChange={(e) => {
                                            if (e.target.files) {
                                                setPendingFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
                                            }
                                        }}
                                    />
                                </div>

                                {(formAttachments.length > 0 || pendingFiles.length > 0) && (
                                    <div className="space-y-1.5">
                                        {formAttachments.map((att, idx) => (
                                            <div
                                                key={`${att.url}-${idx}`}
                                                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[var(--bg-card)] text-xs text-[var(--text-secondary)]"
                                            >
                                                <span className="truncate">{att.name}</span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFormAttachments((prev) => prev.filter((_, i) => i !== idx))
                                                    }
                                                    className="text-[var(--text-tertiary)] hover:text-rose-400"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                        {pendingFiles.map((file, idx) => (
                                            <div
                                                key={`${file.name}-${idx}`}
                                                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-xs text-[var(--color-primary)]"
                                            >
                                                <span className="truncate">
                                                    Queued: {file.name} ({Math.round(file.size / 1024)} KB)
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPendingFiles((prev) => prev.filter((_, i) => i !== idx))
                                                    }
                                                    className="text-[var(--color-primary)] hover:text-rose-400"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)] hover:bg-[var(--hover-bg)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : editingProject ? 'Update Project' : 'Create Project'}
                                </button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </>
    );
}
