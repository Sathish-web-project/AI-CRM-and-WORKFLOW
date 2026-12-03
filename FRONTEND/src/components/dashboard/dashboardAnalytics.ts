import type { Page } from '../../App';

export type DateRangeOption =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'last_quarter'
  | 'this_year'
  | 'last_year'
  | 'custom';

export const DATE_RANGE_OPTIONS: Array<{ value: DateRangeOption; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'last_quarter', label: 'Last Quarter' },
  { value: 'this_year', label: 'This Year' },
  { value: 'last_year', label: 'Last Year' },
  { value: 'custom', label: 'Custom Date Range' },
];

export interface DateBounds {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  label: string;
  comparisonLabel: string;
}

export function getDateRangeBounds(
  option: DateRangeOption,
  customFrom: string,
  customTo: string
): DateBounds {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  let start = startOfDay(now);
  let end = endOfDay(now);
  let label = 'This Month';

  switch (option) {
    case 'today': {
      start = startOfDay(now);
      end = endOfDay(now);
      label = 'Today';
      break;
    }
    case 'yesterday': {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      start = startOfDay(y);
      end = endOfDay(y);
      label = 'Yesterday';
      break;
    }
    case 'this_week': {
      const day = now.getDay();
      const diffToMon = (day + 6) % 7;
      const mon = new Date(now);
      mon.setDate(now.getDate() - diffToMon);
      start = startOfDay(mon);
      end = endOfDay(now);
      label = 'This Week';
      break;
    }
    case 'last_week': {
      const day = now.getDay();
      const diffToMon = (day + 6) % 7;
      const thisMon = new Date(now);
      thisMon.setDate(now.getDate() - diffToMon);
      const lastMon = new Date(thisMon);
      lastMon.setDate(thisMon.getDate() - 7);
      const lastSun = new Date(thisMon);
      lastSun.setDate(thisMon.getDate() - 1);
      start = startOfDay(lastMon);
      end = endOfDay(lastSun);
      label = 'Last Week';
      break;
    }
    case 'this_month': {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      end = endOfDay(now);
      label = 'This Month';
      break;
    }
    case 'last_month': {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      label = 'Last Month';
      break;
    }
    case 'this_quarter': {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      start = new Date(now.getFullYear(), qMonth, 1, 0, 0, 0, 0);
      end = endOfDay(now);
      label = 'This Quarter';
      break;
    }
    case 'last_quarter': {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      start = new Date(now.getFullYear(), qMonth - 3, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), qMonth, 0, 23, 59, 59, 999);
      label = 'Last Quarter';
      break;
    }
    case 'this_year': {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      end = endOfDay(now);
      label = 'This Year';
      break;
    }
    case 'last_year': {
      start = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
      label = 'Last Year';
      break;
    }
    case 'custom': {
      const s = customFrom ? new Date(`${customFrom}T00:00:00`) : startOfDay(new Date(Date.now() - 86400000 * 30));
      const e = customTo ? new Date(`${customTo}T23:59:59.999`) : endOfDay(now);
      start = Number.isNaN(s.getTime()) ? startOfDay(now) : s;
      end = Number.isNaN(e.getTime()) ? endOfDay(now) : e;
      if (end < start) end = endOfDay(start);
      label = `${start.toISOString().slice(0, 10)} → ${end.toISOString().slice(0, 10)}`;
      break;
    }
  }

  const spanMs = Math.max(86400000 - 1, end.getTime() - start.getTime());
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - spanMs);

  return {
    start,
    end,
    prevStart,
    prevEnd,
    label,
    comparisonLabel: `${prevStart.toISOString().slice(0, 10)} → ${prevEnd.toISOString().slice(0, 10)}`,
  };
}

export function isDateInBounds(dateStr: string | undefined | null, start: Date, end: Date): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() >= start.getTime() && d.getTime() <= end.getTime();
}

export interface DeltaResult {
  percent: number | null;
  direction: 'up' | 'down' | 'flat';
  label: string;
}

export function calculateDelta(current: number, previous: number): DeltaResult {
  if (previous === 0 && current === 0) {
    return { percent: 0, direction: 'flat', label: '0% vs prev' };
  }
  if (previous === 0) {
    return { percent: null, direction: 'up', label: 'New activity' };
  }
  const pct = Math.round(((current - previous) / Math.abs(previous)) * 100);
  if (pct === 0) return { percent: 0, direction: 'flat', label: '0% vs prev' };
  return {
    percent: pct,
    direction: pct > 0 ? 'up' : 'down',
    label: `${pct > 0 ? '+' : ''}${pct}% vs prev`,
  };
}

// ============================================================================
// WIDGET CATALOG (18 Widgets across 7 Categories) & LAYOUT PRESETS
// ============================================================================

export type WidgetCategory =
  | 'Business Overview'
  | 'Finance'
  | 'Sales & CRM'
  | 'Projects'
  | 'Tasks & Productivity'
  | 'Clients'
  | 'Team Performance';

export type WidgetSize = 'sm' | 'md' | 'lg';

export interface WidgetDefinition {
  id: string;
  title: string;
  description: string;
  category: WidgetCategory;
  defaultSize: WidgetSize;
  targetPage: Page;
  financialOnly?: boolean;
}

export interface WidgetInstanceConfig {
  id: string;
  visible: boolean;
  size: WidgetSize;
  order: number;
}

export const WIDGET_CATEGORIES: WidgetCategory[] = [
  'Business Overview',
  'Finance',
  'Sales & CRM',
  'Projects',
  'Tasks & Productivity',
  'Clients',
  'Team Performance',
];

