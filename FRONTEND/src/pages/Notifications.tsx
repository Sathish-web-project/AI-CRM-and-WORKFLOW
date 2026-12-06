import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    Bell,
    Search,
    Check,
    CheckCheck,
    Trash2,
    Settings,
    Sparkles,
    X,
    ExternalLink,
    Archive,
    ArchiveRestore,
    MoreVertical,
    AlertTriangle,
    AlertCircle,
    Info,
    CheckCircle2,
    FolderKanban,
    CheckSquare,
    Calendar,
    IndianRupee,
    Users,
    Briefcase,
    ShieldAlert,
    Clock,
    RotateCcw,
    RefreshCw,
    Eye,
    Volume2,
    Moon,
    Mail,
    BellRing,
    Filter,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR, hasModulePermission, RolePermissionMatrix } from '../utils/rbac';
import type { Page } from '../App';

type NotifTab =
    | 'all'
    | 'unread'
    | 'read'
    | 'system'
    | 'tasks'
    | 'projects'
    | 'meetings'
    | 'finance'
    | 'employees'
    | 'archived';

type NotifPriority = 'Critical' | 'High' | 'Medium' | 'Low';
type NormalizedCategory = 'System' | 'Clients' | 'Tasks' | 'Projects' | 'Meetings' | 'Finance' | 'Employees';
type DateRangePreset = 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'custom';

interface NotificationRecord {
    id: string;
    title: string;
    message?: string;
    desc?: string;
    category?: string;
    type?: string;
    priority?: NotifPriority;
    read: boolean;
    archived?: boolean;
    targetPage?: Page;
    relatedModule?: string;
    clientName?: string;
    client?: string;
    projectName?: string;
    project?: string;
    invoiceNumber?: string;
    employeeName?: string;
    employee?: string;
    createdAt?: string;
}

interface NotificationPreferences {
    systemAlerts: boolean;
    taskUpdates: boolean;
    projectUpdates: boolean;
    meetingReminders: boolean;
    financeNotifications: boolean;
    employeeNotifications: boolean;
    emailNotifications: boolean;
    inAppNotifications: boolean;
    pushNotifications: boolean;
    taskDeadlineReminders: boolean;
    paymentReminders: boolean;
    projectDeadlineAlerts: boolean;
    dailySummary: boolean;
    weeklySummary: boolean;
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
    soundEnabled: boolean;
}

interface AIDigestReport {
    generatedAt: string;
    criticalAttention: Array<{ label: string; detail: string; targetPage: Page }>;
    upcomingDeadlines: Array<{ label: string; detail: string; targetPage: Page }>;
    financialAlerts: Array<{ label: string; detail: string; targetPage: Page }>;
    projectTaskUpdates: Array<{ label: string; detail: string; targetPage: Page }>;
    recommendedActions: Array<{ label: string; targetPage: Page }>;
}

interface NotificationsProps {
    onNavigate?: (page: Page) => void;
    rbacPermissions?: RolePermissionMatrix | null;
    userRole?: string;
}

const DEFAULT_PREFS: NotificationPreferences = {
    systemAlerts: true,
    taskUpdates: true,
    projectUpdates: true,
    meetingReminders: true,
    financeNotifications: true,
    employeeNotifications: true,
    emailNotifications: true,
    inAppNotifications: true,
    pushNotifications: false,
    taskDeadlineReminders: true,
    paymentReminders: true,
    projectDeadlineAlerts: true,
    dailySummary: true,
    weeklySummary: true,
    quietHoursEnabled: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    soundEnabled: true
};

const PAGE_SIZE = 20;

const normalizeCategory = (n: NotificationRecord): NormalizedCategory => {
    const c = `${n.category || ''} ${n.type || ''} ${n.relatedModule || ''} ${n.title || ''}`.toLowerCase();
    if (c.includes('task')) return 'Tasks';
    if (c.includes('project')) return 'Projects';
    if (c.includes('meeting')) return 'Meetings';
    if (c.includes('expense') || c.includes('invoice') || c.includes('payment') || c.includes('finance') || c.includes('reimbursement')) {
        return 'Finance';
    }
    if (c.includes('employee') || c.includes('team') || c.includes('leave')) return 'Employees';
    if (c.includes('client') || c.includes('lead') || c.includes('contact')) return 'Clients';
    return 'System';
};

const normalizePriority = (p?: string): NotifPriority => {
    const low = String(p || 'Medium').toLowerCase();
    if (low === 'critical') return 'Critical';
    if (low === 'high') return 'High';
    if (low === 'low') return 'Low';
    return 'Medium';
};

const resolveModuleLabel = (n: NotificationRecord): string => {
    if (n.relatedModule) return n.relatedModule;
    if (n.targetPage === 'clients') return 'Clients';
    if (n.targetPage === 'leads') return 'Leads';
    if (n.targetPage === 'tasks') return 'Tasks';
    if (n.targetPage === 'projects' || n.targetPage === 'projects-all' || n.targetPage === 'projects-active') return 'Projects';
    if (n.targetPage === 'meetings') return 'Meetings';
    if (n.targetPage === 'invoice') return 'Invoice';
    if (n.targetPage === 'payment') return 'Payment';
    if (n.targetPage === 'expenses') return 'Expenses';
    if (n.targetPage === 'team-management') return 'Team Management';
    const cat = normalizeCategory(n);
    if (cat === 'Finance') return 'Invoice';
    if (cat === 'Employees') return 'Team Management';
    return cat;
};

const resolveTargetPage = (n: NotificationRecord): Page => {
    if (n.targetPage) return n.targetPage;
    const mod = resolveModuleLabel(n).toLowerCase();
    if (mod.includes('task')) return 'tasks';
    if (mod.includes('project')) return 'projects-all';
    if (mod.includes('meeting')) return 'meetings';
    if (mod.includes('payment')) return 'payment';
    if (mod.includes('expense')) return 'expenses';
    if (mod.includes('invoice') || mod.includes('finance')) return 'invoice';
    if (mod.includes('employee') || mod.includes('team')) return 'team-management';
    if (mod.includes('client')) return 'clients';
    if (mod.includes('lead')) return 'leads';
    return 'dashboard';
};

const getActionButtonLabel = (n: NotificationRecord): string => {
    const page = resolveTargetPage(n);
    if (page === 'tasks') return 'View Task';
    if (page === 'projects' || page === 'projects-all' || page === 'projects-active') return 'Open Project';
    if (page === 'meetings') return 'View Meeting';
    if (page === 'invoice') return 'Inspect Invoice';
    if (page === 'payment') return 'View Receipt';
    if (page === 'expenses') return 'Review Claim';
    if (page === 'team-management') return 'Open Employee';
    if (page === 'clients') return 'Open Client';
    if (page === 'leads') return 'Open Lead';
    return 'Open Record';
};

