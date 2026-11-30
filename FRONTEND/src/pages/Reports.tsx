import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3, Download, Printer, CalendarClock } from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    BarChart,
    Bar,
    LineChart,
    Line,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid
} from 'recharts';
import api from '../utils/api';
import { formatINR, exportToExcelCSV, printDocumentHTML } from '../utils/rbac';

type ReportTab =
    | 'overview'
    | 'sales'
    | 'leads'
    | 'clients'
    | 'projects'
    | 'revenue'
    | 'expenses'
    | 'payments'
    | 'employees'
    | 'services'
    | 'custom';

type DateRangeKey = 'today' | 'yesterday' | 'week' | 'month' | 'last_month' | 'quarter' | 'year' | 'custom';

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

export default function Reports() {
    const [activeTab, setActiveTab] = useState<ReportTab>('overview');
    const [dateRange, setDateRange] = useState<DateRangeKey>('year');
    const [customFrom, setCustomFrom] = useState('2026-01-01');
    const [customTo, setCustomTo] = useState(new Date().toISOString().slice(0, 10));
    const [deptFilter, setDeptFilter] = useState('All');
    const [scheduleFreq, setScheduleFreq] = useState('Weekly (Monday 9:00 AM)');

    const [leads, setLeads] = useState<any[]>([]);
    const [clients, setClients] = useState<any[]>([]);
    const [deals, setDeals] = useState<any[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [expenses, setExpenses] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [payments, setPayments] = useState<any[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [services, setServices] = useState<any[]>([]);

    useEffect(() => {
        Promise.allSettled([
            api.get('/crm/leads'),
            api.get('/modules/clients'),
            api.get('/modules/deals'),
            api.get('/work/projects'),
            api.get('/work/tasks'),
            api.get('/finance/expenses'),
            api.get('/finance/invoices'),
            api.get('/finance/payments'),
            api.get('/admin/employees'),
            api.get('/modules/services')
        ]).then(([l, c, d, p, t, e, i, pay, emp, srv]) => {
            if (l.status === 'fulfilled') setLeads(l.value.data?.data || []);
            if (c.status === 'fulfilled') setClients(c.value.data?.data || []);
            if (d.status === 'fulfilled') setDeals(d.value.data?.data || []);
            if (p.status === 'fulfilled') setProjects(p.value.data?.data || []);
            if (t.status === 'fulfilled') setTasks(t.value.data?.data || []);
            if (e.status === 'fulfilled') setExpenses(e.value.data?.data || []);
            if (i.status === 'fulfilled') setInvoices(i.value.data?.data || []);
            if (pay.status === 'fulfilled') setPayments(pay.value.data?.data || []);
            if (emp.status === 'fulfilled') setEmployees(emp.value.data?.data || []);
            if (srv.status === 'fulfilled') setServices(srv.value.data?.data || []);
        });
    }, []);

    const summary = useMemo(() => {
        const totalRevenue = payments.filter((p) => p.status === 'Successful').reduce((s, p) => s + Number(p.amount || 0), 0);
        const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
        const netProfit = totalRevenue - totalExpenses;
        const dealsWon = deals.filter((d) => d.stage === 'Won').length;
        const dealsLost = deals.filter((d) => d.stage === 'Lost').length;
        const activeProjects = projects.filter((p) => p.status === 'Active').length;
        const completedProjects = projects.filter((p) => p.status === 'Completed' || (p.progress || 0) >= 100).length;
        const delayedProjects = projects.filter((p) => p.isDelayed).length;
        const outstanding = invoices.reduce((s, i) => s + Number(i.balanceAmount || 0), 0);
        return { totalRevenue, totalExpenses, netProfit, dealsWon, dealsLost, activeProjects, completedProjects, delayedProjects, outstanding };
    }, [payments, expenses, deals, projects, invoices]);

    const monthlyCashFlow = useMemo(() => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const arr = months.slice(0, new Date().getMonth() + 1).map((m) => ({ month: m, revenue: 0, expense: 0 }));
        payments.filter((p) => p.status === 'Successful').forEach((p) => {
            const idx = new Date(p.paymentDate || p.createdAt || Date.now()).getMonth();
            if (arr[idx]) arr[idx].revenue += Number(p.amount || 0);
        });
        expenses.forEach((e) => {
            const idx = new Date(e.expenseDate || e.createdAt || Date.now()).getMonth();
            if (arr[idx]) arr[idx].expense += Number(e.amount || 0);
        });
        return arr;
    }, [payments, expenses]);

    const employeeWorkload = useMemo(() => {
        const list = deptFilter === 'All' ? employees : employees.filter((e) => e.department === deptFilter);
        return list.map((emp) => {
            const first = (emp.fullName || '').toLowerCase().split(' ')[0];
            const assigned = tasks.filter((t) => (t.assignedTo || '').toLowerCase().includes(first));
            const completed = assigned.filter((t) => t.status === 'Completed').length;
            const overdue = assigned.filter((t) => t.isOverdue).length;
            const empProjects = projects.filter((p) => (p.projectManager || '').toLowerCase().includes(first) || (Array.isArray(p.teamMembers) && p.teamMembers.some((m: string) => m.toLowerCase().includes(first))));
            return {
                name: emp.fullName,
                department: emp.department,
                assigned: assigned.length,
                completed,
                pending: assigned.length - completed,
                overdue,
                projects: empProjects.length
            };
        });
    }, [employees, tasks, projects, deptFilter]);

    const exportCSV = () => {
        exportToExcelCSV(
            `nexora-report-${activeTab}`,
            ['Metric', 'Value'],
            [
                ['Total Revenue', summary.totalRevenue],
                ['Total Expenses', summary.totalExpenses],
                ['Net Profit', summary.netProfit],
                ['Total Leads', leads.length],
                ['Total Clients', clients.length],
                ['Deals Won', summary.dealsWon],
                ['Active Projects', summary.activeProjects],
                ['Completed Projects', summary.completedProjects],
                ['Outstanding Payments', summary.outstanding]
            ]
        );
    };

    const exportPDF = () => {
        printDocumentHTML(
            `NEXORA ${activeTab.toUpperCase()} Report`,
            `<div class="header"><div><div class="brand">NEXORA CRM — Reports & Analytics (${activeTab.toUpperCase()})</div></div><div class="meta">Range: ${dateRange}<br/>Generated: ${new Date().toLocaleString()}</div></div>
             <table><tbody>
               <tr><th>Total Revenue</th><td>${formatINR(summary.totalRevenue)}</td><th>Total Expenses</th><td>${formatINR(summary.totalExpenses)}</td></tr>
               <tr><th>Net Profit</th><td>${formatINR(summary.netProfit)}</td><th>Outstanding Invoices</th><td>${formatINR(summary.outstanding)}</td></tr>
               <tr><th>Total Leads</th><td>${leads.length}</td><th>Total Clients</th><td>${clients.length}</td></tr>
               <tr><th>Active Projects</th><td>${summary.activeProjects}</td><th>Completed Projects</th><td>${summary.completedProjects}</td></tr>
             </tbody></table>`
        );
    };

    const tabs: Array<{ id: ReportTab; label: string }> = [
        { id: 'overview', label: 'Overview' },
        { id: 'sales', label: 'Sales Analytics' },
        { id: 'leads', label: 'Lead Analytics' },
        { id: 'clients', label: 'Client Analytics' },
        { id: 'projects', label: 'Project Analytics' },
        { id: 'revenue', label: 'Revenue Analytics' },
        { id: 'expenses', label: 'Expense Analytics' },
        { id: 'payments', label: 'Payment Analytics' },
        { id: 'employees', label: 'Employee Performance' },
        { id: 'services', label: 'Service Analytics' },
        { id: 'custom', label: 'Custom Reports' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                        <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Reports & Analytics</h1>
                        <p className="text-sm text-slate-400">Cross-module business intelligence, workload trends & scheduled PDF/Excel exports</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select value={dateRange} onChange={(e) => setDateRange(e.target.value as DateRangeKey)} className="px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white">
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="last_month">Last Month</option>
                        <option value="quarter">This Quarter</option>
                        <option value="year">This Year</option>
                        <option value="custom">Custom Date Range</option>
                    </select>
                    <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white">
                        <option value="All">Dept: All</option>
                        <option>Development</option><option>Design</option><option>Sales</option><option>Marketing</option><option>Finance</option><option>HR</option>
                    </select>
                    <button onClick={exportCSV} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#11161F] border border-white/10 text-xs font-semibold text-slate-200"><Download className="w-3.5 h-3.5 text-indigo-400" /> Excel/CSV</button>
                    <button onClick={exportPDF} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"><Printer className="w-3.5 h-3.5" /> Export PDF</button>
                </div>
            </div>

            {dateRange === 'custom' && (
                <div className="flex gap-3 p-3 rounded-xl bg-[#0D1117] border border-white/10 text-xs items-center">
                    <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="px-2.5 py-1.5 rounded bg-[#11161F] border border-white/10 text-white" />
                    <span className="text-slate-400">to</span>
                    <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="px-2.5 py-1.5 rounded bg-[#11161F] border border-white/10 text-white" />
                </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {tabs.map((t) => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3 py-2 rounded-xl text-xs font-semibold border ${activeTab === t.id ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40' : 'bg-[#0D1117] text-slate-400 border-white/5 hover:text-white'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4"><div className="text-xs text-slate-400">Total Revenue</div><div className="text-xl font-bold text-indigo-300 mt-1">{formatINR(summary.totalRevenue)}</div></div>
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4"><div className="text-xs text-slate-400">Total Expenses</div><div className="text-xl font-bold text-rose-400 mt-1">{formatINR(summary.totalExpenses)}</div></div>
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4"><div className="text-xs text-slate-400">Net Profit</div><div className="text-xl font-bold text-emerald-400 mt-1">{formatINR(summary.netProfit)}</div></div>
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4"><div className="text-xs text-slate-400">Outstanding Receivables</div><div className="text-xl font-bold text-amber-400 mt-1">{formatINR(summary.outstanding)}</div></div>
            </div>

            {activeTab === 'employees' ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-4">
                    <div>
                        <h3 className="text-sm font-semibold text-white">Employee Operational Workload & Delivery</h3>
                        <p className="text-xs text-slate-400">Use these metrics to understand workload and operational performance, not as the sole basis for evaluating employees.</p>
                    </div>
                    <table className="w-full text-left border-collapse text-xs">
                        <thead><tr className="border-b border-white/10 text-slate-400 uppercase text-[11px]"><th className="py-2.5 px-3">Employee</th><th className="py-2.5 px-3">Dept</th><th className="py-2.5 px-3">Assigned</th><th className="py-2.5 px-3">Completed</th><th className="py-2.5 px-3">Pending</th><th className="py-2.5 px-3">Overdue</th><th className="py-2.5 px-3">Projects</th></tr></thead>
                        <tbody className="divide-y divide-white/5">
                            {employeeWorkload.map((w, i) => (
                                <tr key={i}><td className="py-2.5 px-3 font-semibold text-white">{w.name}</td><td className="py-2.5 px-3 text-slate-400">{w.department}</td><td className="py-2.5 px-3">{w.assigned}</td><td className="py-2.5 px-3 text-emerald-400">{w.completed}</td><td className="py-2.5 px-3">{w.pending}</td><td className="py-2.5 px-3 text-rose-400">{w.overdue}</td><td className="py-2.5 px-3 text-indigo-300">{w.projects}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : activeTab === 'custom' ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-6 space-y-4 text-xs">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2"><CalendarClock className="w-4 h-4 text-indigo-400" /> Schedule Recurring Automated Reports</h3>
                    <div className="flex flex-wrap gap-3 items-center">
                        <select value={scheduleFreq} onChange={(e) => setScheduleFreq(e.target.value)} className="px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-white">
                            <option>Daily (8:00 AM)</option>
                            <option>Weekly (Monday 9:00 AM)</option>
                            <option>Monthly (1st of Month)</option>
                        </select>
                        <button onClick={exportPDF} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Download Report Snapshot</button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-white">Cash Flow: Revenue vs Expenses ({activeTab.toUpperCase()})</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={monthlyCashFlow}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                                    <YAxis stroke="#94a3b8" fontSize={11} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0D1117', borderColor: '#334155', color: '#fff' }} />
                                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                                    <Area type="monotone" dataKey="expense" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.18} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-white">CRM Distribution & Funnel Health</h3>
                        <div className="h-64 flex items-center">
                            <ResponsiveContainer width="55%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={[
                                            { name: 'Leads', value: leads.length || 1 },
                                            { name: 'Clients', value: clients.length || 1 },
                                            { name: 'Deals Won', value: summary.dealsWon || 1 },
                                            { name: 'Active Projects', value: summary.activeProjects || 1 },
                                            { name: 'Services', value: services.length || 1 }
                                        ]}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={45}
                                        outerRadius={80}
                                    >
                                        {COLORS.map((c, i) => <Cell key={i} fill={c} />)}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#0D1117', borderColor: '#334155', color: '#fff' }} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex-1 space-y-2 text-xs text-slate-300">
                                <div className="flex justify-between"><span>Total Leads</span><strong className="text-white">{leads.length}</strong></div>
                                <div className="flex justify-between"><span>Total Clients</span><strong className="text-white">{clients.length}</strong></div>
                                <div className="flex justify-between"><span>Deals Won / Lost</span><strong className="text-indigo-300">{summary.dealsWon} / {summary.dealsLost}</strong></div>
                                <div className="flex justify-between"><span>Active / Completed Projects</span><strong className="text-white">{summary.activeProjects} / {summary.completedProjects}</strong></div>
                                <div className="flex justify-between"><span>Services Catalog</span><strong className="text-white">{services.length}</strong></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