export const WIDGET_CATALOG: WidgetDefinition[] = [
  {
    id: 'revenue-overview',
    title: 'Revenue Overview',
    description: 'Period cash collected, trend vs expenses, and revenue trajectory.',
    category: 'Business Overview',
    defaultSize: 'lg',
    targetPage: 'payment',
    financialOnly: true,
  },
  {
    id: 'total-expenses',
    title: 'Total Expenses',
    description: 'Operating spend breakdown by category across selected range.',
    category: 'Finance',
    defaultSize: 'md',
    targetPage: 'expenses',
    financialOnly: true,
  },
  {
    id: 'net-profit',
    title: 'Net Profit',
    description: 'Net cash surplus & margin % after operating expenses.',
    category: 'Finance',
    defaultSize: 'md',
    targetPage: 'reports',
    financialOnly: true,
  },
  {
    id: 'total-leads',
    title: 'Total Leads',
    description: 'Incoming inquiries and lead stage distribution donut chart.',
    category: 'Sales & CRM',
    defaultSize: 'md',
    targetPage: 'leads',
  },
  {
    id: 'active-clients',
    title: 'Active Clients',
    description: 'Active client accounts, recent onboarding & top engagements.',
    category: 'Clients',
    defaultSize: 'md',
    targetPage: 'clients',
  },
  {
    id: 'sales-conversion-rate',
    title: 'Sales Conversion Rate',
    description: 'Lead-to-client & deal win velocity across funnel stages.',
    category: 'Sales & CRM',
    defaultSize: 'md',
    targetPage: 'pipeline',
  },
  {
    id: 'active-projects',
    title: 'Active Projects',
    description: 'In-flight client projects, health flags & upcoming deadlines.',
    category: 'Projects',
    defaultSize: 'md',
    targetPage: 'projects-active',
  },
  {
    id: 'project-completion',
    title: 'Project Completion',
    description: 'Completion percentage & milestone progress across deliverables.',
    category: 'Projects',
    defaultSize: 'md',
    targetPage: 'projects-all',
  },
  {
    id: 'pending-tasks',
    title: 'Pending Tasks',
    description: 'Active workload queue, status distribution & due dates.',
    category: 'Tasks & Productivity',
    defaultSize: 'md',
    targetPage: 'tasks',
  },
  {
    id: 'overdue-tasks',
    title: 'Overdue Tasks',
    description: 'Delayed tasks requiring immediate assignee follow-up.',
    category: 'Tasks & Productivity',
    defaultSize: 'sm',
    targetPage: 'tasks',
  },
  {
    id: 'pending-invoices',
    title: 'Pending Invoices',
    description: 'Open & partially paid invoices awaiting settlement.',
    category: 'Finance',
    defaultSize: 'md',
    targetPage: 'invoice',
    financialOnly: true,
  },
  {
    id: 'outstanding-payments',
    title: 'Outstanding Payments',
    description: 'Receivables balance & overdue aging alert breakdown.',
    category: 'Finance',
    defaultSize: 'md',
    targetPage: 'invoice',
    financialOnly: true,
  },
  {
    id: 'cash-flow',
    title: 'Cash Flow',
    description: 'Monthly inflow vs outflow area chart & net cash delta.',
    category: 'Business Overview',
    defaultSize: 'lg',
    targetPage: 'reports',
    financialOnly: true,
  },
  {
    id: 'monthly-sales-performance',
    title: 'Monthly Sales Performance',
    description: 'Pipeline stage volume & deal value distribution bar chart.',
    category: 'Sales & CRM',
    defaultSize: 'lg',
    targetPage: 'pipeline',
  },
  {
    id: 'recent-activities',
    title: 'Recent Activities',
    description: 'Live stream of inquiries, deals, payments, and tasks.',
    category: 'Business Overview',
    defaultSize: 'md',
    targetPage: 'notifications',
  },
  {
    id: 'upcoming-meetings',
    title: 'Upcoming Meetings',
    description: 'Today’s and upcoming scheduled client/team sessions.',
    category: 'Tasks & Productivity',
    defaultSize: 'md',
    targetPage: 'meetings',
  },
  {
    id: 'team-performance',
    title: 'Team Performance',
    description: 'Task load, completion rates & deal volume by team member.',
    category: 'Team Performance',
    defaultSize: 'lg',
    targetPage: 'team-management',
  },
  {
    id: 'customer-acquisition',
    title: 'Customer Acquisition',
    description: 'New leads vs newly onboarded clients by acquisition source.',
    category: 'Clients',
    defaultSize: 'md',
    targetPage: 'clients',
  },
];

export interface LayoutPreset {
  id: string;
  name: string;
  description: string;
  items: WidgetInstanceConfig[];
}

const makePresetItems = (visibleIds: string[], sizeOverrides: Record<string, WidgetSize> = {}): WidgetInstanceConfig[] => {
  const orderedIds = [
    ...visibleIds,
    ...WIDGET_CATALOG.map((w) => w.id).filter((id) => !visibleIds.includes(id)),
  ];
  return orderedIds.map((id, idx) => {
    const def = WIDGET_CATALOG.find((w) => w.id === id)!;
    return {
      id,
      visible: visibleIds.includes(id),
      size: sizeOverrides[id] || def.defaultSize,
      order: idx,
    };
  });
};

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: 'executive',
    name: 'Executive Default',
    description: 'Balanced view of cash flow, sales pipeline, projects, tasks & meetings.',
    items: makePresetItems([
      'cash-flow',
      'total-leads',
      'monthly-sales-performance',
      'active-projects',
      'outstanding-payments',
      'upcoming-meetings',
      'pending-tasks',
      'recent-activities',
    ]),
  },
  {
    id: 'finance',
    name: 'Finance & Cash Command',
    description: 'Prioritizes revenue, expenses, net profit, pending invoices & receivables.',
    items: makePresetItems(
      [
        'cash-flow',
        'revenue-overview',
        'net-profit',
        'total-expenses',
        'pending-invoices',
        'outstanding-payments',
      ],
      { 'net-profit': 'md', 'total-expenses': 'md' }
    ),
  },
  {
    id: 'sales',
    name: 'Sales & Growth Focus',
    description: 'Centers on leads, conversion rate, pipeline stages & client acquisition.',
    items: makePresetItems([
      'monthly-sales-performance',
      'total-leads',
      'sales-conversion-rate',
      'customer-acquisition',
      'active-clients',
      'upcoming-meetings',
    ]),
  },
  {
    id: 'delivery',
    name: 'Operations & Delivery',
    description: 'Highlights active projects, completion velocity, overdue tasks & team load.',
    items: makePresetItems([
      'team-performance',
      'active-projects',
      'project-completion',
      'pending-tasks',
      'overdue-tasks',
      'upcoming-meetings',
      'recent-activities',
    ]),
  },
];

