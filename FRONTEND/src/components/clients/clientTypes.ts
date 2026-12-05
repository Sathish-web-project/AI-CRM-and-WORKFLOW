export type ClientTab =
  | 'all'
  | 'active'
  | 'inactive'
  | 'prospective'
  | 'individual'
  | 'corporate'
  | 'archived';

export type ClientProfileTab =
  | 'overview'
  | 'contact'
  | 'leads'
  | 'contacts'
  | 'meetings'
  | 'projects'
  | 'tasks'
  | 'services'
  | 'invoices'
  | 'payments'
  | 'documents'
  | 'communications'
  | 'timeline';

export type ClientViewMode = 'grid' | 'list';
export type ClientSortOption = 'newest' | 'name_asc' | 'rating_desc' | 'status';

export interface ClientDocument {
  id: string;
  name: string;
  url: string;
  uploadedAt?: string;
}

export interface ClientCommunication {
  id: string;
  channel: string;
  summary: string;
  date: string;
  actor?: string;
}

export interface ClientHistoryEntry {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  actor?: string;
}

export interface ClientRecord {
  id: string;
  clientCode: string;
  clientType: 'Individual' | 'Company';
  name: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  dateOfBirth?: string;
  companyName?: string;
  companyType?: string;
  companySize?: string;
  registrationNumber?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  alternatePhone?: string;
  website?: string;
  industry?: string;
  gstNumber?: string;
  billingAddress?: string;
  location?: string;
  country?: string;
  state?: string;
  city?: string;
  postalCode?: string;
  category?: string;
  source?: string;
  assignedEmployee?: string;
  status: 'Active' | 'Inactive' | 'Prospective' | 'Archived';
  notes?: string;
  feedback?: string;
  rating?: number;
  servicesPurchased?: string[];
  followUpDate?: string;
  createdAt?: string;
  updatedAt?: string;
  documents?: ClientDocument[];
  communications?: ClientCommunication[];
  history?: ClientHistoryEntry[];
}

export interface ClientRelatedData {
  leads: any[];
  contacts: any[];
  meetings: any[];
  projects: any[];
  tasks: any[];
  services: any[];
  invoices: any[];
  payments: any[];
}

export interface TimelineEvent {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  actor?: string;
  category: 'client' | 'meeting' | 'task' | 'project' | 'invoice' | 'payment' | 'communication';
}

export const INDUSTRIES = [
  'IT / Software',
  'Education',
  'Healthcare',
  'E-Commerce',
  'Finance',
  'Real Estate',
  'Manufacturing',
  'Consulting',
  'Media & Agency',
  'Other',
];

export const SOURCES = ['Website', 'Referral', 'Social Media', 'Campaign', 'Cold Outreach', 'Converted Lead', 'Partner'];

export const CLIENT_STATUSES: ClientRecord['status'][] = ['Active', 'Inactive', 'Prospective', 'Archived'];

export const CLIENT_CATEGORIES = ['Retainer', 'Enterprise SLA', 'Project-Based', 'Consulting', 'One-Time'];

export const COMPANY_TYPES = ['Private Limited', 'LLP', 'Partnership', 'Proprietorship', 'Startup', 'Public Enterprise', 'NGO'];

export const COMPANY_SIZES = ['1–10', '11–50', '51–200', '201–500', '500+'];

export const ALL_COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda',
  'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain',
  'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan',
  'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria',
  'Burkina Faso', 'Burundi', 'Cabo Verde', 'Cambodia', 'Cameroon', 'Canada',
  'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros',
  'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic',
  'Democratic Republic of the Congo', 'Denmark', 'Djibouti', 'Dominica',
  'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea',
  'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France',
  'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada',
  'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras',
  'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq',
  'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan',
  'Kenya', 'Kiribati', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon',
  'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg',
  'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta',
  'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia',
  'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique',
  'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand',
  'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway',
  'Oman', 'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea',
  'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania',
  'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia',
  'Saint Vincent and the Grenadines', 'Samoa', 'San Marino',
  'Sao Tome and Principe', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles',
  'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands',
  'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka',
  'Sudan', 'Suriname', 'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tajikistan',
  'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago',
  'Tunisia', 'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine',
  'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay',
  'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam', 'Yemen',
  'Zambia', 'Zimbabwe',
];

export const DEFAULT_SERVICE_OFFERINGS = [
  'Website Development',
  'Full-Stack Applications',
  'UI/UX Design',
  'E-Commerce',
  'AI Web Applications',
  'Business Solutions',
];

