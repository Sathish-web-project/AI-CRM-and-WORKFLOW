import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  TrendingDown,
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
  Plus,
  Briefcase,
  UserPlus,
  FileText,
  CreditCard,
  X,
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
  Cell,
} from 'recharts';
import api from '../utils/api';
import type { Page } from '../App';
import { useUser } from '../UserContext';
import { formatINR, isAdminRole, canSeeFinancials } from '../utils/rbac';
import {
  DATE_RANGE_OPTIONS,
  DateRangeOption,
  WIDGET_CATALOG,
  WidgetInstanceConfig,
  calculateDelta,
  computeBusinessHealthScore,
  buildSmartAlerts,
  buildRealIntelligenceReport,
  getDateRangeBounds,
  isDateInBounds,
  loadUserWidgetLayout,
  saveUserWidgetLayout,
  SmartAlertItem,
} from '../components/dashboard/dashboardAnalytics';
import WidgetsDrawerModal from '../components/dashboard/WidgetsDrawerModal';
import AIInsightsWorkspace from '../components/dashboard/AIInsightsWorkspace';
import ExportDialogsModal from '../components/dashboard/ExportDialogsModal';
import BusinessHealthAndAlerts from '../components/dashboard/BusinessHealthAndAlerts';

const CHART_COLORS = ['#174C3C', '#269B76', '#D6A85F', '#3985B9', '#55B58D', '#D95757'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

const REFRESH_INTERVAL_OPTIONS = [
  { label: 'Manual', ms: 0 },
  { label: '30s', ms: 30000 },
  { label: '1m', ms: 60000 },
  { label: '5m', ms: 300000 },
  { label: '15m', ms: 900000 },
];

export default function Dashboard({
  onNavigate,
  userRole = 'ADMIN',
}: {
  onNavigate?: (page: Page) => void;
  userRole?: string;
}) {
  const { profile } = useUser();
  const isAdmin = isAdminRole(userRole);
  const canViewFinancials = canSeeFinancials(userRole);
  const userKey = (profile.email || profile.firstName || 'default').toLowerCase();

  // Persisted Date Range & Comparison State
  const [dateFilter, setDateFilter] = useState<DateRangeOption>(() => {
    try {
      const saved = sessionStorage.getItem('nexora_dashboard_date_filter') as DateRangeOption | null;
      if (saved && DATE_RANGE_OPTIONS.some((o) => o.value === saved)) return saved;
    } catch {
      /* ignore */
    }
    return 'this_month';
  });
  const [appliedCustomFrom, setAppliedCustomFrom] = useState(() => {
    try {
      return sessionStorage.getItem('nexora_dashboard_custom_from') || toDateInput(new Date(Date.now() - 86400000 * 30));
    } catch {
      return toDateInput(new Date(Date.now() - 86400000 * 30));
    }
  });
  const [appliedCustomTo, setAppliedCustomTo] = useState(() => {
    try {
      return sessionStorage.getItem('nexora_dashboard_custom_to') || toDateInput();
    } catch {
      return toDateInput();
    }
  });
  const [draftCustomFrom, setDraftCustomFrom] = useState(appliedCustomFrom);
  const [draftCustomTo, setDraftCustomTo] = useState(appliedCustomTo);
  const [showCustomRangeBar, setShowCustomRangeBar] = useState(dateFilter === 'custom');
  const [comparePrevious, setComparePrevious] = useState(true);

  // Widgets Customization State (per-user persistent)
  const [widgetLayout, setWidgetLayout] = useState<WidgetInstanceConfig[]>(() =>
    loadUserWidgetLayout(userKey)
  );
  useEffect(() => {
    setWidgetLayout(loadUserWidgetLayout(userKey));
  }, [userKey]);

  // Modal & Panel States
  const [widgetsDrawerOpen, setWidgetsDrawerOpen] = useState(false);
  const [aiWorkspaceOpen, setAiWorkspaceOpen] = useState(false);
  const [exportModalMode, setExportModalMode] = useState<'csv' | 'pdf' | null>(null);

  // Sync & Refresh State
  const [refreshIntervalMs, setRefreshIntervalMs] = useState<number>(0);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const isFetchingRef = useRef(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, msg });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  // Backend Datasets
  const [leads, setLeads] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Alert read & dismiss state (per user)
  const [readAlertIds, setReadAlertIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`nexora_alerts_read_${userKey}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [dismissedAlertIds, setDismissedAlertIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`nexora_alerts_dismissed_${userKey}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const loadAll = useCallback(
    async (options?: { manual?: boolean }) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      if (options?.manual) setSyncing(true);
      else if (leads.length === 0 && projects.length === 0) setLoading(true);

      try {
        const requests = [
          api.get('/crm/leads'),
          api.get('/modules/clients'),
          api.get('/work/projects'),
          api.get('/modules/deals'),
          api.get('/work/meetings'),
          api.get('/work/tasks'),
          api.get('/finance/expenses'),
          api.get('/finance/invoices'),
          api.get('/finance/payments'),
          api.get('/modules/services'),
          api.get('/admin/employees'),
          api.get('/modules/notifications'),
        ];

        const results = await Promise.allSettled(requests);
        const [lR, cR, pR, dR, mR, tR, eR, iR, payR, srvR, empR, notR] = results;

        if (lR.status === 'fulfilled') setLeads(lR.value.data?.data || []);
        if (cR.status === 'fulfilled') setClients(cR.value.data?.data || []);
        if (pR.status === 'fulfilled') setProjects(pR.value.data?.data || []);
        if (dR.status === 'fulfilled') setDeals(dR.value.data?.data || []);
        if (mR.status === 'fulfilled') setMeetings(mR.value.data?.data || []);
        if (tR.status === 'fulfilled') setTasks(tR.value.data?.data || []);
        if (eR.status === 'fulfilled') setExpenses(eR.value.data?.data || []);
        if (iR.status === 'fulfilled') setInvoices(iR.value.data?.data || []);
        if (payR.status === 'fulfilled') setPayments(payR.value.data?.data || []);
        if (srvR.status === 'fulfilled') setServices(srvR.value.data?.data || []);
        if (empR.status === 'fulfilled') setEmployees(empR.value.data?.data || []);
        if (notR.status === 'fulfilled') setNotifications(notR.value.data?.data || []);

        const fulfilledCount = results.filter((r) => r.status === 'fulfilled').length;
        setLastUpdated(new Date());
        window.dispatchEvent(new Event('notifications:updated'));

        if (options?.manual) {
          if (fulfilledCount === 0) {
            showToast('Failed to synchronize dashboard data. Check backend status.', 'error');
          } else {
            showToast('Dashboard metrics, charts & alerts synchronized.', 'success');
          }
        }
      } catch {
        if (options?.manual) showToast('Sync failed. Please retry in a moment.', 'error');
      } finally {
        isFetchingRef.current = false;
        setLoading(false);
        setSyncing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showToast]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Automatic Background Sync Interval (only when visible)
  useEffect(() => {
    if (!refreshIntervalMs) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadAll();
      }
    }, refreshIntervalMs);
    return () => window.clearInterval(timer);
  }, [refreshIntervalMs, loadAll]);

  // Persist date preferences
  const handleDateFilterChange = (next: DateRangeOption) => {
    setDateFilter(next);
    setShowCustomRangeBar(next === 'custom');
    try {
      sessionStorage.setItem('nexora_dashboard_date_filter', next);
    } catch {
      /* ignore */
    }
  };

  const handleApplyCustomRange = () => {
    setAppliedCustomFrom(draftCustomFrom);
    setAppliedCustomTo(draftCustomTo);
    setDateFilter('custom');
    try {
      sessionStorage.setItem('nexora_dashboard_date_filter', 'custom');
      sessionStorage.setItem('nexora_dashboard_custom_from', draftCustomFrom);
      sessionStorage.setItem('nexora_dashboard_custom_to', draftCustomTo);
    } catch {
      /* ignore */
    }
    showToast(`Date range updated: ${draftCustomFrom} → ${draftCustomTo}`);
  };

  const handleCancelCustomRange = () => {
    setDraftCustomFrom(appliedCustomFrom);
    setDraftCustomTo(appliedCustomTo);
    if (dateFilter !== 'custom') setShowCustomRangeBar(false);
    else {
      setDateFilter('this_month');
      setShowCustomRangeBar(false);
    }
  };

  const bounds = useMemo(
    () => getDateRangeBounds(dateFilter, appliedCustomFrom, appliedCustomTo),
    [dateFilter, appliedCustomFrom, appliedCustomTo]
  );

  const analyticsInput = useMemo(
    () => ({
      leads,
      clients,
      projects,
      deals,
      meetings,
      tasks,
      expenses,
      invoices,
      payments,
      services,
      employees,
      bounds,
    }),
    [leads, clients, projects, deals, meetings, tasks, expenses, invoices, payments, services, employees, bounds]
  );

  const healthReport = useMemo(() => computeBusinessHealthScore(analyticsInput), [analyticsInput]);
  const intelligenceReport = useMemo(() => buildRealIntelligenceReport(analyticsInput), [analyticsInput]);
  const smartAlerts = useMemo(
    () => buildSmartAlerts(analyticsInput, notifications),
    [analyticsInput, notifications]
  );

  const handleSaveWidgetLayout = (next: WidgetInstanceConfig[]) => {
    setWidgetLayout(next);
    saveUserWidgetLayout(userKey, next);
    showToast('Dashboard widget layout saved to your profile.');
  };

  // Period-Scoped KPIs + Prior Period Comparisons
  const kpis = useMemo(() => {
    const revCurr = payments
      .filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, bounds.start, bounds.end))
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const revPrev = payments
      .filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, bounds.prevStart, bounds.prevEnd))
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);

    const expCurr = expenses
      .filter((e) => isDateInBounds(e.expenseDate || e.createdAt, bounds.start, bounds.end))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const expPrev = expenses
      .filter((e) => isDateInBounds(e.expenseDate || e.createdAt, bounds.prevStart, bounds.prevEnd))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);

    const leadsCurr = leads.filter((l) => isDateInBounds(l.createdAt, bounds.start, bounds.end)).length;
    const leadsPrev = leads.filter((l) => isDateInBounds(l.createdAt, bounds.prevStart, bounds.prevEnd)).length;

    const clientsCurr = clients.filter((c) => isDateInBounds(c.createdAt, bounds.start, bounds.end)).length;
    const clientsPrev = clients.filter((c) => isDateInBounds(c.createdAt, bounds.prevStart, bounds.prevEnd)).length;

    const activeProj = projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled' && (p.progress || 0) < 100).length;
    const completedProj = projects.filter((p) => p.status === 'Completed' || (p.progress || 0) >= 100).length;
    const pendingPayments = invoices
      .filter((i) => !['Paid', 'Cancelled'].includes(i.status))
      .reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);

    const convertedCount = leads.filter((l) => {
      const s = String(l.status || '').toLowerCase();
      return s.includes('converted') || s.includes('qualified') || s.includes('won');
    }).length;
    const convRate = leads.length > 0 ? Math.round((convertedCount / leads.length) * 100) : clients.length > 0 ? 100 : 0;

    return {
      totalLeads: leads.length,
      leadsCurr,
      leadsDelta: calculateDelta(leadsCurr, leadsPrev),
      totalClients: clients.length,
      clientsCurr,
      clientsDelta: calculateDelta(clientsCurr, clientsPrev),
      activeProjects: activeProj,
      completedProjects: completedProj,
      totalRevenue: revCurr,
      revenueDelta: calculateDelta(revCurr, revPrev),
      pendingPayments,
      totalExpenses: expCurr,
      expenseDelta: calculateDelta(expCurr, expPrev),
      netProfit: revCurr - expCurr,
      netDelta: calculateDelta(revCurr - expCurr, revPrev - expPrev),
      conversionRate: convRate,
    };
  }, [leads, clients, projects, payments, invoices, expenses, bounds]);

  // Quick Action Trigger -> Genuine Module Form + Validation
  const triggerQuickAction = (targetPage: Page) => {
    try {
      sessionStorage.setItem('bms_quick_action', targetPage);
    } catch {
      /* ignore */
    }
    onNavigate?.(targetPage);
  };

  // Alert Actions
  const handleMarkAlertRead = async (alert: SmartAlertItem) => {
    setReadAlertIds((prev) => {
      const next = { ...prev, [alert.id]: true };
      try {
        localStorage.setItem(`nexora_alerts_read_${userKey}`, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    if (alert.backendId) {
      api.put(`/modules/notifications/${alert.backendId}/status`, { read: true }).catch(() => {});
    }
  };

  const handleDismissAlert = async (alert: SmartAlertItem) => {
    setDismissedAlertIds((prev) => {
      const next = { ...prev, [alert.id]: true };
      try {
        localStorage.setItem(`nexora_alerts_dismissed_${userKey}`, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    if (alert.backendId) {
      api.delete(`/modules/notifications/${alert.backendId}`).catch(() => {});
    }
  };

  const handleMarkAllRead = () => {
    const next: Record<string, boolean> = { ...readAlertIds };
    smartAlerts.forEach((a) => {
      next[a.id] = true;
    });
    setReadAlertIds(next);
    try {
      localStorage.setItem(`nexora_alerts_read_${userKey}`, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    showToast('All alerts marked as read.');
  };

  // Computed Data for Widgets
  const scopedTasks = useMemo(
    () => tasks.filter((t) => !t.dueDate || isDateInBounds(t.dueDate || t.createdAt, bounds.start, bounds.end)),
    [tasks, bounds]
  );
  const pendingTasksList = useMemo(() => scopedTasks.filter((t) => t.status !== 'Completed'), [scopedTasks]);
  const overdueTasksList = useMemo(() => tasks.filter((t) => t.isOverdue && t.status !== 'Completed'), [tasks]);
  const todayStr = toDateInput();
  const upcomingMeetingsList = useMemo(() => {
    return meetings
      .filter((m) => (m.meetingDate || m.createdAt || '').slice(0, 10) >= todayStr || isDateInBounds(m.meetingDate || m.createdAt, bounds.start, bounds.end))
      .sort((a, b) => String(a.meetingDate || '').localeCompare(String(b.meetingDate || '')));
  }, [meetings, todayStr, bounds]);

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

  const recentActivities = useMemo(() => {
    const logs: Array<{ title: string; detail: string; time: string; page: Page }> = [];
    leads.slice(0, 2).forEach((l) => logs.push({ title: 'Lead Inquiry', detail: l.name || l.title, time: l.createdAt || '', page: 'leads' }));
    deals.slice(0, 2).forEach((d) => logs.push({ title: `Deal (${d.stage})`, detail: d.title, time: d.updatedAt || d.createdAt || '', page: 'pipeline' }));
    if (canViewFinancials) {
      payments.slice(0, 2).forEach((p) => logs.push({ title: `Payment (${p.status})`, detail: `${p.clientName} — ${formatINR(p.amount)}`, time: p.createdAt || '', page: 'payment' }));
    }
    tasks.slice(0, 2).forEach((t) => logs.push({ title: `Task (${t.status})`, detail: t.title, time: t.updatedAt || t.createdAt || '', page: 'tasks' }));
    return logs.slice(0, 6);
  }, [leads, deals, payments, tasks, canViewFinancials]);

  const acquisitionSources = useMemo(() => {
    const map = new Map<string, number>();
    clients.forEach((c) => {
      const src = c.source || 'Direct';
      map.set(src, (map.get(src) || 0) + 1);
    });
    return Array.from(map.entries()).map(([source, count]) => ({ source, count }));
  }, [clients]);

  const previewSummaryMap = useMemo<Record<string, { headline: string; sub: string }>>(
    () => ({
      'revenue-overview': { headline: formatINR(kpis.totalRevenue), sub: kpis.revenueDelta.label },
      'total-expenses': { headline: formatINR(kpis.totalExpenses), sub: kpis.expenseDelta.label },
      'net-profit': { headline: formatINR(kpis.netProfit), sub: `${intelligenceReport.executive.profitMarginPct}% margin` },
      'total-leads': { headline: String(kpis.totalLeads), sub: `${kpis.leadsCurr} in selected range` },
      'active-clients': { headline: String(kpis.totalClients), sub: `${clients.filter((c) => c.status === 'Active').length} active` },
      'sales-conversion-rate': { headline: `${kpis.conversionRate}%`, sub: `${deals.length} deals tracked` },
      'active-projects': { headline: String(kpis.activeProjects), sub: `${intelligenceReport.projectIntel.delayedProjects.length} delayed` },
      'project-completion': { headline: `${intelligenceReport.projectIntel.completionRate}%`, sub: `${kpis.completedProjects} completed` },
      'pending-tasks': { headline: String(pendingTasksList.length), sub: `${scopedTasks.filter((t) => t.status === 'Completed').length} completed` },
      'overdue-tasks': { headline: String(overdueTasksList.length), sub: 'Urgent attention' },
      'pending-invoices': { headline: String(intelligenceReport.financialIntel.outstandingCount), sub: 'Open receivables' },
      'outstanding-payments': { headline: formatINR(kpis.pendingPayments), sub: `${intelligenceReport.financialIntel.overdueInvoices.length} overdue` },
      'cash-flow': { headline: formatINR(kpis.netProfit), sub: 'Inflow vs Spend' },
      'monthly-sales-performance': { headline: `${deals.length} deals`, sub: formatINR(intelligenceReport.revenueIntel.pipelineOpportunityValue) },
      'recent-activities': { headline: `${recentActivities.length} items`, sub: 'Latest workspace events' },
      'upcoming-meetings': { headline: String(upcomingMeetingsList.length), sub: 'Scheduled sessions' },
      'team-performance': { headline: `${Math.max(employees.length, intelligenceReport.projectIntel.resourceLoad.length)} members`, sub: 'Task velocity & load' },
      'customer-acquisition': { headline: `${kpis.clientsCurr} clients`, sub: `${kpis.leadsCurr} new leads` },
    }),
    [kpis, clients, deals.length, intelligenceReport, pendingTasksList.length, scopedTasks, overdueTasksList.length, recentActivities.length, upcomingMeetingsList.length, employees.length]
  );

  // Quick Actions definition (all 8 connected to genuine module forms)
  const quickActions: Array<{ label: string; page: Page; icon: React.ReactNode; financialOnly?: boolean }> = [
    { label: 'Create New Lead', page: 'leads', icon: <Target className="w-3.5 h-3.5" /> },
    { label: 'Add New Client', page: 'clients', icon: <UserPlus className="w-3.5 h-3.5" /> },
    { label: 'Create Project', page: 'projects-all', icon: <FolderKanban className="w-3.5 h-3.5" /> },
    { label: 'Create Task', page: 'tasks', icon: <CheckSquare className="w-3.5 h-3.5" /> },
    { label: 'Generate Invoice', page: 'invoice', icon: <FileText className="w-3.5 h-3.5" />, financialOnly: true },
    { label: 'Schedule Meeting', page: 'meetings', icon: <Calendar className="w-3.5 h-3.5" /> },
    { label: 'Record Payment', page: 'payment', icon: <CreditCard className="w-3.5 h-3.5" />, financialOnly: true },
    { label: 'Add Expense', page: 'expenses', icon: <Receipt className="w-3.5 h-3.5" />, financialOnly: true },
  ];

  // 8 KPI Cards with Period Comparisons
  const kpiCards = [
    {
      label: 'Total Leads',
      value: kpis.totalLeads,
      sub: `${kpis.leadsCurr} added (${bounds.label})`,
      delta: comparePrevious ? kpis.leadsDelta.label : 'Live pipeline',
      deltaDir: kpis.leadsDelta.direction,
      icon: <Target className="w-4 h-4" />,
      accentVar: 'var(--color-primary)',
      page: 'leads' as Page,
    },
    {
      label: 'Total Clients',
      value: kpis.totalClients,
      sub: `${kpis.clientsCurr} onboarded (${bounds.label})`,
      delta: comparePrevious ? kpis.clientsDelta.label : 'Active roster',
      deltaDir: kpis.clientsDelta.direction,
      icon: <Users className="w-4 h-4" />,
      accentVar: 'var(--color-info)',
      page: 'clients' as Page,
    },
    {
      label: 'Active Projects',
      value: kpis.activeProjects,
      sub: 'Ongoing delivery',
      delta: `${intelligenceReport.projectIntel.delayedProjects.length} delayed`,
      deltaDir: intelligenceReport.projectIntel.delayedProjects.length > 0 ? 'down' : 'up',
      icon: <FolderKanban className="w-4 h-4" />,
      accentVar: 'var(--color-highlight)',
      page: 'projects-active' as Page,
    },
    {
      label: 'Completed Projects',
      value: kpis.completedProjects,
      sub: `${intelligenceReport.projectIntel.completionRate}% completion rate`,
      delta: 'Delivered',
      deltaDir: 'up' as const,
      icon: <CheckCircle2 className="w-4 h-4" />,
      accentVar: 'var(--color-success)',
      page: 'projects-completed' as Page,
    },
    ...(canViewFinancials
      ? [
          {
            label: 'Total Revenue',
            value: formatINR(kpis.totalRevenue),
            sub: `Period: ${bounds.label}`,
            delta: comparePrevious ? kpis.revenueDelta.label : 'Collected',
            deltaDir: kpis.revenueDelta.direction,
            icon: <DollarSign className="w-4 h-4" />,
            accentVar: 'var(--color-success)',
            page: 'payment' as Page,
          },
          {
            label: 'Pending Payments',
            value: formatINR(kpis.pendingPayments),
            sub: `${intelligenceReport.financialIntel.outstandingCount} open invoices`,
            delta: `${intelligenceReport.financialIntel.overdueInvoices.length} overdue`,
            deltaDir: intelligenceReport.financialIntel.overdueInvoices.length > 0 ? ('down' as const) : ('flat' as const),
            icon: <Clock className="w-4 h-4" />,
            accentVar: 'var(--color-warning)',
            page: 'invoice' as Page,
          },
          {
            label: 'Total Expenses',
            value: formatINR(kpis.totalExpenses),
            sub: `Period: ${bounds.label}`,
            delta: comparePrevious ? kpis.expenseDelta.label : 'Business spend',
            deltaDir: kpis.expenseDelta.direction,
            icon: <Receipt className="w-4 h-4" />,
            accentVar: 'var(--color-danger)',
            page: 'expenses' as Page,
          },
        ]
      : []),
    {
      label: 'Conversion Rate',
      value: `${kpis.conversionRate}%`,
      sub: 'Leads → Qualified/Clients',
      delta: `${deals.length} deals`,
      deltaDir: 'up' as const,
      icon: <TrendingUp className="w-4 h-4" />,
      accentVar: 'var(--color-secondary)',
      page: 'reports' as Page,
    },
  ];

  // Dynamic Widget Card Renderer supporting all 18 widgets + sizing
  const renderWidgetCard = (cfg: WidgetInstanceConfig) => {
    const def = WIDGET_CATALOG.find((w) => w.id === cfg.id);
    if (!def || (!canViewFinancials && def.financialOnly)) return null;

    const spanClass =
      cfg.size === 'lg' ? 'lg:col-span-2' : cfg.size === 'sm' ? 'lg:col-span-1' : 'lg:col-span-1';

    const CardHeader = ({ actionLabel }: { actionLabel?: string }) => (
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">{def.title}</h3>
          <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">{def.description}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate?.(def.targetPage)}
          className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer shrink-0 inline-flex items-center gap-1"
        >
          {actionLabel || 'Open'} <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );

    if (cfg.id === 'cash-flow' || cfg.id === 'revenue-overview') {
      return (
        <div key={cfg.id} className={`crm-card p-5 flex flex-col justify-between ${spanClass}`}>
          <CardHeader actionLabel={cfg.id === 'cash-flow' ? 'Reports' : 'Payments'} />
          <div className="flex flex-wrap items-center gap-4 mb-3 text-xs">
            <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Revenue: </span>
              <strong className="text-[var(--color-success)]">{formatINR(kpis.totalRevenue)}</strong>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Expenses: </span>
              <strong className="text-[var(--color-danger)]">{formatINR(kpis.totalExpenses)}</strong>
            </div>
            {comparePrevious && (
              <span className="text-[11px] font-semibold text-[var(--color-primary)]">{kpis.revenueDelta.label}</span>
            )}
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={intelligenceReport.revenueIntel.monthlyComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} />
                <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: 12, fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#269B76" strokeWidth={2.2} fill="#269B76" fillOpacity={0.2} />
                {cfg.id === 'cash-flow' && (
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#D95757" strokeWidth={2} fill="#D95757" fillOpacity={0.14} />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    if (cfg.id === 'total-expenses') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Expenses" />
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-extrabold text-[var(--text-primary)]">{formatINR(kpis.totalExpenses)}</div>
            {comparePrevious && <span className="text-xs font-semibold text-[var(--color-danger)]">{kpis.expenseDelta.label}</span>}
          </div>
          {intelligenceReport.financialIntel.expenseByCategory.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
              No expenses recorded in {bounds.label}.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {intelligenceReport.financialIntel.expenseByCategory.slice(0, 4).map((c) => (
                <div key={c.category} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-primary)] font-medium">{c.category}</span>
                    <span className="font-bold text-[var(--text-secondary)]">{formatINR(c.amount)} ({c.sharePct}%)</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--color-danger)]" style={{ width: `${c.sharePct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (cfg.id === 'net-profit') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Analytics" />
          <div className={`text-2xl font-extrabold ${kpis.netProfit >= 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}`}>
            {formatINR(kpis.netProfit)}
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[var(--text-secondary)]">Profit Margin</div>
              <div className="text-base font-bold text-[var(--text-primary)] mt-0.5">{intelligenceReport.executive.profitMarginPct}%</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[var(--text-secondary)]">Period Trend</div>
              <div className="text-base font-bold text-[var(--color-primary)] mt-0.5">{kpis.netDelta.label}</div>
            </div>
          </div>
        </div>
      );
    }

    if (cfg.id === 'total-leads') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Leads" />
          <div className="h-56 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-[50%] h-44 sm:h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={leadOverview} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={3}>
                    {leadOverview.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 w-full space-y-2 text-xs">
              {leadOverview.map((l, i) => (
                <div key={l.name} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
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
      );
    }

    if (cfg.id === 'monthly-sales-performance') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Pipeline" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={intelligenceReport.salesIntel.stageBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                <XAxis dataKey="stage" stroke="var(--text-tertiary)" fontSize={10} />
                <YAxis stroke="var(--text-tertiary)" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="value" name="Deal Value" fill="#269B76" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    if (cfg.id === 'active-clients') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Clients" />
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Total Clients</span>
              <div className="text-xl font-extrabold text-[var(--color-primary)] mt-0.5">{clients.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">New in Period</span>
              <div className="text-xl font-extrabold text-[var(--color-success)] mt-0.5">{kpis.clientsCurr}</div>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            {clients.slice(0, 3).map((c) => (
              <div key={c.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center">
                <span className="font-semibold text-[var(--text-primary)] truncate">{c.name}</span>
                <span className="text-[11px] text-[var(--color-primary)] font-semibold shrink-0">{c.status || 'Active'}</span>
              </div>
            ))}
            {clients.length === 0 && (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-[var(--text-tertiary)]">
                No clients onboarded yet.
              </div>
            )}
          </div>
        </div>
      );
    }

    if (cfg.id === 'sales-conversion-rate') {
      const wonDeals = deals.filter((d) => String(d.stage || '').toLowerCase() === 'won').length;
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Pipeline" />
          <div className="flex items-center justify-between">
            <div className="text-3xl font-extrabold text-[var(--color-primary)]">{kpis.conversionRate}%</div>
            <span className="px-2.5 py-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-xs font-bold">
              {wonDeals} Won Deals
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${Math.min(100, kpis.conversionRate)}%` }} />
          </div>
          <p className="text-xs text-[var(--text-secondary)] m-0">
            {intelligenceReport.salesIntel.convertedLeads} qualified/converted out of {leads.length} lead inquiries. Active pipeline opportunity: {canViewFinancials ? formatINR(intelligenceReport.revenueIntel.pipelineOpportunityValue) : `${deals.length} deals`}.
          </p>
        </div>
      );
    }

    if (cfg.id === 'active-projects' || cfg.id === 'project-completion') {
      const showList = cfg.id === 'active-projects'
        ? projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled')
        : projects;
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Projects" />
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Active</span>
              <div className="text-xl font-extrabold text-[var(--color-primary)] mt-0.5">{kpis.activeProjects}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Completion Rate</span>
              <div className="text-xl font-extrabold text-[var(--color-success)] mt-0.5">{intelligenceReport.projectIntel.completionRate}%</div>
            </div>
          </div>
          <div className="space-y-2 text-xs">
            {showList.slice(0, 3).map((p) => (
              <div key={p.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--text-primary)] truncate">{p.name}</span>
                  <span className="font-bold text-[var(--color-primary)] shrink-0 ml-2">{p.progress || 0}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-main)] overflow-hidden">
                  <div className="h-full rounded-full bg-[var(--color-secondary)]" style={{ width: `${Math.min(100, p.progress || 0)}%` }} />
                </div>
              </div>
            ))}
            {showList.length === 0 && (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-[var(--text-tertiary)]">
                No projects to display.
              </div>
            )}
          </div>
        </div>
      );
    }

    if (cfg.id === 'pending-tasks' || cfg.id === 'overdue-tasks') {
      const targetList = cfg.id === 'overdue-tasks' ? overdueTasksList : pendingTasksList;
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Tasks" />
          <div className="flex gap-2.5 text-xs">
            <div className="flex-1 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">{cfg.id === 'overdue-tasks' ? 'Overdue' : 'Pending'}</span>
              <div className={`text-xl font-extrabold mt-0.5 ${cfg.id === 'overdue-tasks' ? 'text-[var(--color-danger)]' : 'text-[var(--color-warning)]'}`}>
                {targetList.length}
              </div>
            </div>
            <div className="flex-1 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Completed</span>
              <div className="text-xl font-extrabold text-[var(--color-success)] mt-0.5">
                {scopedTasks.filter((t) => t.status === 'Completed').length}
              </div>
            </div>
          </div>
          {targetList.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
              {cfg.id === 'overdue-tasks' ? 'Zero overdue tasks right now.' : 'All scoped tasks completed.'}
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              {targetList.slice(0, 3).map((t) => (
                <div key={t.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center">
                  <span className="font-medium text-[var(--text-primary)] truncate">{t.title}</span>
                  <span className="text-[11px] text-[var(--text-secondary)] shrink-0 ml-2">{String(t.dueDate || '').slice(0, 10) || t.priority}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (cfg.id === 'pending-invoices' || cfg.id === 'outstanding-payments') {
      const openInvs = invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status));
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Invoices" />
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Open Invoices</span>
              <div className="text-xl font-extrabold text-[var(--color-warning)] mt-0.5">{openInvs.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <span className="text-[var(--text-secondary)]">Outstanding Balance</span>
              <div className="text-lg font-extrabold text-[var(--text-primary)] mt-0.5">{formatINR(kpis.pendingPayments)}</div>
            </div>
          </div>
          {openInvs.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
              All invoices settled.
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              {openInvs.slice(0, 3).map((inv) => (
                <div key={inv.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center">
                  <span className="truncate text-[var(--text-primary)] font-medium">
                    <strong className="font-mono text-[var(--color-primary)] mr-1.5">{inv.invoiceNumber}</strong>
                    {inv.clientName}
                  </span>
                  <span className={`font-bold shrink-0 ml-2 ${inv.isOverdue ? 'text-[var(--color-danger)]' : 'text-[var(--text-primary)]'}`}>
                    {formatINR(inv.balanceAmount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (cfg.id === 'upcoming-meetings') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Calendar" />
          {upcomingMeetingsList.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
              No upcoming meetings scheduled.
            </div>
          ) : (
            <div className="space-y-1.5 text-xs">
              {upcomingMeetingsList.slice(0, 4).map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text-primary)] truncate">{m.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{String(m.meetingDate || '').slice(0, 10)} • {m.meetingType || 'Meeting'}</div>
                  </div>
                  <span className="font-semibold text-[var(--color-primary)] shrink-0 ml-2">{m.startTime || 'Scheduled'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (cfg.id === 'recent-activities') {
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Alerts" />
          <div className="space-y-1.5 text-xs">
            {recentActivities.length === 0 ? (
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-[var(--text-tertiary)]">
                No recent activities recorded yet.
              </div>
            ) : (
              recentActivities.slice(0, 5).map((a, idx) => (
                <div
                  key={idx}
                  onClick={() => onNavigate?.(a.page)}
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center cursor-pointer hover:border-[var(--color-primary)]/40 transition-colors"
                >
                  <span className="truncate text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">{a.title}:</strong> {a.detail}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0 ml-2" />
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (cfg.id === 'team-performance') {
      const members = intelligenceReport.projectIntel.resourceLoad;
      return (
        <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
          <CardHeader actionLabel="Team" />
          {members.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] text-xs text-[var(--text-tertiary)]">
              No assigned tasks across team members yet ({employees.length} team member(s) in roster).
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {members.slice(0, 6).map((m) => {
                const total = m.activeTasks + m.completedTasks;
                const pct = total > 0 ? Math.round((m.completedTasks / total) * 100) : 0;
                return (
                  <div key={m.member} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[var(--text-primary)] truncate">{m.member}</span>
                      <span className="font-bold text-[var(--color-primary)]">{pct}% done</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-main)] overflow-hidden">
                      <div className="h-full rounded-full bg-[var(--color-success)]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[10.5px] text-[var(--text-secondary)]">
                      {m.activeTasks} active • {m.completedTasks} completed {m.overdueTasks > 0 ? `• ${m.overdueTasks} overdue` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // customer-acquisition
    return (
      <div key={cfg.id} className={`crm-card p-5 space-y-3 ${spanClass}`}>
        <CardHeader actionLabel="Clients" />
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
            <span className="text-[var(--text-secondary)]">Leads ({bounds.label})</span>
            <div className="text-xl font-extrabold text-[var(--color-primary)] mt-0.5">{kpis.leadsCurr}</div>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
            <span className="text-[var(--text-secondary)]">Clients ({bounds.label})</span>
            <div className="text-xl font-extrabold text-[var(--color-success)] mt-0.5">{kpis.clientsCurr}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {acquisitionSources.length === 0 ? (
            <span className="text-[var(--text-tertiary)]">No client source attribution yet.</span>
          ) : (
            acquisitionSources.map((s) => (
              <span key={s.source} className="px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold">
                {s.source}: {s.count}
              </span>
            ))
          )}
        </div>
      </div>
    );
  };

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

  const visibleLayoutItems = widgetLayout
    .filter((i) => i.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6 pb-12">
      {/* Live Toast */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[9998] px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold flex items-center gap-2.5 animate-slide-up ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
              : 'bg-[var(--bg-card)] border-[var(--color-primary)]/40 text-[var(--text-primary)]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[var(--color-success)] shrink-0" />
          )}
          <span>{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Welcome & Smart Command Header */}
      <div className="crm-card p-5 sm:p-6 flex flex-col gap-4 relative overflow-hidden">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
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
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                <span>Real-time BMS intelligence, cash flow health, sales pipeline &amp; project delivery</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-tertiary)]">
                  Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Advanced Date Filter */}
            <select
              aria-label="Dashboard reporting date range"
              value={dateFilter}
              onChange={(e) => handleDateFilterChange(e.target.value as DateRangeOption)}
              className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setComparePrevious((p) => !p)}
              title={`Compare against ${bounds.comparisonLabel}`}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                comparePrevious
                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/40 text-[var(--color-primary)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)]'
              }`}
            >
              {comparePrevious ? '✓ vs Prev Period' : 'Compare Period'}
            </button>

            <button
              type="button"
              onClick={() => setWidgetsDrawerOpen(true)}
              className="crm-btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Widgets
            </button>

            {/* Smart Refresh + Auto-Sync Selector */}
            <div className="flex items-center rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] overflow-hidden">
              <button
                type="button"
                disabled={syncing}
                onClick={() => loadAll({ manual: true })}
                title="Refresh dashboard telemetry now"
                aria-label="Refresh KPIs"
                className="p-2 bg-transparent border-none text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-[var(--color-primary)] ${syncing || loading ? 'animate-spin' : ''}`} />
              </button>
              <select
                aria-label="Automatic refresh interval"
                value={refreshIntervalMs}
                onChange={(e) => {
                  const ms = Number(e.target.value);
                  setRefreshIntervalMs(ms);
                  showToast(ms === 0 ? 'Auto-refresh disabled (Manual mode).' : `Auto-refresh enabled every ${REFRESH_INTERVAL_OPTIONS.find((o) => o.ms === ms)?.label}.`);
                }}
                className="pr-2 pl-1 py-1.5 bg-transparent border-none border-l border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                {REFRESH_INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.ms} value={opt.ms}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setExportModalMode('csv')}
              className="crm-btn-secondary flex items-center gap-1 px-3 py-2 text-xs"
            >
              <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> CSV
            </button>
            <button
              type="button"
              onClick={() => setExportModalMode('pdf')}
              className="crm-btn-secondary flex items-center gap-1 px-3 py-2 text-xs"
            >
              <Printer className="w-3.5 h-3.5 text-[var(--color-primary)]" /> PDF
            </button>
            <button
              type="button"
              onClick={() => setAiWorkspaceOpen(true)}
              className="crm-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" /> AI Insights
            </button>
          </div>
        </div>

        {/* Custom Date Range Bar (Start Date, End Date, Apply, Cancel) */}
        {(dateFilter === 'custom' || showCustomRangeBar) && (
          <div className="pt-3 border-t border-[var(--border-color)] flex flex-wrap items-center gap-3 text-xs animate-slide-up">
            <span className="text-[var(--text-secondary)] font-semibold">Custom Range:</span>
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-tertiary)]">Start</span>
              <DatePickerField
                value={draftCustomFrom}
                onChange={(val) => setDraftCustomFrom(val)}
                className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-tertiary)]">End</span>
              <DatePickerField
                value={draftCustomTo}
                onChange={(val) => setDraftCustomTo(val)}
                className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] whitespace-nowrap"
              />
            </div>
            <button type="button" onClick={handleApplyCustomRange} className="crm-btn-primary px-3.5 py-1.5 text-xs">
              Apply
            </button>
            <button type="button" onClick={handleCancelCustomRange} className="crm-btn-secondary px-3 py-1.5 text-xs">
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* 7. Quick Actions Strip (all 8 actions wired to real module forms) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)] mr-1 inline-flex items-center gap-1">
          <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Quick Actions:
        </span>
        {quickActions
          .filter((qa) => canViewFinancials || !qa.financialOnly)
          .map((qa) => (
            <button
              key={qa.label}
              type="button"
              onClick={() => triggerQuickAction(qa.page)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]/45 cursor-pointer transition-all shadow-[var(--shadow-sm)]"
            >
              <Plus className="w-3 h-3 text-[var(--color-primary)]" />
              {qa.icon}
              <span>{qa.label}</span>
            </button>
          ))}
      </div>

      {/* Live Intelligence Summary Banner */}
      <div
        onClick={() => setAiWorkspaceOpen(true)}
        className="crm-card p-4 border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:border-[var(--color-primary)] transition-all"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-xs leading-relaxed">
            <strong className="block text-sm text-[var(--text-primary)] mb-0.5">
              AI Executive Brief ({bounds.label})
            </strong>
            <span className="text-[var(--text-secondary)]">{intelligenceReport.executive.summaryText}</span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)] shrink-0">
          Open Full AI Insights <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>

      {/* 8 KPI Summary Cards */}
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
                onClick={() => onNavigate?.(kpi.page)}
                className="crm-card card-hover cursor-pointer p-4 sm:p-5 flex flex-col justify-between relative overflow-hidden group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">{kpi.label}</span>
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${kpi.accentVar} 14%, transparent)`,
                      color: kpi.accentVar,
                    }}
                  >
                    {kpi.icon}
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-numbers text-[var(--text-primary)] mt-3 tracking-tight">
                  {kpi.value}
                </div>
                <div className="flex items-center justify-between gap-2 mt-2.5 pt-2.5 border-t border-[var(--border-color)]">
                  <span className="text-[11px] text-[var(--text-secondary)] truncate">{kpi.sub}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10.5px] font-semibold shrink-0 ${
                      kpi.deltaDir === 'down' ? 'text-[var(--color-danger)]' : 'text-[var(--color-primary)]'
                    }`}
                  >
                    {kpi.deltaDir === 'down' ? <TrendingDown className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                    {kpi.delta}
                  </span>
                </div>
              </div>
            ))}
      </div>

      {/* 8. Business Health Score & 9. Smart Alerts Center */}
      <BusinessHealthAndAlerts
        health={healthReport}
        alerts={smartAlerts}
        readAlertIds={readAlertIds}
        dismissedAlertIds={dismissedAlertIds}
        onMarkAlertRead={handleMarkAlertRead}
        onDismissAlert={handleDismissAlert}
        onMarkAllRead={handleMarkAllRead}
        onNavigate={onNavigate}
      />

      {/* 1. Customizable Dynamic Widget Grid (Supports 18 Widgets, Sizing, Reordering & Presets) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--color-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">
              Active Workspace Widgets ({visibleLayoutItems.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setWidgetsDrawerOpen(true)}
            className="text-xs font-semibold text-[var(--color-primary)] hover:underline bg-transparent border-none cursor-pointer"
          >
            Customize Widgets →
          </button>
        </div>

        {visibleLayoutItems.length === 0 ? (
          <div className="crm-card p-10 text-center space-y-3">
            <SlidersHorizontal className="w-8 h-8 text-[var(--text-tertiary)] mx-auto" />
            <div className="text-sm font-bold text-[var(--text-primary)]">No dashboard widgets selected</div>
            <p className="text-xs text-[var(--text-secondary)] m-0">
              Open the Widgets customization drawer to add charts, activity streams, or apply a preset layout.
            </p>
            <button type="button" onClick={() => setWidgetsDrawerOpen(true)} className="crm-btn-primary px-4 py-2 text-xs">
              Configure Widgets
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {visibleLayoutItems.map((cfg) => renderWidgetCard(cfg))}
          </div>
        )}
      </div>

      {/* Interactive Customization Drawer (18 Widgets, Drag-Drop, Resize, Search, Preview, Presets) */}
      <WidgetsDrawerModal
        open={widgetsDrawerOpen}
        onClose={() => setWidgetsDrawerOpen(false)}
        layout={widgetLayout}
        onSaveLayout={handleSaveWidgetLayout}
        canViewFinancials={canViewFinancials}
        previewSummaryMap={previewSummaryMap}
      />

      {/* Full AI Insights Workspace (Sections A–F + Live Copilot) */}
      <AIInsightsWorkspace
        open={aiWorkspaceOpen}
        onClose={() => setAiWorkspaceOpen(false)}
        report={intelligenceReport}
        lastUpdated={lastUpdated}
        userRole={userRole}
        canViewFinancials={canViewFinancials}
        onNavigate={onNavigate}
      />

      {/* Advanced CSV & PDF Export Modals */}
      <ExportDialogsModal
        mode={exportModalMode}
        onClose={() => setExportModalMode(null)}
        data={analyticsInput}
        report={intelligenceReport}
        health={healthReport}
        canViewFinancials={canViewFinancials}
        onNotify={(msg) => showToast(msg, 'success')}
      />
    </div>
  );
}
