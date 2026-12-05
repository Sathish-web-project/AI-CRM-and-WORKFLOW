export type PipelineTab = 'all' | 'my' | 'open' | 'won' | 'lost' | 'forecast';

export type StageName =
  | 'New Inquiry'
  | 'Contacted'
  | 'Qualified'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export type DealPriority = 'High' | 'Medium' | 'Low';

export interface DealRecord {
  id: string;
  dealCode: string;
  title: string;
  leadName?: string;
  clientName?: string;
  serviceName?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  value: number;
  salesOwner: string;
  stage: StageName;
  priority?: DealPriority;
  expectedClosingDate?: string;
  probability: number;
  source?: string;
  competitor?: string;
  description?: string;
  nextFollowUp?: string;
  followUpTime?: string;
  notes?: string;
  lostReason?: string;
  lostDate?: string;
  attachments?: Array<{ id?: string; name: string; url: string }>;
  timeline?: Array<{ id: string; action: string; details: string; timestamp: string }>;
  createdAt?: string;
  updatedAt?: string;
}

export const STAGES: StageName[] = [
  'New Inquiry',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost',
];

export const STAGE_META: Record<
  StageName,
  { accent: string; badgeClass: string; emptyHint: string }
> = {
  'New Inquiry': {
    accent: '#269B76',
    badgeClass: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
    emptyHint: 'Capture incoming enquiries & new leads',
  },
  Contacted: {
    accent: '#55B58D',
    badgeClass: 'bg-emerald-500/15 text-[var(--color-secondary)]',
    emptyHint: 'First outreach & discovery scheduled',
  },
  Qualified: {
    accent: '#3985B9',
    badgeClass: 'bg-sky-500/15 text-sky-400',
    emptyHint: 'Budget, authority & timeline verified',
  },
  'Proposal Sent': {
    accent: '#D6A85F',
    badgeClass: 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)]',
    emptyHint: 'Commercial quotation shared with client',
  },
  Negotiation: {
    accent: '#D69A35',
    badgeClass: 'bg-amber-500/15 text-[var(--color-warning)]',
    emptyHint: 'Terms, SLA & final pricing review',
  },
  Won: {
    accent: '#25865D',
    badgeClass: 'bg-emerald-500/20 text-[var(--color-success)]',
    emptyHint: 'Closed-won deals ready for delivery',
  },
  Lost: {
    accent: '#D95757',
    badgeClass: 'bg-rose-500/15 text-[var(--color-danger)]',
    emptyHint: 'Closed-lost records with reasons',
  },
};

export const SOURCES = ['Website', 'Referral', 'Campaign', 'LinkedIn', 'Partner', 'Service Proposal'];
export const DEFAULT_OWNERS = ['Sathishkumar A', 'Alex Rivera', 'Maya Lin', 'Jordan Vance'];
export const PRIORITIES: DealPriority[] = ['High', 'Medium', 'Low'];

export function getOwnerInitials(name?: string): string {
  const parts = String(name || 'S A').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function isDateOverdue(iso?: string): boolean {
  if (!iso) return false;
  const today = new Date().toISOString().slice(0, 10);
  return iso.slice(0, 10) < today;
}

export function priorityBadgeClass(priority?: string): string {
  if (priority === 'High') return 'bg-rose-500/15 text-[var(--color-danger)] border-rose-500/30';
  if (priority === 'Low') return 'bg-slate-500/15 text-[var(--text-tertiary)] border-slate-500/25';
  return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/30';
}
