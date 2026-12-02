import React, { useState, useEffect, useMemo } from 'react';
import DatePickerField from '../components/DatePickerField';
import {
    LayoutDashboard,
    Users,
    Target,
    FolderKanban,
    CheckCircle2,
    DollarSign,
    Clock,
    Receipt,
    TrendingUp,
    Calendar,
    CheckSquare,
    AlertTriangle,
    Sparkles,
    Download,
    Printer,
    SlidersHorizontal,
    RefreshCw,
    Activity,
    ArrowUpRight,
    Plus
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import api from '../utils/api';
import type { Page } from '../App';
import { useUser } from '../UserContext';
import { formatINR, exportToExcelCSV, printDocumentHTML, isAdminRole } from '../utils/rbac';

type DateRangeFilter = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';

const WIDGET_IDS = [
    { id: 'revenue', label: 'Revenue Overview' },
    { id: 'leads', label: 'Lead Overview' },
    { id: 'pipeline', label: 'Sales Pipeline' },
    { id: 'projects', label: 'Project Overview' },
    { id: 'meetings', label: "Today's Meetings" },
    { id: 'tasks', label: "Today's Tasks" },
    { id: 'activities', label: 'Recent Activities' },
    { id: 'deadlines', label: 'Upcoming Deadlines' },
    { id: 'expenses', label: 'Expense Overview' },
    { id: 'payments', label: 'Payment Overview' }
] as const;

const CHART_COLORS = ['#174C3C', '#269B76', '#D6A85F', '#3985B9', '#55B58D', '#D95757'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

export default function Dashboard({ onNavigate, userRole = 'ADMIN' }: { onNavigate?: (page: Page) => void; userRole?: string }) {
    const { profile } = useUser();
    const isAdmin = isAdminRole(userRole);

    const [dateFilter, setDateFilter] = useState<DateRangeFilter>('month');
    const [customFrom, setCustomFrom] = useState(toDateInput(new Date(Date.now() - 86400000 * 30)));
    const [customTo, setCustomTo] = useState(toDateInput());
    const [showCustomize, setShowCustomize] = useState(false);
    const [visibleWidgets, setVisibleWidgets] = useState<Record<string, boolean>>(() => {
        try {
            const raw = localStorage.getItem('nexora_dashboard_widgets');
            if (raw) return JSON.parse(raw);
        } catch { /* ignore */ }
        return Object.fromEntries(WIDGET_IDS.map((w) => [w.id, true]));
    });

    const [leads, setLeads] = useState<any[]>([]);
    const [clients, setClients] = useState<any[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [deals, setDeals] = useState<any[]>([]);
    const [meetings, setMeetings] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [expenses, setExpenses] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [payments, setPayments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [aiInsightText, setAiInsightText] = useState<string | null>(null);

    const loadAll = async () => {
        setLoading(true);
        try {
            const [lR, cR, pR, dR, mR, tR, eR, iR, payR] = await Promise.allSettled([
                api.get('/crm/leads'),
                api.get('/modules/clients'),
                api.get('/work/projects'),
                api.get('/modules/deals'),
                api.get('/work/meetings'),
                api.get('/work/tasks'),
                api.get('/finance/expenses'),
                api.get('/finance/invoices'),
                api.get('/finance/payments')
            ]);
            if (lR.status === 'fulfilled') setLeads(lR.value.data?.data || []);
            if (cR.status === 'fulfilled') setClients(cR.value.data?.data || []);
            if (pR.status === 'fulfilled') setProjects(pR.value.data?.data || []);
            if (dR.status === 'fulfilled') setDeals(dR.value.data?.data || []);
            if (mR.status === 'fulfilled') setMeetings(mR.value.data?.data || []);
            if (tR.status === 'fulfilled') setTasks(tR.value.data?.data || []);
            if (eR.status === 'fulfilled') setExpenses(eR.value.data?.data || []);
            if (iR.status === 'fulfilled') setInvoices(iR.value.data?.data || []);
            if (payR.status === 'fulfilled') setPayments(payR.value.data?.data || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const toggleWidget = (id: string) => {
        setVisibleWidgets((prev) => {
            const next = { ...prev, [id]: !prev[id] };
            localStorage.setItem('nexora_dashboard_widgets', JSON.stringify(next));
            return next;
        });
    };

    // Date filter predicate
    const isWithinRange = (dateStr?: string) => {
        if (!dateStr) return true;
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return true;
        const start = new Date();
        start.setHours(0, 0, 0, 0);

        if (dateFilter === 'today') return d >= start;
        if (dateFilter === 'week') {
            start.setDate(start.getDate() - 7);
            return d >= start;
        }
        if (dateFilter === 'month') {
            start.setDate(1);
            return d >= start;
        }
        if (dateFilter === 'quarter') {
            start.setMonth(start.getMonth() - 3);
            return d >= start;
        }
        if (dateFilter === 'year') {
            start.setMonth(0, 1);
            return d >= start;
        }
        if (dateFilter === 'custom') {
            return d >= new Date(customFrom) && d <= new Date(`${customTo}T23:59:59`);
        }
        return true;
    };

    const scopedTasks = useMemo(() => {
        return tasks.filter((t) => isWithinRange(t.dueDate || t.createdAt));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tasks, dateFilter, customFrom, customTo]);

    const scopedMeetings = useMemo(() => {
        const today = toDateInput();
        return meetings.filter((m) => (m.meetingDate || m.createdAt || '').slice(0, 10) === today || isWithinRange(m.meetingDate || m.createdAt));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [meetings, dateFilter, customFrom, customTo]);

    const kpis = useMemo(() => {
        const activeProj = projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled' && (p.progress || 0) < 100).length;
        const completedProj = projects.filter((p) => p.status === 'Completed' || (p.progress || 0) >= 100).length;
        const paidPayments = payments.filter((p) => p.status === 'Successful' && isWithinRange(p.paymentDate || p.createdAt));
        const totalRevenue = paidPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
        const pendingPayments = invoices.reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);
        const totalExpenses = expenses.filter((e) => isWithinRange(e.expenseDate || e.createdAt)).reduce((s, e) => s + (Number(e.amount) || 0), 0);
        const convertedCount = leads.filter((l) => String(l.status || '').toLowerCase().includes('converted') || String(l.status || '').toLowerCase().includes('qualified')).length;
        const convRate = leads.length > 0 ? Math.round((convertedCount / leads.length) * 100) : clients.length > 0 ? 100 : 0;

        return {
            totalLeads: leads.length,
            totalClients: clients.length,
            activeProjects: activeProj,
            completedProjects: completedProj,
            totalRevenue,
            pendingPayments,
            totalExpenses,
            conversionRate: convRate
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [leads, clients, projects, payments, invoices, expenses, dateFilter, customFrom, customTo]);

    const monthlySeries = useMemo(() => {
        const map = new Map<string, { month: string; revenue: number; expenses: number }>();
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        months.slice(0, new Date().getMonth() + 1).forEach((m) => map.set(m, { month: m, revenue: 0, expenses: 0 }));

        payments.filter((p) => p.status === 'Successful').forEach((p) => {
            const d = new Date(p.paymentDate || p.createdAt || Date.now());
            const m = months[d.getMonth()];
            const row = map.get(m);
            if (row) row.revenue += Number(p.amount) || 0;
        });
        expenses.forEach((e) => {
            const d = new Date(e.expenseDate || e.createdAt || Date.now());
            const m = months[d.getMonth()];
            const row = map.get(m);
            if (row) row.expenses += Number(e.amount) || 0;
        });
        return Array.from(map.values());
    }, [payments, expenses]);

    const leadOverview = useMemo(() => {
        const counts = { New: 0, Contacted: 0, Qualified: 0, Converted: 0 };
        leads.forEach((l) => {
            const s = String(l.status || 'New').toLowerCase();
            if (s.includes('convert') || s.includes('won')) counts.Converted++;
            else if (s.includes('qualif')) counts.Qualified++;
            else if (s.includes('contact')) counts.Contacted++;
            else counts.New++;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [leads]);

    const pipelineOverview = useMemo(() => {
        const stages = ['New Inquiry', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won'];
        return stages.map((st) => {
            const matched = deals.filter((d) => String(d.stage || 'New Inquiry').toLowerCase() === st.toLowerCase());
            return {
                stage: st,
                count: matched.length,
                value: matched.reduce((s, d) => s + (Number(d.value) || 0), 0)
            };
        });
    }, [deals]);

    const todayStr = toDateInput();
    const todaysMeetings = scopedMeetings.filter((m) => (m.meetingDate || '').slice(0, 10) === todayStr);
    const pendingTasksCount = scopedTasks.filter((t) => t.status !== 'Completed').length;
    const completedTasksCount = scopedTasks.filter((t) => t.status === 'Completed').length;

    const upcomingDeadlines = useMemo(() => {
        const items: Array<{ type: string; title: string; dueDate: string; overdue?: boolean; page: Page }> = [];
        projects
            .filter((p) => p.status !== 'Completed' && p.dueDate)
            .forEach((p) => items.push({ type: 'Project', title: p.name, dueDate: String(p.dueDate).slice(0, 10), overdue: p.isDelayed, page: 'projects-all' }));
        scopedTasks
            .filter((t) => t.status !== 'Completed' && t.dueDate)
            .forEach((t) => items.push({ type: 'Task', title: t.title, dueDate: String(t.dueDate).slice(0, 10), overdue: t.isOverdue, page: 'tasks' }));
        return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6);
    }, [projects, scopedTasks]);

    const recentActivities = useMemo(() => {
        const logs: Array<{ title: string; detail: string; time: string; page: Page }> = [];
        leads.slice(0, 2).forEach((l) => logs.push({ title: 'Lead Inquiry', detail: l.name || l.title, time: l.createdAt || '', page: 'leads' }));
        deals.slice(0, 2).forEach((d) => logs.push({ title: `Deal (${d.stage})`, detail: d.title, time: d.updatedAt || d.createdAt || '', page: 'pipeline' }));
        payments.slice(0, 2).forEach((p) => logs.push({ title: `Payment (${p.status})`, detail: `${p.clientName} — ${formatINR(p.amount)}`, time: p.createdAt || '', page: 'payment' }));
        tasks.slice(0, 2).forEach((t) => logs.push({ title: `Task (${t.status})`, detail: t.title, time: t.updatedAt || t.createdAt || '', page: 'tasks' }));
        return logs.slice(0, 6);
    }, [leads, deals, payments, tasks]);

    const generateAIInsights = () => {
        const overdueTasks = scopedTasks.filter((t) => t.isOverdue).length;
        const overdueInvoices = invoices.filter((i) => i.isOverdue).length;
        const net = kpis.totalRevenue - kpis.totalExpenses;
        setAiInsightText(
            `Net Cash Position: ${formatINR(net)} (${formatINR(kpis.totalRevenue)} collected vs ${formatINR(kpis.totalExpenses)} expenses). ` +
                `${overdueInvoices > 0 ? `${overdueInvoices} overdue invoice(s) need payment reminders totaling ${formatINR(kpis.pendingPayments)}. ` : 'All invoices are currently on schedule. '}` +
                `${overdueTasks > 0 ? `${overdueTasks} overdue task(s) detected across ${kpis.activeProjects} active projects — prioritize follow-up.` : 'Task delivery velocity is healthy across active projects.'}`
        );
    };

    const handleExportCSV = () => {
        exportToExcelCSV(
            `nexora-dashboard-admin-${dateFilter}`,
            ['Metric', 'Value'],
            [
                ['Total Leads', kpis.totalLeads],
                ['Total Clients', kpis.totalClients],
                ['Active Projects', kpis.activeProjects],
                ['Completed Projects', kpis.completedProjects],
                ['Total Revenue (INR)', kpis.totalRevenue],
                ['Pending Payments (INR)', kpis.pendingPayments],
                ['Total Expenses (INR)', kpis.totalExpenses],
                ['Conversion Rate (%)', `${kpis.conversionRate}%`]
            ]
        );
    };

    const handleExportPDF = () => {
        printDocumentHTML(
            'SR WEBWORKS Business Dashboard',
            `<div class="header"><div><div class="brand">BMS - SR WEBWORKS — Admin Business Dashboard</div></div><div class="meta">Range: ${dateFilter.toUpperCase()}<br/>Generated: ${new Date().toLocaleString()}</div></div>
             <table><tbody>
               <tr><th>Total Leads</th><td>${kpis.totalLeads}</td><th>Total Clients</th><td>${kpis.totalClients}</td></tr>
               <tr><th>Active Projects</th><td>${kpis.activeProjects}</td><th>Completed Projects</th><td>${kpis.completedProjects}</td></tr>
               <tr><th>Total Revenue</th><td>${formatINR(kpis.totalRevenue)}</td><th>Pending Payments</th><td>${formatINR(kpis.pendingPayments)}</td></tr>
               <tr><th>Total Expenses</th><td>${formatINR(kpis.totalExpenses)}</td><th>Conversion Rate</th><td>${kpis.conversionRate}%</td></tr>
             </tbody></table>`
        );
    };

    const kpiCards: Array<{
        label: string;
        value: string | number;
        sub: string;
        delta: string;
        icon: React.ReactNode;
        accentVar: string;
        page: Page;
    }> = [
        { label: 'Total Leads', value: kpis.totalLeads, sub: 'Inquiries received', delta: 'Live pipeline', icon: <Target className="w-4 h-4" />, accentVar: 'var(--color-primary)', page: 'leads' },
        { label: 'Total Clients', value: kpis.totalClients, sub: 'Registered clients', delta: 'Active roster', icon: <Users className="w-4 h-4" />, accentVar: 'var(--color-info)', page: 'clients' },
        { label: 'Active Projects', value: kpis.activeProjects, sub: 'Ongoing delivery', delta: 'In progress', icon: <FolderKanban className="w-4 h-4" />, accentVar: 'var(--color-highlight)', page: 'projects-active' },
        { label: 'Completed Projects', value: kpis.completedProjects, sub: 'Delivered 100%', delta: 'Shipped', icon: <CheckCircle2 className="w-4 h-4" />, accentVar: 'var(--color-success)', page: 'projects-completed' },
        { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), sub: 'Collected income', delta: dateFilter, icon: <DollarSign className="w-4 h-4" />, accentVar: 'var(--color-success)', page: 'payment' },
        { label: 'Pending Payments', value: formatINR(kpis.pendingPayments), sub: 'To be collected', delta: `${invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status)).length} open`, icon: <Clock className="w-4 h-4" />, accentVar: 'var(--color-warning)', page: 'invoice' },
        { label: 'Total Expenses', value: formatINR(kpis.totalExpenses), sub: 'Business spend', delta: dateFilter, icon: <Receipt className="w-4 h-4" />, accentVar: 'var(--color-danger)', page: 'expenses' },
        { label: 'Conversion Rate', value: `${kpis.conversionRate}%`, sub: 'Leads → Clients', delta: 'Efficiency', icon: <TrendingUp className="w-4 h-4" />, accentVar: 'var(--color-secondary)', page: 'reports' }
    ];

    if (!isAdmin) {
        return (
            <div className="crm-card p-10 text-center max-w-xl mx-auto mt-12">
                <h2 className="text-lg font-bold text-[var(--color-danger)]">Admin Access Only</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-2">
                    The Business Dashboard is restricted to Administrators and is not available for Manager or Employee accounts.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-12">
            {/* Welcome & Command Header */}
            <div className="crm-card p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 relative overflow-hidden">
                <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-premium flex items-center justify-center shadow-[var(--shadow-sm)] shrink-0">
                        <LayoutDashboard className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight m-0">
                                Admin Business Dashboard
                            </h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border border-[var(--color-highlight)]/30">
                                {profile.role}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5 mb-0">
                            Real-time BMS intelligence, cash flow health, sales pipeline &amp; project delivery
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                        <option value="today">Today</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="quarter">This Quarter</option>
                        <option value="year">This Year</option>
                        <option value="custom">Custom Range</option>
                    </select>

                    <button onClick={() => setShowCustomize((p) => !p)} className="crm-btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Widgets
                    </button>
                    <button onClick={loadAll} className="crm-btn-secondary p-2" title="Refresh KPIs" aria-label="Refresh KPIs">
                        <RefreshCw className={`w-4 h-4 text-[var(--text-secondary)] ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button onClick={handleExportCSV} className="crm-btn-secondary flex items-center gap-1 px-3 py-2 text-xs">
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> CSV
                    </button>
                    <button onClick={handleExportPDF} className="crm-btn-secondary flex items-center gap-1 px-3 py-2 text-xs">
                        <Printer className="w-3.5 h-3.5 text-[var(--color-primary)]" /> PDF
                    </button>
                    <button onClick={generateAIInsights} className="crm-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs">
                        <Sparkles className="w-3.5 h-3.5" /> AI Insights
                    </button>
                </div>
            </div>

            {/* Quick Action Strip */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)] mr-1">
                    Quick Actions:
                </span>
                {[
                    { label: 'New Lead', page: 'leads' as Page },
                    { label: 'Schedule Meeting', page: 'meetings' as Page },
                    { label: 'Create Invoice', page: 'invoice' as Page },
                    { label: 'Assign Task', page: 'tasks' as Page },
                ].map((qa) => (
                    <button
                        key={qa.label}
                        type="button"
                        onClick={() => onNavigate?.(qa.page)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/40 cursor-pointer transition-all shadow-[var(--shadow-sm)]"
                    >
                        <Plus className="w-3 h-3" /> {qa.label}
                    </button>
                ))}
            </div>

            {dateFilter === 'custom' && (
                <div className="crm-card flex flex-wrap items-center gap-3 p-3.5 text-xs">
                    <span className="text-[var(--text-secondary)] font-semibold">From:</span>
                    <DatePickerField value={customFrom} onChange={(val) => setCustomFrom(val)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                    <span className="text-[var(--text-secondary)] font-semibold">To:</span>
                    <DatePickerField value={customTo} onChange={(val) => setCustomTo(val)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                </div>
            )}

            {showCustomize && (
                <div className="crm-card p-4 flex flex-wrap gap-2 animate-slide-up">
                    <span className="text-xs font-bold text-[var(--text-primary)] w-full mb-1">Customize Dashboard Widgets:</span>
                    {WIDGET_IDS.map((w) => (
                        <button
                            key={w.id}
                            onClick={() => toggleWidget(w.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                                visibleWidgets[w.id]
                                    ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/35 text-[var(--color-primary)]'
                                    : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-tertiary)]'
                            }`}
                        >
                            {visibleWidgets[w.id] ? '✓ ' : ''}{w.label}
                        </button>
                    ))}
                </div>
            )}

            {aiInsightText && (
                <div className="crm-card p-4 border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] flex items-start gap-3 animate-slide-up">
                    <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="text-xs text-[var(--text-primary)] leading-relaxed">
                        <strong className="block text-sm mb-0.5">AI Business Insights &amp; Recommended Actions</strong>
                        <span className="text-[var(--text-secondary)]">{aiInsightText}</span>
                    </div>
                </div>
            )}

            {/* 8 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {loading
                    ? Array.from({ length: 8 }).map((_, idx) => (
                        <div key={idx} className="crm-card p-4 space-y-3">
                            <div className="skeleton h-4 w-28" />
                            <div className="skeleton h-7 w-24" />
                            <div className="skeleton h-3 w-36" />
                        </div>
                    ))
                    : kpiCards.map((kpi) => (
                        <div
                            key={kpi.label}
                            onClick={() => onNavigate && onNavigate(kpi.page)}
                            className="crm-card card-hover cursor-pointer p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden group"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[var(--text-secondary)]">{kpi.label}</span>
                                <span
                                    className="w-8 h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                                    style={{
                                        backgroundColor: `color-mix(in srgb, ${kpi.accentVar} 14%, transparent)`,
                                        color: kpi.accentVar
                                    }}
                                >
                                    {kpi.icon}
                                </span>
                            </div>
                            <div className="text-2xl font-extrabold font-numbers text-[var(--text-primary)] mt-3 tracking-tight">
                                {kpi.value}
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-[var(--border-color)]">
                                <span className="text-[11px] text-[var(--text-secondary)]">{kpi.sub}</span>
                                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[var(--color-primary)]">
                                    {kpi.delta} <ArrowUpRight className="w-3 h-3" />
                                </span>
                            </div>
                        </div>
                    ))}
            </div>

            {/* 10 Dashboard Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue & Expense Overview */}
                {(visibleWidgets.revenue || visibleWidgets.expenses) && (
                    <div className="crm-card p-5 space-y-3">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Revenue &amp; Expense Overview</h3>
                                <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">Monthly cash inflow vs operating spend</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                                Monthly Comparison
                            </span>
                        </div>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={monthlySeries}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'var(--chart-tooltip-bg)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-primary)',
                                            borderRadius: 12,
                                            fontSize: 12
                                        }}
                                    />
                                    {visibleWidgets.revenue && <Area type="monotone" dataKey="revenue" stroke="#269B76" strokeWidth={2.2} fill="#269B76" fillOpacity={0.2} />}
                                    {visibleWidgets.expenses && <Area type="monotone" dataKey="expenses" stroke="#D95757" strokeWidth={2} fill="#D95757" fillOpacity={0.14} />}
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* Lead Overview */}
                {visibleWidgets.leads && (
                    <div className="crm-card p-5 space-y-3">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Lead Overview</h3>
                                <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">Distribution across funnel qualification stages</p>
                            </div>
                            <button onClick={() => onNavigate?.('leads')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer">
                                Open Leads →
                            </button>
                        </div>
                        <div className="h-64 flex flex-col sm:flex-row items-center gap-4">
                            <div className="w-full sm:w-[55%] h-48 sm:h-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={leadOverview} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                                            {leadOverview.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--chart-tooltip-bg)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                                borderRadius: 12,
                                                fontSize: 12
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex-1 w-full space-y-2.5 text-xs">
                                {leadOverview.map((l, i) => (
                                    <div key={l.name} className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="flex items-center gap-2 text-[var(--text-secondary)] font-medium">
                                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                                            {l.name}
                                        </span>
                                        <span className="font-bold text-[var(--text-primary)]">{l.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Sales Pipeline */}
                {visibleWidgets.pipeline && (
                    <div className="crm-card p-5 space-y-3">
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Sales Pipeline Stages</h3>
                                <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">Weighted deal volume by stage</p>
                            </div>
                            <button onClick={() => onNavigate?.('pipeline')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer">
                                Pipeline Board →
                            </button>
                        </div>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={pipelineOverview}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                    <XAxis dataKey="stage" stroke="var(--text-tertiary)" fontSize={10} />
                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'var(--chart-tooltip-bg)',
                                            borderColor: 'var(--border-color)',
                                            color: 'var(--text-primary)',
                                            borderRadius: 12,
                                            fontSize: 12
                                        }}
                                    />
                                    <Bar dataKey="value" fill="#269B76" radius={[8, 8, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* Project Overview + Payment Overview */}
                {(visibleWidgets.projects || visibleWidgets.payments) && (
                    <div className="crm-card p-5 space-y-5">
                        {visibleWidgets.projects && (
                            <div>
                                <div className="flex justify-between items-center mb-2.5">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Project Overview</h3>
                                    <button onClick={() => onNavigate?.('projects-all')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer">
                                        Projects →
                                    </button>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-secondary)]">Active Projects</span>
                                        <div className="text-xl font-extrabold text-[var(--color-primary)] mt-1">{kpis.activeProjects}</div>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-secondary)]">Completed Projects</span>
                                        <div className="text-xl font-extrabold text-[var(--color-success)] mt-1">{kpis.completedProjects}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                        {visibleWidgets.payments && (
                            <div>
                                <div className="flex justify-between items-center mb-2.5">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Payment &amp; Invoice Overview</h3>
                                    <button onClick={() => onNavigate?.('invoice')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer">
                                        Invoices →
                                    </button>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-secondary)]">Paid Invoices</span>
                                        <div className="text-xl font-extrabold text-[var(--color-success)] mt-1">{invoices.filter((i) => i.status === 'Paid').length}</div>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-secondary)]">Unpaid / Partial Invoices</span>
                                        <div className="text-xl font-extrabold text-[var(--color-warning)] mt-1">{invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status)).length}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Today's Meetings + Tasks */}
                {(visibleWidgets.meetings || visibleWidgets.tasks) && (
                    <div className="crm-card p-5 space-y-5">
                        {visibleWidgets.meetings && (
                            <div>
                                <div className="flex justify-between items-center mb-2.5">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
                                        <Calendar className="w-4 h-4 text-[var(--color-primary)]" /> Today&apos;s Meetings ({todaysMeetings.length})
                                    </h3>
                                    <button onClick={() => onNavigate?.('meetings')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer">
                                        View All
                                    </button>
                                </div>
                                {todaysMeetings.length === 0 ? (
                                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
                                        No meetings scheduled for today.
                                    </div>
                                ) : (
                                    <div className="space-y-1.5 text-xs">
                                        {todaysMeetings.slice(0, 3).map((m) => (
                                            <div key={m.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center text-[var(--text-primary)]">
                                                <span className="font-medium truncate">{m.title}</span>
                                                <span className="font-semibold text-[var(--color-primary)] shrink-0 ml-2">{m.startTime || 'Scheduled'}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {visibleWidgets.tasks && (
                            <div>
                                <div className="flex justify-between items-center mb-2.5">
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
                                        <CheckSquare className="w-4 h-4 text-[var(--color-secondary)]" /> Tasks Summary
                                    </h3>
                                    <button onClick={() => onNavigate?.('tasks')} className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer">
                                        Board
                                    </button>
                                </div>
                                <div className="flex gap-3 text-xs">
                                    <div className="flex-1 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-secondary)]">Pending / Active</span>
                                        <div className="text-lg font-extrabold text-[var(--color-warning)] mt-0.5">{pendingTasksCount}</div>
                                    </div>
                                    <div className="flex-1 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                        <span className="text-[var(--text-secondary)]">Completed</span>
                                        <div className="text-lg font-extrabold text-[var(--color-success)] mt-0.5">{completedTasksCount}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Upcoming Deadlines + Recent Activities */}
                {(visibleWidgets.activities || visibleWidgets.deadlines) && (
                    <div className="crm-card p-5 space-y-5">
                        {visibleWidgets.deadlines && (
                            <div>
                                <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-2.5 m-0">
                                    <AlertTriangle className="w-4 h-4 text-[var(--color-warning)]" /> Upcoming Deadlines
                                </h3>
                                {upcomingDeadlines.length === 0 ? (
                                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
                                        No upcoming deadlines.
                                    </div>
                                ) : (
                                    <div className="space-y-1.5 text-xs">
                                        {upcomingDeadlines.slice(0, 4).map((d, i) => (
                                            <div key={i} onClick={() => onNavigate?.(d.page)} className="cursor-pointer p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center hover:border-[var(--color-primary)]/40 transition-colors">
                                                <span className="text-[var(--text-primary)] truncate">
                                                    <strong className="text-[var(--color-primary)]">{d.type}:</strong> {d.title}
                                                </span>
                                                <span className={d.overdue ? 'text-[var(--color-danger)] font-semibold shrink-0 ml-2' : 'text-[var(--text-secondary)] shrink-0 ml-2'}>
                                                    {d.dueDate}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {visibleWidgets.activities && (
                            <div>
                                <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-2.5 m-0">
                                    <Activity className="w-4 h-4 text-[var(--color-primary)]" /> Recent BMS Activities
                                </h3>
                                <div className="space-y-1.5 text-xs">
                                    {recentActivities.length === 0 ? (
                                        <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
                                            No recent activities recorded yet.
                                        </div>
                                    ) : (
                                        recentActivities.slice(0, 4).map((a, i) => (
                                            <div key={i} onClick={() => onNavigate?.(a.page)} className="cursor-pointer p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between text-[var(--text-secondary)] hover:border-[var(--color-primary)]/40 transition-colors">
                                                <span className="truncate"><strong className="text-[var(--text-primary)]">{a.title}:</strong> {a.detail}</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
