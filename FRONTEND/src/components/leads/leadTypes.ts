export type LeadPriority = 'High' | 'Medium' | 'Low';

export type LeadStageKey =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Proposal'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export type LeadStatusTab =
  | 'all'
  | 'new'
  | 'followups'
  | 'contacted'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'converted'
  | 'lost';

export type LeadWorkspaceMode = 'directory' | 'followups' | 'pipeline' | 'analytics';

export type LeadSortOption =
  | 'newest'
  | 'oldest'
  | 'score_desc'
  | 'priority_desc'
  | 'followup_asc';

export type FollowUpFilterMode = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';

export interface LeadActivityEntry {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  actor?: string;
}

export interface LeadFollowUpEntry {
  id: string;
  date: string;
  time?: string;
  notes?: string;
  status: 'Scheduled' | 'Completed';
  completedAt?: string;
  actor?: string;
}

export interface LeadRecord {
  id: string;
  leadCode: string;
  name: string;
  firstName?: string;
  lastName?: string;
  company: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  industry?: string;
  status: string;
  stageKey: LeadStageKey;
  score: number;
  priority: LeadPriority;
  value: string;
  minBudget?: string;
  maxBudget?: string;
  currency?: string;
  source: string;
  assigned: string;
  date: string;
  createdAtIso: string;
  updatedAtIso?: string;
  projectType: string;
  message: string;
  requirements?: string;
  notes?: string;
  followUpDate?: string;
  followUpTime?: string;
  followUpReminder?: string;
  followUpNotes?: string;
  followUpStatus?: 'Scheduled' | 'Completed';
  followUpHistory?: LeadFollowUpEntry[];
  history?: LeadActivityEntry[];
  convertedClientId?: string;
  documentAvailable: boolean;
  documentUrl: string;
  documentName: string;
  documentUploadedAt?: string;
  aiAnalysis: any;
}

import { SERVER_ORIGIN } from '../../utils/api';

export const UPLOAD_BASE_URL = SERVER_ORIGIN;

export const LEAD_PRIORITIES: LeadPriority[] = ['High', 'Medium', 'Low'];

export const PIPELINE_STAGES: Array<{ key: LeadStageKey; apiStatus: string; accent: string }> = [
  { key: 'New', apiStatus: 'NEW', accent: '#3985B9' },
  { key: 'Contacted', apiStatus: 'CONTACTED', accent: '#269B76' },
  { key: 'Qualified', apiStatus: 'QUALIFIED', accent: '#174C3C' },
  { key: 'Proposal', apiStatus: 'PROPOSAL', accent: '#D6A85F' },
  { key: 'Negotiation', apiStatus: 'NEGOTIATION', accent: '#D69A35' },
  { key: 'Converted', apiStatus: 'WON', accent: '#25865D' },
  { key: 'Lost', apiStatus: 'LOST', accent: '#D95757' },
];

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  static: 'Static Websites',
  dynamic: 'Dynamic Websites',
  ecommerce: 'E-Commerce Websites',
  social: 'Social Media Websites',
  booking: 'Booking & Reservation Websites',
  educational: 'Educational / E-Learning Websites',
  financial: 'Financial Websites',
  healthcare: 'Healthcare Websites',
  government: 'Government / Public-Service Websites',
  saas: 'SaaS Websites',
  ai: 'AI-Powered Websites',
  realtime: 'Real-Time Web Applications',
  marketplace: 'Marketplace Websites',
  management: 'Management System Websites',
  content: 'Content-Based Websites',
};

export const PROJECT_TYPE_OPTIONS: string[] = Object.values(PROJECT_TYPE_LABELS);

export const BUDGET_OPTIONS: string[] = [
  'Under ₹10,000',
  '₹10,000 – ₹25,000',
  '₹25,000 – ₹50,000',
  '₹50,000 – ₹1,00,000',
  '₹1,00,000 – ₹2,50,000',
  '₹2,50,000 – ₹5,00,000',
  'Above ₹5,00,000',
  "Let's discuss",
];

