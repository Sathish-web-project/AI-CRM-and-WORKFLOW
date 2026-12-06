import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import DatePickerField from '../components/DatePickerField';
import {
    BarChart3,
    Download,
    Printer,
    CalendarClock,
    RefreshCw,
    IndianRupee,
    TrendingUp,
    TrendingDown,
    Target,
    Users,
    FolderKanban,
    CheckCircle2,
    AlertTriangle,
    CreditCard,
    Briefcase,
    Layers,
    SlidersHorizontal,
    BookmarkPlus,
    Trash2,
    RotateCcw,
    Clock
} from 'lucide-react';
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
    CartesianGrid,
    Legend
} from 'recharts';
import api from '../utils/api';
import { useUser } from '../UserContext';
import {
    formatINR,
    exportToExcelCSV,
    printDocumentHTML,
    hasModulePermission,
    canSeeFinancials,
    RolePermissionMatrix
} from '../utils/rbac';
import {
    KpiCard,
    ChartCard,
    AnalyticsDataTable,
    DateRangeKey,
    getDateBounds,
    getPreviousBounds,
    isDateInBounds,
    calcTrendPct,
    TableColumn
} from '../components/analytics/AnalyticsUI';
import type { Page } from '../App';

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

type CustomModuleKey =
    | 'leads'
    | 'clients'
    | 'deals'
    | 'projects'
    | 'tasks'
    | 'invoices'
    | 'payments'
    | 'expenses'
    | 'employees'
    | 'services';

interface SavedCustomReport {
    id: string;
    name: string;
    module: CustomModuleKey;
    columns: string[];
    statusFilter: string;
    groupBy: string;
    sortBy: string;
    createdAt: string;
}

interface ReportsProps {
    onNavigate?: (page: Page) => void;
    rbacPermissions?: RolePermissionMatrix | null;
    userRole?: string;
}

