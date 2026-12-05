import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Filter,
  History,
  LayoutGrid,
  List as ListIcon,
  MessageSquare,
  Minimize2,
  Maximize2,
  MoreVertical,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  User,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import api from '../utils/api';
import { useUser } from '../UserContext';
import {
  COLUMN_META,
  CalendarMode,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  SelectOption,
  TaskAttachment,
  TaskChecklistItem,
  TaskComment,
  TaskHistoryEntry,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TaskTopTab,
  TaskViewMode,
  computeIsOverdue,
  formatDateShort,
  getInitials,
  loadExtendedMeta,
  parseArrayField,
  priorityBadgeStyle,
  removeExtendedMeta,
  saveExtendedMeta,
  statusBadgeStyle,
  toDateInput,
} from '../components/tasks/taskTypes';
import TaskCalendarPanel from '../components/tasks/TaskCalendarPanel';
import { TaskDetailsDrawer, TaskFormModal } from '../components/tasks/TaskModalsAndDrawer';
import {
  TaskActivityView,
  TaskAnalyticsAndWorkloadView,
} from '../components/tasks/TaskAnalyticsAndViews';

interface ToastBanner {
  id: string;
  type: 'success' | 'info' | 'warning';
  title: string;
  message: string;
}

type SortOption = 'due_asc' | 'due_desc' | 'priority' | 'updated_desc' | 'title_asc';

interface TasksProps {
  onNavigate?: (page: any) => void;
}

