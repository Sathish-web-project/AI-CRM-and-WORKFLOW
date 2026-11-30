import React, { useState, useEffect, useMemo } from 'react';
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
    Activity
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
import { formatINR, exportToExcelCSV, printDocumentHTML } from '../utils/rbac';

type DateRangeFilter = 'today' | 'week' | 'month' | 'quarter' | 'year' | 'custom';
type PersonaView = 'admin' | 'manager' | 'employee';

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

const CHART_COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

export default function Dashboard({ onNavigate }: { onNavigate?: (page: Page) => void }) {
    const { profile } = useUser();
    const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Sathishkumar A';

    const [persona, setPersona] = useState<PersonaView>('admin');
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
        const now = new Date();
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

    // Persona scoping (Employee sees assigned items)
    const scopedTasks = useMemo(() => {
        const list = tasks.filter((t) => isWithinRange(t.dueDate || t.createdAt));
        if (persona === 'employee') {
            const first = currentUserName.toLowerCase().split(' ')[0];
            return list.filter((t) => (t.assignedTo || '').toLowerCase().includes(first));
        }
        return list;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tasks, persona, dateFilter, customFrom, customTo, currentUserName]);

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

    // Monthly Revenue vs Expenses chart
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

    // Lead Overview distribution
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

    // Pipeline stage breakdown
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
            `nexora-dashboard-${persona}-${dateFilter}`,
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
            'NEXORA Business Dashboard',
            `<div class="header"><div><div class="brand">NEXORA CRM — Executive Dashboard (${persona.toUpperCase()})</div></div><div class="meta">Range: ${dateFilter.toUpperCase()}<br/>Generated: ${new Date().toLocaleString()}</div></div>
             <table><tbody>
               <tr><th>Total Leads</th><td>${kpis.totalLeads}</td><th>Total Clients</th><td>${kpis.totalClients}</td></tr>
               <tr><th>Active Projects</th><td>${kpis.activeProjects}</td><th>Completed Projects</th><td>${kpis.completedProjects}</td></tr>
               <tr><th>Total Revenue</th><td>${formatINR(kpis.totalRevenue)}</td><th>Pending Payments</th><td>${formatINR(kpis.pendingPayments)}</td></tr>
               <tr><th>Total Expenses</th><td>${formatINR(kpis.totalExpenses)}</td><th>Conversion Rate</th><td>${kpis.conversionRate}%</td></tr>
             </tbody></table>`
        );
    };

    const kpiCards: Array<{ label: string; value: string | number; sub: string; icon: React.ReactNode; page: Page }> = [
        { label: 'Total Leads', value: kpis.totalLeads, sub: 'Inquiries received', icon: <Target className="w-4 h-4 text-indigo-400" />, page: 'leads' },
        { label: 'Total Clients', value: kpis.totalClients, sub: 'Registered clients', icon: <Users className="w-4 h-4 text-sky-400" />, page: 'clients' },
        { label: 'Active Projects', value: kpis.activeProjects, sub: 'Ongoing delivery', icon: <FolderKanban className="w-4 h-4 text-purple-400" />, page: 'projects-active' },
        { label: 'Completed Projects', value: kpis.completedProjects, sub: 'Delivered 100%', icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />, page: 'projects-completed' },
        { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), sub: 'Collected income', icon: <DollarSign className="w-4 h-4 text-indigo-400" />, page: 'payment' },
        { label: 'Pending Payments', value: formatINR(kpis.pendingPayments), sub: 'To be collected', icon: <Clock className="w-4 h-4 text-amber-400" />, page: 'invoice' },
        { label: 'Total Expenses', value: formatINR(kpis.totalExpenses), sub: 'Business spend', icon: <Receipt className="w-4 h-4 text-rose-400" />, page: 'expenses' },
        { label: 'Conversion Rate', value: `${kpis.conversionRate}%`, sub: 'Leads → Clients', icon: <TrendingUp className="w-4 h-4 text-cyan-400" />, page: 'reports' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {/* Top Header & Controls */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                        <LayoutDashboard className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">
                            {persona === 'admin' ? 'Admin Business Dashboard' : persona === 'manager' ? 'Manager Operations Dashboard' : 'My Employee Dashboard'}
                        </h1>
                        <p className="text-sm text-slate-400">Real-time CRM intelligence, financials, delivery health & AI insights</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Role Dashboard View */}
                    <div className="flex bg-[#0D1117] border border-white/10 rounded-xl p-1">
                        {(['admin', 'manager', 'employee'] as PersonaView[]).map((v) => (
                            <button
                                key={v}
                                onClick={() => setPersona(v)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                                    persona === v ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                {v}
                            </button>
                        ))}
                    </div>

                    <select
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value as DateRangeFilter)}
                        className="px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white"
                    >
                        <option value="today">Today</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="quarter">This Quarter</option>
                        <option value="year">This Year</option>
                        <option value="custom">Custom Date Range</option>
                    </select>

                    <button onClick={() => setShowCustomize((p) => !p)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#11161F] border border-white/10 text-xs font-semibold text-slate-200">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" /> Widgets
                    </button>
                    <button onClick={loadAll} className="p-2 rounded-xl bg-[#11161F] border border-white/10 text-slate-300 hover:text-white" title="Refresh KPIs">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    <button onClick={handleExportCSV} className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#11161F] border border-white/10 text-xs font-semibold text-slate-200">
                        <Download className="w-3.5 h-3.5 text-indigo-400" /> CSV
                    </button>
                    <button onClick={handleExportPDF} className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#11161F] border border-white/10 text-xs font-semibold text-slate-200">
                        <Printer className="w-3.5 h-3.5 text-indigo-400" /> PDF
                    </button>
                    <button onClick={generateAIInsights} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold">
                        <Sparkles className="w-3.5 h-3.5" /> AI Insights
                    </button>
                </div>
            </div>

            {dateFilter === 'custom' && (
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[#0D1117] border border-white/10 text-xs">
                    <span className="text-slate-400">From:</span>
                    <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2.5 py-1.5 rounded-lg bg-[#11161F] border border-white/10 text-white" />
                    <span className="text-slate-400">To:</span>
                    <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2.5 py-1.5 rounded-lg bg-[#11161F] border border-white/10 text-white" />
                </div>
            )}

            {showCustomize && (
                <div className="rounded-2xl border border-indigo-500/30 bg-[#11161F] p-4 flex flex-wrap gap-2">
                    <span className="text-xs font-semibold text-white w-full mb-1">Customize Dashboard Sections:</span>
                    {WIDGET_IDS.map((w) => (
                        <button
                            key={w.id}
                            onClick={() => toggleWidget(w.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                                visibleWidgets[w.id] ? 'bg-indigo-600/20 border-indigo-500/40 text-indigo-200' : 'bg-[#0D1117] border-white/10 text-slate-500'
                            }`}
                        >
                            {visibleWidgets[w.id] ? '✓ ' : ''}{w.label}
                        </button>
                    ))}
                </div>
            )}

            {aiInsightText && (
                <div className="rounded-2xl border border-purple-500/35 bg-gradient-to-r from-purple-500/15 via-indigo-500/10 to-transparent p-4 flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-purple-300 shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-200 leading-relaxed">
                        <strong className="text-white block mb-0.5">AI Business Insights & Recommended Actions</strong>
                        {aiInsightText}
                    </div>
                </div>
            )}

            {/* 8 KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {kpiCards.map((kpi) => (
                    <div
                        key={kpi.label}
                        onClick={() => onNavigate && onNavigate(kpi.page)}
                        className="cursor-pointer rounded-2xl border border-white/10 bg-[#11161F] p-4 hover:border-indigo-500/40 transition-all"
                    >
                        <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>{kpi.label}</span>
                            {kpi.icon}
                        </div>
                        <div className="text-2xl font-bold text-white mt-2">{kpi.value}</div>
                        <div className="text-[11px] text-slate-400 mt-1">{kpi.sub}</div>
                    </div>
                ))}
            </div>

            {/* 10 Dashboard Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 1 & 9: Revenue Overview + Expense Overview */}
                {(visibleWidgets.revenue || visibleWidgets.expenses) && (
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-white">Revenue & Expense Overview</h3>
                            <span className="text-xs text-indigo-300">Monthly Comparison</span>
                        </div>
                        <div className="h-60">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={monthlySeries}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                                    <YAxis stroke="#94a3b8" fontSize={11} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0D1117', borderColor: '#334155', color: '#fff' }} />
                                    {visibleWidgets.revenue && <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />}
                                    {visibleWidgets.expenses && <Area type="monotone" dataKey="expenses" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.18} />}
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* 2: Lead Overview */}
                {visibleWidgets.leads && (
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-white">Lead Overview</h3>
                            <button onClick={() => onNavigate?.('leads')} className="text-xs text-indigo-400 hover:underline">Open Leads →</button>
                        </div>
                        <div className="h-60 flex items-center">
                            <ResponsiveContainer width="55%" height="100%">
                                <PieChart>
                                    <Pie data={leadOverview} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>
                                        {leadOverview.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#0D1117', borderColor: '#334155', color: '#fff' }} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex-1 space-y-2 text-xs">
                                {leadOverview.map((l, i) => (
                                    <div key={l.name} className="flex justify-between text-slate-300">
                                        <span className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                                            {l.name}
                                        </span>
                                        <span className="font-bold text-white">{l.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* 3: Sales Pipeline */}
                {visibleWidgets.pipeline && (
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-white">Sales Pipeline Stages</h3>
                            <button onClick={() => onNavigate?.('pipeline')} className="text-xs text-indigo-400 hover:underline">Pipeline Board →</button>
                        </div>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={pipelineOverview}>
                                    <XAxis dataKey="stage" stroke="#94a3b8" fontSize={10} />
                                    <YAxis stroke="#94a3b8" fontSize={11} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0D1117', borderColor: '#334155', color: '#fff' }} />
                                    <Bar dataKey="value" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* 4 & 10: Project Overview + Payment Overview */}
                {(visibleWidgets.projects || visibleWidgets.payments) && (
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-4">
                        {visibleWidgets.projects && (
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="text-sm font-semibold text-white">Project Overview</h3>
                                    <button onClick={() => onNavigate?.('projects-all')} className="text-xs text-indigo-400 hover:underline">Projects →</button>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                        <span className="text-slate-400">Active Projects</span>
                                        <div className="text-lg font-bold text-indigo-300 mt-0.5">{kpis.activeProjects}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                        <span className="text-slate-400">Completed Projects</span>
                                        <div className="text-lg font-bold text-emerald-400 mt-0.5">{kpis.completedProjects}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                        {visibleWidgets.payments && (
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="text-sm font-semibold text-white">Payment & Invoice Overview</h3>
                                    <button onClick={() => onNavigate?.('invoice')} className="text-xs text-indigo-400 hover:underline">Invoices →</button>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                        <span className="text-slate-400">Paid Invoices</span>
                                        <div className="text-lg font-bold text-emerald-400 mt-0.5">{invoices.filter((i) => i.status === 'Paid').length}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                        <span className="text-slate-400">Unpaid / Partial Invoices</span>
                                        <div className="text-lg font-bold text-amber-400 mt-0.5">{invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status)).length}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 5 & 6: Today's Meetings + Today's Tasks */}
                {(visibleWidgets.meetings || visibleWidgets.tasks) && (
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-4">
                        {visibleWidgets.meetings && (
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Calendar className="w-4 h-4 text-indigo-400" /> Today&apos;s Meetings ({todaysMeetings.length})</h3>
                                    <button onClick={() => onNavigate?.('meetings')} className="text-xs text-indigo-400">View All</button>
                                </div>
                                {todaysMeetings.length === 0 ? (
                                    <p className="text-xs text-slate-500">No meetings scheduled for today.</p>
                                ) : (
                                    <div className="space-y-1.5 text-xs">
                                        {todaysMeetings.slice(0, 3).map((m) => (
                                            <div key={m.id} className="p-2.5 rounded-lg bg-[#0D1117] border border-white/5 flex justify-between text-slate-200">
                                                <span>{m.title}</span>
                                                <span className="text-indigo-300">{m.startTime || 'Scheduled'}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {visibleWidgets.tasks && (
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <h3 className="text-sm font-semibold text-white flex items-center gap-2"><CheckSquare className="w-4 h-4 text-purple-400" /> Tasks Summary</h3>
                                    <button onClick={() => onNavigate?.('tasks')} className="text-xs text-indigo-400">Board</button>
                                </div>
                                <div className="flex gap-3 text-xs">
                                    <div className="flex-1 p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                        <span className="text-slate-400">Pending / Active</span>
                                        <div className="text-base font-bold text-amber-300">{pendingTasksCount}</div>
                                    </div>
                                    <div className="flex-1 p-3 rounded-xl bg-[#0D1117] border border-white/10">
                                        <span className="text-slate-400">Completed</span>
                                        <div className="text-base font-bold text-emerald-400">{completedTasksCount}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 7 & 8: Recent Activities + Upcoming Deadlines */}
                {(visibleWidgets.activities || visibleWidgets.deadlines) && (
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-4">
                        {visibleWidgets.deadlines && (
                            <div>
                                <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-2"><AlertTriangle className="w-4 h-4 text-amber-400" /> Upcoming Deadlines</h3>
                                {upcomingDeadlines.length === 0 ? (
                                    <p className="text-xs text-slate-500">No upcoming deadlines.</p>
                                ) : (
                                    <div className="space-y-1.5 text-xs">
                                        {upcomingDeadlines.slice(0, 4).map((d, i) => (
                                            <div key={i} onClick={() => onNavigate?.(d.page)} className="cursor-pointer p-2.5 rounded-lg bg-[#0D1117] border border-white/5 flex justify-between hover:border-indigo-500/40">
                                                <span className="text-slate-200"><strong className="text-indigo-300">{d.type}:</strong> {d.title}</span>
                                                <span className={d.overdue ? 'text-rose-400 font-semibold' : 'text-slate-400'}>{d.dueDate}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {visibleWidgets.activities && (
                            <div>
                                <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-2"><Activity className="w-4 h-4 text-indigo-400" /> Recent CRM Activities</h3>
                                <div className="space-y-1.5 text-xs">
                                    {recentActivities.length === 0 ? (
                                        <p className="text-slate-500">No recent activities recorded yet.</p>
                                    ) : (
                                        recentActivities.slice(0, 4).map((a, i) => (
                                            <div key={i} onClick={() => onNavigate?.(a.page)} className="cursor-pointer p-2.5 rounded-lg bg-[#0D1117] border border-white/5 flex justify-between text-slate-300 hover:border-indigo-500/40">
                                                <span><strong className="text-white">{a.title}:</strong> {a.detail}</span>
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