export function getInitials(name?: string): string {
  const parts = String(name || 'CL').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function extractCountry(client: ClientRecord): string {
  if (client.country?.trim()) return client.country.trim();
  const loc = String(client.location || '').trim();
  if (!loc) return 'India';
  const segs = loc.split(',').map((s) => s.trim()).filter(Boolean);
  return segs[segs.length - 1] || loc;
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function statusBadgeClasses(status: ClientRecord['status'] | string): string {
  switch (status) {
    case 'Active':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35';
    case 'Prospective':
      return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/35';
    case 'Archived':
      return 'bg-rose-500/12 text-[var(--color-danger)] border-rose-500/30';
    default:
      return 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]';
  }
}

export function matchesClientRecord(recordText: string, client: ClientRecord): boolean {
  const hay = recordText.toLowerCase();
  const nameKey = client.name.trim().toLowerCase();
  const compKey = (client.companyName || '').trim().toLowerCase();
  const emailKey = (client.email || '').trim().toLowerCase();
  return (
    (Boolean(nameKey) && hay.includes(nameKey)) ||
    (Boolean(compKey) && hay.includes(compKey)) ||
    (Boolean(emailKey) && hay.includes(emailKey))
  );
}

export function buildClientTimeline(client: ClientRecord, related: ClientRelatedData): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const seen = new Set<string>();

  const pushUnique = (ev: TimelineEvent) => {
    const key = `${ev.action}|${ev.details}|${ev.timestamp}`;
    if (seen.has(key)) return;
    seen.add(key);
    events.push(ev);
  };

  (client.history || []).forEach((h, idx) => {
    pushUnique({
      id: h.id || `hist-${idx}`,
      action: h.action || 'Activity',
      details: h.details || '',
      timestamp: h.timestamp || client.createdAt || new Date().toISOString(),
      actor: h.actor,
      category: 'client',
    });
  });

  (client.communications || []).forEach((c) => {
    pushUnique({
      id: `comm-${c.id}`,
      action: `${c.channel} Logged`,
      details: c.summary,
      timestamp: c.date || new Date().toISOString(),
      actor: c.actor,
      category: 'communication',
    });
  });

  related.meetings.forEach((m) => {
    pushUnique({
      id: `mtg-${m.id}`,
      action: m.status === 'Completed' ? 'Meeting Completed' : 'Meeting Scheduled',
      details: `${m.title || 'Client Meeting'} (${m.meetingDate || m.startTime || 'Scheduled'})`,
      timestamp: m.updatedAt || m.meetingDate || m.createdAt || new Date().toISOString(),
      actor: m.assignedTo || m.organizer,
      category: 'meeting',
    });
  });

  related.tasks.forEach((t) => {
    pushUnique({
      id: `tsk-${t.id}`,
      action: t.status === 'Completed' ? 'Task Completed' : 'Task Created',
      details: `${t.title} [${t.status}]`,
      timestamp: t.completedAt || t.updatedAt || t.createdAt || new Date().toISOString(),
      actor: t.assignedTo,
      category: 'task',
    });
  });

  related.projects.forEach((p) => {
    pushUnique({
      id: `prj-${p.id}`,
      action: `Project ${p.status || 'Active'}`,
      details: `${p.name} (${p.progress || 0}% progress)`,
      timestamp: p.updatedAt || p.startDate || p.createdAt || new Date().toISOString(),
      actor: p.manager || p.lead,
      category: 'project',
    });
  });

  related.invoices.forEach((inv) => {
    pushUnique({
      id: `inv-${inv.id}`,
      action: 'Invoice Generated',
      details: `${inv.invoiceNumber || inv.id} • ${inv.status || 'Issued'}`,
      timestamp: inv.issueDate || inv.createdAt || new Date().toISOString(),
      category: 'invoice',
    });
  });

  related.payments.forEach((pay) => {
    pushUnique({
      id: `pay-${pay.id}`,
      action: 'Payment Recorded',
      details: `${pay.paymentCode || pay.id} • ${pay.paymentMethod || 'Transfer'} (${pay.status || 'Completed'})`,
      timestamp: pay.paymentDate || pay.createdAt || new Date().toISOString(),
      category: 'payment',
    });
  });

  return events.sort((a, b) => {
    const ta = new Date(a.timestamp).getTime();
    const tb = new Date(b.timestamp).getTime();
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}
