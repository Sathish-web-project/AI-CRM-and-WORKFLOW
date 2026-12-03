import React, { useState, useEffect, useMemo, useRef } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    CheckSquare,
    Plus,
    Search,
    Calendar as CalendarIcon,
    LayoutGrid,
    List as ListIcon,
    History,
    Clock,
    AlertTriangle,
    CheckCircle2,
    X,
    ChevronLeft,
    ChevronRight,
    Paperclip,
    MessageSquare,
    Trash2,
    Edit3,
    User,
    Bell,
    Briefcase,
    Building2,
    Target,
    Upload,
    Check,
    FileText,
    Sparkles,
    Eye
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';

type TaskTopTab = 'all' | 'my' | 'pending' | 'in_progress' | 'completed' | 'overdue';
type TaskViewMode = 'kanban' | 'list' | 'calendar' | 'history';
type CalendarMode = 'day' | 'week' | 'month';
type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Completed';

export interface TaskChecklistItem {
    id: string;
    title: string;
    done: boolean;
}

export interface TaskAttachment {
    id?: string;
    name: string;
    url: string;
    size?: number;
    mimeType?: string;
    uploadedAt?: string;
}

export interface TaskComment {
    id: string;
    author: string;
    role?: string;
    text: string;
    createdAt: string;
}

export interface TaskHistoryEntry {
    id: string;
    action: string;
    details: string;
    timestamp: string;
    actor?: string;
}