export const getDefaultWidgetLayout = (): WidgetInstanceConfig[] =>
  LAYOUT_PRESETS[0].items.map((item) => ({ ...item }));

export function loadUserWidgetLayout(userKey: string): WidgetInstanceConfig[] {
  const storageKey = `nexora_dashboard_layout_v2_${userKey || 'default'}`;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const validIds = new Set(WIDGET_CATALOG.map((w) => w.id));
        const byId = new Map<string, WidgetInstanceConfig>();
        parsed.forEach((p: any, i: number) => {
          if (p && validIds.has(p.id)) {
            byId.set(p.id, {
              id: p.id,
              visible: Boolean(p.visible),
              size: p.size === 'sm' || p.size === 'md' || p.size === 'lg' ? p.size : 'md',
              order: typeof p.order === 'number' ? p.order : i,
            });
          }
        });
        WIDGET_CATALOG.forEach((def, idx) => {
          if (!byId.has(def.id)) {
            byId.set(def.id, {
              id: def.id,
              visible: false,
              size: def.defaultSize,
              order: 100 + idx,
            });
          }
        });
        return Array.from(byId.values())
          .sort((a, b) => a.order - b.order)
          .map((item, idx) => ({ ...item, order: idx }));
      }
    }
  } catch {
    /* ignore */
  }
  return getDefaultWidgetLayout();
}

export function saveUserWidgetLayout(userKey: string, layout: WidgetInstanceConfig[]) {
  const storageKey = `nexora_dashboard_layout_v2_${userKey || 'default'}`;
  try {
    localStorage.setItem(storageKey, JSON.stringify(layout));
  } catch {
    /* ignore */
  }
}

// ============================================================================
// TRANSPARENT BUSINESS HEALTH SCORE
// ============================================================================

export interface HealthCategoryBreakdown {
  key: string;
  label: string;
  weight: number;
  score: number;
  status: 'Excellent' | 'Healthy' | 'Watch' | 'Critical' | 'No Data';
  metricValue: string;
  explanation: string;
  insufficientData?: boolean;
}

export interface BusinessHealthReport {
  overallScore: number;
  gradeLabel: 'Strong' | 'Stable' | 'Needs Attention' | 'At Risk';
  summary: string;
  methodology: string;
  categories: HealthCategoryBreakdown[];
  positives: string[];
  attentionItems: string[];
}

export interface AnalyticsInput {
  leads: any[];
  clients: any[];
  projects: any[];
  deals: any[];
  meetings: any[];
  tasks: any[];
  expenses: any[];
  invoices: any[];
  payments: any[];
  services: any[];
  employees: any[];
  bounds: DateBounds;
}

const toStatusFromScore = (score: number, insufficient?: boolean): HealthCategoryBreakdown['status'] => {
  if (insufficient) return 'No Data';
  if (score >= 85) return 'Excellent';
  if (score >= 68) return 'Healthy';
  if (score >= 48) return 'Watch';
  return 'Critical';
};

