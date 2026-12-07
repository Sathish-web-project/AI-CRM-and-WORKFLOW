export type TaskTopTab = 'all' | 'my' | 'in_progress' | 'review' | 'completed';
export type TaskViewMode = 'kanban' | 'list' | 'calendar' | 'activity' | 'analytics';
export type CalendarMode = 'month' | 'week' | 'day' | 'agenda';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Completed';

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

export interface SelectOption {
  id: string;
  label: string;
  sublabel?: string;
}

export const PRIORITY_OPTIONS: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
export const STATUS_OPTIONS: TaskStatus[] = ['To Do', 'In Progress', 'Review', 'Completed'];
export const REMINDER_OPTIONS = [
  'None',
  '15 min before',
  '30 min before',
  '1 hour before',
  '1 day before',
  'On due date',
];

export const COLUMN_META: Record<
  TaskStatus,
  { accent: string; dotColor: string; emptyTitle: string; emptySubtitle: string }
> = {
  'To Do': {
    accent: '#68746C',
    dotColor: '#68746C',
    emptyTitle: 'No tasks waiting here.',
    emptySubtitle: 'Queue new deliverables or drag tasks back here',
  },
  'In Progress': {
    accent: '#269B76',
    dotColor: '#269B76',
    emptyTitle: 'No tasks currently in progress.',
    emptySubtitle: 'Move active tasks here as work begins',
  },
  Review: {
    accent: '#D6A85F',
    dotColor: '#D6A85F',
    emptyTitle: 'No tasks awaiting review.',
    emptySubtitle: 'Place tasks ready for QA or approval here',
  },
  Completed: {
    accent: '#25865D',
    dotColor: '#25865D',
    emptyTitle: 'Completed tasks will appear here.',
    emptySubtitle: 'Finish tasks to track team velocity',
  },
};

import { SERVER_ORIGIN } from '../../utils/api';

export const META_STORAGE_KEY = 'nexora_tasks_extended_meta';
export const UPLOAD_BASE_URL = SERVER_ORIGIN;

export const toDateInput = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const computeIsOverdue = (status?: string, dueDate?: string): boolean => {
  if (!dueDate || status === 'Completed') return false;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return due.getTime() < todayStart.getTime();
};

export const parseArrayField = <T,>(val: unknown): T[] => {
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

export const loadExtendedMeta = (): Record<string, Partial<TaskItem>> => {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveExtendedMeta = (id: string | number, meta: Partial<TaskItem>) => {
  try {
    const all = loadExtendedMeta();
    all[String(id)] = { ...(all[String(id)] || {}), ...meta };
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
};

export const removeExtendedMeta = (id: string | number) => {
  try {
    const all = loadExtendedMeta();
    delete all[String(id)];
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
};

export const priorityBadgeStyle = (priority: string) => {
  switch (priority) {
    case 'Urgent':
      return 'bg-rose-500/15 text-[var(--color-danger)] border-rose-500/30';
    case 'High':
      return 'bg-amber-500/15 text-[var(--color-warning)] border-amber-500/30';
    case 'Medium':
      return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/30';
    default:
      return 'bg-emerald-500/10 text-[var(--color-secondary)] border-emerald-500/25';
  }
};

export const statusBadgeStyle = (status: string) => {
  switch (status) {
    case 'Completed':
      return 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30';
    case 'In Progress':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
    case 'Review':
      return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/30';
    default:
      return 'bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/25';
  }
};

export const formatDateShort = (dateStr?: string) => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const resolveFileUrl = (url?: string) => {
  if (!url) return '#';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
  return `${UPLOAD_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const getInitials = (name?: string) => {
  const parts = String(name || 'U').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
};