export const BUDGET_DICT: Record<string, string> = {
  under_10k: 'Under ₹10,000',
  '10k_25k': '₹10,000 – ₹25,000',
  '25k_50k': '₹25,000 – ₹50,000',
  '50k_1lakh': '₹50,000 – ₹1,00,000',
  '1lakh_2.5lakh': '₹1,00,000 – ₹2,50,000',
  '2.5lakh_5lakh': '₹2,50,000 – ₹5,00,000',
  above_5lakh: 'Above ₹5,00,000',
  discuss: "Let's discuss",
};

export const LEAD_SOURCES = [
  'Website',
  'Manual',
  'Referral',
  'Social Media',
  'Campaign',
  'Cold Outreach',
  'Partner',
];

export const LEAD_INDUSTRIES = [
  'IT / Software',
  'Education',
  'Healthcare',
  'E-Commerce',
  'Finance',
  'Real Estate',
  'Manufacturing',
  'Retail',
  'Other',
];

export const REMINDER_OPTIONS = [
  'None',
  '15 min before',
  '30 min before',
  '1 hour before',
  '1 day before',
  'Morning of follow-up',
];

export const CURRENCY_OPTIONS = ['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)'];

export function computeLeadScore(data: any): number {
  if (Number(data.score) > 0) return Math.min(100, Number(data.score));
  let s = 50;
  const b = String(data.budget || data.value || '');
  const m = String(data.message || data.description || '');
  if (b.includes('50') || b.includes('1,00,000') || b.includes('50k')) s += 20;
  if (b.includes('5,00,000') || b.toLowerCase().includes('above') || b.includes('1lakh')) s += 35;
  if (m.length > 20) s += 10;
  if (m.length > 50) s += 15;
  return Math.min(99, s);
}

export function normalizeStageKey(rawStatus?: string): LeadStageKey {
  const s = String(rawStatus || 'NEW').trim().toUpperCase();
  if (s === 'CONTACTED') return 'Contacted';
  if (s === 'QUALIFIED') return 'Qualified';
  if (s === 'PROPOSAL') return 'Proposal';
  if (s === 'NEGOTIATION' || s === 'FOLLOW UP') return 'Negotiation';
  if (s === 'WON' || s === 'CONVERTED') return 'Converted';
  if (s === 'LOST') return 'Lost';
  return 'New';
}

export function stageKeyToApiStatus(stage: LeadStageKey): string {
  const found = PIPELINE_STAGES.find((st) => st.key === stage);
  return found ? found.apiStatus : 'NEW';
}