export function computeBusinessHealthScore(data: AnalyticsInput): BusinessHealthReport {
  const { leads, clients, projects, deals, tasks, expenses, invoices, payments, bounds } = data;
  const periodRevenue = payments
    .filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, bounds.start, bounds.end))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const periodExpenses = expenses
    .filter((e) => isDateInBounds(e.expenseDate || e.createdAt, bounds.start, bounds.end))
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);

  // 1. Revenue Performance (20%)
  const hasFinancialActivity = periodRevenue > 0 || periodExpenses > 0;
  let revenueScore = 50;
  if (hasFinancialActivity) {
    if (periodExpenses === 0 && periodRevenue > 0) revenueScore = 95;
    else {
      const ratio = periodRevenue / Math.max(1, periodExpenses);
      revenueScore = Math.min(100, Math.max(15, Math.round(ratio * 55)));
    }
  }

  // 2. Cash Flow (20%)
  const netCash = periodRevenue - periodExpenses;
  let cashScore = 50;
  if (hasFinancialActivity) {
    const share = periodRevenue / Math.max(1, periodRevenue + periodExpenses);
    cashScore = Math.min(100, Math.max(10, Math.round(share * 115)));
  }

  // 3. Sales Pipeline (15%)
  const hasSalesData = leads.length > 0 || deals.length > 0;
  const convertedLeads = leads.filter((l) => {
    const st = String(l.status || '').toLowerCase();
    return st.includes('convert') || st.includes('qualif') || st.includes('won');
  }).length;
  const activePipelineDeals = deals.filter((d) => !['won', 'lost'].includes(String(d.stage || '').toLowerCase()));
  const wonDeals = deals.filter((d) => String(d.stage || '').toLowerCase() === 'won').length;
  let pipelineScore = 50;
  if (hasSalesData) {
    const convPct = leads.length > 0 ? (convertedLeads / leads.length) * 100 : 0;
    const winRatio = deals.length > 0 ? (wonDeals / deals.length) * 100 : 0;
    const activeBonus = activePipelineDeals.length > 0 ? 25 : 0;
    pipelineScore = Math.min(100, Math.max(25, Math.round(convPct * 0.5 + winRatio * 0.4 + activeBonus)));
  }

  // 4. Project Delivery (15%)
  const hasProjects = projects.length > 0;
  const delayedProjects = projects.filter((p) => p.isDelayed && p.status !== 'Completed').length;
  const completedProjects = projects.filter((p) => p.status === 'Completed' || (Number(p.progress) || 0) >= 100).length;
  let projectScore = 50;
  if (hasProjects) {
    const onTrackCount = projects.length - delayedProjects;
    projectScore = Math.min(100, Math.max(20, Math.round((onTrackCount / projects.length) * 85 + (completedProjects > 0 ? 15 : 0))));
  }

  // 5. Outstanding Payments (15%)
  const openInvoices = invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status));
  const totalBilled = invoices.reduce((s, i) => s + (Number(i.totalAmount) || Number(i.balanceAmount) || 0), 0);
  const openBalance = openInvoices.reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);
  const overdueInvoices = openInvoices.filter((i) => i.isOverdue);
  let receivableScore = 50;
  if (invoices.length > 0) {
    const overduePenalty = overdueInvoices.length * 15;
    const collectionRatio = totalBilled > 0 ? 1 - openBalance / totalBilled : 1;
    receivableScore = Math.min(100, Math.max(15, Math.round(collectionRatio * 95 + 5 - overduePenalty)));
  }

  // 6. Task Completion (15%)
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const overdueTasks = tasks.filter((t) => t.isOverdue && t.status !== 'Completed').length;
  let taskScore = 50;
  if (tasks.length > 0) {
    const completionRatio = completedTasks / tasks.length;
    const overdueRate = overdueTasks / tasks.length;
    taskScore = Math.min(100, Math.max(15, Math.round(completionRatio * 80 + (1 - overdueRate) * 20)));
  }

  const categories: HealthCategoryBreakdown[] = [
    {
      key: 'revenue',
      label: 'Revenue Performance',
      weight: 20,
      score: revenueScore,
      status: toStatusFromScore(revenueScore, !hasFinancialActivity),
      metricValue: hasFinancialActivity ? `${periodExpenses > 0 ? (periodRevenue / periodExpenses).toFixed(2) : '∞'}x spend coverage` : 'No period entries',
      explanation: hasFinancialActivity
        ? `Derived from collected revenue (${periodRevenue.toLocaleString('en-IN')}) vs period spend (${periodExpenses.toLocaleString('en-IN')}).`
        : 'Insufficient revenue/expense transactions in this period (neutral 50 baseline).',
      insufficientData: !hasFinancialActivity,
    },
    {
      key: 'cashflow',
      label: 'Cash Flow Balance',
      weight: 20,
      score: cashScore,
      status: toStatusFromScore(cashScore, !hasFinancialActivity),
      metricValue: hasFinancialActivity ? `${netCash >= 0 ? '+' : ''}${Math.round(netCash).toLocaleString('en-IN')} INR net` : 'No cash movement',
      explanation: hasFinancialActivity
        ? `Measures positive inflow share: collected / (collected + operating expenses).`
        : 'Waiting for payment or expense records in selected range.',
      insufficientData: !hasFinancialActivity,
    },
    {
      key: 'pipeline',
      label: 'Sales Pipeline',
      weight: 15,
      score: pipelineScore,
      status: toStatusFromScore(pipelineScore, !hasSalesData),
      metricValue: hasSalesData ? `${activePipelineDeals.length} active deals • ${convertedLeads}/${leads.length} qualified` : 'No funnel records',
      explanation: 'Combines lead qualification ratio, won-deal ratio, and active pipeline presence.',
      insufficientData: !hasSalesData,
    },
    {
      key: 'projects',
      label: 'Project Delivery',
      weight: 15,
      score: projectScore,
      status: toStatusFromScore(projectScore, !hasProjects),
      metricValue: hasProjects ? `${projects.length - delayedProjects}/${projects.length} on track` : 'No projects',
      explanation: 'Computed from active/completed project on-schedule ratio minus delayed flags.',
      insufficientData: !hasProjects,
    },
    {
      key: 'receivables',
      label: 'Outstanding Payments',
      weight: 15,
      score: receivableScore,
      status: toStatusFromScore(receivableScore, invoices.length === 0),
      metricValue: invoices.length > 0 ? `${overdueInvoices.length} overdue / ${openInvoices.length} open` : 'No invoices',
      explanation: 'Evaluates collected invoice share minus penalty for overdue unpaid balances.',
      insufficientData: invoices.length === 0,
    },
    {
      key: 'tasks',
      label: 'Task Completion',
      weight: 15,
      score: taskScore,
      status: toStatusFromScore(taskScore, tasks.length === 0),
      metricValue: tasks.length > 0 ? `${completedTasks}/${tasks.length} done • ${overdueTasks} overdue` : 'No tasks',
      explanation: 'Reflects completed task share (80%) plus non-overdue discipline (20%).',
      insufficientData: tasks.length === 0,
    },
  ];

  const overallScore = Math.round(
    categories.reduce((acc, c) => acc + c.score * (c.weight / 100), 0)
  );

  const positives: string[] = [];
  const attentionItems: string[] = [];

  if (hasFinancialActivity && netCash > 0) positives.push(`Positive net cash flow of ₹${Math.round(netCash).toLocaleString('en-IN')} in selected period.`);
  if (hasFinancialActivity && netCash < 0) attentionItems.push(`Operating expenses exceed collected revenue by ₹${Math.abs(Math.round(netCash)).toLocaleString('en-IN')}.`);
  if (overdueInvoices.length > 0) attentionItems.push(`${overdueInvoices.length} overdue invoice(s) need payment follow-up.`);
  else if (invoices.length > 0) positives.push('Zero overdue invoices recorded.');
  if (delayedProjects > 0) attentionItems.push(`${delayedProjects} project(s) flagged as delayed against target deadlines.`);
  else if (projects.length > 0) positives.push('All active projects are currently on schedule.');
  if (overdueTasks > 0) attentionItems.push(`${overdueTasks} overdue task(s) require assignee check-in.`);
  else if (tasks.length > 0) positives.push('No overdue tasks detected across active teams.');
  if (clients.length > 0 && activePipelineDeals.length > 0) positives.push(`${activePipelineDeals.length} active deal(s) advancing alongside ${clients.length} client account(s).`);

  if (positives.length === 0) positives.push('Core BMS workspace modules are active and tracking live operational records.');

  const gradeLabel: BusinessHealthReport['gradeLabel'] =
    overallScore >= 80 ? 'Strong' : overallScore >= 65 ? 'Stable' : overallScore >= 45 ? 'Needs Attention' : 'At Risk';

  return {
    overallScore,
    gradeLabel,
    summary: `Weighted score across 6 operational pillars (${categories.filter((c) => !c.insufficientData).length}/6 with live records in current view).`,
    methodology:
      'Transparent formula: Revenue Coverage (20%) + Cash Flow Share (20%) + Pipeline Momentum (15%) + Project On-Time Rate (15%) + Receivables Health (15%) + Task Completion (15%). Pillars without data default to a neutral 50 baseline.',
    categories,
    positives,
    attentionItems,
  };
}