const getDateBucket = (dateStr?: string): 'Today' | 'Yesterday' | 'This Week' | 'Earlier' => {
    if (!dateStr) return 'Today';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return 'Earlier';
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((startToday - startDate) / 86400000);
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays <= 7) return 'This Week';
    return 'Earlier';
};

const formatDateTime = (dateStr?: string): string => {
    if (!dateStr) return 'Just now';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

const CategoryIcon = ({ category }: { category: NormalizedCategory }) => {
    switch (category) {
        case 'Tasks':
            return <CheckSquare className="w-4 h-4 text-amber-400" />;
        case 'Projects':
            return <FolderKanban className="w-4 h-4 text-sky-400" />;
        case 'Meetings':
            return <Calendar className="w-4 h-4 text-cyan-400" />;
        case 'Finance':
            return <IndianRupee className="w-4 h-4 text-emerald-400" />;
        case 'Employees':
            return <Users className="w-4 h-4 text-[var(--color-primary)]" />;
        case 'Clients':
            return <Briefcase className="w-4 h-4 text-teal-400" />;
        default:
            return <ShieldAlert className="w-4 h-4 text-[var(--color-primary)]" />;
    }
};

const PriorityBadge = ({ priority }: { priority: NotifPriority }) => {
    if (priority === 'Critical') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/35">
                <AlertTriangle className="w-3 h-3" /> Critical
            </span>
        );
    }
    if (priority === 'High') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/35">
                <AlertCircle className="w-3 h-3" /> High
            </span>
        );
    }
    if (priority === 'Low') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-tertiary)] border border-[var(--border-color)]">
                <Info className="w-3 h-3" /> Low
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30">
            <Info className="w-3 h-3" /> Medium
        </span>
    );
};

