import React, { useState, useEffect, useMemo } from 'react';
import { backdropCloseProps } from '../components/ModalPortal';
import {
    Bell,
    Search,
    Check,
    CheckCheck,
    Trash2,
    Settings,
    Sparkles,
    X,
    ExternalLink
} from 'lucide-react';
import api from '../utils/api';
import type { Page } from '../App';

type NotifTab = 'all' | 'unread' | 'read' | 'system' | 'tasks' | 'projects' | 'meetings' | 'finance' | 'employees';
type NotifPriority = 'Low' | 'Medium' | 'High' | 'Critical';

interface NotificationRecord {
    id: string;
    title: string;
    message?: string;
    desc?: string;
    category?: string;
    type?: string;
    priority?: NotifPriority;
    read: boolean;
    targetPage?: Page;
    createdAt?: string;
}

export default function Notifications({ onNavigate }: { onNavigate?: (page: Page) => void }) {
    const [items, setItems] = useState<NotificationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<NotifTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [showPrefs, setShowPrefs] = useState(false);
    const [aiSummary, setAiSummary] = useState<string | null>(null);
    const [prefs, setPrefs] = useState({
        emailNotifications: true,
        inAppNotifications: true,
        pushNotifications: false,
        meetingReminders: true,
        taskDeadlineReminders: true,
        paymentReminders: true,
        projectDeadlineAlerts: true,
        dailySummary: true,
        weeklySummary: true
    });

    const loadAll = async () => {
        setLoading(true);
        try {
            const [nRes, pRes] = await Promise.allSettled([
                api.get('/modules/notifications'),
                api.get('/modules/notification-preferences')
            ]);
            if (nRes.status === 'fulfilled') {
                // Deduplicate identical titles created within same minute
                const raw: NotificationRecord[] = nRes.value.data?.data || [];
                const seen = new Set<string>();
                const deduped = raw.filter((n) => {
                    const key = `${n.title}-${n.message || ''}`;
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                });
                setItems(deduped);
            }
            if (pRes.status === 'fulfilled' && pRes.value.data?.data) {
                setPrefs(pRes.value.data.data);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
        const onUpdated = () => loadAll();
        window.addEventListener('focus', onUpdated);
        const timer = window.setInterval(onUpdated, 15000);
        return () => {
            window.removeEventListener('focus', onUpdated);
            window.clearInterval(timer);
        };
    }, []);

    const normalizeCategory = (n: NotificationRecord) => {
        const c = (n.category || n.type || 'System').toLowerCase();
        if (c.includes('task')) return 'Tasks';
        if (c.includes('project')) return 'Projects';
        if (c.includes('meeting')) return 'Meetings';
        if (c.includes('expense') || c.includes('invoice') || c.includes('payment') || c.includes('finance')) return 'Finance';
        if (c.includes('employee') || c.includes('team')) return 'Employees';
        return 'System';
    };

    const resolveTargetPage = (n: NotificationRecord): Page => {
        if (n.targetPage) return n.targetPage;
        const cat = normalizeCategory(n);
        if (cat === 'Tasks') return 'tasks';
        if (cat === 'Projects') return 'projects-all';
        if (cat === 'Meetings') return 'meetings';
        if (cat === 'Finance') return 'invoice';
        if (cat === 'Employees') return 'team-management';
        return 'dashboard';
    };

    const filtered = useMemo(() => {
        return items.filter((n) => {
            const cat = normalizeCategory(n);
            if (activeTab === 'unread' && n.read) return false;
            if (activeTab === 'read' && !n.read) return false;
            if (activeTab === 'system' && cat !== 'System') return false;
            if (activeTab === 'tasks' && cat !== 'Tasks') return false;
            if (activeTab === 'projects' && cat !== 'Projects') return false;
            if (activeTab === 'meetings' && cat !== 'Meetings') return false;
            if (activeTab === 'finance' && cat !== 'Finance') return false;
            if (activeTab === 'employees' && cat !== 'Employees') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${n.title} ${n.message || n.desc || ''} ${cat}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [items, activeTab, searchQuery]);

    const toggleRead = async (n: NotificationRecord, read: boolean) => {
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read } : x)));
        await api.put(`/modules/notifications/${n.id}/status`, { read });
        window.dispatchEvent(new Event('notifications:updated'));
    };

    const markAllRead = async () => {
        const unread = items.filter((i) => !i.read);
        setItems((prev) => prev.map((x) => ({ ...x, read: true })));
        await Promise.allSettled(unread.map((u) => api.put(`/modules/notifications/${u.id}/status`, { read: true })));
        window.dispatchEvent(new Event('notifications:updated'));
    };

    const runAIScan = async () => {
        try {
            const [tRes, pRes] = await Promise.allSettled([api.get('/work/tasks'), api.get('/work/projects')]);
            const tasks = tRes.status === 'fulfilled' ? tRes.value.data?.data || [] : [];
            const projs = pRes.status === 'fulfilled' ? pRes.value.data?.data || [] : [];
            const overdueTasks = tasks.filter((t: any) => t.isOverdue).length;
            const delayedProjects = projs.filter((p: any) => p.isDelayed).length;
            if (overdueTasks > 0 || delayedProjects > 0) {
                await api.post('/modules/notifications', {
                    title: 'AI Deadline Risk Alert',
                    message: `${delayedProjects} project(s) and ${overdueTasks} overdue task(s) require Project Manager & assignee attention.`,
                    category: 'Projects',
                    priority: 'Critical',
                    targetPage: 'tasks'
                });
                await loadAll();
                window.dispatchEvent(new Event('notifications:updated'));
            }
            setAiSummary(
                `Daily AI Notification Digest: ${items.filter((i) => !i.read).length} unread alerts • ` +
                    `${overdueTasks} overdue tasks • ${delayedProjects} projects nearing/past deadline. Duplicate notifications filtered automatically.`
            );
        } catch { /* ignore */ }
    };

    const tabs: Array<{ id: NotifTab; label: string }> = [
        { id: 'all', label: `All (${items.length})` },
        { id: 'unread', label: `Unread (${items.filter((i) => !i.read).length})` },
        { id: 'read', label: `Read (${items.filter((i) => i.read).length})` },
        { id: 'system', label: 'System Alerts' },
        { id: 'tasks', label: 'Task Notifications' },
        { id: 'projects', label: 'Project Notifications' },
        { id: 'meetings', label: 'Meeting Notifications' },
        { id: 'finance', label: 'Finance Notifications' },
        { id: 'employees', label: 'Employee Notifications' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg">
                        <Bell className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Notification Center</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Smart prioritization, deadline alerts, preferences & one-click navigation to BMS records
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button onClick={runAIScan} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                        <Sparkles className="w-3.5 h-3.5" /> AI Digest & Deadline Scan
                    </button>
                    <button onClick={markAllRead} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                        <CheckCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Mark All Read
                    </button>
                    <button onClick={() => setShowPrefs(true)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                        <Settings className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Preferences
                    </button>
                </div>
            </div>

            {aiSummary && (
                <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-4 text-xs text-[var(--text-primary)] flex justify-between">
                    <span>{aiSummary}</span>
                    <button onClick={() => setAiSummary(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-4 h-4" /></button>
                </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3 py-2 rounded-xl text-xs font-semibold border ${activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search notifications..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">Loading notifications...</div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)] text-sm">No notifications in this category.</div>
            ) : (
                <div className="space-y-2.5">
                    {filtered.map((n) => (
                        <div key={n.id} className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${n.read ? 'bg-[var(--bg-elevated)] border-[var(--border-color)] opacity-75' : 'bg-[var(--bg-card)] border-[var(--color-primary)]/35'}`}>
                            <div className="space-y-1 cursor-pointer" onClick={() => onNavigate?.(resolveTargetPage(n))}>
                                <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">{normalizeCategory(n)}</span>
                                    <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[10px]">{n.priority || 'Medium'}</span>
                                    <span className="text-sm font-semibold text-[var(--text-primary)]">{n.title}</span>
                                </div>
                                <p className="text-xs text-[var(--text-secondary)]">{n.message || n.desc}</p>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button onClick={() => onNavigate?.(resolveTargetPage(n))} className="p-1.5 rounded-lg text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]" title="Open Related Record"><ExternalLink className="w-4 h-4" /></button>
                                <button onClick={() => toggleRead(n, !n.read)} className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]">{n.read ? 'Mark Unread' : 'Mark Read'}</button>
                                <button onClick={async () => { await api.delete(`/modules/notifications/${n.id}`); setItems((p) => p.filter((x) => x.id !== n.id)); window.dispatchEvent(new Event('notifications:updated')); }} className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showPrefs && (
                <div {...backdropCloseProps(() => setShowPrefs(false))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-base font-bold text-[var(--text-primary)]">Notification Preferences</h3>
                            <button onClick={() => setShowPrefs(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="space-y-2.5 text-xs text-[var(--text-primary)]">
                            {Object.entries(prefs).filter(([k]) => !['id', 'createdAt', 'updatedAt'].includes(k)).map(([k, val]) => (
                                <label key={k} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] cursor-pointer">
                                    <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                                    <input type="checkbox" checked={Boolean(val)} onChange={(e) => setPrefs((p) => ({ ...p, [k]: e.target.checked }))} />
                                </label>
                            ))}
                        </div>
                        <button
                            onClick={async () => {
                                await api.put('/modules/notification-preferences', prefs);
                                setShowPrefs(false);
                            }}
                            className="w-full py-2.5 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold"
                        >
                            Save Preferences
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