// ============================================================================
// SMART ALERTS GENERATOR
// ============================================================================

export type AlertCategory = 'Financial' | 'Sales' | 'Project' | 'Task' | 'Client' | 'System';
export type AlertPriority = 'Critical' | 'High' | 'Medium' | 'Low';

export interface SmartAlertItem {
  id: string;
  category: AlertCategory;
  priority: AlertPriority;
  title: string;
  description: string;
  timestamp: string;
  targetPage: Page;
  backendId?: string;
}

export function buildSmartAlerts(data: AnalyticsInput, notifications: any[]): SmartAlertItem[] {
  const alerts: SmartAlertItem[] = [];
  const nowIso = new Date().toISOString();

  data.invoices
    .filter((i) => i.isOverdue && !['Paid', 'Cancelled'].includes(i.status))
    .slice(0, 4)
    .forEach((inv) => {
      alerts.push({
        id: `inv-overdue-${inv.id || inv.invoiceNumber}`,
        category: 'Financial',
        priority: 'Critical',
        title: `Overdue Invoice ${inv.invoiceNumber || ''}`.trim(),
        description: `${inv.clientName || 'Client'} owes ₹${Number(inv.balanceAmount || 0).toLocaleString('en-IN')} (Due ${String(inv.dueDate || '').slice(0, 10) || 'past due'}).`,
        timestamp: inv.dueDate || inv.updatedAt || nowIso,
        targetPage: 'invoice',
      });
    });

  const openBalanceTotal = data.invoices
    .filter((i) => !['Paid', 'Cancelled'].includes(i.status))
    .reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);
  if (openBalanceTotal > 0 && alerts.filter((a) => a.category === 'Financial').length === 0) {
    alerts.push({
      id: 'fin-open-receivables',
      category: 'Financial',
      priority: 'Medium',
      title: 'Pending Invoice Receivables',
      description: `₹${openBalanceTotal.toLocaleString('en-IN')} across ${data.invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status)).length} open invoice(s) awaiting collection.`,
      timestamp: nowIso,
      targetPage: 'invoice',
    });
  }

  data.projects
    .filter((p) => p.isDelayed && p.status !== 'Completed')
    .slice(0, 3)
    .forEach((p) => {
      alerts.push({
        id: `proj-delay-${p.id}`,
        category: 'Project',
        priority: 'High',
        title: `Project Behind Schedule: ${p.name}`,
        description: `Progress ${p.progress || 0}% — target deadline ${String(p.dueDate || '').slice(0, 10) || 'pending review'}.`,
        timestamp: p.updatedAt || nowIso,
        targetPage: 'projects-active',
      });
    });

  data.tasks
    .filter((t) => t.isOverdue && t.status !== 'Completed')
    .slice(0, 4)
    .forEach((t) => {
      alerts.push({
        id: `task-overdue-${t.id}`,
        category: 'Task',
        priority: 'High',
        title: `Overdue Task: ${t.title}`,
        description: `Assigned to ${t.assignedTo || 'Team Member'} • Due ${String(t.dueDate || '').slice(0, 10) || 'N/A'}.`,
        timestamp: t.dueDate || t.updatedAt || nowIso,
        targetPage: 'tasks',
      });
    });

  data.deals
    .filter((d) => ['proposal sent', 'negotiation'].includes(String(d.stage || '').toLowerCase()))
    .slice(0, 3)
    .forEach((d) => {
      alerts.push({
        id: `deal-followup-${d.id}`,
        category: 'Sales',
        priority: 'Medium',
        title: `Proposal Pending: ${d.title}`,
        description: `Stage: ${d.stage} • Value ₹${Number(d.value || 0).toLocaleString('en-IN')} • Owner: ${d.owner || 'Sales'}.`,
        timestamp: d.updatedAt || d.createdAt || nowIso,
        targetPage: 'pipeline',
      });
    });

  data.clients
    .filter((c) => Boolean(c.followUpDate || c.nextFollowUp))
    .slice(0, 2)
    .forEach((c) => {
      alerts.push({
        id: `client-followup-${c.id}`,
        category: 'Client',
        priority: 'Low',
        title: `Client Follow-Up Scheduled: ${c.name}`,
        description: `${c.companyName || 'Account'} scheduled for follow-up on ${String(c.followUpDate || c.nextFollowUp).slice(0, 10)}.`,
        timestamp: c.followUpDate || c.nextFollowUp || nowIso,
        targetPage: 'clients',
      });
    });

  (notifications || []).slice(0, 5).forEach((n: any, idx: number) => {
    const rawCat = String(n.category || n.module || 'System');
    const cat: AlertCategory =
      rawCat.toLowerCase().includes('fin') || rawCat.toLowerCase().includes('inv') || rawCat.toLowerCase().includes('pay')
        ? 'Financial'
        : rawCat.toLowerCase().includes('lead') || rawCat.toLowerCase().includes('deal') || rawCat.toLowerCase().includes('sale')
          ? 'Sales'
          : rawCat.toLowerCase().includes('proj')
            ? 'Project'
            : rawCat.toLowerCase().includes('task')
              ? 'Task'
              : rawCat.toLowerCase().includes('client')
                ? 'Client'
                : 'System';
    alerts.push({
      id: `notif-${n.id || idx}`,
      backendId: n.id ? String(n.id) : undefined,
      category: cat,
      priority: n.priority === 'High' || n.priority === 'Critical' ? n.priority : 'Low',
      title: n.title || 'Workspace Update',
      description: n.message || n.description || 'Check BMS Notifications for details.',
      timestamp: n.createdAt || nowIso,
      targetPage: 'notifications',
    });
  });

  if (alerts.length === 0) {
    alerts.push({
      id: 'sys-healthy',
      category: 'System',
      priority: 'Low',
      title: 'Workspace Operating Normally',
      description: 'No overdue invoices, delayed projects, or overdue tasks require urgent escalation.',
      timestamp: nowIso,
      targetPage: 'dashboard',
    });
  }

  return alerts;
}