const PRIORITY_RANK: Record<string, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const Tasks: React.FC<TasksProps> = () => {
  const { profile } = useUser();
  const currentUserName = useMemo(() => {
    const full = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
    return full || profile.email || 'Sathishkumar A';
  }, [profile]);

  // Reference lists
  const [employeesList, setEmployeesList] = useState<string[]>([]);
  const employeeOptions = useMemo(() => {
    const set = new Set<string>([currentUserName, ...employeesList]);
    return Array.from(set).filter(Boolean);
  }, [currentUserName, employeesList]);

  const [clients, setClients] = useState<SelectOption[]>([]);
  const [leads, setLeads] = useState<SelectOption[]>([]);
  const [projects, setProjects] = useState<SelectOption[]>([]);

  // Core tasks state
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Workspace view & filters
  const [topTab, setTopTab] = useState<TaskTopTab>('all');
  const [viewMode, setViewMode] = useState<TaskViewMode>('kanban');
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('month');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('All');
  const [dueMonthFilter, setDueMonthFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('due_asc');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Kanban UI state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [collapsedCols, setCollapsedCols] = useState<Record<TaskStatus, boolean>>({
    'To Do': false,
    'In Progress': false,
    Review: false,
    Completed: false,
  });
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);

  // List pagination
  const [listPage, setListPage] = useState(1);
  const PAGE_SIZE = 10;

  // Toasts
  const [toasts, setToasts] = useState<ToastBanner[]>([]);

  // Modals & Drawer
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [presetStatus, setPresetStatus] = useState<TaskStatus>('To Do');
  const [presetDueDate, setPresetDueDate] = useState<string | undefined>(undefined);
  const [activeDrawerTaskId, setActiveDrawerTaskId] = useState<string | number | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const toastTimeoutsRef = useRef<Record<string, number>>({});

  const pushToast = (type: ToastBanner['type'], title: string, message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, type, title, message }, ...prev].slice(0, 4));
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
    toastTimeoutsRef.current[id] = timer;
  };

  useEffect(() => {
    return () => {
      Object.values(toastTimeoutsRef.current).forEach((t) => clearTimeout(t));
    };
  }, []);

  // Close card three-dot dropdown on outside click
  useEffect(() => {
    if (!openCardMenuId) return;
    const handleDocClick = () => setOpenCardMenuId(null);
    window.addEventListener('click', handleDocClick);
    return () => window.removeEventListener('click', handleDocClick);
  }, [openCardMenuId]);

  const normalizeTask = (raw: any): TaskItem => {
    const metaMap = loadExtendedMeta();
    const savedMeta = metaMap[String(raw.id)] || {};

    const status = (STATUS_OPTIONS.includes(raw.status) ? raw.status : 'To Do') as TaskStatus;
    const priority = (PRIORITY_OPTIONS.includes(raw.priority) ? raw.priority : 'Medium') as TaskPriority;
    const dueDate = raw.dueDate || savedMeta.dueDate || '';

    const checklist = parseArrayField<TaskChecklistItem>(
      raw.checklist !== undefined ? raw.checklist : savedMeta.checklist
    );
    const attachments = parseArrayField<TaskAttachment>(
      raw.attachments !== undefined ? raw.attachments : savedMeta.attachments
    );
    const comments = parseArrayField<TaskComment>(
      raw.comments !== undefined ? raw.comments : savedMeta.comments
    );
    const history = parseArrayField<TaskHistoryEntry>(
      raw.history !== undefined ? raw.history : savedMeta.history
    );

    const assignedTo = raw.assignedTo || savedMeta.assignedTo || currentUserName;
    const relatedClient = raw.relatedClient || raw.company || savedMeta.relatedClient || '';

    return {
      ...savedMeta,
      ...raw,
      id: raw.id,
      title: raw.title || 'Untitled Task',
      description: raw.description ?? savedMeta.description ?? '',
      company: raw.company || relatedClient,
      relatedClient,
      relatedLead: raw.relatedLead ?? savedMeta.relatedLead ?? '',
      relatedProject: raw.relatedProject ?? savedMeta.relatedProject ?? '',
      assignedTo,
      createdBy: raw.createdBy ?? savedMeta.createdBy ?? currentUserName,
      startDate: raw.startDate ?? savedMeta.startDate ?? '',
      dueDate,
      priority,
      status,
      isOverdue: computeIsOverdue(status, dueDate),
      estimatedHours: raw.estimatedHours ?? savedMeta.estimatedHours ?? '',
      reminder: raw.reminder ?? savedMeta.reminder ?? 'None',
      checklist,
      attachments,
      comments,
      history:
        history.length > 0
          ? history
          : [
              {
                id: `h-init-${raw.id}`,
                action: 'Task Created',
                details: `${raw.title || 'Task'} queued in ${status}`,
                timestamp: raw.createdAt || new Date().toISOString(),
                actor: raw.createdBy || currentUserName,
              },
            ],
      sourceMeetingId: raw.sourceMeetingId ?? savedMeta.sourceMeetingId,
      completedAt: raw.completedAt ?? savedMeta.completedAt,
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    };
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [tasksRes, contactsRes, companiesRes, leadsRes, projectsRes, employeesRes] = await Promise.all([
        api.get('/work/tasks').catch(() => ({ data: { data: [] } })),
        api.get('/crm/contacts').catch(() => ({ data: { data: [] } })),
        api.get('/crm/companies').catch(() => ({ data: { data: [] } })),
        api.get('/crm/leads').catch(() => ({ data: { data: [] } })),
        api.get('/work/projects').catch(() => ({ data: { data: [] } })),
        api.get('/admin/employees').catch(() => ({ data: { data: [] } })),
      ]);

      const rawTasks: any[] = tasksRes.data?.data || [];
      setTasks(rawTasks.map(normalizeTask));

      const rawContacts: any[] = contactsRes.data?.data || [];
      const rawCompanies: any[] = companiesRes.data?.data || [];
      const clientOpts: SelectOption[] = [];
      const seenClientNames = new Set<string>();

      rawCompanies.forEach((c: any) => {
        const name = (c.name || '').trim();
        if (name && !seenClientNames.has(name.toLowerCase())) {
          seenClientNames.add(name.toLowerCase());
          clientOpts.push({ id: `comp-${c.id}`, label: name, sublabel: c.industry || 'Client Company' });
        }
      });
      rawContacts.forEach((c: any) => {
        const name = `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.company || '';
        if (name && !seenClientNames.has(name.toLowerCase())) {
          seenClientNames.add(name.toLowerCase());
          clientOpts.push({ id: `cont-${c.id}`, label: name, sublabel: c.company || c.email || 'Contact' });
        }
      });
      setClients(clientOpts);

      const rawLeads: any[] = leadsRes.data?.data || [];
      setLeads(
        rawLeads.map((l: any) => ({
          id: String(l.id),
          label: l.name || l.company || `Lead #${l.id}`,
          sublabel: l.company || l.status || '',
        }))
      );

      const rawProjects: any[] = projectsRes.data?.data || [];
      setProjects(
        rawProjects.map((p: any) => ({
          id: String(p.id),
          label: p.name || `Project #${p.id}`,
          sublabel: p.client || p.status || '',
        }))
      );

      const rawEmps: any[] = employeesRes.data?.data || [];
      setEmployeesList(
        rawEmps.map((e: any) => `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.email || '').filter(Boolean)
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    const quickAction = sessionStorage.getItem('bms_quick_action');
    if (quickAction === 'tasks') {
      sessionStorage.removeItem('bms_quick_action');
      setTimeout(() => openCreateModal('To Do'), 150);
    }
  }, []);

  const activeDrawerTask = useMemo(
    () => tasks.find((t) => String(t.id) === String(activeDrawerTaskId)) || null,
    [tasks, activeDrawerTaskId]
  );

  // KPI Counts
  const kpiCounts = useMemo(() => {
    const total = tasks.length;
    const my = tasks.filter((t) => t.status === 'To Do').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const review = tasks.filter((t) => t.status === 'Review').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    return { total, my, inProgress, review, completed };
  }, [tasks]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (statusFilter !== 'All') count += 1;
    if (priorityFilter !== 'All') count += 1;
    if (assigneeFilter !== 'All') count += 1;
    if (dueMonthFilter) count += 1;
    return count;
  }, [statusFilter, priorityFilter, assigneeFilter, dueMonthFilter]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (topTab === 'my' && t.status !== 'To Do') return false;
      if (topTab === 'in_progress' && t.status !== 'In Progress') return false;
      if (topTab === 'review' && t.status !== 'Review') return false;
      if (topTab === 'completed' && t.status !== 'Completed') return false;

      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (assigneeFilter !== 'All' && (t.assignedTo || '') !== assigneeFilter) return false;
      if (dueMonthFilter && !(t.dueDate || '').startsWith(dueMonthFilter)) return false;

      if (q) {
        const hay = `${t.title} ${t.description || ''} ${t.relatedClient || ''} ${t.relatedLead || ''} ${t.relatedProject || ''} ${t.assignedTo || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
      }
      if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'updated_desc') {
        return new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime();
      }
      const timeA = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const timeB = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return sortBy === 'due_desc' ? timeB - timeA : timeA - timeB;
    });
  }, [
    tasks,
    topTab,
    priorityFilter,
    statusFilter,
    assigneeFilter,
    dueMonthFilter,
    searchQuery,
    sortBy,
    currentUserName,
  ]);

  useEffect(() => {
    setListPage(1);
  }, [topTab, statusFilter, priorityFilter, assigneeFilter, dueMonthFilter, searchQuery, sortBy]);

  const totalListPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const paginatedTasks = useMemo(() => {
    const start = (listPage - 1) * PAGE_SIZE;
    return filteredTasks.slice(start, start + PAGE_SIZE);
  }, [filteredTasks, listPage]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setAssigneeFilter('All');
    setDueMonthFilter('');
    setTopTab('all');
  };

  // Actions
  const openCreateModal = (status: TaskStatus = 'To Do', dueDateStr?: string) => {
    setEditingTask(null);
    setPresetStatus(status);
    setPresetDueDate(dueDateStr);
    setIsModalOpen(true);
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    setPresetStatus(task.status);
    setPresetDueDate(undefined);
    setIsModalOpen(true);
  };

  const uploadFilesForTask = async (taskId: string | number, files: File[]): Promise<any> => {
    if (!files || files.length === 0) return null;
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    const res = await api.post(`/work/tasks/${taskId}/attachments`, formData, {
      headers: { 'Content-Type': undefined },
    });
    return res.data?.data;
  };

  const handleSaveTask = async (
    payload: Record<string, any>,
    pendingFiles: File[],
    editingId?: string | number
  ) => {
    setSaving(true);
    try {
      let savedRaw: any;
      if (editingId !== undefined) {
        const existing = tasks.find((t) => String(t.id) === String(editingId));
        const wasCompleted = existing?.status === 'Completed';
        const res = await api.put(`/work/tasks/${editingId}`, payload);
        savedRaw = res.data?.data;

        if (pendingFiles.length > 0) {
          const updatedWithFiles = await uploadFilesForTask(editingId, pendingFiles);
          if (updatedWithFiles) savedRaw = updatedWithFiles;
        }

        const normalized = normalizeTask({
          ...(existing || {}),
          ...payload,
          ...(savedRaw || {}),
          id: editingId,
        });
        saveExtendedMeta(editingId, normalized);
        setTasks((prev) => prev.map((t) => (String(t.id) === String(editingId) ? normalized : t)));

        if (!wasCompleted && normalized.status === 'Completed') {
          pushToast('success', 'Task Completed', `"${normalized.title}" marked Completed.`);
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
          ...(savedRaw || {}),
        });
        if (normalized.id !== undefined) {
          saveExtendedMeta(normalized.id, normalized);
        }
        setTasks((prev) => [normalized, ...prev]);

        if (normalized.assignedTo && normalized.assignedTo !== currentUserName) {
          pushToast('info', 'Task Assigned', `"${normalized.title}" assigned to ${normalized.assignedTo}.`);
        } else {
          pushToast('success', 'Task Created', `"${normalized.title}" added to ${normalized.status}.`);
        }
      }
      setIsModalOpen(false);
    } catch (err: any) {
      pushToast('warning', 'Save Failed', err?.response?.data?.message || 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  const quickUpdateTask = async (task: TaskItem, updates: Partial<TaskItem>, toastTitle?: string) => {
    const nextStatus = (updates.status || task.status) as TaskStatus;
    const nextDueDate = updates.dueDate !== undefined ? updates.dueDate : task.dueDate;
    const nextIsOverdue = computeIsOverdue(nextStatus, nextDueDate);
    const changes: string[] = [];
    if (updates.status && updates.status !== task.status) changes.push(`Status: ${task.status} -> ${updates.status}`);
    if (updates.priority && updates.priority !== task.priority) changes.push(`Priority: ${task.priority} -> ${updates.priority}`);
    if (updates.assignedTo && updates.assignedTo !== task.assignedTo) changes.push(`Assigned: ${updates.assignedTo}`);

    const newHistoryEntry: TaskHistoryEntry = {
      id: `h-${Date.now()}`,
      action: toastTitle || 'Task Updated',
      details: changes.join(' | ') || 'Task updated',
      timestamp: new Date().toISOString(),
      actor: currentUserName,
    };

    const mergedHistory = [newHistoryEntry, ...(task.history || [])];
    const optimistic = normalizeTask({
      ...task,
      ...updates,
      isOverdue: nextIsOverdue,
      completedAt:
        nextStatus === 'Completed'
          ? task.completedAt || new Date().toISOString()
          : updates.status
            ? undefined
            : task.completedAt,
      history: mergedHistory,
      updatedAt: new Date().toISOString(),
    });

    setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? optimistic : t)));
    saveExtendedMeta(task.id, optimistic);

    try {
      const res = await api.put(`/work/tasks/${task.id}`, {
        ...updates,
        isOverdue: nextIsOverdue,
        history: mergedHistory,
        actor: currentUserName,
      });
      const synced = normalizeTask({
        ...optimistic,
        ...(res.data?.data || {}),
        id: task.id,
      });
      saveExtendedMeta(task.id, synced);
      setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? synced : t)));

      if (toastTitle) {
        pushToast(nextStatus === 'Completed' ? 'success' : 'info', toastTitle, `"${task.title}" updated.`);
      }
    } catch {
      pushToast('warning', 'Sync Warning', 'Saved locally; server update failed.');
    }
  };

  const handleConfirmDeleteTask = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    if (String(activeDrawerTaskId) === String(target.id)) {
      setActiveDrawerTaskId(null);
    }
    try {
      await api.delete(`/work/tasks/${target.id}`);
      removeExtendedMeta(target.id);
      setTasks((prev) => prev.filter((t) => String(t.id) !== String(target.id)));
      pushToast('info', 'Task Deleted', `"${target.title}" was removed.`);
    } catch {
      pushToast('warning', 'Delete Failed', 'Could not delete task from server.');
    }
  };

  const handleToggleChecklistItem = async (task: TaskItem, itemId: string) => {
    const nextChecklist = (task.checklist || []).map((c) => (c.id === itemId ? { ...c, done: !c.done } : c));
    await quickUpdateTask(task, { checklist: nextChecklist }, 'Checklist Updated');
  };

  const handleAddChecklistToTask = async (task: TaskItem, text: string) => {
    const item: TaskChecklistItem = { id: `chk-${Date.now()}`, title: text, done: false };
    await quickUpdateTask(task, { checklist: [...(task.checklist || []), item] }, 'Subtask Added');
  };

  const handleDeleteChecklistFromTask = async (task: TaskItem, itemId: string) => {
    const nextChecklist = (task.checklist || []).filter((c) => c.id !== itemId);
    await quickUpdateTask(task, { checklist: nextChecklist }, 'Subtask Removed');
  };

  const handleAddComment = async (task: TaskItem, text: string) => {
    const localComment: TaskComment = {
      id: `cmt-${Date.now()}`,
      author: currentUserName,
      role: profile.role || 'Team Member',
      text,
      createdAt: new Date().toISOString(),
    };
    try {
      const res = await api.post(`/work/tasks/${task.id}/comments`, {
        text,
        author: currentUserName,
        role: profile.role || 'Team Member',
      });
      const updatedRaw = res.data?.data;
      const synced = normalizeTask({
        ...task,
        ...(updatedRaw || {}),
        comments: updatedRaw?.comments || [...(task.comments || []), localComment],
      });
      saveExtendedMeta(task.id, synced);
      setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? synced : t)));
      pushToast('info', 'Comment Posted', `Comment added to "${task.title}".`);
    } catch {
      await quickUpdateTask(task, { comments: [...(task.comments || []), localComment] }, 'Comment Added');
    }
  };

  const handleDrawerFileUpload = async (task: TaskItem, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingFiles(true);
    try {
      const updated = await uploadFilesForTask(task.id, Array.from(files));
      if (updated) {
        const synced = normalizeTask({ ...task, ...updated, id: task.id });
        saveExtendedMeta(task.id, synced);
        setTasks((prev) => prev.map((t) => (String(t.id) === String(task.id) ? synced : t)));
        pushToast('success', 'Attachments Uploaded', `${files.length} file(s) attached to "${task.title}".`);
      }
    } catch {
      pushToast('warning', 'Upload Failed', 'Could not upload file(s). Check size and format.');
    } finally {
      setUploadingFiles(false);
    }
  };

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, taskId: string | number) => {
    setDraggedTaskId(String(taskId));
    e.dataTransfer.setData('text/plain', String(taskId));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== status) setDragOverColumn(status);
  };

  const handleDropOnColumn = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const id = draggedTaskId || e.dataTransfer.getData('text/plain');
    setDragOverColumn(null);
    setDraggedTaskId(null);
    if (!id) return;

    const task = tasks.find((t) => String(t.id) === String(id));
    if (!task || task.status === targetStatus) return;

    await quickUpdateTask(
      task,
      { status: targetStatus },
      targetStatus === 'Completed' ? 'Task Completed' : `Moved to ${targetStatus}`
    );
  };

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const visibleKanbanColumns = useMemo<TaskStatus[]>(() => {
    if (topTab === 'my') return ['To Do'];
    if (topTab === 'in_progress') return ['In Progress'];
    if (topTab === 'review') return ['Review'];
    if (topTab === 'completed') return ['Completed'];
    return STATUS_OPTIONS;
  }, [topTab]);

  const kpiCards: {
    key: TaskTopTab;
    label: string;
    value: number;
    subtext: string;
    icon: React.ReactNode;
    accentColor: string;
  }[] = [
    {
      key: 'all',
      label: 'Total Tasks',
      value: kpiCounts.total,
      subtext: `${kpiCounts.total - kpiCounts.completed} active`,
      icon: <CheckSquare className="w-4 h-4" />,
      accentColor: 'var(--color-primary)',
    },
    {
      key: 'my',
      label: 'My Tasks',
      value: kpiCounts.my,
      subtext: 'To Do stage',
      icon: <User className="w-4 h-4" />,
      accentColor: '#68746C',
    },
    {
      key: 'in_progress',
      label: 'In Progress',
      value: kpiCounts.inProgress,
      subtext: 'In Progress stage',
      icon: <Sparkles className="w-4 h-4" />,
      accentColor: 'var(--color-secondary)',
    },
    {
      key: 'review',
      label: 'Review Tasks',
      value: kpiCounts.review,
      subtext: 'Review stage',
      icon: <Eye className="w-4 h-4" />,
      accentColor: '#D6A85F',
    },
    {
      key: 'completed',
      label: 'Completed Tasks',
      value: kpiCounts.completed,
      subtext:
        kpiCounts.total > 0
          ? `${Math.round((kpiCounts.completed / kpiCounts.total) * 100)}% completion`
          : '0% completion',
      icon: <CheckCircle2 className="w-4 h-4" />,
      accentColor: '#25865D',
    },
  ];

  const viewNavTabs: { key: TaskViewMode; label: string; icon: React.ReactNode }[] = [
    { key: 'kanban', label: 'Kanban', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
    { key: 'list', label: 'List', icon: <ListIcon className="w-3.5 h-3.5" /> },
    { key: 'calendar', label: 'Calendar', icon: <CalendarIcon className="w-3.5 h-3.5" /> },
    { key: 'activity', label: 'Activity', icon: <History className="w-3.5 h-3.5" /> },
    { key: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* FLOATING TOAST NOTIFICATIONS */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[110] flex flex-col gap-2 max-w-sm pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl"
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 ${
                  toast.type === 'success'
                    ? 'bg-emerald-500/15 text-[var(--color-success)]'
                    : toast.type === 'warning'
                      ? 'bg-rose-500/15 text-[var(--color-danger)]'
                      : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)]">{toast.title}</div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">{toast.message}</div>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== toast.id))}
                className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 1. COMPACT WORKSPACE HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/25 flex items-center justify-center shrink-0 text-[var(--color-primary)]">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                Tasks Workspace
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]">
                <CalendarIcon className="w-3 h-3 text-[var(--color-primary)]" />
                {todayFormatted}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                {kpiCounts.total - kpiCounts.completed} active tasks
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              Plan deliverables, track checklist subtasks, coordinate assignees, and monitor SLA deadlines.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchAllData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('To Do')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-secondary)] text-black text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* 2. KPI SUMMARY CARDS (5 CLICKABLE FILTER CARDS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {kpiCards.map((card) => {
          const isSelected = topTab === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setTopTab(card.key)}
              className={`group text-left p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                isSelected
                  ? 'bg-[var(--bg-card)] border-[var(--color-primary)] shadow-md ring-1 ring-[var(--color-primary)]/30'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/40 hover:bg-[var(--bg-elevated)]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">{card.label}</span>
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${card.accentColor} 14%, transparent)`,
                    color: card.accentColor,
                  }}
                >
                  {card.icon}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-[var(--text-primary)] leading-none">{card.value}</span>
                <span className="text-[10px] font-medium text-[var(--text-secondary)] truncate">{card.subtext}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. SEGMENTED VIEW NAVIGATION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-x-auto">
          {viewNavTabs.map((tab) => {
            const active = viewMode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setViewMode(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. SEARCH & ADVANCED FILTER TOOLBAR (FOR KANBAN / LIST / CALENDAR) */}
      {(viewMode === 'kanban' || viewMode === 'list' || viewMode === 'calendar') && (
        <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks by title, client, lead, project, or assignee..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--color-primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  filtersOpen || activeFilterCount > 0
                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                    : 'bg-[var(--bg-elevated)]/60 border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary)] text-white leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="w-48">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort tasks"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                >
                  <option value="due_asc">Sort: Due Date (Earliest)</option>
                  <option value="due_desc">Sort: Due Date (Latest)</option>
                  <option value="priority">Sort: Highest Priority</option>
                  <option value="updated_desc">Sort: Recently Updated</option>
                  <option value="title_asc">Sort: Title (A-Z)</option>
                </select>
              </div>
            </div>
          </div>

          {filtersOpen && (
            <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                  <option value="All">All Statuses</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Priority
                </label>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                  <option value="All">All Priorities</option>
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Assigned Employee
                </label>
                <select
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                  <option value="All">All Team Members</option>
                  {employeeOptions.map((emp) => (
                    <option key={emp} value={emp}>
                      {emp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Due Month
                </label>
                <DatePickerField
                  mode="month"
                  value={dueMonthFilter}
                  onChange={setDueMonthFilter}
                  placeholder="Enter due month"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
          )}

          {/* Active filter chips */}
          {(activeFilterCount > 0 || topTab !== 'all' || searchQuery.trim()) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1">
                <Filter className="w-3 h-3" /> Active:
              </span>
              {topTab !== 'all' && (
                <button
                  type="button"
                  onClick={() => setTopTab('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] cursor-pointer"
                >
                  View: {topTab.replace('_', ' ')} <X className="w-3 h-3" />
                </button>
              )}
              {statusFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
                >
                  Status: {statusFilter} <X className="w-3 h-3" />
                </button>
              )}
              {priorityFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setPriorityFilter('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
                >
                  Priority: {priorityFilter} <X className="w-3 h-3" />
                </button>
              )}
              {assigneeFilter !== 'All' && (
                <button
                  type="button"
                  onClick={() => setAssigneeFilter('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
                >
                  Assignee: {assigneeFilter} <X className="w-3 h-3" />
                </button>
              )}
              {dueMonthFilter && (
                <button
                  type="button"
                  onClick={() => setDueMonthFilter('')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
                >
                  Due: {dueMonthFilter} <X className="w-3 h-3" />
                </button>
              )}
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] cursor-pointer"
                >
                  Search: &ldquo;{searchQuery.trim()}&rdquo; <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline ml-auto cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. MAIN WORKSPACE CONTENT BY VIEW MODE */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUS_OPTIONS.map((col) => (
            <div
              key={col}
              className="h-72 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 animate-pulse space-y-3"
            >
              <div className="h-5 w-1/2 rounded bg-[var(--bg-elevated)]" />
              <div className="h-24 rounded-xl bg-[var(--bg-elevated)]/60" />
              <div className="h-24 rounded-xl bg-[var(--bg-elevated)]/40" />
            </div>
          ))}
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-3 items-start">
          {visibleKanbanColumns.map((columnStatus) => {
            const meta = COLUMN_META[columnStatus];
            const columnTasks = filteredTasks.filter((t) => t.status === columnStatus);
            const isOver = dragOverColumn === columnStatus;
            const isCollapsed = collapsedCols[columnStatus];

            return (
              <div
                key={columnStatus}
                onDragOver={(e) => handleDragOver(e, columnStatus)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverColumn(null);
                  }
                }}
                onDrop={(e) => handleDropOnColumn(e, columnStatus)}
                className={`rounded-2xl border flex flex-col transition-all shrink-0 ${
                  isCollapsed ? 'w-14 min-w-[56px]' : 'flex-1 min-w-[290px]'
                } ${
                  isOver
                    ? 'bg-[var(--color-primary-soft)]/50 border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/25'
                    : 'bg-[var(--bg-card)] border-[var(--border-color)]'
                }`}
              >
                {/* Top accent bar */}
                <div className="h-1 rounded-t-2xl" style={{ backgroundColor: meta.accent }} />

                {isCollapsed ? (
                  <div className="p-2.5 flex flex-col items-center gap-3 min-h-[360px]">
                    <button
                      type="button"
                      onClick={() => setCollapsedCols((p) => ({ ...p, [columnStatus]: false }))}
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      title={`Expand ${columnStatus}`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                      {columnTasks.length}
                    </span>
                    <span
                      className="text-xs font-bold text-[var(--text-primary)] whitespace-nowrap tracking-wide"
                      style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                    >
                      {columnStatus}
                    </span>
                  </div>
                ) : (
                  <>
                    {/* Column Header */}
                    <div className="px-3.5 py-3 border-b border-[var(--border-color)] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] truncate">
                          {columnStatus}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-color)]">
                          {columnTasks.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openCreateModal(columnStatus)}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] transition cursor-pointer"
                          title={`Add task in ${columnStatus}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCollapsedCols((p) => ({ ...p, [columnStatus]: true }))}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition cursor-pointer"
                          title={`Collapse ${columnStatus}`}
                        >
                          <Minimize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Cards Body */}
                    <div className="p-3 space-y-2.5 flex-1 min-h-[260px]">
                      {columnTasks.length === 0 ? (
                        <div className="h-full min-h-[190px] rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--bg-elevated)]/25 flex flex-col items-center justify-center text-center p-4">
                          <p className="text-xs font-semibold text-[var(--text-primary)]">{meta.emptyTitle}</p>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-1">{meta.emptySubtitle}</p>
                          <button
                            type="button"
                            onClick={() => openCreateModal(columnStatus)}
                            className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)] text-[11px] font-semibold text-[var(--color-primary)] transition cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Add Task
                          </button>
                        </div>
                      ) : (
                        columnTasks.map((task) => {
                          const totalChecks = task.checklist?.length || 0;
                          const doneChecks = (task.checklist || []).filter((c) => c.done).length;
                          const checklistPct = totalChecks > 0 ? Math.round((doneChecks / totalChecks) * 100) : 0;
                          const isOverdue = computeIsOverdue(task.status, task.dueDate);
                          const isMenuOpen = openCardMenuId === String(task.id);

                          return (
                            <div
                              key={task.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, task.id)}
                              onDragEnd={() => {
                                setDraggedTaskId(null);
                                setDragOverColumn(null);
                              }}
                              onClick={() => setActiveDrawerTaskId(task.id)}
                              className={`group p-3.5 rounded-xl bg-[var(--bg-elevated)]/65 hover:bg-[var(--bg-elevated)] border transition-all cursor-pointer relative ${
                                draggedTaskId === String(task.id)
                                  ? 'opacity-50 scale-[0.98] border-[var(--color-primary)]'
                                  : isOverdue
                                    ? 'border-rose-500/35 hover:border-rose-500/60'
                                    : 'border-[var(--border-color)] hover:border-[var(--color-primary)]/45'
                              }`}
                            >
                              {/* Top badges + 3-dot quick menu */}
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${priorityBadgeStyle(task.priority)}`}
                                  >
                                    {task.priority}
                                  </span>
                                  {isOverdue && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-[var(--color-danger)] border border-rose-500/30">
                                      <AlertTriangle className="w-2.5 h-2.5" />
                                      Overdue
                                    </span>
                                  )}
                                </div>

                                <div
                                  className="relative"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setOpenCardMenuId(isMenuOpen ? null : String(task.id))}
                                    className="p-1 rounded-lg opacity-80 group-hover:opacity-100 hover:bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                    title="Quick actions"
                                  >
                                    <MoreVertical className="w-3.5 h-3.5" />
                                  </button>

                                  {isMenuOpen && (
                                    <div className="absolute right-0 top-7 z-30 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl py-1 text-xs">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenCardMenuId(null);
                                          setActiveDrawerTaskId(task.id);
                                        }}
                                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                      >
                                        <Eye className="w-3.5 h-3.5" /> View Details
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenCardMenuId(null);
                                          openEditModal(task);
                                        }}
                                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" /> Edit Task
                                      </button>
                                      {task.status !== 'Completed' && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOpenCardMenuId(null);
                                            quickUpdateTask(task, { status: 'Completed' }, 'Task Completed');
                                          }}
                                          className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[var(--bg-elevated)] text-[var(--color-success)] font-semibold"
                                        >
                                          <Check className="w-3.5 h-3.5" /> Mark Completed
                                        </button>
                                      )}
                                      <div className="my-1 border-t border-[var(--border-color)]" />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenCardMenuId(null);
                                          setDeleteTarget(task);
                                        }}
                                        className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-500/10 text-[var(--color-danger)]"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" /> Delete Task
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Title & short description */}
                              <h4 className="text-sm font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                                {task.title}
                              </h4>
                              {task.description && (
                                <p className="text-[11px] text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                                  {task.description}
                                </p>
                              )}

                              {/* Project / Client / Lead association chips */}
                              {(task.relatedProject || task.relatedClient || task.relatedLead) && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                  {task.relatedProject && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)] max-w-full truncate">
                                      <Briefcase className="w-2.5 h-2.5 text-[var(--color-primary)] shrink-0" />
                                      <span className="truncate">{task.relatedProject}</span>
                                    </span>
                                  )}
                                  {task.relatedClient && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)] max-w-full truncate">
                                      <Building2 className="w-2.5 h-2.5 text-[var(--color-secondary)] shrink-0" />
                                      <span className="truncate">{task.relatedClient}</span>
                                    </span>
                                  )}
                                  {!task.relatedClient && task.relatedLead && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-medium text-[var(--text-secondary)] max-w-full truncate">
                                      <Target className="w-2.5 h-2.5 text-[var(--color-highlight)] shrink-0" />
                                      <span className="truncate">{task.relatedLead}</span>
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Checklist Progress */}
                              {totalChecks > 0 && (
                                <div className="mt-2.5 space-y-1">
                                  <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                                    <span>Subtasks</span>
                                    <span className="font-semibold text-[var(--text-primary)]">
                                      {doneChecks}/{totalChecks}
                                    </span>
                                  </div>
                                  <div className="h-1.5 rounded-full bg-[var(--bg-card)] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[var(--color-primary)] transition-all"
                                      style={{ width: `${checklistPct}%` }}
                                    />
                                  </div>
                                </div>
                              )}

                              {/* Card Footer: Assignee + Due Date + Comments/Attachments */}
                              <div className="mt-3 pt-2.5 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="w-6 h-6 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold text-[10px] flex items-center justify-center shrink-0">
                                    {getInitials(task.assignedTo)}
                                  </span>
                                  <span className="truncate font-medium text-[var(--text-primary)]">
                                    {task.assignedTo || 'Unassigned'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {(task.attachments?.length || 0) > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <Paperclip className="w-3 h-3" />
                                      {task.attachments?.length}
                                    </span>
                                  )}
                                  {(task.comments?.length || 0) > 0 && (
                                    <span className="inline-flex items-center gap-0.5">
                                      <MessageSquare className="w-3 h-3" />
                                      {task.comments?.length}
                                    </span>
                                  )}
                                  <span
                                    className={`inline-flex items-center gap-1 font-medium ${
                                      isOverdue ? 'text-[var(--color-danger)] font-bold' : ''
                                    }`}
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
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : viewMode === 'list' ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-elevated)]/70 border-b border-[var(--border-color)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3 px-4 font-bold">Task &amp; Context</th>
                  <th className="py-3 px-3 font-bold">Assignee</th>
                  <th className="py-3 px-3 font-bold">Priority</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 px-3 font-bold">Checklist</th>
                  <th className="py-3 px-3 font-bold">Due Date</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {paginatedTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-[var(--text-secondary)]">
                      No tasks match your current filters.
                    </td>
                  </tr>
                ) : (
                  paginatedTasks.map((task) => {
                    const totalChecks = task.checklist?.length || 0;
                    const doneChecks = (task.checklist || []).filter((c) => c.done).length;
                    const isOverdue = computeIsOverdue(task.status, task.dueDate);

                    return (
                      <tr
                        key={task.id}
                        onClick={() => setActiveDrawerTaskId(task.id)}
                        className="hover:bg-[var(--bg-elevated)]/40 transition cursor-pointer"
                      >
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-bold text-sm text-[var(--text-primary)] truncate">{task.title}</div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                            {[task.relatedProject, task.relatedClient, task.relatedLead].filter(Boolean).join(' • ') ||
                              'Internal Deliverable'}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold text-[10px] flex items-center justify-center shrink-0">
                              {getInitials(task.assignedTo)}
                            </span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {task.assignedTo || 'Unassigned'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${priorityBadgeStyle(task.priority)}`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td
                          className="py-3 px-3 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={task.status}
                            onChange={(e) =>
                              quickUpdateTask(
                                task,
                                { status: e.target.value as TaskStatus },
                                `Moved to ${e.target.value}`
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${statusBadgeStyle(task.status)}`}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                          {totalChecks > 0 ? `${doneChecks}/${totalChecks} done` : '—'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div
                            className={`font-semibold ${
                              isOverdue ? 'text-[var(--color-danger)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {formatDateShort(task.dueDate)}
                          </div>
                          {isOverdue && (
                            <span className="text-[10px] font-bold text-[var(--color-danger)]">Overdue</span>
                          )}
                        </td>
                        <td
                          className="py-3 px-4 whitespace-nowrap text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            {task.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => quickUpdateTask(task, { status: 'Completed' }, 'Task Completed')}
                                className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-[var(--color-success)]"
                                title="Mark completed"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              title="Edit task"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task)}
                              className="p-1.5 rounded-lg hover:bg-rose-500/15 text-[var(--text-secondary)] hover:text-[var(--color-danger)]"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

          {filteredTasks.length > PAGE_SIZE && (
            <div className="px-4 py-3 border-t border-[var(--border-color)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Showing {(listPage - 1) * PAGE_SIZE + 1}–{Math.min(listPage * PAGE_SIZE, filteredTasks.length)} of{' '}
                {filteredTasks.length} tasks
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={listPage <= 1}
                  onClick={() => setListPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 font-semibold text-[var(--text-primary)]">
                  Page {listPage} / {totalListPages}
                </span>
                <button
                  type="button"
                  disabled={listPage >= totalListPages}
                  onClick={() => setListPage((p) => Math.min(totalListPages, p + 1))}
                  className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : viewMode === 'calendar' ? (
        <TaskCalendarPanel
          tasks={filteredTasks}
          calendarMode={calendarMode}
          onChangeMode={setCalendarMode}
          onSelectTask={(t) => setActiveDrawerTaskId(t.id)}
          onAddOnDate={(dateIso) => openCreateModal('To Do', dateIso)}
        />
      ) : viewMode === 'activity' ? (
        <TaskActivityView tasks={tasks} onSelectTask={(t) => setActiveDrawerTaskId(t.id)} />
      ) : (
        <TaskAnalyticsAndWorkloadView tasks={tasks} />
      )}

      {/* CREATE / EDIT TASK MODAL */}
      <TaskFormModal
        open={isModalOpen}
        editingTask={editingTask}
        presetStatus={presetStatus}
        presetDueDate={presetDueDate}
        currentUserName={currentUserName}
        employeeOptions={employeeOptions}
        clients={clients}
        leads={leads}
        projects={projects}
        saving={saving}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTask}
      />

      {/* TASK DETAILS SLIDE-OVER DRAWER */}
      <TaskDetailsDrawer
        task={activeDrawerTask}
        employeeOptions={employeeOptions}
        uploadingFiles={uploadingFiles}
        onClose={() => setActiveDrawerTaskId(null)}
        onEdit={(t) => openEditModal(t)}
        onQuickUpdate={quickUpdateTask}
        onToggleChecklist={handleToggleChecklistItem}
        onAddChecklist={handleAddChecklistToTask}
        onDeleteChecklist={handleDeleteChecklistFromTask}
        onAddComment={handleAddComment}
        onUploadFiles={handleDrawerFileUpload}
        onDeleteTask={(t) => setDeleteTarget(t)}
      />

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setDeleteTarget(null))}
            className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/15 text-[var(--color-danger)] shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Task?</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                    Are you sure you want to permanently delete{' '}
                    <span className="font-semibold text-[var(--text-primary)]">
                      &ldquo;{deleteTarget.title}&rdquo;
                    </span>
                    ? This removes its subtasks and comments as well.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteTask}
                  className="px-4 py-2 rounded-xl bg-[var(--color-danger)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Delete Task
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};

export default Tasks;