const COLORS = ['#269B76', '#174C3C', '#55B58D', '#D6A85F', '#3985B9', '#D95757'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TOOLTIP_STYLE = {
    backgroundColor: 'var(--chart-tooltip-bg)',
    borderColor: 'var(--border-color)',
    color: 'var(--text-primary)',
    borderRadius: 12,
    fontSize: 12
};

const CUSTOM_REPORT_COLUMNS: Record<CustomModuleKey, Array<{ key: string; label: string }>> = {
    leads: [
        { key: 'name', label: 'Lead Name' },
        { key: 'company', label: 'Company' },
        { key: 'source', label: 'Source' },
        { key: 'assignedEmployee', label: 'Assignee' },
        { key: 'status', label: 'Status' },
        { key: 'aiScore', label: 'AI Score' },
        { key: 'createdAt', label: 'Created Date' }
    ],
    clients: [
        { key: 'name', label: 'Client Name' },
        { key: 'companyName', label: 'Company' },
        { key: 'industry', label: 'Industry' },
        { key: 'clientType', label: 'Type' },
        { key: 'status', label: 'Status' },
        { key: 'assignedEmployee', label: 'Owner' }
    ],
    deals: [
        { key: 'title', label: 'Deal Title' },
        { key: 'clientName', label: 'Client' },
        { key: 'stage', label: 'Stage' },
        { key: 'value', label: 'Value (INR)' },
        { key: 'probability', label: 'Probability %' },
        { key: 'assignedEmployee', label: 'Owner' }
    ],
    projects: [
        { key: 'name', label: 'Project Name' },
        { key: 'client', label: 'Client' },
        { key: 'projectManager', label: 'Manager' },
        { key: 'status', label: 'Status' },
        { key: 'progress', label: 'Progress %' },
        { key: 'budget', label: 'Budget (INR)' },
        { key: 'dueDate', label: 'Deadline' }
    ],
    tasks: [
        { key: 'title', label: 'Task Title' },
        { key: 'assignedTo', label: 'Assignee' },
        { key: 'priority', label: 'Priority' },
        { key: 'status', label: 'Status' },
        { key: 'dueDate', label: 'Due Date' }
    ],
    invoices: [
        { key: 'invoiceNumber', label: 'Invoice #' },
        { key: 'clientName', label: 'Client' },
        { key: 'totalAmount', label: 'Total (INR)' },
        { key: 'paidAmount', label: 'Paid (INR)' },
        { key: 'balanceAmount', label: 'Balance (INR)' },
        { key: 'status', label: 'Status' },
        { key: 'dueDate', label: 'Due Date' }
    ],
    payments: [
        { key: 'paymentNumber', label: 'Payment #' },
        { key: 'clientName', label: 'Client' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'paymentMethod', label: 'Method' },
        { key: 'status', label: 'Status' },
        { key: 'paymentDate', label: 'Date' }
    ],
    expenses: [
        { key: 'expenseCode', label: 'Expense ID' },
        { key: 'title', label: 'Title' },
        { key: 'employee', label: 'Employee' },
        { key: 'category', label: 'Category' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'status', label: 'Approval' },
        { key: 'paymentStatus', label: 'Reimbursement' }
    ],
    employees: [
        { key: 'employeeCode', label: 'Employee ID' },
        { key: 'fullName', label: 'Full Name' },
        { key: 'department', label: 'Department' },
        { key: 'designation', label: 'Designation' },
        { key: 'status', label: 'Status' },
        { key: 'performanceScore', label: 'Performance %' }
    ],
    services: [
        { key: 'name', label: 'Service Name' },
        { key: 'category', label: 'Category' },
        { key: 'pricingModel', label: 'Pricing Model' },
        { key: 'startingPrice', label: 'Starting Price (INR)' },
        { key: 'status', label: 'Status' }
    ]
};

const STORAGE_KEY = 'nexora_saved_custom_reports_v1';

const statusBadgeClass = (status?: string) => {
    const s = String(status || '').toLowerCase();
    if (['active', 'completed', 'won', 'paid', 'successful', 'approved', 'converted', 'qualified', 'fully paid'].includes(s)) {
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
    if (['overdue', 'delayed', 'lost', 'failed', 'rejected', 'critical'].includes(s)) {
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
    if (['pending', 'on hold', 'in progress', 'partially paid', 'partial', 'on leave'].includes(s)) {
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
    return 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]';
};

export default function Reports({ onNavigate, rbacPermissions, userRole }: ReportsProps) {
    const { profile } = useUser();
    const effectiveRole = userRole || profile.role || 'Staff';
    const allowSalary = canSeeFinancials(effectiveRole);

    const [activeTab, setActiveTab] = useState<ReportTab>('overview');
    const [dateRange, setDateRange] = useState<DateRangeKey>('year');
    const [customFrom, setCustomFrom] = useState(`${new Date().getFullYear()}-01-01`);
    const [customTo, setCustomTo] = useState(new Date().toISOString().slice(0, 10));
    const [deptFilter, setDeptFilter] = useState('All');

    // Sub-tab interactive filters
    const [salesEmpFilter, setSalesEmpFilter] = useState('All');
    const [salesSourceFilter, setSalesSourceFilter] = useState('All');
    const [salesStageFilter, setSalesStageFilter] = useState('All');

    // Custom Reports state
    const [customModule, setCustomModule] = useState<CustomModuleKey>('invoices');
    const [customSelectedCols, setCustomSelectedCols] = useState<string[]>(
        CUSTOM_REPORT_COLUMNS.invoices.map((c) => c.key)
    );
    const [customStatusFilter, setCustomStatusFilter] = useState('All');
    const [customGroupBy, setCustomGroupBy] = useState('None');
    const [customSortBy, setCustomSortBy] = useState('createdAt');
    const [customReportName, setCustomReportName] = useState('');
    const [scheduleFreq, setScheduleFreq] = useState('Weekly (Monday 9:00 AM)');
    const [savedReports, setSavedReports] = useState<SavedCustomReport[]>(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });

    // Data & States
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorState, setErrorState] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setToast({ message, type });
        toastTimer.current = setTimeout(() => setToast(null), 4000);
    };

    useEffect(() => {
        return () => {
            if (toastTimer.current) clearTimeout(toastTimer.current);
        };
    }, []);

    const loadAllData = useCallback(
        async (silent = false) => {
            if (silent) setRefreshing(true);
            else setLoading(true);
            setErrorState(null);

            const canLeads = hasModulePermission(rbacPermissions, effectiveRole, 'Leads', 'view');
            const canContacts = hasModulePermission(rbacPermissions, effectiveRole, 'Contacts', 'view');
            const canProjects = hasModulePermission(rbacPermissions, effectiveRole, 'Projects', 'view');
            const canTasks = hasModulePermission(rbacPermissions, effectiveRole, 'Tasks', 'view');
            const canExpenses = hasModulePermission(rbacPermissions, effectiveRole, 'Expenses', 'view');
            const canInvoices = hasModulePermission(rbacPermissions, effectiveRole, 'Invoice', 'view');
            const canPayments = hasModulePermission(rbacPermissions, effectiveRole, 'Payment', 'view');
            const canEmployees = hasModulePermission(rbacPermissions, effectiveRole, 'Team Management', 'view');

            try {
                const results = await Promise.allSettled([
                    canLeads ? api.get('/crm/leads') : Promise.resolve({ data: { data: [] } }),
                    canContacts ? api.get('/modules/clients') : Promise.resolve({ data: { data: [] } }),
                    canLeads ? api.get('/modules/deals') : Promise.resolve({ data: { data: [] } }),
                    canProjects ? api.get('/work/projects') : Promise.resolve({ data: { data: [] } }),
                    canTasks ? api.get('/work/tasks') : Promise.resolve({ data: { data: [] } }),
                    canExpenses ? api.get('/finance/expenses') : Promise.resolve({ data: { data: [] } }),
                    canInvoices ? api.get('/finance/invoices') : Promise.resolve({ data: { data: [] } }),
                    canPayments ? api.get('/finance/payments') : Promise.resolve({ data: { data: [] } }),
                    canEmployees ? api.get('/admin/employees') : Promise.resolve({ data: { data: [] } }),
                    api.get('/modules/services')
                ]);

                const allRejected = results.every((r) => r.status === 'rejected');
                if (allRejected) {
                    setErrorState('Unable to load analytics data from the server. Please retry.');
                    return;
                }

                const [l, c, d, p, t, e, i, pay, emp, srv] = results;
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
            } catch {
                setErrorState('Unexpected error while gathering analytics data. Please retry.');
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [rbacPermissions, effectiveRole]
    );

    useEffect(() => {
        loadAllData(false);
    }, [loadAllData]);

    const bounds = useMemo(() => getDateBounds(dateRange, customFrom, customTo), [dateRange, customFrom, customTo]);
    const prevBounds = useMemo(() => getPreviousBounds(bounds), [bounds]);

    // Map employee names -> department for department scoping
    const empDeptByName = useMemo(() => {
        const map = new Map<string, string>();
        employees.forEach((e) => {
            if (e.fullName && e.department) {
                map.set(String(e.fullName).toLowerCase(), e.department);
                map.set(String(e.fullName).toLowerCase().split(' ')[0], e.department);
            }
        });
        return map;
    }, [employees]);

    const matchesDept = useCallback(
        (record: any, ownerFieldCandidates: string[] = ['assignedEmployee', 'assignedTo', 'projectManager', 'employee']) => {
            if (deptFilter === 'All') return true;
            if (record.department) return String(record.department) === deptFilter;
            for (const f of ownerFieldCandidates) {
                const owner = String(record[f] || '').toLowerCase();
                if (!owner) continue;
                const d = empDeptByName.get(owner) || empDeptByName.get(owner.split(' ')[0]);
                if (d) return d === deptFilter;
            }
            return false;
        },
        [deptFilter, empDeptByName]
    );

    const availableDepartments = useMemo(() => {
        const base = ['Development', 'Design', 'Sales', 'Marketing', 'Finance', 'HR', 'Management', 'Operations'];
        const fromEmp = employees.map((e) => e.department).filter(Boolean);
        return Array.from(new Set([...base, ...fromEmp]));
    }, [employees]);

    // Period-filtered & Department-filtered records
    const scoped = useMemo(() => {
        const fLeads = leads.filter((l) => isDateInBounds(l.createdAt || l.date, bounds) && matchesDept(l));
        const pLeads = leads.filter((l) => isDateInBounds(l.createdAt || l.date, prevBounds) && matchesDept(l));

        const fClients = clients.filter((c) => isDateInBounds(c.createdAt, bounds) && matchesDept(c));
        const pClients = clients.filter((c) => isDateInBounds(c.createdAt, prevBounds) && matchesDept(c));

        const fDeals = deals.filter((d) => isDateInBounds(d.createdAt || d.expectedCloseDate, bounds) && matchesDept(d));
        const pDeals = deals.filter((d) => isDateInBounds(d.createdAt || d.expectedCloseDate, prevBounds) && matchesDept(d));

        const fProjects = projects.filter(
            (p) => isDateInBounds(p.startDate || p.createdAt, bounds) && matchesDept(p)
        );
        const pProjects = projects.filter(
            (p) => isDateInBounds(p.startDate || p.createdAt, prevBounds) && matchesDept(p)
        );

        const fTasks = tasks.filter((t) => isDateInBounds(t.createdAt || t.startDate, bounds) && matchesDept(t));
        const pTasks = tasks.filter((t) => isDateInBounds(t.createdAt || t.startDate, prevBounds) && matchesDept(t));

        const fExpenses = expenses.filter(
            (e) => isDateInBounds(e.expenseDate || e.createdAt, bounds) && matchesDept(e)
        );
        const pExpenses = expenses.filter(
            (e) => isDateInBounds(e.expenseDate || e.createdAt, prevBounds) && matchesDept(e)
        );

        const fInvoices = invoices.filter(
            (i) => isDateInBounds(i.invoiceDate || i.createdAt, bounds) && matchesDept(i)
        );
        const pInvoices = invoices.filter(
            (i) => isDateInBounds(i.invoiceDate || i.createdAt, prevBounds) && matchesDept(i)
        );

        const fPayments = payments.filter(
            (p) => isDateInBounds(p.paymentDate || p.createdAt, bounds) && matchesDept(p)
        );
        const pPayments = payments.filter(
            (p) => isDateInBounds(p.paymentDate || p.createdAt, prevBounds) && matchesDept(p)
        );

        const fEmployees = deptFilter === 'All' ? employees : employees.filter((e) => e.department === deptFilter);

        return {
            fLeads,
            pLeads,
            fClients,
            pClients,
            fDeals,
            pDeals,
            fProjects,
            pProjects,
            fTasks,
            pTasks,
            fExpenses,
            pExpenses,
            fInvoices,
            pInvoices,
            fPayments,
            pPayments,
            fEmployees
        };
    }, [leads, clients, deals, projects, tasks, expenses, invoices, payments, employees, bounds, prevBounds, matchesDept, deptFilter]);

    // Comprehensive Business KPI Summary (zero fabrication, period-accurate)
    const summary = useMemo(() => {
        const revCurr = scoped.fPayments
            .filter((p) => p.status === 'Successful')
            .reduce((s, p) => s + Number(p.amount || 0), 0);
        const revPrev = scoped.pPayments
            .filter((p) => p.status === 'Successful')
            .reduce((s, p) => s + Number(p.amount || 0), 0);

        const expCurr = scoped.fExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
        const expPrev = scoped.pExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

        const profitCurr = revCurr - expCurr;
        const profitPrev = revPrev - expPrev;

        const outCurr = scoped.fInvoices.reduce((s, i) => s + Number(i.balanceAmount || 0), 0);
        const outPrev = scoped.pInvoices.reduce((s, i) => s + Number(i.balanceAmount || 0), 0);

        const convertedLeadsCurr = scoped.fLeads.filter((l) =>
            ['Converted', 'Won'].includes(String(l.status || ''))
        ).length;
        const convertedLeadsPrev = scoped.pLeads.filter((l) =>
            ['Converted', 'Won'].includes(String(l.status || ''))
        ).length;

        const activeClients = clients.filter((c) => c.status === 'Active' && matchesDept(c)).length;
        const activeProjects = projects.filter(
            (p) => p.status !== 'Completed' && p.status !== 'Cancelled' && (p.progress || 0) < 100 && matchesDept(p)
        ).length;
        const completedProjects = scoped.fProjects.filter(
            (p) => p.status === 'Completed' || (p.progress || 0) >= 100
        ).length;
        const completedProjectsPrev = scoped.pProjects.filter(
            (p) => p.status === 'Completed' || (p.progress || 0) >= 100
        ).length;

        const dealsWonCurr = scoped.fDeals.filter((d) => d.stage === 'Won');
        const dealsWonPrev = scoped.pDeals.filter((d) => d.stage === 'Won');
        const totalSalesCurr = dealsWonCurr.reduce((s, d) => s + Number(d.value || 0), 0);
        const totalSalesPrev = dealsWonPrev.reduce((s, d) => s + Number(d.value || 0), 0);

        const pendingPayCurr = scoped.fPayments
            .filter((p) => p.status === 'Pending')
            .reduce((s, p) => s + Number(p.amount || 0), 0);
        const pendingPayPrev = scoped.pPayments
            .filter((p) => p.status === 'Pending')
            .reduce((s, p) => s + Number(p.amount || 0), 0);

        return {
            totalRevenue: revCurr,
            revTrend: calcTrendPct(revCurr, revPrev),
            totalExpenses: expCurr,
            expTrend: calcTrendPct(expCurr, expPrev),
            netProfit: profitCurr,
            profitTrend: calcTrendPct(profitCurr, profitPrev),
            outstanding: outCurr,
            outTrend: calcTrendPct(outCurr, outPrev),
            totalLeads: scoped.fLeads.length,
            leadsTrend: calcTrendPct(scoped.fLeads.length, scoped.pLeads.length),
            convertedLeads: convertedLeadsCurr,
            convTrend: calcTrendPct(convertedLeadsCurr, convertedLeadsPrev),
            totalClients: scoped.fClients.length,
            clientsTrend: calcTrendPct(scoped.fClients.length, scoped.pClients.length),
            activeClients,
            activeProjects,
            completedProjects,
            compProjTrend: calcTrendPct(completedProjects, completedProjectsPrev),
            totalSales: totalSalesCurr,
            salesTrend: calcTrendPct(totalSalesCurr, totalSalesPrev),
            pendingPayments: pendingPayCurr,
            pendingPayTrend: calcTrendPct(pendingPayCurr, pendingPayPrev)
        };
    }, [scoped, clients, projects, matchesDept]);

    // Monthly Financials & Growth Trends (Jan..Current month or scoped months)
    const monthlyFinancials = useMemo(() => {
        const arr = MONTHS.map((m) => ({
            month: m,
            revenue: 0,
            expense: 0,
            profit: 0,
            leads: 0,
            clients: 0,
            projects: 0,
            sales: 0
        }));

        scoped.fPayments
            .filter((p) => p.status === 'Successful')
            .forEach((p) => {
                const dt = new Date(p.paymentDate || p.createdAt || '');
                if (!Number.isNaN(dt.getTime())) arr[dt.getMonth()].revenue += Number(p.amount || 0);
            });
        scoped.fExpenses.forEach((e) => {
            const dt = new Date(e.expenseDate || e.createdAt || '');
            if (!Number.isNaN(dt.getTime())) arr[dt.getMonth()].expense += Number(e.amount || 0);
        });
        scoped.fLeads.forEach((l) => {
            const dt = new Date(l.createdAt || '');
            if (!Number.isNaN(dt.getTime())) arr[dt.getMonth()].leads += 1;
        });
        scoped.fClients.forEach((c) => {
            const dt = new Date(c.createdAt || '');
            if (!Number.isNaN(dt.getTime())) arr[dt.getMonth()].clients += 1;
        });
        scoped.fProjects.forEach((p) => {
            const dt = new Date(p.startDate || p.createdAt || '');
            if (!Number.isNaN(dt.getTime())) arr[dt.getMonth()].projects += 1;
        });
        scoped.fDeals
            .filter((d) => d.stage === 'Won')
            .forEach((d) => {
                const dt = new Date(d.createdAt || d.expectedCloseDate || '');
                if (!Number.isNaN(dt.getTime())) arr[dt.getMonth()].sales += Number(d.value || 0);
            });

        arr.forEach((row) => {
            row.profit = row.revenue - row.expense;
        });

        const curMonth = new Date().getMonth();
        const activeMonths = arr.filter(
            (r, idx) =>
                idx <= curMonth || r.revenue > 0 || r.expense > 0 || r.leads > 0 || r.clients > 0 || r.projects > 0
        );
        return activeMonths.length > 0 ? activeMonths : arr.slice(0, curMonth + 1);
    }, [scoped]);

    // Sparkline arrays derived directly from monthly data
    const sparkRevenue = useMemo(() => monthlyFinancials.map((m) => m.revenue), [monthlyFinancials]);
    const sparkExpense = useMemo(() => monthlyFinancials.map((m) => m.expense), [monthlyFinancials]);
    const sparkProfit = useMemo(() => monthlyFinancials.map((m) => m.profit), [monthlyFinancials]);
    const sparkLeads = useMemo(() => monthlyFinancials.map((m) => m.leads), [monthlyFinancials]);
    const sparkClients = useMemo(() => monthlyFinancials.map((m) => m.clients), [monthlyFinancials]);
    const sparkProjects = useMemo(() => monthlyFinancials.map((m) => m.projects), [monthlyFinancials]);
    const sparkSales = useMemo(() => monthlyFinancials.map((m) => m.sales), [monthlyFinancials]);

    // Client financial rollups (shared across Client & Revenue Analytics)
    const clientFinancialRows = useMemo(() => {
        return clients
            .filter((c) => matchesDept(c))
            .map((c) => {
                const cNameLow = String(c.name || '').toLowerCase();
                const cProjCount = projects.filter(
                    (p) => String(p.client || '').toLowerCase() === cNameLow
                ).length;
                const cInvs = scoped.fInvoices.filter(
                    (i) => String(i.clientName || '').toLowerCase() === cNameLow
                );
                const cPays = scoped.fPayments.filter(
                    (p) => String(p.clientName || '').toLowerCase() === cNameLow && p.status === 'Successful'
                );
                const paidTotal = cPays.reduce((s, p) => s + Number(p.amount || 0), 0);
                const outstanding = cInvs.reduce((s, i) => s + Number(i.balanceAmount || 0), 0);
                return {
                    ...c,
                    totalProjects: cProjCount,
                    totalRevenue: paidTotal,
                    totalPayments: cPays.length,
                    outstandingBalance: outstanding,
                    lastActivity: String(c.updatedAt || c.createdAt || '').slice(0, 10) || '—'
                };
            })
            .sort((a, b) => b.totalRevenue - a.totalRevenue);
    }, [clients, projects, scoped.fInvoices, scoped.fPayments, matchesDept]);

    // Employee performance rollups
    const employeeWorkload = useMemo(() => {
        return scoped.fEmployees.map((emp) => {
            const first = String(emp.fullName || '').toLowerCase().split(' ')[0];
            const assigned = scoped.fTasks.filter((t) =>
                first ? String(t.assignedTo || '').toLowerCase().includes(first) : false
            );
            const completed = assigned.filter((t) => t.status === 'Completed').length;
            const overdue = assigned.filter((t) => t.isOverdue).length;
            const empProjects = projects.filter(
                (p) =>
                    first &&
                    (String(p.projectManager || '').toLowerCase().includes(first) ||
                        (Array.isArray(p.teamMembers) &&
                            p.teamMembers.some((m: string) => String(m).toLowerCase().includes(first))))
            );
            return {
                id: emp.id,
                name: emp.fullName,
                department: emp.department || 'General',
                designation: emp.designation || 'Member',
                status: emp.status || 'Active',
                assigned: assigned.length,
                completed,
                pending: assigned.length - completed,
                overdue,
                completionRate: assigned.length > 0 ? Math.round((completed / assigned.length) * 100) : 0,
                projects: empProjects.length,
                performanceScore: emp.performanceScore ?? 92
            };
        });
    }, [scoped.fEmployees, scoped.fTasks, projects]);

    // Revenue distribution breakdown (Projects vs Services vs General Invoices)
    const revenueDistributionData = useMemo(() => {
        let projRev = 0;
        let srvRev = 0;
        let otherRev = 0;
        scoped.fInvoices.forEach((inv) => {
            const paid = Number(inv.paidAmount || 0);
            if (paid <= 0) return;
            const pname = String(inv.projectName || '').toLowerCase();
            if (pname && pname !== 'general services' && pname !== 'general') projRev += paid;
            else if (pname === 'general services') srvRev += paid;
            else otherRev += paid;
        });
        if (projRev === 0 && srvRev === 0 && otherRev === 0 && summary.totalRevenue > 0) {
            otherRev = summary.totalRevenue;
        }
        return [
            { name: 'Projects', value: projRev },
            { name: 'Services', value: srvRev },
            { name: 'Other Receipts', value: otherRev }
        ].filter((x) => x.value > 0);
    }, [scoped.fInvoices, summary.totalRevenue]);

    const bmsDistributionData = useMemo(
        () =>
            [
                { name: 'Leads', value: scoped.fLeads.length },
                { name: 'Clients', value: clients.filter((c) => matchesDept(c)).length },
                { name: 'Active Projects', value: summary.activeProjects },
                { name: 'Completed Projects', value: summary.completedProjects },
                { name: 'Services', value: services.length }
            ].filter((x) => x.value > 0),
        [scoped.fLeads.length, clients, summary.activeProjects, summary.completedProjects, services.length, matchesDept]
    );

    // Filtered Sales Deals
    const filteredSalesDeals = useMemo(() => {
        return scoped.fDeals.filter((d) => {
            if (salesEmpFilter !== 'All' && String(d.assignedEmployee || '') !== salesEmpFilter) return false;
            if (salesSourceFilter !== 'All' && String(d.source || 'Direct') !== salesSourceFilter) return false;
            if (salesStageFilter !== 'All' && String(d.stage || '') !== salesStageFilter) return false;
            return true;
        });
    }, [scoped.fDeals, salesEmpFilter, salesSourceFilter, salesStageFilter]);

    // Custom report builder dataset
    const customDataset = useMemo(() => {
        const map: Record<CustomModuleKey, any[]> = {
            leads: scoped.fLeads,
            clients: clients.filter((c) => matchesDept(c)),
            deals: scoped.fDeals,
            projects: scoped.fProjects,
            tasks: scoped.fTasks,
            invoices: scoped.fInvoices,
            payments: scoped.fPayments,
            expenses: scoped.fExpenses,
            employees: scoped.fEmployees,
            services
        };
        let list = map[customModule] || [];
        if (customStatusFilter !== 'All') {
            list = list.filter(
                (r) => String(r.status || r.stage || '').toLowerCase() === customStatusFilter.toLowerCase()
            );
        }
        if (customSortBy) {
            list = [...list].sort((a, b) =>
                String(b[customSortBy] ?? '').localeCompare(String(a[customSortBy] ?? ''))
            );
        }
        return list;
    }, [customModule, customStatusFilter, customSortBy, scoped, clients, services, matchesDept]);

    const customGroupedSummary = useMemo(() => {
        if (customGroupBy === 'None') return [];
        const map = new Map<string, number>();
        customDataset.forEach((row) => {
            const k = String(row[customGroupBy] || 'Unspecified');
            map.set(k, (map.get(k) || 0) + 1);
        });
        return Array.from(map.entries()).map(([label, count]) => ({ label, count }));
    }, [customDataset, customGroupBy]);

    // Tab-specific CSV & PDF Exports
    const exportCSV = () => {
        try {
            if (activeTab === 'leads') {
                exportToExcelCSV(
                    `srwebworks-leads-${dateRange}`,
                    ['Lead Name', 'Company', 'Source', 'Assignee', 'Status', 'AI Score', 'Created Date'],
                    scoped.fLeads.map((l) => [
                        l.name || l.title || '',
                        l.company || '',
                        l.source || '',
                        l.assignedEmployee || '',
                        l.status || '',
                        l.aiScore ?? '',
                        String(l.createdAt || '').slice(0, 10)
                    ])
                );
            } else if (activeTab === 'clients') {
                exportToExcelCSV(
                    `srwebworks-clients-${dateRange}`,
                    ['Client Name', 'Company', 'Projects', 'Revenue (INR)', 'Payments', 'Outstanding (INR)', 'Status'],
                    clientFinancialRows.map((c) => [
                        c.name || '',
                        c.companyName || '',
                        c.totalProjects,
                        c.totalRevenue,
                        c.totalPayments,
                        c.outstandingBalance,
                        c.status || ''
                    ])
                );
            } else if (activeTab === 'projects') {
                exportToExcelCSV(
                    `srwebworks-projects-${dateRange}`,
                    ['Project', 'Client', 'Manager', 'Start Date', 'Deadline', 'Status', 'Budget', 'Progress %'],
                    scoped.fProjects.map((p) => [
                        p.name || '',
                        p.client || '',
                        p.projectManager || '',
                        String(p.startDate || '').slice(0, 10),
                        String(p.dueDate || '').slice(0, 10),
                        p.status || '',
                        p.budget || 0,
                        p.progress || 0
                    ])
                );
            } else if (activeTab === 'expenses') {
                exportToExcelCSV(
                    `srwebworks-expenses-${dateRange}`,
                    ['Expense ID', 'Employee', 'Category', 'Amount (INR)', 'Date', 'Approval Status', 'Reimbursement Status'],
                    scoped.fExpenses.map((e) => [
                        e.expenseCode || e.id || '',
                        e.employee || '',
                        e.category || '',
                        e.amount || 0,
                        String(e.expenseDate || e.createdAt || '').slice(0, 10),
                        e.status || '',
                        e.paymentStatus || ''
                    ])
                );
            } else if (activeTab === 'payments' || activeTab === 'revenue') {
                exportToExcelCSV(
                    `srwebworks-${activeTab}-${dateRange}`,
                    ['Payment #', 'Client', 'Method', 'Amount (INR)', 'Date', 'Status'],
                    scoped.fPayments.map((p) => [
                        p.paymentNumber || p.receiptNumber || '',
                        p.clientName || '',
                        p.paymentMethod || '',
                        p.amount || 0,
                        String(p.paymentDate || p.createdAt || '').slice(0, 10),
                        p.status || ''
                    ])
                );
            } else if (activeTab === 'employees') {
                exportToExcelCSV(
                    `srwebworks-employee-performance-${dateRange}`,
                    ['Employee', 'Department', 'Designation', 'Assigned', 'Completed', 'Pending', 'Overdue', 'Completion %', 'Projects'],
                    employeeWorkload.map((w) => [
                        w.name,
                        w.department,
                        w.designation,
                        w.assigned,
                        w.completed,
                        w.pending,
                        w.overdue,
                        w.completionRate,
                        w.projects
                    ])
                );
            } else if (activeTab === 'sales') {
                exportToExcelCSV(
                    `srwebworks-sales-${dateRange}`,
                    ['Deal Title', 'Client', 'Owner', 'Source', 'Stage', 'Value (INR)', 'Probability %'],
                    filteredSalesDeals.map((d) => [
                        d.title || '',
                        d.clientName || '',
                        d.assignedEmployee || '',
                        d.source || '',
                        d.stage || '',
                        d.value || 0,
                        d.probability || 0
                    ])
                );
            } else if (activeTab === 'services') {
                exportToExcelCSV(
                    `srwebworks-services-${dateRange}`,
                    ['Service', 'Category', 'Pricing Model', 'Starting Price (INR)', 'Status'],
                    services.map((s) => [s.name || '', s.category || '', s.pricingModel || '', s.startingPrice || 0, s.status || 'Active'])
                );
            } else if (activeTab === 'custom') {
                const headers = customSelectedCols.map(
                    (k) => CUSTOM_REPORT_COLUMNS[customModule].find((c) => c.key === k)?.label || k
                );
                exportToExcelCSV(
                    `srwebworks-custom-${customModule}`,
                    headers,
                    customDataset.map((row) => customSelectedCols.map((k) => row[k] ?? ''))
                );
            } else {
                exportToExcelCSV(
                    `srwebworks-overview-${dateRange}`,
                    ['Metric', 'Value'],
                    [
                        ['Reporting Period', bounds.label],
                        ['Department Filter', deptFilter],
                        ['Total Revenue (INR)', summary.totalRevenue],
                        ['Total Expenses (INR)', summary.totalExpenses],
                        ['Net Profit (INR)', summary.netProfit],
                        ['Outstanding Receivables (INR)', summary.outstanding],
                        ['Total Leads', summary.totalLeads],
                        ['Converted Leads', summary.convertedLeads],
                        ['Total Clients', summary.totalClients],
                        ['Active Clients', summary.activeClients],
                        ['Active Projects', summary.activeProjects],
                        ['Completed Projects', summary.completedProjects],
                        ['Total Won Sales (INR)', summary.totalSales],
                        ['Pending Payments (INR)', summary.pendingPayments]
                    ]
                );
            }
            showToast(`Exported ${activeTab} analytics report to Excel/CSV.`);
        } catch {
            showToast('Failed to export CSV report.', 'error');
        }
    };

    const exportPDF = () => {
        try {
            const tabTitle = activeTab.toUpperCase();
            let extraRowsHtml = '';
            if (activeTab === 'employees') {
                extraRowsHtml = `<h3>Employee Operational Workload</h3><table><thead><tr><th>Employee</th><th>Dept</th><th>Assigned</th><th>Completed</th><th>Overdue</th><th>Projects</th></tr></thead><tbody>${employeeWorkload
                    .slice(0, 25)
                    .map(
                        (w) =>
                            `<tr><td>${w.name}</td><td>${w.department}</td><td>${w.assigned}</td><td>${w.completed}</td><td>${w.overdue}</td><td>${w.projects}</td></tr>`
                    )
                    .join('')}</tbody></table>`;
            } else if (activeTab === 'expenses') {
                extraRowsHtml = `<h3>Expense Summary</h3><table><thead><tr><th>ID</th><th>Employee</th><th>Category</th><th>Amount</th><th>Status</th></tr></thead><tbody>${scoped.fExpenses
                    .slice(0, 25)
                    .map(
                        (e) =>
                            `<tr><td>${e.expenseCode || e.id || ''}</td><td>${e.employee || ''}</td><td>${e.category || ''}</td><td>${formatINR(e.amount)}</td><td>${e.status || ''}</td></tr>`
                    )
                    .join('')}</tbody></table>`;
            } else if (activeTab === 'projects') {
                extraRowsHtml = `<h3>Project Portfolio</h3><table><thead><tr><th>Project</th><th>Client</th><th>Manager</th><th>Status</th><th>Progress</th></tr></thead><tbody>${scoped.fProjects
                    .slice(0, 25)
                    .map(
                        (p) =>
                            `<tr><td>${p.name || ''}</td><td>${p.client || ''}</td><td>${p.projectManager || ''}</td><td>${p.status || ''}</td><td>${p.progress || 0}%</td></tr>`
                    )
                    .join('')}</tbody></table>`;
            } else {
                extraRowsHtml = `<h3>Monthly Financial Breakdown</h3><table><thead><tr><th>Month</th><th>Revenue</th><th>Expenses</th><th>Profit</th><th>Leads</th><th>Projects</th></tr></thead><tbody>${monthlyFinancials
                    .map(
                        (m) =>
                            `<tr><td>${m.month}</td><td>${formatINR(m.revenue)}</td><td>${formatINR(m.expense)}</td><td>${formatINR(m.profit)}</td><td>${m.leads}</td><td>${m.projects}</td></tr>`
                    )
                    .join('')}</tbody></table>`;
            }

            printDocumentHTML(
                `SR WEBWORKS ${tabTitle} Report`,
                `<div class="header"><div><div class="brand">SR WEBWORKS Enterprise BMS — Reports &amp; Analytics (${tabTitle})</div></div><div class="meta">Period: ${bounds.label}<br/>Department: ${deptFilter}<br/>Generated: ${new Date().toLocaleString()}</div></div>
                 <table><tbody>
                   <tr><th>Total Revenue</th><td>${formatINR(summary.totalRevenue)}</td><th>Total Expenses</th><td>${formatINR(summary.totalExpenses)}</td></tr>
                   <tr><th>Net Profit</th><td>${formatINR(summary.netProfit)}</td><th>Outstanding Receivables</th><td>${formatINR(summary.outstanding)}</td></tr>
                   <tr><th>Total Leads / Converted</th><td>${summary.totalLeads} / ${summary.convertedLeads}</td><th>Clients (Active)</th><td>${clients.length} (${summary.activeClients})</td></tr>
                   <tr><th>Active / Completed Projects</th><td>${summary.activeProjects} / ${summary.completedProjects}</td><th>Won Sales Value</th><td>${formatINR(summary.totalSales)}</td></tr>
                 </tbody></table>
                 ${extraRowsHtml}`
            );
            showToast(`Prepared printable SR WEBWORKS ${tabTitle} PDF report.`);
        } catch {
            showToast('Failed to generate PDF report.', 'error');
        }
    };

    const handleSaveCustomReport = () => {
        const title = customReportName.trim() || `${customModule.toUpperCase()} Report (${bounds.label})`;
        const entry: SavedCustomReport = {
            id: `cr-${Date.now()}`,
            name: title,
            module: customModule,
            columns: customSelectedCols,
            statusFilter: customStatusFilter,
            groupBy: customGroupBy,
            sortBy: customSortBy,
            createdAt: new Date().toISOString()
        };
        const next = [entry, ...savedReports];
        setSavedReports(next);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        setCustomReportName('');
        showToast(`Saved custom report "${title}".`);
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

    const resetGlobalFilters = () => {
        setDateRange('year');
        setDeptFilter('All');
        setSalesEmpFilter('All');
        setSalesSourceFilter('All');
        setSalesStageFilter('All');
    };

    return (
        <div className="space-y-6 pb-12 animate-slide-up">
            {toast && (
                <div
                    className={`fixed bottom-6 right-6 z-[10000] px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl flex items-center gap-2 ${
                        toast.type === 'error'
                            ? 'border-rose-500/40 text-rose-400'
                            : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                    }`}
                >
                    {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* 1. Analytics Header */}
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                        <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight m-0">
                            Reports &amp; Analytics
                        </h1>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 mt-0.5">
                            Business intelligence, performance insights, financial tracking and operational analytics.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="week">This Week</option>
                        <option value="month">This Month</option>
                        <option value="last_month">Last Month</option>
                        <option value="quarter">This Quarter</option>
                        <option value="last_quarter">Last Quarter</option>
                        <option value="year">This Year</option>
                        <option value="custom">Custom Date Range</option>
                    </select>
                    <select
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                        <option value="All">Select department (All)</option>
                        {availableDepartments.map((d) => (
                            <option key={d} value={d}>
                                {d}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => loadAllData(true)}
                        disabled={refreshing}
                        title="Refresh Analytics"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                    <button
                        type="button"
                        onClick={exportCSV}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--text-primary)]"
                    >
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Excel/CSV
                    </button>
                    <button
                        type="button"
                        onClick={exportPDF}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold"
                    >
                        <Printer className="w-3.5 h-3.5" /> Export PDF
                    </button>
                </div>
            </div>

            {dateRange === 'custom' && (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] flex flex-wrap gap-3 p-3.5 text-xs items-center">
                    <span className="font-semibold text-[var(--text-secondary)]">Custom Period:</span>
                    <DatePickerField
                        placeholder="Enter start date"
                        value={customFrom}
                        onChange={(val) => setCustomFrom(val)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap"
                    />
                    <span className="text-[var(--text-secondary)]">to</span>
                    <DatePickerField
                        placeholder="Enter end date"
                        value={customTo}
                        onChange={(val) => setCustomTo(val)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap"
                    />
                </div>
            )}

            {/* 2. Horizontally Scrollable Analytics Navigation Tabs */}
            <div className="overflow-x-auto pb-1">
                <div className="flex items-center gap-2 min-w-max border-b border-[var(--border-color)] pb-3">
                    {tabs.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all ${
                                activeTab === t.id
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                                    : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Loading Skeleton State */}
            {loading ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div key={i} className="h-28 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse p-4 space-y-3">
                                <div className="h-3 w-24 rounded bg-[var(--bg-elevated)]" />
                                <div className="h-6 w-32 rounded bg-[var(--bg-elevated)]" />
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="h-72 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse" />
                        <div className="h-72 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] animate-pulse" />
                    </div>
                </div>
            ) : errorState ? (
                <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] p-10 text-center space-y-3">
                    <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
                    <h3 className="text-base font-bold text-[var(--text-primary)]">Analytics Unavailable</h3>
                    <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">{errorState}</p>
                    <button
                        type="button"
                        onClick={() => loadAllData(false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold"
                    >
                        <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                </div>
            ) : (
                <>
                    {/* OVERVIEW TAB */}
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            {/* Financial KPIs (4) + Business Performance KPIs (8) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                <KpiCard
                                    title="Total Revenue"
                                    value={formatINR(summary.totalRevenue)}
                                    icon={<IndianRupee className="w-4 h-4" />}
                                    trend={summary.revTrend}
                                    subtitle={`vs prev • ${bounds.label}`}
                                    sparkData={sparkRevenue}
                                    valueColorClass="text-[var(--color-primary)]"
                                    tooltip="Verified Successful payment receipts collected in the selected period."
                                    onClick={() => setActiveTab('revenue')}
                                />
                                <KpiCard
                                    title="Total Expenses"
                                    value={formatINR(summary.totalExpenses)}
                                    icon={<TrendingDown className="w-4 h-4" />}
                                    trend={summary.expTrend}
                                    invertTrendColors
                                    subtitle={`${scoped.fExpenses.length} expense records`}
                                    sparkData={sparkExpense}
                                    valueColorClass="text-[var(--color-danger)]"
                                    tooltip="Recorded operational expenses & reimbursements in the selected period."
                                    onClick={() => setActiveTab('expenses')}
                                />
                                <KpiCard
                                    title="Net Profit"
                                    value={formatINR(summary.netProfit)}
                                    icon={<TrendingUp className="w-4 h-4" />}
                                    trend={summary.profitTrend}
                                    subtitle="Collected Revenue - Expenses"
                                    sparkData={sparkProfit}
                                    valueColorClass={summary.netProfit >= 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}
                                    tooltip="Operating surplus calculated from verified payments minus recorded expenses."
                                />
                                <KpiCard
                                    title="Outstanding Receivables"
                                    value={formatINR(summary.outstanding)}
                                    icon={<AlertTriangle className="w-4 h-4" />}
                                    trend={summary.outTrend}
                                    invertTrendColors
                                    subtitle={`${scoped.fInvoices.filter((i) => Number(i.balanceAmount || 0) > 0).length} open invoices`}
                                    valueColorClass="text-[var(--color-warning)]"
                                    tooltip="Click to view pending & overdue payment records."
                                    onClick={() => (onNavigate ? onNavigate('payment') : setActiveTab('payments'))}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <KpiCard
                                    title="Total Leads"
                                    value={summary.totalLeads}
                                    icon={<Target className="w-4 h-4" />}
                                    trend={summary.leadsTrend}
                                    subtitle={`In ${bounds.label}`}
                                    sparkData={sparkLeads}
                                    tooltip="Total leads captured in selected period."
                                    onClick={() => setActiveTab('leads')}
                                />
                                <KpiCard
                                    title="Converted Leads"
                                    value={summary.convertedLeads}
                                    icon={<CheckCircle2 className="w-4 h-4" />}
                                    trend={summary.convTrend}
                                    subtitle="Converted & Won"
                                    tooltip="Leads marked Converted or Won."
                                    onClick={() => (onNavigate ? onNavigate('leads') : setActiveTab('leads'))}
                                />
                                <KpiCard
                                    title="Total Clients"
                                    value={clients.length}
                                    icon={<Users className="w-4 h-4" />}
                                    trend={summary.clientsTrend}
                                    subtitle={`${scoped.fClients.length} added in period`}
                                    sparkData={sparkClients}
                                    tooltip="Total client organizations in CRM."
                                    onClick={() => setActiveTab('clients')}
                                />
                                <KpiCard
                                    title="Active Clients"
                                    value={summary.activeClients}
                                    icon={<Briefcase className="w-4 h-4" />}
                                    subtitle="Active engagement"
                                    tooltip="Clients with Active engagement status."
                                    onClick={() => setActiveTab('clients')}
                                />
                                <KpiCard
                                    title="Active Projects"
                                    value={summary.activeProjects}
                                    icon={<FolderKanban className="w-4 h-4" />}
                                    subtitle="In delivery"
                                    sparkData={sparkProjects}
                                    tooltip="Click to open active projects."
                                    onClick={() => (onNavigate ? onNavigate('projects-active') : setActiveTab('projects'))}
                                />
                                <KpiCard
                                    title="Completed Projects"
                                    value={summary.completedProjects}
                                    icon={<CheckCircle2 className="w-4 h-4" />}
                                    trend={summary.compProjTrend}
                                    subtitle={`Delivered • ${bounds.label}`}
                                    tooltip="Projects delivered in period."
                                    onClick={() => setActiveTab('projects')}
                                />
                                <KpiCard
                                    title="Total Sales"
                                    value={formatINR(summary.totalSales)}
                                    icon={<TrendingUp className="w-4 h-4" />}
                                    trend={summary.salesTrend}
                                    subtitle={`${scoped.fDeals.filter((d) => d.stage === 'Won').length} won deals`}
                                    sparkData={sparkSales}
                                    tooltip="Total Won deal value in period."
                                    onClick={() => setActiveTab('sales')}
                                />
                                <KpiCard
                                    title="Pending Payments"
                                    value={formatINR(summary.pendingPayments)}
                                    icon={<CreditCard className="w-4 h-4" />}
                                    trend={summary.pendingPayTrend}
                                    invertTrendColors
                                    subtitle={`${scoped.fPayments.filter((p) => p.status === 'Pending').length} awaiting settlement`}
                                    tooltip="Pending payment transactions awaiting settlement."
                                    onClick={() => setActiveTab('payments')}
                                />
                            </div>

                            {/* Charts A & B */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <ChartCard
                                    className="lg:col-span-2"
                                    title="A. Revenue vs Expenses"
                                    subtitle={`Monthly cash flow comparison (${bounds.label})`}
                                    isEmpty={monthlyFinancials.every((m) => m.revenue === 0 && m.expense === 0)}
                                    onClearFilters={resetGlobalFilters}
                                >
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={monthlyFinancials}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                                <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                                <Area type="monotone" name="Revenue" dataKey="revenue" stroke="#269B76" strokeWidth={2.2} fill="#269B76" fillOpacity={0.22} />
                                                <Area type="monotone" name="Expenses" dataKey="expense" stroke="#D95757" strokeWidth={2} fill="#D95757" fillOpacity={0.14} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </ChartCard>

                                <ChartCard
                                    title="B. Revenue Distribution"
                                    subtitle="Share by Projects, Services & Invoices"
                                    isEmpty={revenueDistributionData.length === 0}
                                >
                                    <div className="h-64 flex flex-col items-center justify-center">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={revenueDistributionData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                                                    {revenueDistributionData.map((_, i) => (
                                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </ChartCard>
                            </div>

                            {/* Charts C, D, E, F */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <ChartCard
                                    title="C. Business Performance Distribution"
                                    subtitle="CRM volume across Leads, Clients, Projects & Services"
                                    isEmpty={bmsDistributionData.length === 0}
                                >
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={bmsDistributionData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={82} paddingAngle={3}>
                                                    {bmsDistributionData.map((_, i) => (
                                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </ChartCard>

                                <ChartCard
                                    title="D. Monthly Financial Performance"
                                    subtitle="Revenue, Expenses & Net Profit by month"
                                    isEmpty={monthlyFinancials.every((m) => m.revenue === 0 && m.expense === 0)}
                                >
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={monthlyFinancials}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                                <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                                <Bar dataKey="revenue" name="Revenue" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="expense" name="Expenses" fill="#D95757" radius={[4, 4, 0, 0]} />
                                                <Bar dataKey="profit" name="Profit" fill="#55B58D" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </ChartCard>

                                <ChartCard
                                    title="E. Business Growth Trends"
                                    subtitle="Monthly Lead, Client & Project acquisition"
                                    isEmpty={monthlyFinancials.every((m) => m.leads === 0 && m.clients === 0 && m.projects === 0)}
                                >
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={monthlyFinancials}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                                <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                <Legend wrapperStyle={{ fontSize: 11 }} />
                                                <Line type="monotone" dataKey="leads" name="Leads" stroke="#269B76" strokeWidth={2} />
                                                <Line type="monotone" dataKey="clients" name="Clients" stroke="#D6A85F" strokeWidth={2} />
                                                <Line type="monotone" dataKey="projects" name="Projects" stroke="#3985B9" strokeWidth={2} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                </ChartCard>

                                <ChartCard
                                    title="F. Payment Collection Overview"
                                    subtitle="Invoice settlement status & receivables"
                                >
                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                        {[
                                            {
                                                label: 'Paid Invoices',
                                                val: scoped.fInvoices.filter((i) => i.status === 'Paid').length,
                                                sub: formatINR(scoped.fInvoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + Number(i.totalAmount || 0), 0)),
                                                color: 'text-emerald-400',
                                                page: 'invoice' as Page
                                            },
                                            {
                                                label: 'Pending Payments',
                                                val: scoped.fPayments.filter((p) => p.status === 'Pending').length,
                                                sub: formatINR(summary.pendingPayments),
                                                color: 'text-amber-400',
                                                page: 'payment' as Page
                                            },
                                            {
                                                label: 'Overdue Invoices',
                                                val: scoped.fInvoices.filter((i) => i.isOverdue).length,
                                                sub: formatINR(scoped.fInvoices.filter((i) => i.isOverdue).reduce((s, i) => s + Number(i.balanceAmount || 0), 0)),
                                                color: 'text-rose-400',
                                                page: 'invoice' as Page
                                            },
                                            {
                                                label: 'Outstanding Receivables',
                                                val: scoped.fInvoices.filter((i) => Number(i.balanceAmount || 0) > 0).length,
                                                sub: formatINR(summary.outstanding),
                                                color: 'text-[var(--color-primary)]',
                                                page: 'payment' as Page
                                            }
                                        ].map((box) => (
                                            <button
                                                key={box.label}
                                                type="button"
                                                onClick={() => onNavigate?.(box.page)}
                                                className="text-left p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 transition-colors"
                                            >
                                                <div className="text-[var(--text-secondary)]">{box.label}</div>
                                                <div className={`text-xl font-bold mt-1 ${box.color}`}>{box.val}</div>
                                                <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{box.sub}</div>
                                            </button>
                                        ))}
                                    </div>
                                </ChartCard>
                            </div>
                        </div>
                    )}

                    {/* SALES ANALYTICS */}
                    {activeTab === 'sales' && (() => {
                        const wonDeals = filteredSalesDeals.filter((d) => d.stage === 'Won');
                        const lostDeals = filteredSalesDeals.filter((d) => d.stage === 'Lost');
                        const openDeals = filteredSalesDeals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
                        const wonVal = wonDeals.reduce((s, d) => s + Number(d.value || 0), 0);
                        const pipeVal = openDeals.reduce((s, d) => s + Number(d.value || 0), 0);
                        const avgDeal = filteredSalesDeals.length > 0 ? Math.round(filteredSalesDeals.reduce((s, d) => s + Number(d.value || 0), 0) / filteredSalesDeals.length) : 0;
                        const convRate = filteredSalesDeals.length > 0 ? Math.round((wonDeals.length / filteredSalesDeals.length) * 100) : 0;

                        const stages = ['New Inquiry', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];
                        const stageDist = stages.map((st) => ({
                            stage: st,
                            count: filteredSalesDeals.filter((d) => d.stage === st).length,
                            value: filteredSalesDeals.filter((d) => d.stage === st).reduce((s, d) => s + Number(d.value || 0), 0)
                        }));

                        const bySourceMap = new Map<string, number>();
                        filteredSalesDeals.forEach((d) => {
                            const src = d.source || 'Direct';
                            bySourceMap.set(src, (bySourceMap.get(src) || 0) + Number(d.value || 0));
                        });
                        const bySource = Array.from(bySourceMap.entries()).map(([name, value]) => ({ name, value }));

                        const salesEmps = Array.from(new Set(scoped.fDeals.map((d) => d.assignedEmployee).filter(Boolean)));
                        const salesSources = Array.from(new Set(scoped.fDeals.map((d) => d.source || 'Direct')));

                        const dealColumns: TableColumn<any>[] = [
                            { key: 'title', label: 'Deal Title', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.title}</span>, sortValue: (r) => r.title || '' },
                            { key: 'clientName', label: 'Client', render: (r) => r.clientName || '—', sortValue: (r) => r.clientName || '' },
                            { key: 'assignedEmployee', label: 'Sales Owner', render: (r) => r.assignedEmployee || 'Unassigned', sortValue: (r) => r.assignedEmployee || '' },
                            { key: 'source', label: 'Source', render: (r) => r.source || 'Direct', sortValue: (r) => r.source || '' },
                            {
                                key: 'stage',
                                label: 'Stage',
                                render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.stage)}`}>{r.stage}</span>,
                                sortValue: (r) => r.stage || ''
                            },
                            { key: 'value', label: 'Value', align: 'right', render: (r) => <span className="font-semibold text-[var(--color-primary)]">{formatINR(r.value)}</span>, sortValue: (r) => Number(r.value || 0) },
                            { key: 'probability', label: 'Prob %', align: 'right', render: (r) => `${r.probability ?? 0}%`, sortValue: (r) => Number(r.probability || 0) }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
                                    <SlidersHorizontal className="w-4 h-4 text-[var(--color-primary)]" />
                                    <select value={salesEmpFilter} onChange={(e) => setSalesEmpFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                        <option value="All">Select sales employee (All)</option>
                                        {salesEmps.map((e) => <option key={e} value={e}>{e}</option>)}
                                    </select>
                                    <select value={salesSourceFilter} onChange={(e) => setSalesSourceFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                        <option value="All">Select lead source (All)</option>
                                        {salesSources.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                    <select value={salesStageFilter} onChange={(e) => setSalesStageFilter(e.target.value)} className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                        <option value="All">Select deal status (All)</option>
                                        {stages.map((st) => <option key={st} value={st}>{st}</option>)}
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Sales (Won)" value={formatINR(wonVal)} icon={<IndianRupee className="w-4 h-4" />} trend={summary.salesTrend} tooltip="Sum of Won deal values." />
                                    <KpiCard title="Total Deals" value={filteredSalesDeals.length} icon={<Target className="w-4 h-4" />} tooltip="All deals in selected filters." />
                                    <KpiCard title="Won / Lost Deals" value={`${wonDeals.length} / ${lostDeals.length}`} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Closed deals count." />
                                    <KpiCard title="Conversion Rate" value={`${convRate}%`} icon={<TrendingUp className="w-4 h-4" />} tooltip="Won deals percentage." />
                                    <KpiCard title="Average Deal Value" value={formatINR(avgDeal)} icon={<BarChart3 className="w-4 h-4" />} tooltip="Mean value per deal." />
                                    <KpiCard title="Sales Pipeline Value" value={formatINR(pipeVal)} icon={<Layers className="w-4 h-4" />} tooltip="Total open deal value." onClick={() => onNavigate?.('pipeline')} />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Sales Conversion Funnel & Stage Distribution" isEmpty={filteredSalesDeals.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={stageDist}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="stage" stroke="var(--text-tertiary)" fontSize={10} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="count" name="Deals" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Sales Value by Lead Source" isEmpty={bySource.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={bySource} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                                                        {bySource.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    </Pie>
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Sales Deals Breakdown"
                                    subtitle="Click any deal row to inspect in Sales Pipeline"
                                    rows={filteredSalesDeals}
                                    columns={dealColumns}
                                    onRowClick={() => onNavigate?.('pipeline')}
                                    onExportRows={(rows) =>
                                        exportToExcelCSV(
                                            'sales-deals-selection',
                                            ['Deal', 'Client', 'Stage', 'Value'],
                                            rows.map((r) => [r.title, r.clientName || '', r.stage, r.value || 0])
                                        )
                                    }
                                />
                            </div>
                        );
                    })()}

                    {/* LEAD ANALYTICS */}
                    {activeTab === 'leads' && (() => {
                        const newLeads = scoped.fLeads.filter((l) => l.status === 'New').length;
                        const qualLeads = scoped.fLeads.filter((l) => l.status === 'Qualified').length;
                        const convLeads = scoped.fLeads.filter((l) => ['Converted', 'Won'].includes(String(l.status || ''))).length;
                        const lostLeads = scoped.fLeads.filter((l) => l.status === 'Lost').length;
                        const pendingFollow = scoped.fLeads.filter((l) => l.nextFollowUp && l.status !== 'Converted' && l.status !== 'Lost').length;
                        const todayIso = new Date().toISOString().slice(0, 10);
                        const overdueFollow = scoped.fLeads.filter((l) => l.nextFollowUp && String(l.nextFollowUp).slice(0, 10) < todayIso && l.status !== 'Converted' && l.status !== 'Lost').length;
                        const leadConvRate = scoped.fLeads.length > 0 ? Math.round((convLeads / scoped.fLeads.length) * 100) : 0;

                        const srcMap = new Map<string, number>();
                        const stMap = new Map<string, number>();
                        scoped.fLeads.forEach((l) => {
                            const s = l.source || 'Direct';
                            srcMap.set(s, (srcMap.get(s) || 0) + 1);
                            const st = l.status || 'New';
                            stMap.set(st, (stMap.get(st) || 0) + 1);
                        });
                        const sourceData = Array.from(srcMap.entries()).map(([name, value]) => ({ name, value }));
                        const statusData = Array.from(stMap.entries()).map(([name, value]) => ({ name, value }));

                        const leadCols: TableColumn<any>[] = [
                            { key: 'name', label: 'Lead Name', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.name || r.title || 'Unnamed'}</span>, sortValue: (r) => r.name || r.title || '' },
                            { key: 'company', label: 'Company', render: (r) => r.company || 'Individual', sortValue: (r) => r.company || '' },
                            { key: 'source', label: 'Source', render: (r) => r.source || 'Direct', sortValue: (r) => r.source || '' },
                            { key: 'assignedEmployee', label: 'Assigned Employee', render: (r) => r.assignedEmployee || 'Unassigned', sortValue: (r) => r.assignedEmployee || '' },
                            { key: 'status', label: 'Lead Status', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.status)}`}>{r.status || 'New'}</span>, sortValue: (r) => r.status || '' },
                            { key: 'createdAt', label: 'Created Date', render: (r) => String(r.createdAt || '').slice(0, 10) || '—', sortValue: (r) => r.createdAt || '' },
                            { key: 'lastFollowUp', label: 'Last Follow-up', render: (r) => String(r.lastFollowUp || '').slice(0, 10) || '—', sortValue: (r) => r.lastFollowUp || '' },
                            { key: 'nextFollowUp', label: 'Next Follow-up', render: (r) => String(r.nextFollowUp || '').slice(0, 10) || '—', sortValue: (r) => r.nextFollowUp || '' },
                            { key: 'conversionStatus', label: 'Conversion', render: (r) => (['Converted', 'Won'].includes(r.status) ? 'Converted' : 'In Pipeline'), sortValue: (r) => r.status || '' }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Leads" value={scoped.fLeads.length} icon={<Target className="w-4 h-4" />} trend={summary.leadsTrend} sparkData={sparkLeads} tooltip="Total leads in period." />
                                    <KpiCard title="New / Qualified" value={`${newLeads} / ${qualLeads}`} icon={<TrendingUp className="w-4 h-4" />} tooltip="New inquiries vs Qualified leads." />
                                    <KpiCard title="Converted / Lost" value={`${convLeads} / ${lostLeads}`} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Converted vs Lost count." />
                                    <KpiCard title="Conversion Rate" value={`${leadConvRate}%`} icon={<BarChart3 className="w-4 h-4" />} tooltip="Percentage of leads converted." />
                                    <KpiCard title="Follow-ups Pending" value={pendingFollow} icon={<Clock className="w-4 h-4" />} tooltip="Scheduled lead follow-ups." />
                                    <KpiCard title="Overdue Follow-ups" value={overdueFollow} icon={<AlertTriangle className="w-4 h-4" />} valueColorClass={overdueFollow > 0 ? 'text-rose-400' : 'text-emerald-400'} tooltip="Follow-ups past due date." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Lead Acquisition Trends" isEmpty={monthlyFinancials.every((m) => m.leads === 0)}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={monthlyFinancials}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Area type="monotone" dataKey="leads" name="Leads" stroke="#269B76" fill="#269B76" fillOpacity={0.22} />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Lead Source & Status Breakdown" isEmpty={sourceData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={statusData}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="value" name="Leads" fill="#55B58D" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Lead Performance Records"
                                    subtitle="Click any row to navigate to Leads module"
                                    rows={scoped.fLeads}
                                    columns={leadCols}
                                    onRowClick={() => onNavigate?.('leads')}
                                    onExportRows={(rows) =>
                                        exportToExcelCSV(
                                            'lead-performance-selection',
                                            ['Name', 'Company', 'Source', 'Status'],
                                            rows.map((r) => [r.name || r.title || '', r.company || '', r.source || '', r.status || 'New'])
                                        )
                                    }
                                />
                            </div>
                        );
                    })()}

                    {/* CLIENT ANALYTICS */}
                    {activeTab === 'clients' && (() => {
                        const inactiveClients = clients.filter((c) => c.status !== 'Active' && matchesDept(c)).length;
                        const highValueClients = clientFinancialRows.filter((c) => c.totalRevenue >= 50000).length;
                        const repeatClients = clientFinancialRows.filter((c) => c.totalProjects > 1 || c.totalPayments > 1).length;
                        const totalClientOut = clientFinancialRows.reduce((s, c) => s + c.outstandingBalance, 0);

                        const indMap = new Map<string, number>();
                        clients.filter((c) => matchesDept(c)).forEach((c) => {
                            const ind = c.industry || 'General';
                            indMap.set(ind, (indMap.get(ind) || 0) + 1);
                        });
                        const industryData = Array.from(indMap.entries()).map(([name, value]) => ({ name, value }));

                        const clientCols: TableColumn<any>[] = [
                            { key: 'name', label: 'Client Name', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>, sortValue: (r) => r.name || '' },
                            { key: 'companyName', label: 'Company', render: (r) => r.companyName || '—', sortValue: (r) => r.companyName || '' },
                            { key: 'totalProjects', label: 'Total Projects', align: 'right', render: (r) => r.totalProjects, sortValue: (r) => r.totalProjects },
                            { key: 'totalRevenue', label: 'Total Revenue', align: 'right', render: (r) => <span className="font-semibold text-[var(--color-primary)]">{formatINR(r.totalRevenue)}</span>, sortValue: (r) => r.totalRevenue },
                            { key: 'totalPayments', label: 'Payments', align: 'right', render: (r) => r.totalPayments, sortValue: (r) => r.totalPayments },
                            { key: 'outstandingBalance', label: 'Outstanding', align: 'right', render: (r) => <span className={r.outstandingBalance > 0 ? 'text-amber-400 font-semibold' : ''}>{formatINR(r.outstandingBalance)}</span>, sortValue: (r) => r.outstandingBalance },
                            { key: 'lastActivity', label: 'Last Activity', render: (r) => r.lastActivity, sortValue: (r) => r.lastActivity },
                            { key: 'status', label: 'Status', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.status)}`}>{r.status || 'Active'}</span>, sortValue: (r) => r.status || '' }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Clients" value={clients.length} icon={<Users className="w-4 h-4" />} trend={summary.clientsTrend} sparkData={sparkClients} tooltip="Total client profiles." />
                                    <KpiCard title="Active / Inactive" value={`${summary.activeClients} / ${inactiveClients}`} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Active vs Inactive client accounts." />
                                    <KpiCard title="New Clients (Period)" value={scoped.fClients.length} icon={<TrendingUp className="w-4 h-4" />} tooltip="Clients onboarded in selected period." />
                                    <KpiCard title="High-Value / Repeat" value={`${highValueClients} / ${repeatClients}`} icon={<Briefcase className="w-4 h-4" />} tooltip="High-revenue & repeat-engagement clients." />
                                    <KpiCard title="Outstanding Client Balances" value={formatINR(totalClientOut)} icon={<IndianRupee className="w-4 h-4" />} valueColorClass="text-amber-400" tooltip="Unpaid invoice balance across clients." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Top Clients by Revenue" isEmpty={clientFinancialRows.filter((c) => c.totalRevenue > 0).length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={clientFinancialRows.slice(0, 6)}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="totalRevenue" name="Revenue" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Client Distribution by Industry" isEmpty={industryData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={industryData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                                                        {industryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    </Pie>
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Top Performing Clients"
                                    subtitle="Click any client row to open Clients module"
                                    rows={clientFinancialRows}
                                    columns={clientCols}
                                    onRowClick={() => onNavigate?.('clients')}
                                    onExportRows={(rows) =>
                                        exportToExcelCSV(
                                            'top-clients-selection',
                                            ['Client', 'Projects', 'Revenue', 'Outstanding', 'Status'],
                                            rows.map((r) => [r.name, r.totalProjects, r.totalRevenue, r.outstandingBalance, r.status || 'Active'])
                                        )
                                    }
                                />
                            </div>
                        );
                    })()}

                    {/* PROJECT ANALYTICS */}
                    {activeTab === 'projects' && (() => {
                        const onHold = scoped.fProjects.filter((p) => p.status === 'On Hold').length;
                        const pendingProj = scoped.fProjects.filter((p) => p.status === 'Not Started' || p.status === 'Pending').length;
                        const delayed = scoped.fProjects.filter((p) => p.isDelayed).length;
                        const compRate = scoped.fProjects.length > 0 ? Math.round((summary.completedProjects / scoped.fProjects.length) * 100) : 0;

                        const projStatusData = [
                            { name: 'Active', value: scoped.fProjects.filter((p) => p.status === 'Active').length },
                            { name: 'Completed', value: summary.completedProjects },
                            { name: 'Pending', value: pendingProj },
                            { name: 'On Hold', value: onHold },
                            { name: 'Delayed', value: delayed }
                        ].filter((x) => x.value > 0);

                        const budgetVsCost = scoped.fProjects.slice(0, 8).map((p) => ({
                            name: String(p.name || 'Project').slice(0, 16),
                            budget: Number(p.budget || 0),
                            actualCost: Number(p.actualCost || p.spentBudget || 0)
                        }));

                        const projCols: TableColumn<any>[] = [
                            { key: 'name', label: 'Project Name', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>, sortValue: (r) => r.name || '' },
                            { key: 'client', label: 'Client Name', render: (r) => r.client || '—', sortValue: (r) => r.client || '' },
                            { key: 'projectManager', label: 'Project Manager', render: (r) => r.projectManager || 'Unassigned', sortValue: (r) => r.projectManager || '' },
                            { key: 'startDate', label: 'Start Date', render: (r) => String(r.startDate || '').slice(0, 10) || '—', sortValue: (r) => r.startDate || '' },
                            { key: 'dueDate', label: 'Deadline', render: (r) => String(r.dueDate || '').slice(0, 10) || '—', sortValue: (r) => r.dueDate || '' },
                            { key: 'status', label: 'Status', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.isDelayed ? 'Delayed' : r.status)}`}>{r.isDelayed ? `${r.status} (Delayed)` : r.status}</span>, sortValue: (r) => r.status || '' },
                            { key: 'budget', label: 'Budget', align: 'right', render: (r) => formatINR(r.budget || 0), sortValue: (r) => Number(r.budget || 0) },
                            { key: 'actualCost', label: 'Actual Cost', align: 'right', render: (r) => formatINR(r.actualCost || r.spentBudget || 0), sortValue: (r) => Number(r.actualCost || r.spentBudget || 0) },
                            { key: 'progress', label: 'Completion', align: 'right', render: (r) => <span className="font-semibold text-[var(--color-primary)]">{r.progress || 0}%</span>, sortValue: (r) => Number(r.progress || 0) }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Projects" value={scoped.fProjects.length} icon={<FolderKanban className="w-4 h-4" />} tooltip="Projects in selected period." />
                                    <KpiCard title="Active Projects" value={summary.activeProjects} icon={<TrendingUp className="w-4 h-4" />} onClick={() => onNavigate?.('projects-active')} tooltip="Active ongoing deliveries." />
                                    <KpiCard title="Completed Projects" value={summary.completedProjects} icon={<CheckCircle2 className="w-4 h-4" />} trend={summary.compProjTrend} tooltip="Completed deliveries." />
                                    <KpiCard title="Delayed / On Hold" value={`${delayed} / ${onHold}`} icon={<AlertTriangle className="w-4 h-4" />} valueColorClass={delayed > 0 ? 'text-rose-400' : 'text-[var(--text-primary)]'} tooltip="Delayed vs On-Hold projects." />
                                    <KpiCard title="Completion Rate" value={`${compRate}%`} icon={<BarChart3 className="w-4 h-4" />} tooltip="Completed projects percentage." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Project Status Distribution" isEmpty={projStatusData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={projStatusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                                                        {projStatusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    </Pie>
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Project Budget vs Actual Cost" isEmpty={budgetVsCost.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={budgetVsCost}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={10} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                    <Bar dataKey="budget" name="Budget" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                    <Bar dataKey="actualCost" name="Actual Cost" fill="#D6A85F" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Project Performance Breakdown"
                                    subtitle="Click any project row to open Projects module"
                                    rows={scoped.fProjects}
                                    columns={projCols}
                                    onRowClick={() => onNavigate?.('projects-all')}
                                    onExportRows={(rows) =>
                                        exportToExcelCSV(
                                            'project-performance-selection',
                                            ['Project', 'Client', 'Manager', 'Status', 'Budget', 'Progress %'],
                                            rows.map((r) => [r.name, r.client || '', r.projectManager || '', r.status, r.budget || 0, r.progress || 0])
                                        )
                                    }
                                />
                            </div>
                        );
                    })()}

                    {/* REVENUE ANALYTICS */}
                    {activeTab === 'revenue' && (() => {
                        const now = new Date();
                        const monthRev = payments.filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, getDateBounds('month'))).reduce((s, p) => s + Number(p.amount || 0), 0);
                        const quarterRev = payments.filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, getDateBounds('quarter'))).reduce((s, p) => s + Number(p.amount || 0), 0);
                        const yearRev = payments.filter((p) => p.status === 'Successful' && new Date(p.paymentDate || p.createdAt || '').getFullYear() === now.getFullYear()).reduce((s, p) => s + Number(p.amount || 0), 0);
                        const avgPerClient = clients.length > 0 ? summary.totalRevenue / clients.length : 0;

                        const quarterlyData = [
                            { quarter: 'Q1', revenue: monthlyFinancials.slice(0, 3).reduce((s, m) => s + m.revenue, 0) },
                            { quarter: 'Q2', revenue: monthlyFinancials.slice(3, 6).reduce((s, m) => s + m.revenue, 0) },
                            { quarter: 'Q3', revenue: monthlyFinancials.slice(6, 9).reduce((s, m) => s + m.revenue, 0) },
                            { quarter: 'Q4', revenue: monthlyFinancials.slice(9, 12).reduce((s, m) => s + m.revenue, 0) }
                        ];

                        const revCols: TableColumn<any>[] = [
                            { key: 'paymentNumber', label: 'Receipt / Txn #', render: (r) => <span className="font-mono text-[var(--color-primary)]">{r.paymentNumber || r.receiptNumber || r.id}</span>, sortValue: (r) => r.paymentNumber || '' },
                            { key: 'clientName', label: 'Client', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.clientName || 'Client'}</span>, sortValue: (r) => r.clientName || '' },
                            { key: 'invoiceNumber', label: 'Invoice #', render: (r) => r.invoiceNumber || 'Direct', sortValue: (r) => r.invoiceNumber || '' },
                            { key: 'paymentMethod', label: 'Method', render: (r) => r.paymentMethod || 'Transfer', sortValue: (r) => r.paymentMethod || '' },
                            { key: 'amount', label: 'Revenue Amount', align: 'right', render: (r) => <span className="font-bold text-emerald-400">{formatINR(r.amount)}</span>, sortValue: (r) => Number(r.amount || 0) },
                            { key: 'paymentDate', label: 'Date', render: (r) => String(r.paymentDate || r.createdAt || '').slice(0, 10), sortValue: (r) => r.paymentDate || r.createdAt || '' }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Period Revenue" value={formatINR(summary.totalRevenue)} icon={<IndianRupee className="w-4 h-4" />} trend={summary.revTrend} sparkData={sparkRevenue} tooltip="Collected revenue in selected period." />
                                    <KpiCard title="Monthly Revenue" value={formatINR(monthRev)} icon={<TrendingUp className="w-4 h-4" />} tooltip="This month's collected revenue." />
                                    <KpiCard title="Quarterly Revenue" value={formatINR(quarterRev)} icon={<BarChart3 className="w-4 h-4" />} tooltip="Current quarter collected revenue." />
                                    <KpiCard title="Yearly Revenue" value={formatINR(yearRev)} icon={<Layers className="w-4 h-4" />} tooltip="Year-to-date revenue." />
                                    <KpiCard title="Avg Revenue / Client" value={formatINR(avgPerClient)} icon={<Users className="w-4 h-4" />} tooltip="Period revenue divided by client count." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Monthly Revenue Trend" isEmpty={monthlyFinancials.every((m) => m.revenue === 0)}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={monthlyFinancials}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#269B76" fill="#269B76" fillOpacity={0.25} />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Quarterly Revenue Comparison" isEmpty={quarterlyData.every((q) => q.revenue === 0)}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={quarterlyData}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="quarter" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="revenue" name="Quarterly Revenue" fill="#55B58D" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Verified Revenue Receipts"
                                    rows={scoped.fPayments.filter((p) => p.status === 'Successful')}
                                    columns={revCols}
                                    onRowClick={() => onNavigate?.('payment')}
                                />
                            </div>
                        );
                    })()}

                    {/* EXPENSE ANALYTICS */}
                    {activeTab === 'expenses' && (() => {
                        const approvedExp = scoped.fExpenses.filter((e) => e.status === 'Approved' || e.status === 'Paid').reduce((s, e) => s + Number(e.amount || 0), 0);
                        const pendingExp = scoped.fExpenses.filter((e) => e.status === 'Pending' || e.status === 'Pending Approval').reduce((s, e) => s + Number(e.amount || 0), 0);
                        const rejectedExp = scoped.fExpenses.filter((e) => e.status === 'Rejected').reduce((s, e) => s + Number(e.amount || 0), 0);
                        const reimbursedExp = scoped.fExpenses.filter((e) => e.paymentStatus === 'Fully Paid' || e.status === 'Paid').reduce((s, e) => s + Number(e.paidAmount ?? e.amount ?? 0), 0);
                        const outReimb = scoped.fExpenses.reduce((s, e) => s + Number(e.balanceAmount ?? (e.paymentStatus === 'Fully Paid' ? 0 : e.amount) ?? 0), 0);

                        const catMap = new Map<string, number>();
                        const empExpMap = new Map<string, number>();
                        scoped.fExpenses.forEach((e) => {
                            const c = e.category || 'General';
                            catMap.set(c, (catMap.get(c) || 0) + Number(e.amount || 0));
                            const emp = e.employee || 'Staff';
                            empExpMap.set(emp, (empExpMap.get(emp) || 0) + Number(e.amount || 0));
                        });
                        const catData = Array.from(catMap.entries()).map(([name, value]) => ({ name, value }));
                        const empExpData = Array.from(empExpMap.entries()).map(([name, value]) => ({ name, value }));

                        const expCols: TableColumn<any>[] = [
                            { key: 'expenseCode', label: 'Expense ID', render: (r) => <span className="font-mono text-[var(--color-primary)]">{r.expenseCode || r.id}</span>, sortValue: (r) => r.expenseCode || '' },
                            { key: 'employee', label: 'Employee', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.employee || '—'}</span>, sortValue: (r) => r.employee || '' },
                            { key: 'category', label: 'Category', render: (r) => r.category || 'General', sortValue: (r) => r.category || '' },
                            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold text-rose-400">{formatINR(r.amount)}</span>, sortValue: (r) => Number(r.amount || 0) },
                            { key: 'expenseDate', label: 'Submission Date', render: (r) => String(r.expenseDate || r.createdAt || '').slice(0, 10), sortValue: (r) => r.expenseDate || '' },
                            { key: 'status', label: 'Approval', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.status)}`}>{r.status || 'Pending'}</span>, sortValue: (r) => r.status || '' },
                            { key: 'paymentStatus', label: 'Reimbursement', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.paymentStatus)}`}>{r.paymentStatus || 'Unpaid'}</span>, sortValue: (r) => r.paymentStatus || '' }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Expenses" value={formatINR(summary.totalExpenses)} icon={<IndianRupee className="w-4 h-4" />} trend={summary.expTrend} invertTrendColors sparkData={sparkExpense} tooltip="All recorded expenses in period." />
                                    <KpiCard title="Approved Expenses" value={formatINR(approvedExp)} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Approved & Paid expense claims." />
                                    <KpiCard title="Pending Expenses" value={formatINR(pendingExp)} icon={<Clock className="w-4 h-4" />} valueColorClass="text-amber-400" tooltip="Awaiting approval." />
                                    <KpiCard title="Rejected Expenses" value={formatINR(rejectedExp)} icon={<AlertTriangle className="w-4 h-4" />} tooltip="Rejected expense claims." />
                                    <KpiCard title="Reimbursed" value={formatINR(reimbursedExp)} icon={<CreditCard className="w-4 h-4" />} tooltip="Total reimbursed payouts." />
                                    <KpiCard title="Outstanding Payouts" value={formatINR(outReimb)} icon={<TrendingDown className="w-4 h-4" />} valueColorClass="text-amber-400" tooltip="Pending reimbursement balances." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Expense Category Distribution" isEmpty={catData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={catData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                                                        {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    </Pie>
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Employee-Wise Expenses" isEmpty={empExpData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={empExpData}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="value" name="Expense Amount" fill="#D95757" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Expense Claims Detail"
                                    rows={scoped.fExpenses}
                                    columns={expCols}
                                    onRowClick={() => onNavigate?.('expenses')}
                                />
                            </div>
                        );
                    })()}

                    {/* PAYMENT ANALYTICS */}
                    {activeTab === 'payments' && (() => {
                        const receivedTotal = summary.totalRevenue;
                        const overdueAmt = scoped.fInvoices.filter((i) => i.isOverdue).reduce((s, i) => s + Number(i.balanceAmount || 0), 0);
                        const invoicedTotal = scoped.fInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
                        const collectionRate = invoicedTotal > 0 ? Math.min(100, Math.round((receivedTotal / invoicedTotal) * 100)) : 0;

                        const methodMap = new Map<string, number>();
                        scoped.fPayments.forEach((p) => {
                            const m = p.paymentMethod || 'Transfer';
                            methodMap.set(m, (methodMap.get(m) || 0) + Number(p.amount || 0));
                        });
                        const methodData = Array.from(methodMap.entries()).map(([name, value]) => ({ name, value }));

                        const payCols: TableColumn<any>[] = [
                            { key: 'paymentNumber', label: 'Payment / Receipt', render: (r) => <span className="font-mono text-[var(--color-primary)]">{r.paymentNumber || r.receiptNumber || r.id}</span>, sortValue: (r) => r.paymentNumber || '' },
                            { key: 'clientName', label: 'Client', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.clientName || 'Client'}</span>, sortValue: (r) => r.clientName || '' },
                            { key: 'paymentMethod', label: 'Method', render: (r) => r.paymentMethod || 'Transfer', sortValue: (r) => r.paymentMethod || '' },
                            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <span className="font-semibold text-emerald-400">{formatINR(r.amount)}</span>, sortValue: (r) => Number(r.amount || 0) },
                            { key: 'paymentDate', label: 'Date', render: (r) => String(r.paymentDate || r.createdAt || '').slice(0, 10), sortValue: (r) => r.paymentDate || '' },
                            { key: 'status', label: 'Status', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.status)}`}>{r.status || 'Successful'}</span>, sortValue: (r) => r.status || '' }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Payments Received" value={formatINR(receivedTotal)} icon={<IndianRupee className="w-4 h-4" />} trend={summary.revTrend} tooltip="Successful receipts in period." />
                                    <KpiCard title="Pending Payments" value={formatINR(summary.pendingPayments)} icon={<Clock className="w-4 h-4" />} valueColorClass="text-amber-400" tooltip="Pending transactions." />
                                    <KpiCard title="Overdue Receivables" value={formatINR(overdueAmt)} icon={<AlertTriangle className="w-4 h-4" />} valueColorClass="text-rose-400" tooltip="Balance on overdue invoices." />
                                    <KpiCard title="Total Outstanding" value={formatINR(summary.outstanding)} icon={<CreditCard className="w-4 h-4" />} tooltip="Total unpaid invoice balance." />
                                    <KpiCard title="Collection Rate" value={`${collectionRate}%`} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Collected ratio vs total invoiced amount." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Monthly Collection Trends" isEmpty={monthlyFinancials.every((m) => m.revenue === 0)}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={monthlyFinancials}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="revenue" name="Collected" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Payment Method Distribution" isEmpty={methodData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie data={methodData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                                                        {methodData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                                    </Pie>
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Payment & Receipt Transactions"
                                    rows={scoped.fPayments}
                                    columns={payCols}
                                    onRowClick={() => onNavigate?.('payment')}
                                />
                            </div>
                        );
                    })()}

                    {/* EMPLOYEE PERFORMANCE */}
                    {activeTab === 'employees' && (() => {
                        const activeEmpCount = scoped.fEmployees.filter((e) => e.status === 'Active').length;
                        const totalAssigned = employeeWorkload.reduce((s, e) => s + e.assigned, 0);
                        const totalComp = employeeWorkload.reduce((s, e) => s + e.completed, 0);
                        const totalPending = employeeWorkload.reduce((s, e) => s + e.pending, 0);
                        const totalOverdue = employeeWorkload.reduce((s, e) => s + e.overdue, 0);

                        const deptPerfMap = new Map<string, { department: string; assigned: number; completed: number }>();
                        employeeWorkload.forEach((e) => {
                            const cur = deptPerfMap.get(e.department) || { department: e.department, assigned: 0, completed: 0 };
                            cur.assigned += e.assigned;
                            cur.completed += e.completed;
                            deptPerfMap.set(e.department, cur);
                        });
                        const deptPerfData = Array.from(deptPerfMap.values());

                        const empCols: TableColumn<any>[] = [
                            { key: 'name', label: 'Employee', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>, sortValue: (r) => r.name },
                            { key: 'department', label: 'Dept', render: (r) => r.department, sortValue: (r) => r.department },
                            { key: 'assigned', label: 'Assigned', align: 'right', render: (r) => r.assigned, sortValue: (r) => r.assigned },
                            { key: 'completed', label: 'Completed', align: 'right', render: (r) => <span className="font-semibold text-emerald-400">{r.completed}</span>, sortValue: (r) => r.completed },
                            { key: 'pending', label: 'Pending', align: 'right', render: (r) => r.pending, sortValue: (r) => r.pending },
                            { key: 'overdue', label: 'Overdue', align: 'right', render: (r) => <span className={r.overdue > 0 ? 'font-semibold text-rose-400' : ''}>{r.overdue}</span>, sortValue: (r) => r.overdue },
                            { key: 'completionRate', label: 'Completion %', align: 'right', render: (r) => `${r.completionRate}%`, sortValue: (r) => r.completionRate },
                            { key: 'projects', label: 'Projects', align: 'right', render: (r) => <span className="font-semibold text-[var(--color-primary)]">{r.projects}</span>, sortValue: (r) => r.projects }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Employees" value={scoped.fEmployees.length} icon={<Users className="w-4 h-4" />} tooltip="Employees matching department filter." />
                                    <KpiCard title="Active Employees" value={activeEmpCount} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Active team members." />
                                    <KpiCard title="Tasks Assigned" value={totalAssigned} icon={<Layers className="w-4 h-4" />} tooltip="Tasks assigned in selected period." />
                                    <KpiCard title="Tasks Completed" value={totalComp} icon={<TrendingUp className="w-4 h-4" />} tooltip="Completed tasks in period." />
                                    <KpiCard title="Pending Tasks" value={totalPending} icon={<Clock className="w-4 h-4" />} tooltip="Remaining open tasks." />
                                    <KpiCard title="Overdue Tasks" value={totalOverdue} icon={<AlertTriangle className="w-4 h-4" />} valueColorClass={totalOverdue > 0 ? 'text-rose-400' : 'text-emerald-400'} tooltip="Overdue deliverables." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Employee Workload & Completion" isEmpty={employeeWorkload.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={employeeWorkload.slice(0, 8)}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={10} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                    <Bar dataKey="assigned" name="Assigned" fill="#3985B9" radius={[4, 4, 0, 0]} />
                                                    <Bar dataKey="completed" name="Completed" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                    <Bar dataKey="overdue" name="Overdue" fill="#D95757" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Department-Wise Task Performance" isEmpty={deptPerfData.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={deptPerfData}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="department" stroke="var(--text-tertiary)" fontSize={11} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                                    <Bar dataKey="assigned" name="Assigned" fill="#55B58D" radius={[4, 4, 0, 0]} />
                                                    <Bar dataKey="completed" name="Completed" fill="#174C3C" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Employee Operational Workload & Delivery"
                                    subtitle={
                                        allowSalary
                                            ? 'Click any row to open Team Management'
                                            : 'Confidential HR compensation details are hidden for your role'
                                    }
                                    rows={employeeWorkload}
                                    columns={empCols}
                                    onRowClick={() => onNavigate?.('team-management')}
                                />
                            </div>
                        );
                    })()}

                    {/* SERVICE ANALYTICS */}
                    {activeTab === 'services' && (() => {
                        const activeSrv = services.filter((s) => (s.status || 'Active') === 'Active');
                        const serviceRows = services.map((s) => {
                            const sNameLow = String(s.name || '').toLowerCase();
                            const usageCount = projects.filter((p) => String(p.projectType || p.category || '').toLowerCase().includes(sNameLow)).length +
                                leads.filter((l) => String(l.projectType || '').toLowerCase().includes(sNameLow)).length;
                            return {
                                ...s,
                                usageCount,
                                startingPriceNum: Number(s.startingPrice || 0)
                            };
                        });
                        const sortedByPop = [...serviceRows].sort((a, b) => b.usageCount - a.usageCount);
                        const mostPopular = sortedByPop[0]?.name || '—';

                        const srvCols: TableColumn<any>[] = [
                            { key: 'name', label: 'Service Name', render: (r) => <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>, sortValue: (r) => r.name || '' },
                            { key: 'category', label: 'Category', render: (r) => r.category || 'General', sortValue: (r) => r.category || '' },
                            { key: 'pricingModel', label: 'Pricing Model', render: (r) => r.pricingModel || 'Fixed', sortValue: (r) => r.pricingModel || '' },
                            { key: 'startingPriceNum', label: 'Starting Price', align: 'right', render: (r) => <span className="font-semibold text-[var(--color-primary)]">{formatINR(r.startingPriceNum)}</span>, sortValue: (r) => r.startingPriceNum },
                            { key: 'usageCount', label: 'CRM Utilization', align: 'right', render: (r) => `${r.usageCount} project/lead(s)`, sortValue: (r) => r.usageCount },
                            { key: 'status', label: 'Status', render: (r) => <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(r.status || 'Active')}`}>{r.status || 'Active'}</span>, sortValue: (r) => r.status || 'Active' }
                        ];

                        return (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <KpiCard title="Total Services" value={services.length} icon={<Briefcase className="w-4 h-4" />} tooltip="Catalog service offerings." />
                                    <KpiCard title="Active Services" value={activeSrv.length} icon={<CheckCircle2 className="w-4 h-4" />} tooltip="Published active services." />
                                    <KpiCard title="Top Utilized Service" value={mostPopular} icon={<TrendingUp className="w-4 h-4" />} tooltip="Highest lead/project match count." />
                                    <KpiCard title="Avg Starting Price" value={formatINR(services.length > 0 ? serviceRows.reduce((s, r) => s + r.startingPriceNum, 0) / services.length : 0)} icon={<IndianRupee className="w-4 h-4" />} tooltip="Average catalog starting price." />
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <ChartCard title="Service Starting Price Comparison" isEmpty={serviceRows.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={serviceRows.slice(0, 8)}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={10} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip formatter={(val: any) => formatINR(Number(val))} contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="startingPriceNum" name="Starting Price" fill="#269B76" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>

                                    <ChartCard title="Service Utilization (Leads & Projects)" isEmpty={serviceRows.length === 0}>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={sortedByPop.slice(0, 8)}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                                                    <XAxis dataKey="name" stroke="var(--text-tertiary)" fontSize={10} />
                                                    <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                                                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                                                    <Bar dataKey="usageCount" name="Matches" fill="#55B58D" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </ChartCard>
                                </div>

                                <AnalyticsDataTable
                                    title="Service Catalog & Performance"
                                    rows={serviceRows}
                                    columns={srvCols}
                                    onRowClick={() => onNavigate?.('services')}
                                />
                            </div>
                        );
                    })()}

                    {/* CUSTOM REPORT BUILDER */}
                    {activeTab === 'custom' && (() => {
                        const modColumns = CUSTOM_REPORT_COLUMNS[customModule];
                        const statusValues = Array.from(
                            new Set(
                                customDataset
                                    .map((r) => r.status || r.stage)
                                    .filter(Boolean)
                                    .map(String)
                            )
                        );
                        const builtCols: TableColumn<any>[] = modColumns
                            .filter((c) => customSelectedCols.includes(c.key))
                            .map((c) => ({
                                key: c.key,
                                label: c.label,
                                sortValue: (r) => r[c.key] ?? '',
                                render: (r) => {
                                    const v = r[c.key];
                                    if (c.key === 'createdAt' || c.key.toLowerCase().includes('date')) {
                                        return String(v || '').slice(0, 10) || '—';
                                    }
                                    if (c.label.includes('INR')) {
                                        return <span className="font-semibold text-[var(--color-primary)]">{formatINR(Number(v || 0))}</span>;
                                    }
                                    if (c.key === 'status' || c.key === 'stage' || c.key === 'paymentStatus') {
                                        return <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadgeClass(String(v))}`}>{v || '—'}</span>;
                                    }
                                    return String(v ?? '—');
                                }
                            }));

                        return (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-5 text-xs">
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
                                        <div>
                                            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                                                <SlidersHorizontal className="w-4 h-4 text-[var(--color-primary)]" /> Custom Report Builder
                                            </h3>
                                            <p className="text-xs text-[var(--text-secondary)] mt-0.5 mb-0">
                                                Select module, columns, filters, grouping &amp; save reusable report templates
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CalendarClock className="w-4 h-4 text-[var(--color-primary)]" />
                                            <select
                                                value={scheduleFreq}
                                                onChange={(e) => setScheduleFreq(e.target.value)}
                                                className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                            >
                                                <option>Daily (8:00 AM)</option>
                                                <option>Weekly (Monday 9:00 AM)</option>
                                                <option>Monthly (1st of Month)</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        <div>
                                            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Business Module</label>
                                            <select
                                                value={customModule}
                                                onChange={(e) => {
                                                    const nextMod = e.target.value as CustomModuleKey;
                                                    setCustomModule(nextMod);
                                                    setCustomSelectedCols(CUSTOM_REPORT_COLUMNS[nextMod].map((c) => c.key));
                                                    setCustomStatusFilter('All');
                                                    setCustomGroupBy('None');
                                                }}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] capitalize"
                                            >
                                                {Object.keys(CUSTOM_REPORT_COLUMNS).map((m) => (
                                                    <option key={m} value={m}>
                                                        {m}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Filter Status / Stage</label>
                                            <select
                                                value={customStatusFilter}
                                                onChange={(e) => setCustomStatusFilter(e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                            >
                                                <option value="All">Select status (All)</option>
                                                {statusValues.map((sv) => (
                                                    <option key={sv} value={sv}>
                                                        {sv}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Group Records By</label>
                                            <select
                                                value={customGroupBy}
                                                onChange={(e) => setCustomGroupBy(e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                            >
                                                <option value="None">No Grouping</option>
                                                {modColumns.map((c) => (
                                                    <option key={c.key} value={c.key}>
                                                        {c.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Sort By Column</label>
                                            <select
                                                value={customSortBy}
                                                onChange={(e) => setCustomSortBy(e.target.value)}
                                                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                            >
                                                <option value="createdAt">Default Order</option>
                                                {modColumns.map((c) => (
                                                    <option key={c.key} value={c.key}>
                                                        {c.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="font-semibold text-[var(--text-secondary)] mb-2">Report Columns</div>
                                        <div className="flex flex-wrap gap-2">
                                            {modColumns.map((c) => {
                                                const active = customSelectedCols.includes(c.key);
                                                return (
                                                    <button
                                                        key={c.key}
                                                        type="button"
                                                        onClick={() =>
                                                            setCustomSelectedCols((prev) =>
                                                                active
                                                                    ? prev.length > 1
                                                                        ? prev.filter((k) => k !== c.key)
                                                                        : prev
                                                                    : [...prev, c.key]
                                                            )
                                                        }
                                                        className={`px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                                                            active
                                                                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                                                                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                                                        }`}
                                                    >
                                                        {c.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[var(--border-color)]">
                                        <input
                                            value={customReportName}
                                            onChange={(e) => setCustomReportName(e.target.value)}
                                            placeholder="Enter custom report name to save..."
                                            className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleSaveCustomReport}
                                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold"
                                        >
                                            <BookmarkPlus className="w-4 h-4" /> Save Report Preset
                                        </button>
                                    </div>

                                    {savedReports.length > 0 && (
                                        <div className="space-y-2 pt-2">
                                            <div className="font-semibold text-[var(--text-secondary)]">Saved Reports ({savedReports.length})</div>
                                            <div className="flex flex-wrap gap-2">
                                                {savedReports.map((sr) => (
                                                    <div
                                                        key={sr.id}
                                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setCustomModule(sr.module);
                                                                setCustomSelectedCols(sr.columns);
                                                                setCustomStatusFilter(sr.statusFilter);
                                                                setCustomGroupBy(sr.groupBy);
                                                                setCustomSortBy(sr.sortBy);
                                                                showToast(`Loaded "${sr.name}"`);
                                                            }}
                                                            className="font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)]"
                                                        >
                                                            {sr.name}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const next = savedReports.filter((x) => x.id !== sr.id);
                                                                setSavedReports(next);
                                                                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
                                                            }}
                                                            className="text-[var(--text-tertiary)] hover:text-rose-400"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {customGroupedSummary.length > 0 && (
                                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 flex flex-wrap gap-3 text-xs">
                                        {customGroupedSummary.map((g) => (
                                            <div key={g.label} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                                <span className="text-[var(--text-secondary)]">{g.label}: </span>
                                                <strong className="text-[var(--color-primary)]">{g.count}</strong>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <AnalyticsDataTable
                                    title={`Preview: ${customModule.toUpperCase()} (${customDataset.length} records)`}
                                    rows={customDataset}
                                    columns={builtCols}
                                    onExportRows={(rows) => {
                                        const headers = builtCols.map((c) => c.label);
                                        exportToExcelCSV(
                                            `custom-${customModule}-report`,
                                            headers,
                                            rows.map((r) => builtCols.map((c) => r[c.key] ?? ''))
                                        );
                                        showToast('Exported custom report selection to CSV.');
                                    }}
                                />
                            </div>
                        );
                    })()}
                </>
            )}
        </div>
    );
}