// ============================================================================
// REAL-DATA AI INSIGHTS REPORT ENGINE (Sections A–F)
// ============================================================================

export interface RealIntelligenceReport {
  generatedAt: string;
  periodLabel: string;
  comparisonLabel: string;
  executive: {
    revenueCurrent: number;
    revenuePrev: number;
    revenueDelta: DeltaResult;
    expenseCurrent: number;
    expensePrev: number;
    expenseDelta: DeltaResult;
    netProfitCurrent: number;
    profitMarginPct: number;
    healthScore: number;
    healthGrade: string;
    hasEnoughData: boolean;
    summaryText: string;
  };
  revenueIntel: {
    monthlyComparison: Array<{ month: string; revenue: number; expenses: number; net: number }>;
    topServices: Array<{ name: string; revenue: number; dealCount: number }>;
    pipelineOpportunityValue: number;
    runRateMonthlyEstimate: number;
    forecastNote: string;
  };
  salesIntel: {
    totalLeads: number;
    convertedLeads: number;
    conversionRate: number;
    stageBreakdown: Array<{ stage: string; count: number; value: number }>;
    lostDealsCount: number;
    lostReasons: Array<{ reason: string; count: number }>;
    ownerLeaderboard: Array<{ owner: string; dealCount: number; wonCount: number; pipelineValue: number }>;
    topProposals: Array<{ title: string; client: string; value: number; stage: string }>;
  };
  financialIntel: {
    outstandingCount: number;
    outstandingBalance: number;
    overdueInvoices: Array<{ invoiceNumber: string; clientName: string; balance: number; dueDate: string }>;
    expenseByCategory: Array<{ category: string; amount: number; sharePct: number }>;
    expenseSpikeWarning: string | null;
    profitMarginPct: number;
  };
  projectIntel: {
    totalProjects: number;
    completedCount: number;
    completionRate: number;
    delayedProjects: Array<{ name: string; client: string; progress: number; dueDate: string }>;
    upcomingDeadlines: Array<{ name: string; dueDate: string; progress: number }>;
    resourceLoad: Array<{ member: string; activeTasks: number; completedTasks: number; overdueTasks: number }>;
    projectProfitability: Array<{ name: string; budgetOrRevenue: number; expenseSpend: number; netMargin: number }>;
  };
  recommendations: Array<{
    id: string;
    priority: AlertPriority;
    category: string;
    title: string;
    detail: string;
    targetPage: Page;
    actionLabel: string;
  }>;
}