export interface TaskItem {
    id: string | number;
    title: string;
    description?: string;
    company?: string;
    relatedClient?: string;
    relatedLead?: string;
    relatedProject?: string;
    assignedTo?: string;
    createdBy?: string;
    startDate?: string;
    dueDate?: string;
    priority: TaskPriority;
    status: TaskStatus;
    isOverdue?: boolean;
    estimatedHours?: number | string;
    attachments?: TaskAttachment[];
    checklist?: TaskChecklistItem[];
    comments?: TaskComment[];
    history?: TaskHistoryEntry[];
    reminder?: string;
    sourceMeetingId?: string | number;
    completedAt?: string;
    createdAt?: string;
    updatedAt?: string;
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

const META_STORAGE_KEY = 'nexora_tasks_extended_meta';
const UPLOAD_BASE_URL = 'http://localhost:5001';

const PRIORITY_OPTIONS: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const STATUS_OPTIONS: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Completed'];
const REMINDER_OPTIONS = ['None', '15 min before', '30 min before', '1 hour before', '1 day before', 'On due date'];

const toDateInput = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const computeIsOverdue = (status?: string, dueDate?: string): boolean => {
    if (!dueDate || status === 'Completed') return false;
    const due = new Date(dueDate);
    if (isNaN(due.getTime())) return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return due.getTime() < todayStart.getTime();
};

const parseArrayField = <T,>(val: unknown): T[] => {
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

const loadExtendedMeta = (): Record<string, Partial<TaskItem>> => {
    try {
        const raw = localStorage.getItem(META_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
};

const saveExtendedMeta = (id: string | number, meta: Partial<TaskItem>) => {
    try {
        const all = loadExtendedMeta();
        all[String(id)] = { ...(all[String(id)] || {}), ...meta };
        localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
    } catch {
        // ignore storage quota failures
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

const priorityBadgeStyle = (priority: string) => {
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

const statusBadgeStyle = (status: string) => {
    switch (status) {
        case 'Completed':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'In Progress':
            return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
        case 'Review':
            return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35';
        default:
            return 'bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/30';
    }
};

const formatDateShort = (dateStr?: string) => {
    if (!dateStr) return '—';
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const resolveFileUrl = (url?: string) => {
    if (!url) return '#';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
    return `${UPLOAD_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

interface TasksProps {
    onNavigate?: (page: any) => void;
}

const Tasks: React.FC<TasksProps> = ({ onNavigate }) => {
    const { profile } = useUser();
    const currentUserName = useMemo(() => {
        const full = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
        return full || profile.email || 'Sathishkumar A';
    }, [profile]);

    const [employeesList, setEmployeesList] = useState<string[]>([]);

    const employeeOptions = useMemo(() => {
        const set = new Set<string>([currentUserName, ...employeesList]);
        return Array.from(set).filter(Boolean);
    }, [currentUserName, employeesList]);

    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Filter & View state
    const [topTab, setTopTab] = useState<TaskTopTab>('all');
    const [viewMode, setViewMode] = useState<TaskViewMode>('kanban');
    const [calendarMode, setCalendarMode] = useState<CalendarMode>('month');
    const [calendarCursor, setCalendarCursor] = useState<Date>(new Date());
    const [searchQuery, setSearchQuery] = useState('');
    const [priorityFilter, setPriorityFilter] = useState<string>('All');
    const [assigneeFilter, setAssigneeFilter] = useState<string>('All');
    const [showReminders, setShowReminders] = useState(true);

    // Dropdown reference data
    const [clients, setClients] = useState<SelectOption[]>([]);
    const [leads, setLeads] = useState<SelectOption[]>([]);
    const [projects, setProjects] = useState<SelectOption[]>([]);

    // Notifications / toasts
    const [toasts, setToasts] = useState<ToastBanner[]>([]);

    // Drag & Drop state for Kanban
    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
    const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

    // Add / Edit Modal state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
    const [formTitle, setFormTitle] = useState('');
    const [formDescription, setFormDescription] = useState('');
    const [formRelatedClient, setFormRelatedClient] = useState('');
    const [formRelatedLead, setFormRelatedLead] = useState('');
    const [formRelatedProject, setFormRelatedProject] = useState('');
    const [formAssignedTo, setFormAssignedTo] = useState(currentUserName);
    const [formCreatedBy, setFormCreatedBy] = useState<'Admin' | 'Employee'>('Admin');
    const [formStartDate, setFormStartDate] = useState(toDateInput(new Date()));
    const [formDueDate, setFormDueDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 3)));
    const [formPriority, setFormPriority] = useState<TaskPriority>('Medium');
    const [formStatus, setFormStatus] = useState<TaskStatus>('To Do');
    const [formEstimatedHours, setFormEstimatedHours] = useState<string>('4');
    const [formReminder, setFormReminder] = useState<string>('1 hour before');
    const [formChecklist, setFormChecklist] = useState<TaskChecklistItem[]>([]);
    const [newSubtaskInput, setNewSubtaskInput] = useState('');
    const [formAttachments, setFormAttachments] = useState<TaskAttachment[]>([]);
    const [pendingFiles, setPendingFiles] = useState<File[]>([]);
    const formFileRef = useRef<HTMLInputElement | null>(null);

    // Detail Drawer / Modal state
    const [selectedTaskId, setSelectedTaskId] = useState<string | number | null>(null);
    const [newCommentText, setNewCommentText] = useState('');
    const [detailSubtaskText, setDetailSubtaskText] = useState('');
    const [uploadingDetailFiles, setUploadingDetailFiles] = useState(false);
    const detailFileRef = useRef<HTMLInputElement | null>(null);

    const pushToast = (type: ToastBanner['type'], title: string, message: string) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setToasts((prev) => [{ id, type, title, message }, ...prev].slice(0, 4));
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 5500);
    };

    const normalizeTask = (raw: any): TaskItem => {
        const meta = loadExtendedMeta()[String(raw.id)] || {};
        const merged = { ...meta, ...raw };
        const status: TaskStatus = STATUS_OPTIONS.includes(merged.status) ? merged.status : 'To Do';
        const priority: TaskPriority = PRIORITY_OPTIONS.includes(merged.priority) ? merged.priority : 'Medium';
        const dueDate = merged.dueDate || meta.dueDate || '';
        const isOverdue = computeIsOverdue(status, dueDate);

        return {
            id: merged.id,
            title: merged.title || 'Untitled Task',
            description: merged.description ?? meta.description ?? '',
            company: merged.company ?? meta.company ?? merged.relatedClient ?? meta.relatedClient ?? '',
            relatedClient: merged.relatedClient ?? meta.relatedClient ?? merged.company ?? '',
            relatedLead: merged.relatedLead ?? meta.relatedLead ?? '',
            relatedProject: merged.relatedProject ?? meta.relatedProject ?? '',
            assignedTo: merged.assignedTo ?? meta.assignedTo ?? currentUserName,
            createdBy: merged.createdBy ?? meta.createdBy ?? 'Admin',
            startDate: merged.startDate ?? meta.startDate ?? '',
            dueDate,
            priority,
            status,
            isOverdue,
            estimatedHours: merged.estimatedHours ?? meta.estimatedHours ?? '',
            attachments: parseArrayField<TaskAttachment>(merged.attachments ?? meta.attachments),
            checklist: parseArrayField<TaskChecklistItem>(merged.checklist ?? meta.checklist),
            comments: parseArrayField<TaskComment>(merged.comments ?? meta.comments),
            history: parseArrayField<TaskHistoryEntry>(merged.history ?? meta.history),
            reminder: merged.reminder ?? meta.reminder ?? 'None',
            sourceMeetingId: merged.sourceMeetingId ?? meta.sourceMeetingId,
            completedAt: merged.completedAt ?? meta.completedAt,
            createdAt: merged.createdAt,
            updatedAt: merged.updatedAt
        };
    };

    const fetchAllData = async () => {
        setLoading(true);
        try {
            const [tasksRes, contactsRes, companiesRes, leadsRes, projectsRes, employeesRes] = await Promise.allSettled([
                api.get('/work/tasks'),
                api.get('/crm/contacts'),
                api.get('/crm/companies'),
                api.get('/crm/leads'),
                api.get('/work/projects'),
                api.get('/admin/employees')
            ]);

            if (employeesRes.status === 'fulfilled' && employeesRes.value.data?.success) {
                const names = (employeesRes.value.data.data || [])
                    .map((e: any) => String(e.fullName || e.name || '').trim())
                    .filter(Boolean);
                setEmployeesList(names);
            }

            if (tasksRes.status === 'fulfilled' && tasksRes.value.data?.success) {
                const rawList = Array.isArray(tasksRes.value.data.data) ? tasksRes.value.data.data : [];
                setTasks(rawList.map(normalizeTask));
            }

            const clientMap = new Map<string, SelectOption>();
            if (companiesRes.status === 'fulfilled' && companiesRes.value.data?.success) {
                for (const c of companiesRes.value.data.data || []) {
                    const label = c.name || c.companyName;
                    if (label) {
                        clientMap.set(label, { id: String(c.id || label), label, sublabel: 'Company' });
                    }
                }
            }
            if (contactsRes.status === 'fulfilled' && contactsRes.value.data?.success) {
                for (const c of contactsRes.value.data.data || []) {
                    const label = c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim();
                    if (label) {
                        clientMap.set(label, {
                            id: String(c.id || label),
                            label,
                            sublabel: c.company || c.email || 'Client'
                        });
                    }
                }
            }
            setClients(Array.from(clientMap.values()));

            if (leadsRes.status === 'fulfilled' && leadsRes.value.data?.success) {
                const leadOpts: SelectOption[] = (leadsRes.value.data.data || []).map((l: any) => ({
                    id: String(l.id || l.name || l.title),
                    label: l.title || l.name || 'Unnamed Lead',
                    sublabel: l.company || l.email || ''
                }));
                setLeads(leadOpts);
            }

            if (projectsRes.status === 'fulfilled' && projectsRes.value.data?.success) {
                const projOpts: SelectOption[] = (projectsRes.value.data.data || []).map((p: any) => ({
                    id: String(p.id || p.name || p.title),
                    label: p.name || p.title || 'Unnamed Project',
                    sublabel: p.status || ''
                }));
                setProjects(projOpts);
            }
        } catch (err) {
            console.error('Failed to fetch tasks data:', err);
            pushToast('warning', 'Load issue', 'Could not load all task records from the backend.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
        if (sessionStorage.getItem('bms_quick_action') === 'tasks') {
            sessionStorage.removeItem('bms_quick_action');
            openCreateModal('To Do');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedTask = useMemo(
        () => tasks.find((t) => String(t.id) === String(selectedTaskId)) || null,
        [tasks, selectedTaskId]
    );

    const isAssignedToMe = (task: TaskItem) => {
        if (!task.assignedTo) return false;
        const assignee = task.assignedTo.toLowerCase().trim();
        const me = currentUserName.toLowerCase().trim();
        const first = (profile.firstName || '').toLowerCase().trim();
        return assignee === me || (first.length > 2 && assignee.includes(first));
    };

    // Counts for Top Tabs
    const tabCounts = useMemo(() => {
        return {
            all: tasks.length,
            my: tasks.filter(isAssignedToMe).length,
            pending: tasks.filter((t) => t.status === 'To Do' || t.status === 'Review').length,
            in_progress: tasks.filter((t) => t.status === 'In Progress').length,
            completed: tasks.filter((t) => t.status === 'Completed').length,
            overdue: tasks.filter((t) => t.isOverdue).length
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tasks, currentUserName, profile.firstName]);

    // Reminder alerts (Overdue + Due Today + Due Tomorrow)
    const reminderAlerts = useMemo(() => {
        const todayStr = toDateInput(new Date());
        const tomorrowStr = toDateInput(new Date(Date.now() + 86400000));
        return tasks.filter((t) => {
            if (t.status === 'Completed') return false;
            if (t.isOverdue) return true;
            const d = (t.dueDate || '').slice(0, 10);
            return d === todayStr || d === tomorrowStr;
        });
    }, [tasks]);

    // Filtered list
    const filteredTasks = useMemo(() => {
        return tasks.filter((t) => {
            if (topTab === 'my' && !isAssignedToMe(t)) return false;
            if (topTab === 'pending' && t.status !== 'To Do' && t.status !== 'Review') return false;
            if (topTab === 'in_progress' && t.status !== 'In Progress') return false;
            if (topTab === 'completed' && t.status !== 'Completed') return false;
            if (topTab === 'overdue' && !t.isOverdue) return false;

            if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
            if (assigneeFilter !== 'All' && t.assignedTo !== assigneeFilter) return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const haystack = [
                    t.title,
                    t.description,
                    t.relatedClient,
                    t.relatedLead,
                    t.relatedProject,
                    t.assignedTo
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tasks, topTab, priorityFilter, assigneeFilter, searchQuery, currentUserName]);

    // Open Add Modal
    const openCreateModal = (presetStatus: TaskStatus = 'To Do', presetDate?: string) => {
        setEditingTask(null);
        setFormTitle('');
        setFormDescription('');
        setFormRelatedClient('');
        setFormRelatedLead('');
        setFormRelatedProject('');
        setFormAssignedTo(currentUserName);
        setFormCreatedBy(profile.role === 'Employee' ? 'Employee' : 'Admin');
        setFormStartDate(toDateInput(new Date()));
        setFormDueDate(presetDate || toDateInput(new Date(Date.now() + 86400000 * 3)));
        setFormPriority('Medium');
        setFormStatus(presetStatus);
        setFormEstimatedHours('4');
        setFormReminder('1 hour before');
        setFormChecklist([]);
        setNewSubtaskInput('');
        setFormAttachments([]);
        setPendingFiles([]);
        setIsFormOpen(true);
    };

    const openEditModal = (task: TaskItem) => {
        setEditingTask(task);
        setFormTitle(task.title || '');
        setFormDescription(task.description || '');
        setFormRelatedClient(task.relatedClient || task.company || '');
        setFormRelatedLead(task.relatedLead || '');
        setFormRelatedProject(task.relatedProject || '');
        setFormAssignedTo(task.assignedTo || currentUserName);
        setFormCreatedBy(task.createdBy === 'Employee' ? 'Employee' : 'Admin');
        setFormStartDate(task.startDate ? task.startDate.slice(0, 10) : toDateInput(new Date()));
        setFormDueDate(task.dueDate ? task.dueDate.slice(0, 10) : '');
        setFormPriority(task.priority || 'Medium');
        setFormStatus(task.status || 'To Do');
        setFormEstimatedHours(task.estimatedHours !== undefined ? String(task.estimatedHours) : '');
        setFormReminder(task.reminder || 'None');
        setFormChecklist(task.checklist || []);
        setNewSubtaskInput('');
        setFormAttachments(task.attachments || []);
        setPendingFiles([]);
        setIsFormOpen(true);
    };

    const addChecklistItemToForm = () => {
        const text = newSubtaskInput.trim();
        if (!text) return;
        setFormChecklist((prev) => [
            ...prev,
            { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, title: text, done: false }
        ]);
        setNewSubtaskInput('');
    };

    const uploadFilesForTask = async (taskId: string | number, files: File[]) => {
        if (!files.length) return null;
        const formData = new FormData();
        files.forEach((f) => formData.append('files', f));
        const res = await api.post(`/work/tasks/${taskId}/attachments`, formData, {
            headers: { 'Content-Type': undefined }
        });
        return res.data?.data;
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formTitle.trim()) {
            pushToast('warning', 'Missing title', 'Please provide a Task Title.');
            return;
        }
        setSaving(true);
        try {
            const payload: Record<string, any> = {
                title: formTitle.trim(),
                description: formDescription.trim(),
                company: formRelatedClient || formRelatedProject || 'Internal',
                relatedClient: formRelatedClient,
                relatedLead: formRelatedLead,
                relatedProject: formRelatedProject,
                assignedTo: formAssignedTo,
                createdBy: formCreatedBy,
                startDate: formStartDate,
                dueDate: formDueDate,
                priority: formPriority,
                status: formStatus,
                estimatedHours: formEstimatedHours ? Number(formEstimatedHours) : 0,
                reminder: formReminder,
                checklist: formChecklist,
                attachments: formAttachments,
                actor: currentUserName
            };

            let savedRaw: any;
            if (editingTask) {
                const wasCompleted = editingTask.status === 'Completed';
                const res = await api.put(`/work/tasks/${editingTask.id}`, payload);
                savedRaw = res.data?.data;

                if (pendingFiles.length > 0) {
                    const updatedWithFiles = await uploadFilesForTask(editingTask.id, pendingFiles);
                    if (updatedWithFiles) savedRaw = updatedWithFiles;
                }

                const normalized = normalizeTask({
                    ...editingTask,
                    ...payload,
                    ...(savedRaw || {}),
                    id: editingTask.id
                });
                saveExtendedMeta(editingTask.id, normalized);
                setTasks((prev) => prev.map((t) => (String(t.id) === String(editingTask.id) ? normalized : t)));

                if (!wasCompleted && normalized.status === 'Completed') {
                    pushToast('success', 'Task Completed', `"${normalized.title}" marked Completed. Notification sent.`);
                } else {
                    pushToast('success', 'Task Updated', `"${normalized.title}" saved successfully.`);
                }
            } else {
                const res = await api.post('/work/tasks', payload);
                savedRaw = res.data?.data;

                if (savedRaw?.id && pendingFiles.length > 0) {
                    const updatedWithFiles = await uploadFilesForTask(savedRaw.id, pendingFiles);
                    if (updatedWithFiles) savedRaw = updatedWithFiles;
                }

                const normalized = normalizeTask({
                    ...payload,
                    ...(savedRaw || {})
                });
                if (normalized.id !== undefined) {
                    saveExtendedMeta(normalized.id, normalized);
                }
                setTasks((prev) => [normalized, ...prev]);

                if (normalized.assignedTo && normalized.assignedTo !== currentUserName) {
                    pushToast(
                        'info',
                        'Task Assigned',
                        `"${normalized.title}" assigned to ${normalized.assignedTo}.`
                    );
                } else {
                    pushToast('success', 'Task Created', `"${normalized.title}" added to ${normalized.status}.`);
                }
            }

            setIsFormOpen(false);
        } catch (err: any) {
            console.error('Task save failed:', err);
            pushToast('warning', 'Save Failed', err?.response?.data?.message || 'Could not save task.');
        } finally {
            setSaving(false);
        }
    };

    const handleTaskQuickUpdate = async (task: TaskItem, updates: Partial<TaskItem>, toastTitle?: string) => {
        const wasCompleted = task.status === 'Completed';
        const nextStatus = updates.status ?? task.status;
        const nextDueDate = updates.dueDate ?? task.dueDate;
        const nextIsOverdue = computeIsOverdue(nextStatus, nextDueDate);

        const historyEntry: TaskHistoryEntry = {
            id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            action: updates.status ? 'Status Changed' : updates.assignedTo ? 'Employee Assigned' : 'Task Updated',
            details: updates.status
                ? `${task.status} → ${updates.status}${nextIsOverdue ? ' (Overdue)' : ''}`
                : updates.assignedTo
                ? `Assigned to ${updates.assignedTo}`
                : 'Updated task details',
            timestamp: new Date().toISOString(),
            actor: currentUserName
        };

        const mergedHistory = [...(task.history || []), historyEntry];
        const optimistic: TaskItem = {
            ...task,
            ...updates,
            isOverdue: nextIsOverdue,
            completedAt: nextStatus === 'Completed' ? new Date().toISOString() : task.completedAt,
            history: mergedHistory
        };

        setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? optimistic : t)));
        saveExtendedMeta(task.id, optimistic);

        try {
            const res = await api.put(`/work/tasks/${task.id}`, {
                ...updates,
                isOverdue: nextIsOverdue,
                history: mergedHistory,
                actor: currentUserName
            });
            if (res.data?.data) {
                const serverSynced = normalizeTask({ ...optimistic, ...res.data.data });
                saveExtendedMeta(task.id, serverSynced);
                setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? serverSynced : t)));
            }

            if (!wasCompleted && nextStatus === 'Completed') {
                pushToast(
                    'success',
                    'Task Completion Notification',
                    `"${task.title}" completed! Team notification triggered.`
                );
            } else if (toastTitle) {
                pushToast('info', toastTitle, `"${task.title}" updated.`);
            }
        } catch (err) {
            console.error('Quick update failed:', err);
            pushToast('warning', 'Sync Warning', 'Could not sync task change to server.');
        }
    };

    const handleDeleteTask = async (task: TaskItem) => {
        try {
            await api.delete(`/work/tasks/${task.id}`);
            removeExtendedMeta(task.id);
            setTasks((prev) => prev.filter((t) => String(t.id) !== String(task.id)));
            if (String(selectedTaskId) === String(task.id)) setSelectedTaskId(null);
            pushToast('info', 'Task Deleted', `"${task.title}" was removed.`);
        } catch (err) {
            console.error('Failed to delete task:', err);
            pushToast('warning', 'Delete Failed', 'Could not delete task.');
        }
    };

    const handleAddComment = async (task: TaskItem) => {
        const text = newCommentText.trim();
        if (!text) return;

        const optimisticComment: TaskComment = {
            id: `cmt-${Date.now()}`,
            author: currentUserName,
            role: profile.role || 'Admin',
            text,
            createdAt: new Date().toISOString()
        };
        const historyEntry: TaskHistoryEntry = {
            id: `hist-${Date.now()}`,
            action: 'Comment Added',
            details: `${currentUserName}: "${text.slice(0, 60)}${text.length > 60 ? '...' : ''}"`,
            timestamp: new Date().toISOString(),
            actor: currentUserName
        };

        const updatedComments = [...(task.comments || []), optimisticComment];
        const updatedHistory = [...(task.history || []), historyEntry];

        setTasks((prev) =>
            prev.map((t) =>
                String(t.id) === String(task.id)
                    ? { ...t, comments: updatedComments, history: updatedHistory }
                    : t
            )
        );
        saveExtendedMeta(task.id, { comments: updatedComments, history: updatedHistory });
        setNewCommentText('');

        try {
            await api.post(`/work/tasks/${task.id}/comments`, {
                text,
                author: currentUserName,
                role: profile.role || 'Admin'
            });
        } catch (err) {
            console.error('Comment save error:', err);
        }
    };

    const handleToggleChecklistInDetail = async (task: TaskItem, itemId: string) => {
        const nextChecklist = (task.checklist || []).map((c) =>
            c.id === itemId ? { ...c, done: !c.done } : c
        );
        await handleTaskQuickUpdate(task, { checklist: nextChecklist }, 'Checklist Updated');
    };

    const handleAddChecklistInDetail = async (task: TaskItem) => {
        const text = detailSubtaskText.trim();
        if (!text) return;
        const nextChecklist = [
            ...(task.checklist || []),
            { id: `sub-${Date.now()}`, title: text, done: false }
        ];
        setDetailSubtaskText('');
        await handleTaskQuickUpdate(task, { checklist: nextChecklist }, 'Subtask Added');
    };

    const handleDetailFileUpload = async (task: TaskItem, files: FileList | null) => {
        if (!files || !files.length) return;
        setUploadingDetailFiles(true);
        try {
            const uploadedTask = await uploadFilesForTask(task.id, Array.from(files));
            if (uploadedTask) {
                const normalized = normalizeTask({ ...task, ...uploadedTask });
                saveExtendedMeta(task.id, normalized);
                setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? normalized : t)));
                pushToast('success', 'Files Uploaded', `${files.length} attachment(s) added.`);
            }
        } catch (err) {
            console.error('Upload error:', err);
            pushToast('warning', 'Upload Failed', 'Could not upload file(s).');
        } finally {
            setUploadingDetailFiles(false);
            if (detailFileRef.current) detailFileRef.current.value = '';
        }
    };

    // Global Activity Feed derived from all tasks' history
    const globalActivityFeed = useMemo(() => {
        const entries: Array<TaskHistoryEntry & { taskId: string | number; taskTitle: string }> = [];
        for (const t of tasks) {
            for (const h of t.history || []) {
                entries.push({ ...h, taskId: t.id, taskTitle: t.title });
            }
        }
        return entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [tasks]);

    // Calendar helpers
    const calendarDays = useMemo(() => {
        const cursor = new Date(calendarCursor);
        if (calendarMode === 'day') {
            return [new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate())];
        }
        if (calendarMode === 'week') {
            const dayOfWeek = cursor.getDay();
            const start = new Date(cursor);
            start.setDate(cursor.getDate() - dayOfWeek);
            return Array.from({ length: 7 }, (_, i) => {
                const d = new Date(start);
                d.setDate(start.getDate() + i);
                return d;
            });
        }
        // Month grid (padded to full weeks)
        const firstDay = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
        const start = new Date(firstDay);
        start.setDate(firstDay.getDate() - firstDay.getDay());
        return Array.from({ length: 42 }, (_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            return d;
        });
    }, [calendarCursor, calendarMode]);

    const shiftCalendar = (dir: -1 | 1) => {
        const next = new Date(calendarCursor);
        if (calendarMode === 'day') next.setDate(next.getDate() + dir);
        else if (calendarMode === 'week') next.setDate(next.getDate() + dir * 7);
        else next.setMonth(next.getMonth() + dir);
        setCalendarCursor(next);
    };

    const topTabsList: Array<{ id: TaskTopTab; label: string; count: number; accent?: string }> = [
        { id: 'all', label: 'All Tasks', count: tabCounts.all },
        { id: 'my', label: 'My Tasks', count: tabCounts.my },
        { id: 'pending', label: 'Pending Tasks', count: tabCounts.pending },
        { id: 'in_progress', label: 'In Progress', count: tabCounts.in_progress },
        { id: 'completed', label: 'Completed Tasks', count: tabCounts.completed },
        { id: 'overdue', label: 'Overdue Tasks', count: tabCounts.overdue, accent: 'rose' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {/* Floating Notifications / Toasts */}
            {toasts.length > 0 && (
                <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
                    {toasts.map((toast) => (
                        <div
                            key={toast.id}
                            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border backdrop-blur-xl shadow-2xl transition-all ${ toast.type === 'success' ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-100' : toast.type === 'warning' ? 'bg-amber-950/90 border-amber-500/40 text-amber-100' : 'bg-[var(--bg-card)] border-[var(--color-primary)]/35 text-[var(--color-primary)]' }`}
                        >
                            <div className="mt-0.5">
                                {toast.type === 'success' ? (
                                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                ) : toast.type === 'warning' ? (
                                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                                ) : (
                                    <Bell className="w-5 h-5 text-[var(--color-primary)]" />
                                )}
                            </div>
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

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shadow-black/15">
                            <CheckSquare className="w-5 h-5 text-[var(--text-primary)]" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Tasks Workspace</h1>
                            <p className="text-sm text-[var(--text-secondary)]">
                                Kanban board, calendar schedule, checklist subtasks & automatic overdue tracking
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1">
                        <button
                            onClick={() => setViewMode('kanban')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${ viewMode === 'kanban' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                        >
                            <LayoutGrid className="w-3.5 h-3.5" /> Kanban
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${ viewMode === 'list' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                        >
                            <ListIcon className="w-3.5 h-3.5" /> List
                        </button>
                        <button
                            onClick={() => setViewMode('calendar')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${ viewMode === 'calendar' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                        >
                            <CalendarIcon className="w-3.5 h-3.5" /> Calendar
                        </button>
                        <button
                            onClick={() => setViewMode('history')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${ viewMode === 'history' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                        >
                            <History className="w-3.5 h-3.5" /> Activity
                        </button>
                    </div>

                    {onNavigate && (
                        <button
                            onClick={() => onNavigate('notifications')}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-color)] transition-all"
                        >
                            <Bell className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                            Notifications
                        </button>
                    )}

                    <button
                        onClick={() => openCreateModal('To Do')}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold shadow-lg shadow-black/15 transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Add Task
                    </button>
                </div>
            </div>

            {/* Automatic Task Reminders & Overdue Detection Banner */}
            {showReminders && reminderAlerts.length > 0 && (
                <div className="rounded-2xl border border-amber-500/25 bg-[var(--color-highlight-soft)] p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 mt-0.5">
                                <Bell className="w-4 h-4" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                                        Task Reminders & Automatic Overdue Alerts
                                    </h3>
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                        {reminderAlerts.length} active
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {reminderAlerts.slice(0, 4).map((t) => (
                                        <button
                                            key={t.id}
                                            onClick={() => setSelectedTaskId(t.id)}
                                            className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs transition-all hover:scale-[1.01] ${ t.isOverdue ? 'bg-rose-500/15 border-rose-500/30 text-rose-200' : 'bg-amber-500/15 border-amber-500/30 text-amber-200' }`}
                                        >
                                            <span className="font-medium truncate max-w-[180px]">{t.title}</span>
                                            <span className="opacity-75 text-[11px]">
                                                {t.isOverdue ? `Overdue (${t.status})` : `Due ${formatDateShort(t.dueDate)}`}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowReminders(false)}
                            className="self-start sm:self-center text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2.5 py-1 rounded-lg hover:bg-[var(--hover-bg)]"
                        >
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            {/* Top 6 Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] pb-3">
                {topTabsList.map((tab) => {
                    const active = topTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setTopTab(tab.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${ active ? tab.accent === 'rose' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-sm' : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35 shadow-sm' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${ active ? tab.accent === 'rose' ? 'bg-rose-500/30 text-rose-200' : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]' }`}
                            >
                                {tab.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Search + Secondary Filters */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search tasks, clients, leads, projects, or assignees..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] placeholder-slate-500 focus:outline-none focus:border-[var(--color-primary)]"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                    >
                        <option value="All">Priority: All</option>
                        {PRIORITY_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                                Priority: {p}
                            </option>
                        ))}
                    </select>

                    <select
                        value={assigneeFilter}
                        onChange={(e) => setAssigneeFilter(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                    >
                        <option value="All">Employee: All</option>
                        {employeeOptions.map((emp) => (
                            <option key={emp} value={emp}>
                                {emp}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Main View Content */}
            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">
                    <Sparkles className="w-7 h-7 text-[var(--color-primary)] mx-auto mb-3 animate-pulse" />
                    Loading tasks workspace...
                </div>
            ) : viewMode === 'kanban' ? (
                /* KANBAN BOARD */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {STATUS_OPTIONS.map((colStatus) => {
                        const colTasks = filteredTasks.filter((t) => t.status === colStatus);
                        const isDropTarget = dragOverColumn === colStatus;
                        return (
                            <div
                                key={colStatus}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragOverColumn(colStatus);
                                }}
                                onDragLeave={() => setDragOverColumn(null)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setDragOverColumn(null);
                                    if (!draggedTaskId) return;
                                    const task = tasks.find((t) => String(t.id) === draggedTaskId);
                                    if (task && task.status !== colStatus) {
                                        handleTaskQuickUpdate(task, { status: colStatus }, 'Moved Task');
                                    }
                                    setDraggedTaskId(null);
                                }}
                                className={`flex flex-col rounded-2xl border bg-[var(--bg-elevated)]/90 min-h-[420px] transition-all ${ isDropTarget ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/25' : 'border-[var(--border-color)]' }`}
                            >
                                <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)]">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`w-2.5 h-2.5 rounded-full ${ colStatus === 'Completed' ? 'bg-emerald-500' : colStatus === 'In Progress' ? 'bg-sky-500' : colStatus === 'Review' ? 'bg-[var(--color-highlight)]' : 'bg-[var(--text-tertiary)]' }`}
                                        />
                                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{colStatus}</h3>
                                        <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] font-medium">
                                            {colTasks.length}
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => openCreateModal(colStatus)}
                                        className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                        title={`Add task in ${colStatus}`}
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="p-3 space-y-3 flex-1 overflow-y-auto max-h-[640px]">
                                    {colTasks.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-[var(--border-color)] p-6 text-center text-xs text-[var(--text-tertiary)]">
                                            Drop tasks here or click +
                                        </div>
                                    ) : (
                                        colTasks.map((task) => {
                                            const doneCount = (task.checklist || []).filter((c) => c.done).length;
                                            const totalCount = (task.checklist || []).length;
                                            return (
                                                <div
                                                    key={task.id}
                                                    draggable
                                                    onDragStart={() => setDraggedTaskId(String(task.id))}
                                                    onDragEnd={() => {
                                                        setDraggedTaskId(null);
                                                        setDragOverColumn(null);
                                                    }}
                                                    onClick={() => setSelectedTaskId(task.id)}
                                                    className={`group cursor-pointer rounded-xl border p-3.5 bg-[var(--bg-card)] hover:border-[var(--color-primary)]/35 transition-all shadow-sm ${ task.isOverdue ? 'border-rose-500/40 bg-rose-950/10' : 'border-[var(--border-color)]' }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span
                                                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${priorityBadgeStyle( task.priority )}`}
                                                        >
                                                            {task.priority}
                                                        </span>
                                                        {task.isOverdue && (
                                                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                                                <AlertTriangle className="w-3 h-3" />
                                                                Overdue
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h4 className="text-sm font-semibold text-[var(--text-primary)] mt-2 group-hover:text-[var(--color-primary)] transition-colors">
                                                        {task.title}
                                                    </h4>

                                                    {task.description && (
                                                        <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                                                            {task.description}
                                                        </p>
                                                    )}

                                                    {(task.relatedClient || task.relatedProject || task.relatedLead) && (
                                                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                                                            {task.relatedClient && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)]">
                                                                    <Building2 className="w-2.5 h-2.5 text-[var(--color-primary)]" />
                                                                    {task.relatedClient}
                                                                </span>
                                                            )}
                                                            {task.relatedProject && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)]">
                                                                    <Briefcase className="w-2.5 h-2.5 text-[var(--color-primary)]" />
                                                                    {task.relatedProject}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}

                                                    {totalCount > 0 && (
                                                        <div className="mt-3">
                                                            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                                                                <span>Subtasks</span>
                                                                <span>
                                                                    {doneCount}/{totalCount}
                                                                </span>
                                                            </div>
                                                            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                                                <div
                                                                    className="h-full bg-[var(--color-primary)] transition-all"
                                                                    style={{
                                                                        width: `${Math.round(
                                                                            (doneCount / totalCount) * 100
                                                                        )}%`
                                                                    }}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--border-color)] text-[11px] text-[var(--text-secondary)]">
                                                        <div className="flex items-center gap-1.5 truncate max-w-[140px]">
                                                            <User className="w-3 h-3 text-[var(--text-secondary)] shrink-0" />
                                                            <span className="truncate">{task.assignedTo || 'Unassigned'}</span>
                                                        </div>

                                                        <div className="flex items-center gap-2 shrink-0">
                                                            {(task.attachments?.length || 0) > 0 && (
                                                                <span className="flex items-center gap-0.5">
                                                                    <Paperclip className="w-3 h-3" />
                                                                    {task.attachments?.length}
                                                                </span>
                                                            )}
                                                            {(task.comments?.length || 0) > 0 && (
                                                                <span className="flex items-center gap-0.5">
                                                                    <MessageSquare className="w-3 h-3" />
                                                                    {task.comments?.length}
                                                                </span>
                                                            )}
                                                            <span
                                                                className={`flex items-center gap-1 ${ task.isOverdue ? 'text-rose-400 font-medium' : '' }`}
                                                            >
                                                                <Clock className="w-3 h-3" />
                                                                {formatDateShort(task.dueDate)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : viewMode === 'list' ? (
                /* LIST VIEW */
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                                    <th className="py-3.5 px-4">Task</th>
                                    <th className="py-3.5 px-4">Client / Lead / Project</th>
                                    <th className="py-3.5 px-4">Assigned To</th>
                                    <th className="py-3.5 px-4">Priority</th>
                                    <th className="py-3.5 px-4">Status & Overdue</th>
                                    <th className="py-3.5 px-4">Dates & Est.</th>
                                    <th className="py-3.5 px-4">Subtasks</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)] text-sm">
                                {filteredTasks.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-[var(--text-secondary)]">
                                            No tasks match the current filter. Click "Add Task" to create one.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredTasks.map((task) => {
                                        const doneCount = (task.checklist || []).filter((c) => c.done).length;
                                        const totalCount = (task.checklist || []).length;
                                        return (
                                            <tr
                                                key={task.id}
                                                onClick={() => setSelectedTaskId(task.id)}
                                                className="hover:bg-[var(--bg-elevated)]/50 cursor-pointer transition-colors"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div className="font-semibold text-[var(--text-primary)]">{task.title}</div>
                                                    <div className="text-xs text-[var(--text-secondary)] mt-0.5 flex items-center gap-2">
                                                        <span>By {task.createdBy || 'Admin'}</span>
                                                        {(task.attachments?.length || 0) > 0 && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <Paperclip className="w-3 h-3" />
                                                                {task.attachments?.length}
                                                            </span>
                                                        )}
                                                        {(task.comments?.length || 0) > 0 && (
                                                            <span className="inline-flex items-center gap-1">
                                                                <MessageSquare className="w-3 h-3" />
                                                                {task.comments?.length}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)] space-y-1">
                                                    {task.relatedClient && <div>Client: {task.relatedClient}</div>}
                                                    {task.relatedLead && (
                                                        <div className="text-[var(--text-secondary)]">Lead: {task.relatedLead}</div>
                                                    )}
                                                    {task.relatedProject && (
                                                        <div className="text-[var(--color-primary)]">Project: {task.relatedProject}</div>
                                                    )}
                                                    {!task.relatedClient && !task.relatedLead && !task.relatedProject && (
                                                        <span className="text-[var(--text-tertiary)]">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-[var(--text-primary)]">
                                                    {task.assignedTo || 'Unassigned'}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span
                                                        className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${priorityBadgeStyle( task.priority )}`}
                                                    >
                                                        {task.priority}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <select
                                                            value={task.status}
                                                            onChange={(e) =>
                                                                handleTaskQuickUpdate(
                                                                    task,
                                                                    { status: e.target.value as TaskStatus },
                                                                    'Status Updated'
                                                                )
                                                            }
                                                            className={`px-2 py-1 rounded-lg text-xs font-semibold border bg-[var(--bg-elevated)] focus:outline-none ${statusBadgeStyle( task.status )}`}
                                                        >
                                                            {STATUS_OPTIONS.map((s) => (
                                                                <option key={s} value={s}>
                                                                    {s}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        {task.isOverdue && (
                                                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                                                Overdue
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs">
                                                    <div className={task.isOverdue ? 'text-rose-400 font-semibold' : 'text-[var(--text-primary)]'}>
                                                        Due: {formatDateShort(task.dueDate)}
                                                    </div>
                                                    <div className="text-[var(--text-tertiary)] mt-0.5">
                                                        Est: {task.estimatedHours || 0}h
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)]">
                                                    {totalCount > 0 ? `${doneCount}/${totalCount} done` : '—'}
                                                </td>
                                                <td
                                                    className="py-3.5 px-4 text-right"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            onClick={() => setSelectedTaskId(task.id)}
                                                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                                            title="View details"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => openEditModal(task)}
                                                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                                                            title="Edit task"
                                                        >
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteTask(task)}
                                                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10"
                                                            title="Delete task"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : viewMode === 'calendar' ? (
                /* CALENDAR VIEW (Day / Week / Month) */
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => shiftCalendar(-1)}
                                className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setCalendarCursor(new Date())}
                                className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                                Today
                            </button>
                            <button
                                onClick={() => shiftCalendar(1)}
                                className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                            <h2 className="text-base font-semibold text-[var(--text-primary)] ml-2">
                                {calendarCursor.toLocaleDateString('en-US', {
                                    month: 'long',
                                    year: 'numeric',
                                    ...(calendarMode === 'day' ? { day: 'numeric' } : {})
                                })}
                            </h2>
                        </div>

                        <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1">
                            {(['day', 'week', 'month'] as CalendarMode[]).map((mode) => (
                                <button
                                    key={mode}
                                    onClick={() => setCalendarMode(mode)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${ calendarMode === mode ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div
                        className={`grid gap-2 ${ calendarMode === 'day' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-7' }`}
                    >
                        {calendarDays.map((dayDate) => {
                            const key = toDateInput(dayDate);
                            const isToday = key === toDateInput(new Date());
                            const isCurrentMonth = dayDate.getMonth() === calendarCursor.getMonth();
                            const dayTasks = filteredTasks.filter((t) => (t.dueDate || '').slice(0, 10) === key);

                            return (
                                <div
                                    key={key}
                                    onClick={() => openCreateModal('To Do', key)}
                                    className={`rounded-xl border p-2.5 cursor-pointer transition-all hover:border-[var(--color-primary)]/35 ${ calendarMode === 'day' ? 'min-h-[260px]' : 'min-h-[120px]' } ${ isToday ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]' : isCurrentMonth || calendarMode !== 'month' ? 'border-[var(--border-color)] bg-[var(--bg-elevated)]' : 'border-[var(--border-color)] bg-[var(--bg-main)]/70 opacity-60' }`}
                                >
                                    <div className="flex items-center justify-between text-xs mb-2">
                                        <span className={`font-semibold ${isToday ? 'text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'}`}>
                                            {dayDate.toLocaleDateString('en-US', {
                                                weekday: calendarMode !== 'month' ? 'short' : undefined,
                                                day: 'numeric'
                                            })}
                                        </span>
                                        {dayTasks.length > 0 && (
                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                                                {dayTasks.length}
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                                        {dayTasks.map((t) => (
                                            <button
                                                key={t.id}
                                                onClick={() => setSelectedTaskId(t.id)}
                                                className={`w-full text-left px-2 py-1 rounded-lg border text-[11px] truncate transition-colors ${ t.isOverdue ? 'bg-rose-500/15 border-rose-500/30 text-rose-200' : t.status === 'Completed' ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200' : 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--color-primary)]' }`}
                                            >
                                                {t.title}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                /* TASK ACTIVITY HISTORY VIEW */
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
                            <History className="w-4 h-4 text-[var(--color-primary)]" />
                            Task Activity History
                        </h3>
                        <span className="text-xs text-[var(--text-secondary)]">{globalActivityFeed.length} events recorded</span>
                    </div>

                    {globalActivityFeed.length === 0 ? (
                        <p className="text-sm text-[var(--text-secondary)] py-8 text-center">
                            No task activity recorded yet. Create or update a task to track history.
                        </p>
                    ) : (
                        <div className="space-y-2.5 max-h-[540px] overflow-y-auto">
                            {globalActivityFeed.map((item) => (
                                <div
                                    key={`${item.taskId}-${item.id}`}
                                    onClick={() => setSelectedTaskId(item.taskId)}
                                    className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 cursor-pointer"
                                >
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-semibold text-[var(--color-primary)]">{item.action}</span>
                                            <span className="text-xs text-[var(--text-tertiary)]">•</span>
                                            <span className="text-sm font-medium text-[var(--text-primary)]">{item.taskTitle}</span>
                                        </div>
                                        <p className="text-xs text-[var(--text-secondary)] mt-1">{item.details}</p>
                                    </div>
                                    <div className="text-right text-[11px] text-[var(--text-tertiary)] shrink-0">
                                        <div>{item.actor || 'System'}</div>
                                        <div>{new Date(item.timestamp).toLocaleString()}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ADD / EDIT TASK MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">
                                {editingTask ? 'Edit Task' : 'Add New Task'}
                            </h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
                            {/* Task Title */}
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                    Task Title *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formTitle}
                                    onChange={(e) => setFormTitle(e.target.value)}
                                    placeholder="e.g. Prepare Enterprise Onboarding Proposal"
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                />
                            </div>

                            {/* Task Description */}
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                    Task Description
                                </label>
                                <textarea
                                    rows={3}
                                    value={formDescription}
                                    onChange={(e) => setFormDescription(e.target.value)}
                                    placeholder="Detailed deliverables, context, and acceptance criteria..."
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                />
                            </div>

                            {/* Related Client, Lead, Project */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Related Client
                                    </label>
                                    <select
                                        value={formRelatedClient}
                                        onChange={(e) => setFormRelatedClient(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        <option value="">Select client...</option>
                                        {clients.map((c) => (
                                            <option key={c.id} value={c.label}>
                                                {c.label}
                                            </option>
                                        ))}
                                        {formRelatedClient && !clients.some((c) => c.label === formRelatedClient) && (
                                            <option value={formRelatedClient}>{formRelatedClient}</option>
                                        )}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Related Lead
                                    </label>
                                    <select
                                        value={formRelatedLead}
                                        onChange={(e) => setFormRelatedLead(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        <option value="">Select lead...</option>
                                        {leads.map((l) => (
                                            <option key={l.id} value={l.label}>
                                                {l.label}
                                            </option>
                                        ))}
                                        {formRelatedLead && !leads.some((l) => l.label === formRelatedLead) && (
                                            <option value={formRelatedLead}>{formRelatedLead}</option>
                                        )}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Related Project
                                    </label>
                                    <select
                                        value={formRelatedProject}
                                        onChange={(e) => setFormRelatedProject(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        <option value="">Select project...</option>
                                        {projects.map((p) => (
                                            <option key={p.id} value={p.label}>
                                                {p.label}
                                            </option>
                                        ))}
                                        {formRelatedProject && !projects.some((p) => p.label === formRelatedProject) && (
                                            <option value={formRelatedProject}>{formRelatedProject}</option>
                                        )}
                                    </select>
                                </div>
                            </div>

                            {/* Assigned To & Created By */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Assigned To
                                    </label>
                                    <select
                                        value={formAssignedTo}
                                        onChange={(e) => setFormAssignedTo(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        {employeeOptions.map((emp) => (
                                            <option key={emp} value={emp}>
                                                {emp}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Created By
                                    </label>
                                    <select
                                        value={formCreatedBy}
                                        onChange={(e) => setFormCreatedBy(e.target.value as 'Admin' | 'Employee')}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        <option value="Admin">Admin</option>
                                        <option value="Employee">Employee</option>
                                    </select>
                                </div>
                            </div>

                            {/* Start Date, Due Date, Estimated Hours, Reminder */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Start Date
                                    </label>
                                    <DatePickerField
                                        value={formStartDate}
                                        onChange={(val) => setFormStartDate(val)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Due Date
                                    </label>
                                    <DatePickerField
                                        value={formDueDate}
                                        onChange={(val) => setFormDueDate(val)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Estimated Hours
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.5"
                                        value={formEstimatedHours}
                                        onChange={(e) => setFormEstimatedHours(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Task Reminder
                                    </label>
                                    <select
                                        value={formReminder}
                                        onChange={(e) => setFormReminder(e.target.value)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        {REMINDER_OPTIONS.map((r) => (
                                            <option key={r} value={r}>
                                                {r}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Priority & Status */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Priority
                                    </label>
                                    <select
                                        value={formPriority}
                                        onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        {PRIORITY_OPTIONS.map((p) => (
                                            <option key={p} value={p}>
                                                {p}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                                        Status
                                    </label>
                                    <select
                                        value={formStatus}
                                        onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
                                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    >
                                        {STATUS_OPTIONS.map((s) => (
                                            <option key={s} value={s}>
                                                {s}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Checklist Subtasks */}
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                                    Checklist (Add Subtasks)
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={newSubtaskInput}
                                        onChange={(e) => setNewSubtaskInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addChecklistItemToForm();
                                            }
                                        }}
                                        placeholder="Enter subtask title and press Add..."
                                        className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                    />
                                    <button
                                        type="button"
                                        onClick={addChecklistItemToForm}
                                        className="px-3 py-2 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/35 text-xs font-semibold hover:bg-[var(--color-primary-soft)]"
                                    >
                                        Add
                                    </button>
                                </div>

                                {formChecklist.length > 0 && (
                                    <div className="space-y-1.5">
                                        {formChecklist.map((sub) => (
                                            <div
                                                key={sub.id}
                                                className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs"
                                            >
                                                <label className="flex items-center gap-2 cursor-pointer text-[var(--text-primary)]">
                                                    <input
                                                        type="checkbox"
                                                        checked={sub.done}
                                                        onChange={() =>
                                                            setFormChecklist((prev) =>
                                                                prev.map((c) =>
                                                                    c.id === sub.id ? { ...c, done: !c.done } : c
                                                                )
                                                            )
                                                        }
                                                    />
                                                    <span className={sub.done ? 'line-through text-[var(--text-tertiary)]' : ''}>
                                                        {sub.title}
                                                    </span>
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFormChecklist((prev) => prev.filter((c) => c.id !== sub.id))
                                                    }
                                                    className="text-[var(--text-tertiary)] hover:text-rose-400"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Attachments (Upload Files) */}
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[var(--text-secondary)]">
                                        Attachments (Upload Files)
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
                                                <span className="flex items-center gap-1.5 truncate">
                                                    <FileText className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                    {att.name}
                                                </span>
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
                                    {saving ? 'Saving...' : editingTask ? 'Update Task' : 'Create Task'}
                                </button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* TASK DETAIL MODAL (Comments, History, Checklist, Attachments, Assignment) */}
            {selectedTask && (
                <div {...backdropCloseProps(() => setSelectedTaskId(null))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${statusBadgeStyle( selectedTask.status )}`}
                                    >
                                        {selectedTask.status}
                                    </span>
                                    {selectedTask.isOverdue && (
                                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                            <AlertTriangle className="w-3.5 h-3.5" />
                                            Overdue (Original status preserved)
                                        </span>
                                    )}
                                    <span
                                        className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${priorityBadgeStyle( selectedTask.priority )}`}
                                    >
                                        {selectedTask.priority} Priority
                                    </span>
                                </div>
                                <h2 className="text-xl font-bold text-[var(--text-primary)] mt-2">{selectedTask.title}</h2>
                            </div>

                            <div className="flex items-center gap-2">
                                {selectedTask.status !== 'Completed' && (
                                    <button
                                        onClick={() =>
                                            handleTaskQuickUpdate(
                                                selectedTask,
                                                { status: 'Completed' },
                                                'Completed'
                                            )
                                        }
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-600/30"
                                    >
                                        <Check className="w-3.5 h-3.5" />
                                        Mark Completed
                                    </button>
                                )}
                                <button
                                    onClick={() => {
                                        setSelectedTaskId(null);
                                        openEditModal(selectedTask);
                                    }}
                                    className="p-2 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                    title="Edit task"
                                >
                                    <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDeleteTask(selectedTask)}
                                    className="p-2 rounded-xl bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                                    title="Delete task"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => setSelectedTaskId(null)}
                                    className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Left 2 columns: Description, Checklist, Attachments, Comments */}
                            <div className="lg:col-span-2 space-y-6">
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                                        Description
                                    </h4>
                                    <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap">
                                        {selectedTask.description || 'No description provided.'}
                                    </p>
                                </div>

                                {/* Checklist Subtasks */}
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                                            Checklist Subtasks (
                                            {(selectedTask.checklist || []).filter((c) => c.done).length}/
                                            {(selectedTask.checklist || []).length})
                                        </h4>
                                    </div>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={detailSubtaskText}
                                            onChange={(e) => setDetailSubtaskText(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddChecklistInDetail(selectedTask);
                                                }
                                            }}
                                            placeholder="Add a subtask..."
                                            className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                        />
                                        <button
                                            onClick={() => handleAddChecklistInDetail(selectedTask)}
                                            className="px-3 py-2 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/35 text-xs font-semibold"
                                        >
                                            Add
                                        </button>
                                    </div>
                                    <div className="space-y-1.5">
                                        {(selectedTask.checklist || []).map((item) => (
                                            <label
                                                key={item.id}
                                                className="flex items-center gap-2.5 p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] cursor-pointer hover:border-[var(--border-color)]"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={item.done}
                                                    onChange={() =>
                                                        handleToggleChecklistInDetail(selectedTask, item.id)
                                                    }
                                                />
                                                <span className={item.done ? 'line-through text-[var(--text-tertiary)]' : ''}>
                                                    {item.title}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Attachments */}
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                                            Attachments ({selectedTask.attachments?.length || 0})
                                        </h4>
                                        <button
                                            onClick={() => detailFileRef.current?.click()}
                                            disabled={uploadingDetailFiles}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--hover-bg)] text-xs text-[var(--text-primary)] border border-[var(--border-color)]"
                                        >
                                            <Upload className="w-3.5 h-3.5" />
                                            {uploadingDetailFiles ? 'Uploading...' : 'Upload Files'}
                                        </button>
                                        <input
                                            ref={detailFileRef}
                                            type="file"
                                            multiple
                                            className="hidden"
                                            onChange={(e) => handleDetailFileUpload(selectedTask, e.target.files)}
                                        />
                                    </div>

                                    {(selectedTask.attachments?.length || 0) === 0 ? (
                                        <p className="text-xs text-[var(--text-tertiary)]">No files attached yet.</p>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {(selectedTask.attachments || []).map((att, idx) => (
                                                <a
                                                    key={`${att.url}-${idx}`}
                                                    href={resolveFileUrl(att.url)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="flex items-center gap-2 p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs text-[var(--text-primary)]"
                                                >
                                                    <FileText className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                                                    <span className="truncate">{att.name}</span>
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Task Comments */}
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                                        Task Comments ({selectedTask.comments?.length || 0})
                                    </h4>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={newCommentText}
                                            onChange={(e) => setNewCommentText(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddComment(selectedTask);
                                                }
                                            }}
                                            placeholder="Write a comment or progress update..."
                                            className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                                        />
                                        <button
                                            onClick={() => handleAddComment(selectedTask)}
                                            className="px-3.5 py-2 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold hover:bg-[var(--color-primary)]"
                                        >
                                            Comment
                                        </button>
                                    </div>

                                    <div className="space-y-2 max-h-56 overflow-y-auto">
                                        {(selectedTask.comments || []).length === 0 ? (
                                            <p className="text-xs text-[var(--text-tertiary)]">No comments yet.</p>
                                        ) : (
                                            (selectedTask.comments || []).map((c) => (
                                                <div
                                                    key={c.id}
                                                    className="p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs"
                                                >
                                                    <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1">
                                                        <span className="font-semibold text-[var(--text-primary)]">{c.author}</span>
                                                        <span>{new Date(c.createdAt).toLocaleString()}</span>
                                                    </div>
                                                    <p className="text-[var(--text-secondary)]">{c.text}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Right column: Metadata, Assignment, Activity History */}
                            <div className="space-y-4">
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3 text-xs">
                                    <h4 className="font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                                        Task Details
                                    </h4>

                                    <div>
                                        <span className="text-[var(--text-tertiary)] block mb-1">Status</span>
                                        <select
                                            value={selectedTask.status}
                                            onChange={(e) =>
                                                handleTaskQuickUpdate(
                                                    selectedTask,
                                                    { status: e.target.value as TaskStatus },
                                                    'Status Updated'
                                                )
                                            }
                                            className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                        >
                                            {STATUS_OPTIONS.map((s) => (
                                                <option key={s} value={s}>
                                                    {s}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <span className="text-[var(--text-tertiary)] block mb-1">Assigned Employee</span>
                                        <select
                                            value={selectedTask.assignedTo || ''}
                                            onChange={(e) =>
                                                handleTaskQuickUpdate(
                                                    selectedTask,
                                                    { assignedTo: e.target.value },
                                                    'Employee Assigned'
                                                )
                                            }
                                            className="w-full px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                        >
                                            {employeeOptions.map((emp) => (
                                                <option key={emp} value={emp}>
                                                    {emp}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 pt-1">
                                        <div>
                                            <span className="text-[var(--text-tertiary)] block">Start Date</span>
                                            <span className="text-[var(--text-primary)] font-medium">
                                                {formatDateShort(selectedTask.startDate)}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[var(--text-tertiary)] block">Due Date</span>
                                            <span
                                                className={`font-medium ${ selectedTask.isOverdue ? 'text-rose-400' : 'text-[var(--text-primary)]' }`}
                                            >
                                                {formatDateShort(selectedTask.dueDate)}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[var(--text-tertiary)] block">Created By</span>
                                            <span className="text-[var(--text-primary)] font-medium">
                                                {selectedTask.createdBy || 'Admin'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-[var(--text-tertiary)] block">Est. Hours</span>
                                            <span className="text-[var(--text-primary)] font-medium">
                                                {selectedTask.estimatedHours || 0} hrs
                                            </span>
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-[var(--border-color)] space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[var(--text-tertiary)] flex items-center gap-1">
                                                <Building2 className="w-3 h-3" /> Client
                                            </span>
                                            <span className="text-[var(--text-primary)]">{selectedTask.relatedClient || '—'}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[var(--text-tertiary)] flex items-center gap-1">
                                                <Target className="w-3 h-3" /> Lead
                                            </span>
                                            <span className="text-[var(--text-primary)]">{selectedTask.relatedLead || '—'}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[var(--text-tertiary)] flex items-center gap-1">
                                                <Briefcase className="w-3 h-3" /> Project
                                            </span>
                                            <span className="text-[var(--text-primary)]">{selectedTask.relatedProject || '—'}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[var(--text-tertiary)] flex items-center gap-1">
                                                <Bell className="w-3 h-3" /> Reminder
                                            </span>
                                            <span className="text-[var(--text-primary)]">{selectedTask.reminder || 'None'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Task Activity History */}
                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2.5">
                                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                                        Activity History
                                    </h4>
                                    <div className="space-y-2 max-h-60 overflow-y-auto">
                                        {(selectedTask.history || []).length === 0 ? (
                                            <p className="text-xs text-[var(--text-tertiary)]">No history entries yet.</p>
                                        ) : (
                                            [...(selectedTask.history || [])].reverse().map((h) => (
                                                <div
                                                    key={h.id}
                                                    className="p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px]"
                                                >
                                                    <div className="font-semibold text-[var(--color-primary)]">{h.action}</div>
                                                    <div className="text-[var(--text-secondary)] mt-0.5">{h.details}</div>
                                                    <div className="text-[var(--text-tertiary)] mt-1">
                                                        {h.actor || 'System'} • {new Date(h.timestamp).toLocaleString()}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Tasks;