export default function Notifications({ onNavigate, rbacPermissions, userRole }: NotificationsProps) {
    const { profile } = useUser();
    const effectiveRole = userRole || profile.role || 'Staff';

    const [items, setItems] = useState<NotificationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorState, setErrorState] = useState<string | null>(null);

    const [activeTab, setActiveTab] = useState<NotifTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('All');
    const [priorityFilter, setPriorityFilter] = useState<string>('All');
    const [statusFilter, setStatusFilter] = useState<'all' | 'unread' | 'read'>('all');
    const [dateRangeFilter, setDateRangeFilter] = useState<DateRangePreset>('all');
    const [customFromDate, setCustomFromDate] = useState('');
    const [customToDate, setCustomToDate] = useState('');
    const [moduleFilter, setModuleFilter] = useState<string>('All');
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    // Selection & Modals
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [detailNotif, setDetailNotif] = useState<NotificationRecord | null>(null);
    const [confirmDeleteNotif, setConfirmDeleteNotif] = useState<NotificationRecord | null>(null);
    const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
    const [busyAction, setBusyAction] = useState(false);

    // AI Digest & Preferences
    const [scanningAI, setScanningAI] = useState(false);
    const [aiDigest, setAiDigest] = useState<AIDigestReport | null>(null);
    const [showPrefs, setShowPrefs] = useState(false);
    const [savingPrefs, setSavingPrefs] = useState(false);
    const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_PREFS);

    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const initialLoadedRef = useRef(false);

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
        if (!initialLoadedRef.current && !silent) {
            setLoading(true);
        } else if (silent) {
            setRefreshing(true);
        }
        try {
            const [nRes, pRes] = await Promise.allSettled([
                api.get('/modules/notifications'),
                api.get('/modules/notification-preferences')
            ]);
            if (nRes.status === 'fulfilled') {
                const raw: NotificationRecord[] = nRes.value.data?.data || [];
                const seen = new Set<string>();
                const deduped = raw.filter((n) => {
                    const key = `${n.id || ''}-${n.title}-${n.message || n.desc || ''}`;
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                });
                setItems(deduped);
                setErrorState(null);
            } else {
                if (!initialLoadedRef.current) {
                    setErrorState('We could not retrieve your notifications right now. Please try again.');
                }
            }
            if (pRes.status === 'fulfilled' && pRes.value.data?.data) {
                setPrefs({ ...DEFAULT_PREFS, ...pRes.value.data.data });
            }
        } catch {
            if (!initialLoadedRef.current) {
                setErrorState('We could not retrieve your notifications right now. Please try again.');
            }
        } finally {
            initialLoadedRef.current = true;
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadAll(false);
        const onBackgroundRefresh = () => loadAll(true);
        window.addEventListener('focus', onBackgroundRefresh);
        window.addEventListener('notifications:updated', onBackgroundRefresh);
        const timer = window.setInterval(onBackgroundRefresh, 20000);
        return () => {
            window.removeEventListener('focus', onBackgroundRefresh);
            window.removeEventListener('notifications:updated', onBackgroundRefresh);
            window.clearInterval(timer);
        };
    }, [loadAll]);

    useEffect(() => {
        setCurrentPage(1);
        setSelectedIds([]);
    }, [activeTab, searchQuery, categoryFilter, priorityFilter, statusFilter, dateRangeFilter, customFromDate, customToDate, moduleFilter]);

    const activeItems = useMemo(() => items.filter((i) => !i.archived), [items]);
    const archivedItems = useMemo(() => items.filter((i) => Boolean(i.archived)), [items]);

    const metrics = useMemo(() => {
        const unread = activeItems.filter((i) => !i.read).length;
        const read = activeItems.filter((i) => i.read).length;
        const highPriority = activeItems.filter((i) => {
            const pr = normalizePriority(i.priority);
            return pr === 'Critical' || pr === 'High';
        }).length;
        const today = activeItems.filter((i) => getDateBucket(i.createdAt) === 'Today').length;
        return {
            total: activeItems.length,
            unread,
            read,
            highPriority,
            today
        };
    }, [activeItems]);

    const availableModules = useMemo(() => {
        const set = new Set<string>();
        items.forEach((n) => set.add(resolveModuleLabel(n)));
        return Array.from(set).sort();
    }, [items]);

    const filtered = useMemo(() => {
        const source = activeTab === 'archived' ? archivedItems : activeItems;
        return source.filter((n) => {
            const cat = normalizeCategory(n);
            const prio = normalizePriority(n.priority);
            const mod = resolveModuleLabel(n);

            if (activeTab === 'unread' && n.read) return false;
            if (activeTab === 'read' && !n.read) return false;
            if (activeTab === 'system' && cat !== 'System') return false;
            if (activeTab === 'tasks' && cat !== 'Tasks') return false;
            if (activeTab === 'projects' && cat !== 'Projects') return false;
            if (activeTab === 'meetings' && cat !== 'Meetings') return false;
            if (activeTab === 'finance' && cat !== 'Finance') return false;
            if (activeTab === 'employees' && cat !== 'Employees') return false;

            if (categoryFilter !== 'All' && cat !== categoryFilter) return false;
            if (priorityFilter !== 'All' && prio !== priorityFilter) return false;
            if (statusFilter === 'unread' && n.read) return false;
            if (statusFilter === 'read' && !n.read) return false;
            if (moduleFilter !== 'All' && mod !== moduleFilter) return false;

            if (dateRangeFilter !== 'all') {
                const d = n.createdAt ? new Date(n.createdAt) : null;
                if (dateRangeFilter === 'today' && getDateBucket(n.createdAt) !== 'Today') return false;
                if (dateRangeFilter === 'yesterday' && getDateBucket(n.createdAt) !== 'Yesterday') return false;
                if (dateRangeFilter === 'week') {
                    const bucket = getDateBucket(n.createdAt);
                    if (bucket === 'Earlier') return false;
                }
                if (dateRangeFilter === 'month') {
                    if (!d || Number.isNaN(d.getTime())) return false;
                    const now = new Date();
                    if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
                }
                if (dateRangeFilter === 'custom') {
                    if (!d || Number.isNaN(d.getTime())) return false;
                    const isoDay = d.toISOString().slice(0, 10);
                    if (customFromDate && isoDay < customFromDate) return false;
                    if (customToDate && isoDay > customToDate) return false;
                }
            }

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [
                    n.title,
                    n.message,
                    n.desc,
                    n.clientName,
                    n.client,
                    n.projectName,
                    n.project,
                    n.invoiceNumber,
                    n.employeeName,
                    n.employee,
                    cat,
                    mod,
                    prio
                ]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [
        activeItems,
        archivedItems,
        activeTab,
        categoryFilter,
        priorityFilter,
        statusFilter,
        moduleFilter,
        dateRangeFilter,
        customFromDate,
        customToDate,
        searchQuery
    ]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginated = useMemo(() => {
        const start = (safePage - 1) * PAGE_SIZE;
        return filtered.slice(start, start + PAGE_SIZE);
    }, [filtered, safePage]);

    const groupedNotifications = useMemo(() => {
        const order: Array<'Today' | 'Yesterday' | 'This Week' | 'Earlier'> = ['Today', 'Yesterday', 'This Week', 'Earlier'];
        const map: Record<'Today' | 'Yesterday' | 'This Week' | 'Earlier', NotificationRecord[]> = {
            Today: [],
            Yesterday: [],
            'This Week': [],
            Earlier: []
        };
        paginated.forEach((n) => {
            map[getDateBucket(n.createdAt)].push(n);
        });
        return order.map((group) => ({ group, list: map[group] })).filter((g) => g.list.length > 0);
    }, [paginated]);

    const hasActiveFilters =
        Boolean(searchQuery.trim()) ||
        categoryFilter !== 'All' ||
        priorityFilter !== 'All' ||
        statusFilter !== 'all' ||
        dateRangeFilter !== 'all' ||
        moduleFilter !== 'All';

    const resetFilters = () => {
        setSearchQuery('');
        setCategoryFilter('All');
        setPriorityFilter('All');
        setStatusFilter('all');
        setDateRangeFilter('all');
        setCustomFromDate('');
        setCustomToDate('');
        setModuleFilter('All');
        setCurrentPage(1);
    };

    const toggleRead = async (n: NotificationRecord, read: boolean) => {
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read } : x)));
        if (detailNotif?.id === n.id) setDetailNotif({ ...detailNotif, read });
        try {
            await api.put(`/modules/notifications/${n.id}/status`, { read });
            window.dispatchEvent(new Event('notifications:updated'));
            showToast(read ? 'Marked notification as read.' : 'Marked notification as unread.');
        } catch {
            showToast('Could not update notification status.', 'error');
            loadAll(true);
        }
    };

    const toggleArchive = async (n: NotificationRecord, archived: boolean) => {
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, archived } : x)));
        if (detailNotif?.id === n.id) setDetailNotif(null);
        try {
            await api.put(`/modules/notifications/${n.id}/status`, { archived });
            window.dispatchEvent(new Event('notifications:updated'));
            showToast(archived ? 'Notification archived.' : 'Notification restored from archive.');
        } catch {
            showToast('Could not update archive status.', 'error');
            loadAll(true);
        }
    };

    const markAllRead = async () => {
        const unread = activeItems.filter((i) => !i.read);
        if (unread.length === 0) return;
        setBusyAction(true);
        setItems((prev) => prev.map((x) => (x.archived ? x : { ...x, read: true })));
        try {
            await api.put('/modules/notifications/bulk-status', {
                ids: unread.map((u) => u.id),
                read: true
            });
            window.dispatchEvent(new Event('notifications:updated'));
            showToast(`Marked ${unread.length} notification(s) as read.`);
        } catch {
            showToast('Could not mark all notifications as read.', 'error');
            loadAll(true);
        } finally {
            setBusyAction(false);
        }
    };

    const handleConfirmDeleteSingle = async () => {
        if (!confirmDeleteNotif) return;
        const target = confirmDeleteNotif;
        setBusyAction(true);
        try {
            await api.delete(`/modules/notifications/${target.id}`);
            setItems((prev) => prev.filter((x) => x.id !== target.id));
            setSelectedIds((prev) => prev.filter((id) => id !== target.id));
            if (detailNotif?.id === target.id) setDetailNotif(null);
            setConfirmDeleteNotif(null);
            window.dispatchEvent(new Event('notifications:updated'));
            showToast('Notification deleted.');
        } catch {
            showToast('Failed to delete notification.', 'error');
        } finally {
            setBusyAction(false);
        }
    };

    const handleBulkStatus = async (patch: { read?: boolean; archived?: boolean }) => {
        if (selectedIds.length === 0) return;
        setBusyAction(true);
        try {
            await api.put('/modules/notifications/bulk-status', { ids: selectedIds, ...patch });
            setItems((prev) =>
                prev.map((x) => (selectedIds.includes(x.id) ? { ...x, ...patch } : x))
            );
            setSelectedIds([]);
            window.dispatchEvent(new Event('notifications:updated'));
            showToast(
                patch.archived !== undefined
                    ? `${patch.archived ? 'Archived' : 'Restored'} ${selectedIds.length} notification(s).`
                    : `Updated ${selectedIds.length} notification(s).`
            );
        } catch {
            showToast('Bulk update failed.', 'error');
            loadAll(true);
        } finally {
            setBusyAction(false);
        }
    };

    const handleConfirmBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        setBusyAction(true);
        const idsToDelete = [...selectedIds];
        try {
            await api.post('/modules/notifications/bulk-delete', { ids: idsToDelete });
            setItems((prev) => prev.filter((x) => !idsToDelete.includes(x.id)));
            setSelectedIds([]);
            setConfirmBulkDelete(false);
            window.dispatchEvent(new Event('notifications:updated'));
            showToast(`Deleted ${idsToDelete.length} notification(s).`);
        } catch {
            showToast('Failed to delete selected notifications.', 'error');
        } finally {
            setBusyAction(false);
        }
    };

    const handleCardClick = (n: NotificationRecord) => {
        if (!n.read) {
            toggleRead(n, true);
        }
        if (onNavigate) {
            onNavigate(resolveTargetPage(n));
        } else {
            setDetailNotif(n);
        }
    };

    const runAIScan = async () => {
        setScanningAI(true);
        try {
            const canViewInvoices = hasModulePermission(rbacPermissions, effectiveRole, 'Invoice', 'view');
            const canViewPayments = hasModulePermission(rbacPermissions, effectiveRole, 'Payment', 'view');
            const canViewClients = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'view');

            const [tRes, pRes, mRes, iRes, payRes, cRes] = await Promise.allSettled([
                api.get('/work/tasks'),
                api.get('/work/projects'),
                api.get('/work/meetings'),
                canViewInvoices ? api.get('/finance/invoices') : Promise.resolve({ data: { data: [] } }),
                canViewPayments ? api.get('/finance/payments') : Promise.resolve({ data: { data: [] } }),
                canViewClients ? api.get('/modules/clients') : Promise.resolve({ data: { data: [] } })
            ]);

            const tasks: any[] = tRes.status === 'fulfilled' ? tRes.value.data?.data || [] : [];
            const projs: any[] = pRes.status === 'fulfilled' ? pRes.value.data?.data || [] : [];
            const meetings: any[] = mRes.status === 'fulfilled' ? mRes.value.data?.data || [] : [];
            const invoices: any[] = iRes.status === 'fulfilled' ? iRes.value.data?.data || [] : [];
            const payments: any[] = payRes.status === 'fulfilled' ? payRes.value.data?.data || [] : [];
            const clients: any[] = cRes.status === 'fulfilled' ? cRes.value.data?.data || [] : [];

            const overdueTasks = tasks.filter((t) => t.isOverdue && t.status !== 'Completed');
            const delayedProjects = projs.filter((p) => p.isDelayed && p.status !== 'Completed');
            const activeProjects = projs.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled');
            const overdueInvoices = invoices.filter((i) => i.isOverdue);
            const unpaidInvoices = invoices.filter((i) => Number(i.balanceAmount || 0) > 0);
            const pendingPayments = payments.filter((p) => p.status === 'Pending' || p.status === 'Failed');

            const todayStr = new Date().toISOString().slice(0, 10);
            const soonLimitStr = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
            const upcomingTasks = tasks.filter((t) => {
                const due = String(t.dueDate || '').slice(0, 10);
                return t.status !== 'Completed' && !t.isOverdue && due >= todayStr && due <= soonLimitStr;
            });
            const todayMeetings = meetings.filter(
                (m) => String(m.meetingDate || '').slice(0, 10) === todayStr && m.status !== 'Cancelled'
            );

            // Deduplicated critical deadline notification creation
            const existingUnreadRisk = activeItems.some(
                (n) => !n.read && n.title === 'AI Deadline Risk Alert'
            );
            if ((overdueTasks.length > 0 || delayedProjects.length > 0) && !existingUnreadRisk) {
                await api.post('/modules/notifications', {
                    title: 'AI Deadline Risk Alert',
                    message: `${delayedProjects.length} delayed project(s) and ${overdueTasks.length} overdue task(s) require owner follow-up.`,
                    category: 'Projects',
                    priority: 'Critical',
                    targetPage: overdueTasks.length > 0 ? 'tasks' : 'projects-active',
                    relatedModule: overdueTasks.length > 0 ? 'Tasks' : 'Projects'
                });
                await loadAll(true);
                window.dispatchEvent(new Event('notifications:updated'));
            }

            const criticalAttention: AIDigestReport['criticalAttention'] = [];
            if (overdueTasks.length > 0) {
                criticalAttention.push({
                    label: `${overdueTasks.length} Overdue Task(s)`,
                    detail: overdueTasks.slice(0, 2).map((t) => t.title).join(', '),
                    targetPage: 'tasks'
                });
            }
            if (delayedProjects.length > 0) {
                criticalAttention.push({
                    label: `${delayedProjects.length} Delayed Project(s)`,
                    detail: delayedProjects.slice(0, 2).map((p) => p.name).join(', '),
                    targetPage: 'projects-active'
                });
            }
            activeItems
                .filter((n) => !n.read && normalizePriority(n.priority) === 'Critical')
                .slice(0, 3)
                .forEach((n) => {
                    criticalAttention.push({
                        label: n.title,
                        detail: n.message || n.desc || 'Critical alert requires review',
                        targetPage: resolveTargetPage(n)
                    });
                });

            const upcomingDeadlines: AIDigestReport['upcomingDeadlines'] = [];
            upcomingTasks.slice(0, 3).forEach((t) => {
                upcomingDeadlines.push({
                    label: t.title,
                    detail: `Due ${String(t.dueDate || '').slice(0, 10)} • Assignee: ${t.assignedTo || 'Unassigned'}`,
                    targetPage: 'tasks'
                });
            });
            todayMeetings.slice(0, 2).forEach((m) => {
                upcomingDeadlines.push({
                    label: `Today's Meeting: ${m.title}`,
                    detail: `${m.startTime || 'Scheduled'} • ${m.meetingType || 'Client Meeting'}`,
                    targetPage: 'meetings'
                });
            });

            const financialAlerts: AIDigestReport['financialAlerts'] = [];
            if (canViewInvoices && unpaidInvoices.length > 0) {
                const pendingBal = unpaidInvoices.reduce((s, i) => s + Number(i.balanceAmount || 0), 0);
                financialAlerts.push({
                    label: `${unpaidInvoices.length} Pending Invoice(s) (${overdueInvoices.length} Overdue)`,
                    detail: `Total receivable balance: ${formatINR(pendingBal)}`,
                    targetPage: 'invoice'
                });
            }
            if (canViewPayments && pendingPayments.length > 0) {
                financialAlerts.push({
                    label: `${pendingPayments.length} Pending / Failed Payment(s)`,
                    detail: 'Verify gateway settlements or retry collection',
                    targetPage: 'payment'
                });
            }

            const projectTaskUpdates: AIDigestReport['projectTaskUpdates'] = [
                {
                    label: `${activeProjects.length} Active Project(s)`,
                    detail: `${delayedProjects.length} delayed • ${projs.filter((p) => p.status === 'Completed').length} completed`,
                    targetPage: 'projects-active'
                },
                {
                    label: `${tasks.filter((t) => t.status !== 'Completed').length} Open Task(s)`,
                    detail: `${overdueTasks.length} overdue • ${upcomingTasks.length} due within 7 days`,
                    targetPage: 'tasks'
                },
                ...(canViewClients
                    ? [
                          {
                              label: `${clients.filter((c) => c.status === 'Active').length} Active Client(s)`,
                              detail: `${clients.length} total client records available for follow-up`,
                              targetPage: 'clients' as Page
                          }
                      ]
                    : [])
            ];

            const recommendedActions: AIDigestReport['recommendedActions'] = [];
            if (overdueInvoices.length > 0) {
                recommendedActions.push({
                    label: `Send payment reminders for ${overdueInvoices.length} overdue invoice(s)`,
                    targetPage: 'invoice'
                });
            }
            if (overdueTasks.length > 0) {
                recommendedActions.push({
                    label: `Unblock or reassign ${overdueTasks.length} overdue task(s)`,
                    targetPage: 'tasks'
                });
            }
            if (todayMeetings.length > 0) {
                recommendedActions.push({
                    label: `Prepare agenda for ${todayMeetings.length} meeting(s) today`,
                    targetPage: 'meetings'
                });
            }
            if (metrics.unread > 0) {
                recommendedActions.push({
                    label: `Review ${metrics.unread} unread notification(s) in your feed`,
                    targetPage: 'notifications'
                });
            }
            if (recommendedActions.length === 0) {
                recommendedActions.push({
                    label: 'All monitored deadlines and receivables are currently on track',
                    targetPage: 'dashboard'
                });
            }

            setAiDigest({
                generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                criticalAttention,
                upcomingDeadlines,
                financialAlerts,
                projectTaskUpdates,
                recommendedActions
            });
            showToast('AI Digest & Deadline Scan completed using live CRM records.');
        } catch {
            showToast('Could not complete AI deadline scan.', 'error');
        } finally {
            setScanningAI(false);
        }
    };

    const savePreferences = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingPrefs(true);
        try {
            const res = await api.put('/modules/notification-preferences', prefs);
            if (res.data?.data) setPrefs({ ...DEFAULT_PREFS, ...res.data.data });
            setShowPrefs(false);
            showToast('Notification preferences saved.');
        } catch {
            showToast('Failed to save notification preferences.', 'error');
        } finally {
            setSavingPrefs(false);
        }
    };

    const tabs: Array<{ id: NotifTab; label: string; count?: number }> = [
        { id: 'all', label: 'All Notifications', count: metrics.total },
        { id: 'unread', label: 'Unread', count: metrics.unread },
        { id: 'read', label: 'Read', count: metrics.read },
        {
            id: 'system',
            label: 'System Alerts',
            count: activeItems.filter((n) => normalizeCategory(n) === 'System').length
        },
        {
            id: 'tasks',
            label: 'Task Notifications',
            count: activeItems.filter((n) => normalizeCategory(n) === 'Tasks').length
        },
        {
            id: 'projects',
            label: 'Project Notifications',
            count: activeItems.filter((n) => normalizeCategory(n) === 'Projects').length
        },
        {
            id: 'meetings',
            label: 'Meeting Notifications',
            count: activeItems.filter((n) => normalizeCategory(n) === 'Meetings').length
        },
        {
            id: 'finance',
            label: 'Finance Notifications',
            count: activeItems.filter((n) => normalizeCategory(n) === 'Finance').length
        },
        {
            id: 'employees',
            label: 'Employee Notifications',
            count: activeItems.filter((n) => normalizeCategory(n) === 'Employees').length
        },
        {
            id: 'archived',
            label: 'Archived',
            count: archivedItems.length
        }
    ];

    const allVisibleSelected =
        paginated.length > 0 && paginated.every((n) => selectedIds.includes(n.id));

    return (
        <div className="space-y-5 animate-slide-up pb-12">
            {/* Toast */}
            {toast && (
                <div
                    className={`fixed bottom-6 right-6 z-[10000] px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl flex items-center gap-2 ${
                        toast.type === 'error'
                            ? 'border-rose-500/40 text-rose-400'
                            : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                    }`}
                >
                    {toast.type === 'error' ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* 1. Notification Center Header */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                                Notification Center
                            </h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30">
                                {metrics.unread} Unread
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                            Stay informed about important updates, activities, deadlines, and business operations.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={runAIScan}
                        disabled={scanningAI}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold shadow-lg shadow-black/15 disabled:opacity-60 transition-all"
                    >
                        <Sparkles className={`w-3.5 h-3.5 ${scanningAI ? 'animate-spin' : ''}`} />
                        {scanningAI ? 'Scanning Records...' : 'AI Digest & Deadline Scan'}
                    </button>
                    <button
                        type="button"
                        onClick={markAllRead}
                        disabled={busyAction || metrics.unread === 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-45 transition-all"
                    >
                        <CheckCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Mark All Read
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowPrefs(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)] transition-all"
                    >
                        <Settings className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Preferences
                    </button>
                </div>
            </div>

            {/* 2. Notification Overview KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('all');
                        resetFilters();
                    }}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                        activeTab === 'all' && !hasActiveFilters
                            ? 'bg-[var(--bg-card)] border-[var(--color-primary)]/45'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/30'
                    }`}
                >
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Total Notifications</span>
                        <Bell className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5">{metrics.total}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Active workspace alerts</div>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('unread')}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                        activeTab === 'unread'
                            ? 'bg-[var(--bg-card)] border-[var(--color-primary)]/45'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/30'
                    }`}
                >
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Unread Alerts</span>
                        <BellRing className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--color-primary)] mt-1.5">{metrics.unread}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Require review</div>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab('read')}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                        activeTab === 'read'
                            ? 'bg-[var(--bg-card)] border-emerald-500/45'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-emerald-500/30'
                    }`}
                >
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Read Notifications</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1.5">{metrics.read}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Reviewed updates</div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('all');
                        setPriorityFilter(priorityFilter === 'Critical' ? 'All' : 'Critical');
                    }}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                        priorityFilter === 'Critical' || priorityFilter === 'High'
                            ? 'bg-[var(--bg-card)] border-rose-500/45'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-rose-500/30'
                    }`}
                >
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>High Priority Alerts</span>
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400 mt-1.5">{metrics.highPriority}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Critical &amp; High severity</div>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setActiveTab('all');
                        setDateRangeFilter(dateRangeFilter === 'today' ? 'all' : 'today');
                    }}
                    className={`col-span-2 sm:col-span-1 text-left rounded-2xl border p-4 transition-all ${
                        dateRangeFilter === 'today'
                            ? 'bg-[var(--bg-card)] border-[var(--color-primary)]/45'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[var(--color-primary)]/30'
                    }`}
                >
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                        <span>Today&apos;s Notifications</span>
                        <Clock className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5">{metrics.today}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Received today</div>
                </button>
            </div>

            {/* 3. AI Digest & Deadline Scan Report Panel */}
            {aiDigest && (
                <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--bg-card)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center">
                                <Sparkles className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                                    AI Digest &amp; Deadline Intelligence
                                </h2>
                                <p className="text-[11px] text-[var(--text-tertiary)]">
                                    Scanned live workspace modules at {aiDigest.generatedAt}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAiDigest(null)}
                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 text-xs">
                        {[
                            { title: '1. Critical Attention Required', items: aiDigest.criticalAttention, empty: 'No critical items detected.' },
                            { title: '2. Upcoming Deadlines', items: aiDigest.upcomingDeadlines, empty: 'No deadlines within 7 days.' },
                            { title: '3. Financial Alerts', items: aiDigest.financialAlerts, empty: 'No pending financial alerts.' },
                            { title: '4. Project & Task Updates', items: aiDigest.projectTaskUpdates, empty: 'No active project or task updates.' }
                        ].map((sec) => (
                            <div
                                key={sec.title}
                                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-3.5 space-y-2"
                            >
                                <div className="text-[11px] font-bold text-[var(--color-primary)]">{sec.title}</div>
                                {sec.items.length === 0 ? (
                                    <p className="text-[11px] text-[var(--text-tertiary)]">{sec.empty}</p>
                                ) : (
                                    <div className="space-y-2">
                                        {sec.items.map((it, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => onNavigate?.(it.targetPage)}
                                                className="w-full text-left p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 transition-colors"
                                            >
                                                <div className="font-semibold text-[var(--text-primary)] flex items-center justify-between gap-1">
                                                    <span className="truncate">{it.label}</span>
                                                    <ExternalLink className="w-3 h-3 text-[var(--color-primary)] shrink-0" />
                                                </div>
                                                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                                                    {it.detail}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        <div className="rounded-xl border border-[var(--color-primary)]/25 bg-[var(--color-primary-soft)]/50 p-3.5 space-y-2">
                            <div className="text-[11px] font-bold text-[var(--color-primary)]">5. Recommended Actions</div>
                            <div className="space-y-1.5">
                                {aiDigest.recommendedActions.map((act, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => onNavigate?.(act.targetPage)}
                                        className="w-full text-left p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[11px] text-[var(--text-primary)] flex items-center justify-between gap-1.5"
                                    >
                                        <span>{act.label}</span>
                                        <ExternalLink className="w-3 h-3 text-[var(--color-primary)] shrink-0" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 4. Horizontally Scrollable Sticky Filter Navigation Tabs */}
            <div className="overflow-x-auto pb-1">
                <div className="flex items-center gap-2 min-w-max border-b border-[var(--border-color)] pb-3">
                    {tabs.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all ${
                                activeTab === t.id
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <span>{t.label}</span>
                            {t.count !== undefined && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[10px]">
                                    {t.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* 5. Search & Advanced Filtering Bar */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Enter title, description, client, project, invoice #, or employee to search..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={priorityFilter}
                            onChange={(e) => setPriorityFilter(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                            <option value="All">Select priority (All)</option>
                            <option value="Critical">Critical</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>
                        <select
                            value={dateRangeFilter}
                            onChange={(e) => setDateRangeFilter(e.target.value as DateRangePreset)}
                            className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                        >
                            <option value="all">Select date range (All)</option>
                            <option value="today">Today</option>
                            <option value="yesterday">Yesterday</option>
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                            <option value="custom">Custom Range</option>
                        </select>
                        <button
                            type="button"
                            onClick={() => setShowAdvancedFilters((v) => !v)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                                showAdvancedFilters
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <Filter className="w-3.5 h-3.5" /> Filters
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]"
                            >
                                <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => loadAll(true)}
                            disabled={refreshing}
                            title="Refresh notifications"
                            className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>

                {showAdvancedFilters && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[var(--border-color)]">
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                Category
                            </label>
                            <select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                                <option value="All">Select category (All)</option>
                                <option value="System">System</option>
                                <option value="Clients">Clients</option>
                                <option value="Tasks">Tasks</option>
                                <option value="Projects">Projects</option>
                                <option value="Meetings">Meetings</option>
                                <option value="Finance">Finance</option>
                                <option value="Employees">Employees</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                Read Status
                            </label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unread' | 'read')}
                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                                <option value="all">Select read status (All)</option>
                                <option value="unread">Unread Only</option>
                                <option value="read">Read Only</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                Related Module
                            </label>
                            <select
                                value={moduleFilter}
                                onChange={(e) => setModuleFilter(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                            >
                                <option value="All">Select module (All)</option>
                                {availableModules.map((mod) => (
                                    <option key={mod} value={mod}>
                                        {mod}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {dateRangeFilter === 'custom' && (
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                        From Date
                                    </label>
                                    <DatePickerField
                                        placeholder="Enter from date"
                                        value={customFromDate}
                                        onChange={setCustomFromDate}
                                        className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                        To Date
                                    </label>
                                    <DatePickerField
                                        placeholder="Enter to date"
                                        value={customToDate}
                                        onChange={setCustomToDate}
                                        className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Bulk Selection Bar */}
            {filtered.length > 0 && !loading && !errorState && (
                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-secondary)]">
                        <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={(e) =>
                                setSelectedIds(e.target.checked ? paginated.map((n) => n.id) : [])
                            }
                            className="rounded border-[var(--border-color)]"
                        />
                        <span>
                            {selectedIds.length > 0
                                ? `${selectedIds.length} notification(s) selected`
                                : `Select all on page (${paginated.length})`}
                        </span>
                    </label>

                    {selectedIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => handleBulkStatus({ read: true })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-[var(--text-primary)] font-semibold"
                            >
                                <Check className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Mark Read
                            </button>
                            <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => handleBulkStatus({ archived: activeTab !== 'archived' })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-[var(--text-primary)] font-semibold"
                            >
                                {activeTab === 'archived' ? (
                                    <><ArchiveRestore className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Unarchive</>
                                ) : (
                                    <><Archive className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Bulk Archive</>
                                )}
                            </button>
                            <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => setConfirmBulkDelete(true)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 font-semibold"
                            >
                                <Trash2 className="w-3.5 h-3.5" /> Bulk Delete
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* 6. Loading / Error / Empty / Date-Grouped Feed */}
            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 animate-pulse flex items-center justify-between gap-4"
                        >
                            <div className="flex items-start gap-3 flex-1">
                                <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] shrink-0" />
                                <div className="space-y-2 flex-1">
                                    <div className="flex gap-2">
                                        <div className="h-4 w-20 rounded bg-[var(--bg-elevated)]" />
                                        <div className="h-4 w-16 rounded bg-[var(--bg-elevated)]" />
                                        <div className="h-4 w-48 rounded bg-[var(--bg-elevated)]" />
                                    </div>
                                    <div className="h-3.5 w-3/4 rounded bg-[var(--bg-elevated)]" />
                                </div>
                            </div>
                            <div className="h-8 w-28 rounded-xl bg-[var(--bg-elevated)] shrink-0" />
                        </div>
                    ))}
                </div>
            ) : errorState ? (
                <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] p-10 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
                        <AlertTriangle className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">Unable to Load Notifications</h3>
                    <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">{errorState}</p>
                    <button
                        type="button"
                        onClick={() => {
                            initialLoadedRef.current = false;
                            loadAll(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold"
                    >
                        <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/70 p-12 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center mx-auto">
                        <Bell className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">You&apos;re all caught up!</h3>
                    <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                        {hasActiveFilters
                            ? 'There are no notifications matching your current search or filter settings.'
                            : activeTab === 'archived'
                            ? 'No archived notifications found.'
                            : 'There are no notifications in this category right now.'}
                    </p>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)]"
                        >
                            <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-6">
                    {groupedNotifications.map(({ group, list }) => (
                        <section key={group} className="space-y-2.5">
                            <div className="flex items-center justify-between px-1">
                                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
                                    <span>{group}</span>
                                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px]">
                                        {list.length}
                                    </span>
                                </h2>
                            </div>

                            <div className="space-y-2.5">
                                {list.map((n) => {
                                    const cat = normalizeCategory(n);
                                    const prio = normalizePriority(n.priority);
                                    const modLabel = resolveModuleLabel(n);
                                    const isSelected = selectedIds.includes(n.id);
                                    const relatedEntities = [
                                        n.clientName || n.client ? `Client: ${n.clientName || n.client}` : '',
                                        n.projectName || n.project ? `Project: ${n.projectName || n.project}` : '',
                                        n.invoiceNumber ? `Invoice: ${n.invoiceNumber}` : '',
                                        n.employeeName || n.employee ? `Employee: ${n.employeeName || n.employee}` : ''
                                    ].filter(Boolean);

                                    return (
                                        <div
                                            key={n.id}
                                            onClick={() => handleCardClick(n)}
                                            className={`group relative cursor-pointer rounded-2xl border p-4 transition-all ${
                                                n.read
                                                    ? 'bg-[var(--bg-card)]/80 border-[var(--border-color)] hover:border-[var(--color-primary)]/30'
                                                    : 'bg-[var(--bg-card)] border-[var(--color-primary)]/40 hover:border-[var(--color-primary)]/60 shadow-md shadow-black/10'
                                            }`}
                                        >
                                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                                                <div className="flex items-start gap-3 min-w-0 flex-1">
                                                    <div
                                                        className="pt-1 shrink-0"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={(e) =>
                                                                setSelectedIds((prev) =>
                                                                    e.target.checked
                                                                        ? [...prev, n.id]
                                                                        : prev.filter((id) => id !== n.id)
                                                                )
                                                            }
                                                            className="rounded border-[var(--border-color)]"
                                                        />
                                                    </div>

                                                    <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center shrink-0 mt-0.5">
                                                        <CategoryIcon category={cat} />
                                                    </div>

                                                    <div className="min-w-0 flex-1 space-y-1.5">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            {!n.read && (
                                                                <span
                                                                    className="w-2 h-2 rounded-full bg-[var(--color-primary)] shrink-0"
                                                                    title="Unread"
                                                                />
                                                            )}
                                                            <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                                                                {n.title}
                                                            </h3>
                                                            <PriorityBadge priority={prio} />
                                                            <span className="px-2 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                                                                {modLabel}
                                                            </span>
                                                            <span
                                                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                                                    n.read
                                                                        ? 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)] border-[var(--border-color)]'
                                                                        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                                                }`}
                                                            >
                                                                {n.read ? 'Read' : 'Unread'}
                                                            </span>
                                                        </div>

                                                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                                                            {n.message || n.desc || 'System notification event.'}
                                                        </p>

                                                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-tertiary)] pt-0.5">
                                                            <span className="inline-flex items-center gap-1">
                                                                <Clock className="w-3 h-3" /> {formatDateTime(n.createdAt)}
                                                            </span>
                                                            {relatedEntities.map((tag, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]"
                                                                >
                                                                    {tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Notification Actions */}
                                                <div
                                                    className="flex flex-wrap items-center gap-2 shrink-0 pl-7 lg:pl-0"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCardClick(n)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] text-xs font-semibold hover:opacity-90 transition-opacity"
                                                    >
                                                        <span>{getActionButtonLabel(n)}</span>
                                                        <ExternalLink className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleRead(n, !n.read)}
                                                        className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)]"
                                                    >
                                                        {n.read ? 'Mark Unread' : 'Mark Read'}
                                                    </button>

                                                    {/* Three-dot Contextual Menu */}
                                                    <div className="relative">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setOpenMenuId((cur) => (cur === n.id ? null : n.id))
                                                            }
                                                            title="More actions"
                                                            className="p-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </button>

                                                        {openMenuId === n.id && (
                                                            <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl py-1.5 z-30 text-xs">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setDetailNotif(n);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                                                >
                                                                    <Eye className="w-3.5 h-3.5 text-[var(--color-primary)]" /> View Details
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setOpenMenuId(null);
                                                                        handleCardClick(n);
                                                                    }}
                                                                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                                                >
                                                                    <ExternalLink className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Open Related Record
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        toggleRead(n, !n.read);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                                                >
                                                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                                                    {n.read ? 'Mark as Unread' : 'Mark as Read'}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        toggleArchive(n, !Boolean(n.archived));
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                                                                >
                                                                    {n.archived ? (
                                                                        <><ArchiveRestore className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Unarchive</>
                                                                    ) : (
                                                                        <><Archive className="w-3.5 h-3.5 text-amber-400" /> Archive</>
                                                                    )}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setConfirmDeleteNotif(n);
                                                                        setOpenMenuId(null);
                                                                    }}
                                                                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-400 hover:bg-rose-500/10"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" /> Delete Notification
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    ))}

                    {/* Clean Pagination (No rows-per-page dropdown) */}
                    {totalPages > 1 && (
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <span className="text-[var(--text-secondary)]">
                                Showing <span className="font-semibold text-[var(--text-primary)]">{(safePage - 1) * PAGE_SIZE + 1}</span>–
                                <span className="font-semibold text-[var(--text-primary)]">
                                    {Math.min(safePage * PAGE_SIZE, filtered.length)}
                                </span>{' '}
                                of <span className="font-semibold text-[var(--text-primary)]">{filtered.length}</span> notifications
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    disabled={safePage === 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" /> Prev
                                </button>
                                {Array.from({ length: totalPages }).map((_, idx) => {
                                    const page = idx + 1;
                                    return (
                                        <button
                                            key={page}
                                            type="button"
                                            onClick={() => setCurrentPage(page)}
                                            className={`w-8 h-8 rounded-xl border font-semibold transition-colors ${
                                                safePage === page
                                                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                                                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                                            }`}
                                        >
                                            {page}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    disabled={safePage === totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
                                >
                                    Next <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* DETAIL MODAL */}
            {detailNotif && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => setDetailNotif(null))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-color)] pb-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-center">
                                        <CategoryIcon category={normalizeCategory(detailNotif)} />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-[var(--text-primary)]">{detailNotif.title}</h3>
                                        <div className="text-[11px] text-[var(--text-tertiary)]">
                                            {formatDateTime(detailNotif.createdAt)} • {resolveModuleLabel(detailNotif)}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDetailNotif(null)}
                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <PriorityBadge priority={normalizePriority(detailNotif.priority)} />
                                <span className="px-2 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                                    {normalizeCategory(detailNotif)}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] text-[var(--text-secondary)]">
                                    Status: {detailNotif.read ? 'Read' : 'Unread'}
                                </span>
                            </div>

                            <p className="text-xs text-[var(--text-primary)] leading-relaxed bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-3.5">
                                {detailNotif.message || detailNotif.desc || 'No additional details provided.'}
                            </p>

                            <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-[var(--border-color)]">
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => toggleRead(detailNotif, !detailNotif.read)}
                                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                                    >
                                        {detailNotif.read ? 'Mark Unread' : 'Mark Read'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleArchive(detailNotif, !Boolean(detailNotif.archived))}
                                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                    >
                                        {detailNotif.archived ? 'Unarchive' : 'Archive'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDeleteNotif(detailNotif)}
                                        className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-400"
                                    >
                                        Delete
                                    </button>
                                </div>
                                {onNavigate && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const page = resolveTargetPage(detailNotif);
                                            setDetailNotif(null);
                                            onNavigate(page);
                                        }}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold"
                                    >
                                        <span>{getActionButtonLabel(detailNotif)}</span>
                                        <ExternalLink className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* SINGLE DELETE CONFIRMATION MODAL */}
            {confirmDeleteNotif && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => !busyAction && setConfirmDeleteNotif(null))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">Delete Notification?</h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        Remove <span className="font-semibold text-[var(--text-primary)]">{confirmDeleteNotif.title}</span> permanently?
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => setConfirmDeleteNotif(null)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={handleConfirmDeleteSingle}
                                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-60"
                                >
                                    {busyAction ? 'Deleting...' : 'Delete Notification'}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* BULK DELETE CONFIRMATION MODAL */}
            {confirmBulkDelete && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => !busyAction && setConfirmBulkDelete(false))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                                        Delete {selectedIds.length} Selected Notifications?
                                    </h3>
                                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                                        All {selectedIds.length} selected notification(s) will be permanently removed.
                                    </p>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => setConfirmBulkDelete(false)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={handleConfirmBulkDelete}
                                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-60"
                                >
                                    {busyAction ? 'Deleting...' : 'Delete Selected'}
                                </button>
                            </div>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* PREFERENCES MODAL */}
            {showPrefs && (
                <ModalPortal>
                    <div
                        {...backdropCloseProps(() => !savingPrefs && setShowPrefs(false))}
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
                    >
                        <form
                            onSubmit={savePreferences}
                            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl"
                        >
                            <div className="sticky top-0 z-10 flex justify-between items-center px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text-primary)]">Notification Preferences</h3>
                                    <p className="text-xs text-[var(--text-secondary)]">
                                        Configure alert categories, delivery channels, reminders &amp; quiet hours ({effectiveRole})
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => !savingPrefs && setShowPrefs(false)}
                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 space-y-5 text-xs">
                                {/* Category Subscriptions */}
                                <div className="space-y-2.5">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                        Notification Categories
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {(
                                            [
                                                ['systemAlerts', 'System Alerts'],
                                                ['taskUpdates', 'Task Updates'],
                                                ['projectUpdates', 'Project Updates'],
                                                ['meetingReminders', 'Meeting Reminders'],
                                                ['financeNotifications', 'Finance Notifications'],
                                                ['employeeNotifications', 'Employee Notifications']
                                            ] as Array<[keyof NotificationPreferences, string]>
                                        ).map(([key, label]) => (
                                            <label
                                                key={key}
                                                className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer hover:border-[var(--color-primary)]/35"
                                            >
                                                <span className="font-medium text-[var(--text-primary)]">{label}</span>
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(prefs[key])}
                                                    onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                                                />
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Delivery & Reminders */}
                                <div className="space-y-2.5">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                                        Delivery Channels &amp; Reminders
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="flex items-center gap-2 text-[var(--text-primary)]">
                                                <Bell className="w-3.5 h-3.5 text-[var(--color-primary)]" /> In-App Notifications
                                            </span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.inAppNotifications}
                                                onChange={(e) => setPrefs((p) => ({ ...p, inAppNotifications: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="flex items-center gap-2 text-[var(--text-primary)]">
                                                <Mail className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Email Notifications
                                            </span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.emailNotifications}
                                                onChange={(e) => setPrefs((p) => ({ ...p, emailNotifications: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="flex items-center gap-2 text-[var(--text-primary)]">
                                                <Volume2 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Notification Sound
                                            </span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.soundEnabled}
                                                onChange={(e) => setPrefs((p) => ({ ...p, soundEnabled: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="text-[var(--text-primary)]">Task Deadline Reminders</span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.taskDeadlineReminders}
                                                onChange={(e) => setPrefs((p) => ({ ...p, taskDeadlineReminders: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="text-[var(--text-primary)]">Project Deadline Alerts</span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.projectDeadlineAlerts}
                                                onChange={(e) => setPrefs((p) => ({ ...p, projectDeadlineAlerts: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="text-[var(--text-primary)]">Payment &amp; Invoice Reminders</span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.paymentReminders}
                                                onChange={(e) => setPrefs((p) => ({ ...p, paymentReminders: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="text-[var(--text-primary)]">Daily AI Summary Digest</span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.dailySummary}
                                                onChange={(e) => setPrefs((p) => ({ ...p, dailySummary: e.target.checked }))}
                                            />
                                        </label>
                                        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                            <span className="text-[var(--text-primary)]">Weekly Summary Digest</span>
                                            <input
                                                type="checkbox"
                                                checked={prefs.weeklySummary}
                                                onChange={(e) => setPrefs((p) => ({ ...p, weeklySummary: e.target.checked }))}
                                            />
                                        </label>
                                    </div>
                                </div>

                                {/* Quiet Hours */}
                                <div className="space-y-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4">
                                    <label className="flex items-center justify-between cursor-pointer">
                                        <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                                            <Moon className="w-4 h-4 text-[var(--color-primary)]" /> Enable Quiet Hours
                                        </span>
                                        <input
                                            type="checkbox"
                                            checked={prefs.quietHoursEnabled}
                                            onChange={(e) => setPrefs((p) => ({ ...p, quietHoursEnabled: e.target.checked }))}
                                        />
                                    </label>
                                    {prefs.quietHoursEnabled && (
                                        <div className="grid grid-cols-2 gap-3 pt-2">
                                            <div>
                                                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">Start Time</label>
                                                <input
                                                    type="time"
                                                    value={prefs.quietHoursStart}
                                                    onChange={(e) => setPrefs((p) => ({ ...p, quietHoursStart: e.target.value }))}
                                                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] text-[var(--text-secondary)] mb-1">End Time</label>
                                                <input
                                                    type="time"
                                                    value={prefs.quietHoursEnd}
                                                    onChange={(e) => setPrefs((p) => ({ ...p, quietHoursEnd: e.target.value }))}
                                                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-[var(--border-color)] bg-[var(--bg-card)]">
                                <button
                                    type="button"
                                    disabled={savingPrefs}
                                    onClick={() => setShowPrefs(false)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingPrefs}
                                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold disabled:opacity-60"
                                >
                                    {savingPrefs ? 'Saving...' : 'Save Preferences'}
                                </button>
                            </div>
                        </form>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