export function buildRealIntelligenceReport(data: AnalyticsInput): RealIntelligenceReport {
  const { leads, projects, deals, tasks, expenses, invoices, payments, services, bounds } = data;
  const health = computeBusinessHealthScore(data);

  const revenueCurrent = payments
    .filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, bounds.start, bounds.end))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const revenuePrev = payments
    .filter((p) => p.status === 'Successful' && isDateInBounds(p.paymentDate || p.createdAt, bounds.prevStart, bounds.prevEnd))
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const expenseCurrent = expenses
    .filter((e) => isDateInBounds(e.expenseDate || e.createdAt, bounds.start, bounds.end))
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const expensePrev = expenses
    .filter((e) => isDateInBounds(e.expenseDate || e.createdAt, bounds.prevStart, bounds.prevEnd))
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const revenueDelta = calculateDelta(revenueCurrent, revenuePrev);
  const expenseDelta = calculateDelta(expenseCurrent, expensePrev);
  const netProfitCurrent = revenueCurrent - expenseCurrent;
  const profitMarginPct = revenueCurrent > 0 ? Math.round((netProfitCurrent / revenueCurrent) * 100) : 0;

  // Monthly series (current year actuals)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonthIdx = new Date().getMonth();
  const monthlyMap = new Map<string, { month: string; revenue: number; expenses: number; net: number }>();
  months.slice(0, currentMonthIdx + 1).forEach((m) => monthlyMap.set(m, { month: m, revenue: 0, expenses: 0, net: 0 }));
  payments
    .filter((p) => p.status === 'Successful')
    .forEach((p) => {
      const d = new Date(p.paymentDate || p.createdAt || Date.now());
      if (d.getFullYear() === new Date().getFullYear()) {
        const row = monthlyMap.get(months[d.getMonth()]);
        if (row) row.revenue += Number(p.amount) || 0;
      }
    });
  expenses.forEach((e) => {
    const d = new Date(e.expenseDate || e.createdAt || Date.now());
    if (d.getFullYear() === new Date().getFullYear()) {
      const row = monthlyMap.get(months[d.getMonth()]);
      if (row) row.expenses += Number(e.amount) || 0;
    }
  });
  const monthlyComparison = Array.from(monthlyMap.values()).map((r) => ({ ...r, net: r.revenue - r.expenses }));

  // Service revenue from deals + invoices/services catalog
  const serviceRevMap = new Map<string, { name: string; revenue: number; dealCount: number }>();
  deals.forEach((d) => {
    const sName = d.service || d.serviceName || d.category;
    if (!sName) return;
    const prev = serviceRevMap.get(sName) || { name: sName, revenue: 0, dealCount: 0 };
    prev.dealCount += 1;
    if (String(d.stage || '').toLowerCase() === 'won') prev.revenue += Number(d.value) || 0;
    serviceRevMap.set(sName, prev);
  });
  invoices.forEach((inv) => {
    const items: any[] = Array.isArray(inv.items) ? inv.items : [];
    items.forEach((it) => {
      const sName = it.serviceName || it.description;
      if (!sName) return;
      const prev = serviceRevMap.get(sName) || { name: sName, revenue: 0, dealCount: 0 };
      prev.revenue += Number(it.amount || (Number(it.quantity || 1) * Number(it.rate || 0))) || 0;
      prev.dealCount += 1;
      serviceRevMap.set(sName, prev);
    });
  });
  if (serviceRevMap.size === 0 && services.length > 0) {
    services.slice(0, 5).forEach((s) => {
      serviceRevMap.set(s.name, { name: s.name, revenue: 0, dealCount: 0 });
    });
  }
  const topServices = Array.from(serviceRevMap.values()).sort((a, b) => b.revenue - a.revenue || b.dealCount - a.dealCount).slice(0, 6);

  const openDeals = deals.filter((d) => !['won', 'lost'].includes(String(d.stage || '').toLowerCase()));
  const pipelineOpportunityValue = openDeals.reduce((s, d) => s + (Number(d.value) || 0), 0);
  const nonZeroMonths = monthlyComparison.filter((m) => m.revenue > 0);
  const runRateMonthlyEstimate = nonZeroMonths.length > 0
    ? Math.round(nonZeroMonths.reduce((s, m) => s + m.revenue, 0) / nonZeroMonths.length)
    : 0;

  // Sales Intelligence
  const convertedLeads = leads.filter((l) => {
    const s = String(l.status || '').toLowerCase();
    return s.includes('convert') || s.includes('qualif') || s.includes('won');
  }).length;
  const conversionRate = leads.length > 0 ? Math.round((convertedLeads / leads.length) * 100) : 0;
  const stages = ['New Inquiry', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won', 'Lost'];
  const stageBreakdown = stages.map((st) => {
    const matched = deals.filter((d) => String(d.stage || '').toLowerCase() === st.toLowerCase());
    return {
      stage: st,
      count: matched.length,
      value: matched.reduce((s, d) => s + (Number(d.value) || 0), 0),
    };
  });
  const lostDeals = deals.filter((d) => String(d.stage || '').toLowerCase() === 'lost');
  const reasonMap = new Map<string, number>();
  lostDeals.forEach((d) => {
    const r = String(d.lostReason || 'Unspecified').trim();
    reasonMap.set(r, (reasonMap.get(r) || 0) + 1);
  });
  const lostReasons = Array.from(reasonMap.entries()).map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);

  const ownerMap = new Map<string, { owner: string; dealCount: number; wonCount: number; pipelineValue: number }>();
  deals.forEach((d) => {
    const owner = d.owner || 'Unassigned';
    const prev = ownerMap.get(owner) || { owner, dealCount: 0, wonCount: 0, pipelineValue: 0 };
    prev.dealCount += 1;
    if (String(d.stage || '').toLowerCase() === 'won') prev.wonCount += 1;
    else if (String(d.stage || '').toLowerCase() !== 'lost') prev.pipelineValue += Number(d.value) || 0;
    ownerMap.set(owner, prev);
  });

  const topProposals = openDeals
    .filter((d) => ['proposal sent', 'negotiation', 'qualified'].includes(String(d.stage || '').toLowerCase()))
    .sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0))
    .slice(0, 5)
    .map((d) => ({
      title: d.title || 'Untitled Deal',
      client: d.clientName || d.leadName || 'Prospect',
      value: Number(d.value) || 0,
      stage: d.stage || 'Proposal Sent',
    }));

  // Financial Intelligence
  const openInvoices = invoices.filter((i) => !['Paid', 'Cancelled'].includes(i.status));
  const outstandingBalance = openInvoices.reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);
  const overdueInvoices = openInvoices
    .filter((i) => i.isOverdue)
    .map((i) => ({
      invoiceNumber: i.invoiceNumber || String(i.id),
      clientName: i.clientName || 'Client',
      balance: Number(i.balanceAmount) || 0,
      dueDate: String(i.dueDate || '').slice(0, 10),
    }));

  const expCatMap = new Map<string, number>();
  const scopedExp = expenses.filter((e) => isDateInBounds(e.expenseDate || e.createdAt, bounds.start, bounds.end));
  scopedExp.forEach((e) => {
    const cat = e.category || 'General';
    expCatMap.set(cat, (expCatMap.get(cat) || 0) + (Number(e.amount) || 0));
  });
  const totalCatExp = Array.from(expCatMap.values()).reduce((s, v) => s + v, 0);
  const expenseByCategory = Array.from(expCatMap.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      sharePct: totalCatExp > 0 ? Math.round((amount / totalCatExp) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const expenseSpikeWarning =
    expensePrev > 0 && expenseCurrent > expensePrev * 1.25
      ? `Period expenses rose ${Math.round(((expenseCurrent - expensePrev) / expensePrev) * 100)}% compared to the prior period (${bounds.comparisonLabel}).`
      : null;

  // Project Intelligence
  const completedCount = projects.filter((p) => p.status === 'Completed' || (Number(p.progress) || 0) >= 100).length;
  const completionRate = projects.length > 0 ? Math.round((completedCount / projects.length) * 100) : 0;
  const delayedProjects = projects
    .filter((p) => p.isDelayed && p.status !== 'Completed')
    .map((p) => ({
      name: p.name,
      client: p.clientName || p.client || 'Internal',
      progress: Number(p.progress) || 0,
      dueDate: String(p.dueDate || '').slice(0, 10),
    }));

  const nowMs = Date.now();
  const in14DaysMs = nowMs + 86400000 * 14;
  const upcomingDeadlines = projects
    .filter((p) => {
      if (p.status === 'Completed' || !p.dueDate) return false;
      const t = new Date(p.dueDate).getTime();
      return !Number.isNaN(t) && t >= nowMs && t <= in14DaysMs;
    })
    .map((p) => ({
      name: p.name,
      dueDate: String(p.dueDate).slice(0, 10),
      progress: Number(p.progress) || 0,
    }));

  const resourceMap = new Map<string, { member: string; activeTasks: number; completedTasks: number; overdueTasks: number }>();
  tasks.forEach((t) => {
    const member = t.assignedTo || 'Unassigned';
    const prev = resourceMap.get(member) || { member, activeTasks: 0, completedTasks: 0, overdueTasks: 0 };
    if (t.status === 'Completed') prev.completedTasks += 1;
    else prev.activeTasks += 1;
    if (t.isOverdue && t.status !== 'Completed') prev.overdueTasks += 1;
    resourceMap.set(member, prev);
  });

  const projectProfitability = projects.slice(0, 6).map((p) => {
    const linkedSpend = expenses
      .filter((e) => e.project && String(e.project).toLowerCase() === String(p.name || '').toLowerCase())
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const budget = Number(p.budget) || 0;
    return {
      name: p.name,
      budgetOrRevenue: budget,
      expenseSpend: linkedSpend,
      netMargin: budget - linkedSpend,
    };
  });

  // Smart Recommendations strictly grounded in observed records
  const recommendations: RealIntelligenceReport['recommendations'] = [];
  if (overdueInvoices.length > 0) {
    recommendations.push({
      id: 'rec-overdue-inv',
      priority: 'Critical',
      category: 'Finance',
      title: `Follow up on ${overdueInvoices.length} overdue invoice(s)`,
      detail: `${overdueInvoices.map((i) => `${i.invoiceNumber} (${i.clientName})`).slice(0, 3).join(', ')} remain unpaid past due date.`,
      targetPage: 'invoice',
      actionLabel: 'Open Invoices',
    });
  }
  if (topProposals.length > 0) {
    recommendations.push({
      id: 'rec-proposals',
      priority: 'High',
      category: 'Sales',
      title: `Advance ${topProposals.length} pending proposal/negotiation deal(s)`,
      detail: `Active proposals total ₹${topProposals.reduce((s, d) => s + d.value, 0).toLocaleString('en-IN')}. Top deal: ${topProposals[0].title}.`,
      targetPage: 'pipeline',
      actionLabel: 'Review Pipeline',
    });
  }
  if (delayedProjects.length > 0 || upcomingDeadlines.length > 0) {
    recommendations.push({
      id: 'rec-projects',
      priority: delayedProjects.length > 0 ? 'High' : 'Medium',
      category: 'Projects',
      title:
        delayedProjects.length > 0
          ? `Review ${delayedProjects.length} delayed project(s)`
          : `Check ${upcomingDeadlines.length} project(s) nearing deadline`,
      detail:
        delayedProjects.length > 0
          ? `${delayedProjects.map((p) => p.name).slice(0, 3).join(', ')} need delivery intervention.`
          : `${upcomingDeadlines.map((p) => `${p.name} (${p.dueDate})`).slice(0, 3).join(', ')} due within 14 days.`,
      targetPage: 'projects-active',
      actionLabel: 'Open Projects',
    });
  }
  if (expenseSpikeWarning) {
    recommendations.push({
      id: 'rec-expense-spike',
      priority: 'Medium',
      category: 'Finance',
      title: 'Monitor operating expense increase',
      detail: expenseSpikeWarning,
      targetPage: 'expenses',
      actionLabel: 'Audit Expenses',
    });
  }
  const overdueTasksTotal = tasks.filter((t) => t.isOverdue && t.status !== 'Completed').length;
  if (overdueTasksTotal > 0) {
    recommendations.push({
      id: 'rec-overdue-tasks',
      priority: 'High',
      category: 'Tasks',
      title: `Clear ${overdueTasksTotal} overdue task(s)`,
      detail: 'Rebalance pending assignments across active sprint owners.',
      targetPage: 'tasks',
      actionLabel: 'View Tasks',
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      id: 'rec-steady',
      priority: 'Low',
      category: 'Operations',
      title: 'Maintain current execution cadence',
      detail: 'No urgent overdue receivables or delayed deliverables found in the selected reporting window.',
      targetPage: 'reports',
      actionLabel: 'Open Analytics',
    });
  }

  const hasEnoughData = revenueCurrent > 0 || expenseCurrent > 0 || leads.length > 0 || projects.length > 0;

  return {
    generatedAt: new Date().toISOString(),
    periodLabel: bounds.label,
    comparisonLabel: bounds.comparisonLabel,
    executive: {
      revenueCurrent,
      revenuePrev,
      revenueDelta,
      expenseCurrent,
      expensePrev,
      expenseDelta,
      netProfitCurrent,
      profitMarginPct,
      healthScore: health.overallScore,
      healthGrade: health.gradeLabel,
      hasEnoughData,
      summaryText: hasEnoughData
        ? `For ${bounds.label}, collected revenue is ₹${revenueCurrent.toLocaleString('en-IN')} (${revenueDelta.label}) against ₹${expenseCurrent.toLocaleString('en-IN')} expenses, resulting in a net position of ₹${netProfitCurrent.toLocaleString('en-IN')}.`
        : 'Insufficient historical transactions recorded yet for the selected window.',
    },
    revenueIntel: {
      monthlyComparison,
      topServices,
      pipelineOpportunityValue,
      runRateMonthlyEstimate,
      forecastNote:
        nonZeroMonths.length > 0
          ? `Run-rate estimate based strictly on ${nonZeroMonths.length} active revenue month(s) this year (historical average, not a guaranteed projection).`
          : 'Insufficient monthly payment history to compute a reliable revenue run-rate.',
    },
    salesIntel: {
      totalLeads: leads.length,
      convertedLeads,
      conversionRate,
      stageBreakdown,
      lostDealsCount: lostDeals.length,
      lostReasons,
      ownerLeaderboard: Array.from(ownerMap.values()).sort((a, b) => b.wonCount - a.wonCount || b.pipelineValue - a.pipelineValue),
      topProposals,
    },
    financialIntel: {
      outstandingCount: openInvoices.length,
      outstandingBalance,
      overdueInvoices,
      expenseByCategory,
      expenseSpikeWarning,
      profitMarginPct,
    },
    projectIntel: {
      totalProjects: projects.length,
      completedCount,
      completionRate,
      delayedProjects,
      upcomingDeadlines,
      resourceLoad: Array.from(resourceMap.values()).sort((a, b) => b.activeTasks - a.activeTasks),
      projectProfitability,
    },
    recommendations,
  };
}
