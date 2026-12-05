import React, { useState, useEffect, useMemo } from 'react';
import DatePickerField from '../components/DatePickerField';
import { BarChart3, Download, Printer, CalendarClock } from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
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

const COLORS = ['#174C3C', '#269B76', '#D6A85F', '#3985B9', '#55B58D', '#D95757'];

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
            `SR WEBWORKS ${activeTab.toUpperCase()} Report`,
            `<div class="header"><div><div class="brand">BMS - SR WEBWORKS — Reports & Analytics (${activeTab.toUpperCase()})</div></div><div class="meta">Range: ${dateRange}<br/>Generated: ${new Date().toLocaleString()}</div></div>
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
        <div className="space-y-6 pb-12">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-premium flex items-center justify-center shadow-[var(--shadow-sm)] shrink-0">
                        <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold text-[var(--text-primary)] tracking-tight m-0">Reports &amp; Analytics</h1>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 mt-0.5">
                            Cross-module business intelligence, workload trends &amp; PDF/Excel exports
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <select value={dateRange} onChange={(e) => setDateRange(e.target.value as DateRangeKey)} className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="last_month">Last Month</option>
                        <option value="quarter">This Quarter</option>
                        <option value="year">This Year</option>
                        <option value="custom">Custom Date Range</option>
                    </select>
                    <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                        <option value="All">Dept: All</option>
                        <option>Development</option><option>Design</option><option>Sales</option><option>Marketing</option><option>Finance</option><option>HR</option>
                    </select>
                    <button onClick={exportCSV} className="crm-btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs">
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Excel/CSV
                    </button>
                    <button onClick={exportPDF} className="crm-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs">
                        <Printer className="w-3.5 h-3.5" /> Export PDF
                    </button>
                </div>
            </div>

            {dateRange === 'custom' && (
                <div className="crm-card flex flex-wrap gap-3 p-3.5 text-xs items-center">
                    <DatePickerField placeholder="Enter date" value={customFrom} onChange={(val) => setCustomFrom(val)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                    <span className="text-[var(--text-secondary)]">to</span>
                    <DatePickerField placeholder="Enter date" value={customTo} onChange={(val) => setCustomTo(val)} className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap" />
                </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                            activeTab === t.id
                                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="crm-card p-4">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">Total Revenue</div>
                    <div className="text-xl font-extrabold font-numbers text-[var(--color-primary)] mt-1">{formatINR(summary.totalRevenue)}</div>
                </div>
                <div className="crm-card p-4">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">Total Expenses</div>
                    <div className="text-xl font-extrabold font-numbers text-[var(--color-danger)] mt-1">{formatINR(summary.totalExpenses)}</div>
                </div>
                <div className="crm-card p-4">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">Net Profit</div>
                    <div className="text-xl font-extrabold font-numbers text-[var(--color-success)] mt-1">{formatINR(summary.netProfit)}</div>
                </div>
                <div className="crm-card p-4">
                    <div className="text-xs font-medium text-[var(--text-secondary)]">Outstanding Receivables</div>
                    <div className="text-xl font-extrabold font-numbers text-[var(--color-warning)] mt-1">{formatINR(summary.outstanding)}</div>
                </div>
            </div>

            {activeTab === 'employees' ? (
                <div className="crm-card p-5 space-y-4 overflow-x-auto">
                    <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Employee Operational Workload &amp; Delivery</h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-1 mb-0">Use these metrics to understand workload and operational performance across active deliveries.</p>
                    </div>
                    <table className="w-full text-left border-collapse text-xs min-w-[600px]">
                        <thead>
                            <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] uppercase text-[11px] bg-[var(--bg-elevated)]">
                                <th className="py-3 px-3">Employee</th>
                                <th className="py-3 px-3">Dept</th>
                                <th className="py-3 px-3">Assigned</th>
                                <th className="py-3 px-3">Completed</th>
                                <th className="py-3 px-3">Pending</th>
                                <th className="py-3 px-3">Overdue</th>
                                <th className="py-3 px-3">Projects</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                            {employeeWorkload.map((w, i) => (
                                <tr key={i} className="hover-row">
                                    <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">{w.name}</td>
                                    <td className="py-3 px-3 text-[var(--text-secondary)]">{w.department}</td>
                                    <td className="py-3 px-3 text-[var(--text-primary)]">{w.assigned}</td>
                                    <td className="py-3 px-3 font-semibold text-[var(--color-success)]">{w.completed}</td>
                                    <td className="py-3 px-3 text-[var(--text-primary)]">{w.pending}</td>
                                    <td className="py-3 px-3 font-semibold text-[var(--color-danger)]">{w.overdue}</td>
                                    <td className="py-3 px-3 font-semibold text-[var(--color-primary)]">{w.projects}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : activeTab === 'custom' ? (
                <div className="crm-card p-6 space-y-4 text-xs">
                    <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 m-0">
                        <CalendarClock className="w-4 h-4 text-[var(--color-primary)]" /> Schedule Recurring Automated Reports
                    </h3>
                    <div className="flex flex-wrap gap-3 items-center">
                        <select value={scheduleFreq} onChange={(e) => setScheduleFreq(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-color)] text-[var(--text-primary)]">
                            <option>Daily (8:00 AM)</option>
                            <option>Weekly (Monday 9:00 AM)</option>
                            <option>Monthly (1st of Month)</option>
                        </select>
                        <button onClick={exportPDF} className="crm-btn-primary px-4 py-2 text-xs">Download Report Snapshot</button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="crm-card p-5 space-y-3">
                        <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Cash Flow: Revenue vs Expenses ({activeTab.toUpperCase()})</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={monthlyCashFlow}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: 12, fontSize: 12 }} />
                                    <Area type="monotone" dataKey="revenue" stroke="#269B76" strokeWidth={2.2} fill="#269B76" fillOpacity={0.22} />
                                    <Area type="monotone" dataKey="expense" stroke="#D95757" strokeWidth={2} fill="#D95757" fillOpacity={0.14} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="crm-card p-5 space-y-3">
                        <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">BMS Distribution &amp; Funnel Health</h3>
                        <div className="h-64 flex flex-col sm:flex-row items-center gap-4">
                            <div className="w-full sm:w-[55%] h-48 sm:h-full">
                                <ResponsiveContainer width="100%" height="100%">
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
                                            paddingAngle={3}
                                        >
                                            {COLORS.map((c, i) => <Cell key={i} fill={c} />)}
                                        </Pie>
                                        <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: 12, fontSize: 12 }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex-1 w-full space-y-2 text-xs text-[var(--text-secondary)]">
                                <div className="flex justify-between py-1 border-b border-[var(--border-color)]"><span>Total Leads</span><strong className="text-[var(--text-primary)]">{leads.length}</strong></div>
                                <div className="flex justify-between py-1 border-b border-[var(--border-color)]"><span>Total Clients</span><strong className="text-[var(--text-primary)]">{clients.length}</strong></div>
                                <div className="flex justify-between py-1 border-b border-[var(--border-color)]"><span>Deals Won / Lost</span><strong className="text-[var(--color-primary)]">{summary.dealsWon} / {summary.dealsLost}</strong></div>
                                <div className="flex justify-between py-1 border-b border-[var(--border-color)]"><span>Active / Completed Projects</span><strong className="text-[var(--text-primary)]">{summary.activeProjects} / {summary.completedProjects}</strong></div>
                                <div className="flex justify-between py-1"><span>Services Catalog</span><strong className="text-[var(--text-primary)]">{services.length}</strong></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