export function mapLeadFromApi(data: any): LeadRecord {
  const computedScore = computeLeadScore(data);
  const rawBudget =
    data.budget ||
    (typeof data.value === 'string' && data.value.trim()
      ? data.value
      : data.expected_value
        ? `₹${Number(data.expected_value).toLocaleString('en-IN')}`
        : data.value
          ? `₹${data.value}`
          : '—');

  const rawType = String(data.projectType || data.type || '').trim();
  const normalizedProjectType = PROJECT_TYPE_LABELS[rawType.toLowerCase()] || rawType;

  const createdRaw = data.createdAt || data.created_at || Date.now();
  const createdDate = new Date(createdRaw);
  const createdAtIso = Number.isNaN(createdDate.getTime())
    ? new Date().toISOString()
    : createdDate.toISOString();

  const rawStatus = String(data.status || 'NEW').trim();
  const prettyStatus =
    rawStatus.toUpperCase() === 'WON'
      ? 'Converted'
      : rawStatus.toLowerCase() === 'follow up'
        ? 'Follow Up'
        : rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();

  const rawPrio = String(data.priority || '').trim();
  const priority: LeadPriority =
    rawPrio === 'High' || rawPrio === 'Medium' || rawPrio === 'Low'
      ? rawPrio
      : computedScore >= 80
        ? 'High'
        : computedScore >= 60
          ? 'Medium'
          : 'Low';

  const idStr = String(data.id || '');
  const leadCode =
    data.leadCode || `LD-${idStr.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || '1001'}`;

  const fullName =
    data.name ||
    `${data.firstName || data.first_name || ''} ${data.lastName || data.last_name || ''}`.trim() ||
    'Unknown';

  const rawDocUrl = String(data.documentUrl || '').trim();
  const resolvedDocUrl = rawDocUrl
    ? rawDocUrl.startsWith('http')
      ? rawDocUrl
      : `${UPLOAD_BASE_URL}${rawDocUrl.startsWith('/') ? '' : '/'}${rawDocUrl}`
    : '';

  const historyList: LeadActivityEntry[] = Array.isArray(data.history) && data.history.length > 0
    ? data.history
    : [
        {
          id: `lh-init-${idStr}`,
          action: 'Lead Created',
          details: `${fullName} captured via ${data.source || 'Manual'}`,
          timestamp: createdAtIso,
          actor: data.assigned || 'System',
        },
      ];

  return {
    id: idStr,
    leadCode,
    name: fullName,
    firstName: data.firstName || data.first_name || '',
    lastName: data.lastName || data.last_name || '',
    company: data.company && data.company !== 'Unknown' ? data.company : '',
    email: data.email || '',
    phone: data.phone || data.mobile || '',
    alternatePhone: data.alternatePhone || '',
    industry: data.industry || '',
    status: prettyStatus,
    stageKey: normalizeStageKey(rawStatus),
    score: computedScore,
    priority,
    value: BUDGET_DICT[rawBudget] || rawBudget,
    minBudget: data.minBudget || '',
    maxBudget: data.maxBudget || '',
    currency: data.currency || 'INR (₹)',
    source: data.source || 'Manual',
    assigned: data.assigned || data.assignedEmployee || 'Unassigned',
    date: createdDate.toLocaleDateString('en-GB'),
    createdAtIso,
    updatedAtIso: data.updatedAt || createdAtIso,
    projectType: normalizedProjectType,
    message: data.message || data.description || '',
    requirements: data.requirements || '',
    notes: data.notes || '',
    followUpDate: data.followUpDate || '',
    followUpTime: data.followUpTime || '',
    followUpReminder: data.followUpReminder || 'None',
    followUpNotes: data.followUpNotes || '',
    followUpStatus: data.followUpStatus || (data.followUpDate ? 'Scheduled' : undefined),
    followUpHistory: Array.isArray(data.followUpHistory) ? data.followUpHistory : [],
    history: historyList,
    convertedClientId: data.convertedClientId || '',
    documentAvailable: Boolean(data.documentAvailable || resolvedDocUrl),
    documentUrl: resolvedDocUrl,
    documentName: data.documentName || '',
    documentUploadedAt: data.documentUploadedAt || createdAtIso,
    aiAnalysis: data.aiAnalysis || null,
  };
}

export function getInitials(name?: string): string {
  const parts = String(name || 'LD').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function scoreMeta(score: number): {
  label: string;
  barColor: string;
  textClass: string;
} {
  if (score >= 80) {
    return {
      label: 'High Intent',
      barColor: '#25865D',
      textClass: 'text-[var(--color-success)]',
    };
  }
  if (score >= 60) {
    return {
      label: 'Warm',
      barColor: '#D6A85F',
      textClass: 'text-[var(--color-highlight)]',
    };
  }
  return {
    label: 'Early',
    barColor: '#68746C',
    textClass: 'text-[var(--text-secondary)]',
  };
}

export function priorityBadgeClasses(priority?: string): string {
  switch (priority) {
    case 'High':
      return 'bg-rose-500/12 text-[var(--color-danger)] border-rose-500/30';
    case 'Medium':
      return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/30';
    default:
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
  }
}

export function statusBadgeClasses(status?: string): string {
  const s = String(status || '').toLowerCase();
  if (s === 'won' || s === 'converted') {
    return 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30';
  }
  if (s === 'qualified' || s === 'contacted' || s === 'proposal') {
    return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
  }
  if (s === 'follow up' || s === 'negotiation') {
    return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/30';
  }
  if (s === 'lost') {
    return 'bg-rose-500/12 text-[var(--color-danger)] border-rose-500/30';
  }
  return 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]';
}

export function getFollowUpBucket(lead: LeadRecord): Exclude<FollowUpFilterMode, 'all'> | 'none' {
  if (lead.followUpStatus === 'Completed') return 'completed';
  if (!lead.followUpDate && lead.status === 'Follow Up') return 'today';
  if (!lead.followUpDate) return 'none';
  const todayStr = new Date().toISOString().slice(0, 10);
  const target = lead.followUpDate.slice(0, 10);
  if (target < todayStr) return 'overdue';
  if (target === todayStr) return 'today';
  return 'upcoming';
}
