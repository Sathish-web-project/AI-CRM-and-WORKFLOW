export type ContactStatus = 'New' | 'Active' | 'Pending' | 'Completed' | 'Archived';

export type ContactStatusTab = 'all' | 'new' | 'active' | 'pending' | 'completed' | 'archived';

export type ContactWorkspaceMode = 'directory' | 'followups' | 'analytics';

export type ContactSortOption =
  | 'newest'
  | 'oldest'
  | 'name_asc'
  | 'name_desc'
  | 'scheduled_asc';

export type ContactFollowUpBucket = 'today' | 'upcoming' | 'overdue' | 'completed' | 'none';

export interface ContactActivityEntry {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  actor?: string;
}

export interface ContactFollowUpEntry {
  id: string;
  date: string;
  time?: string;
  notes?: string;
  status: 'Scheduled' | 'Completed';
  actor?: string;
}

export interface ContactRecord {
  id: string;
  contactCode: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  company?: string;
  serviceDomain: string;
  domain?: string;
  category: string;
  message: string;
  requirements?: string;
  notes?: string;
  scheduledDateIso: string;
  scheduledDateLabel: string;
  followUpDate: string;
  followUpTime?: string;
  followUpNotes?: string;
  followUpStatus?: 'Scheduled' | 'Completed';
  followUpHistory: ContactFollowUpEntry[];
  status: ContactStatus;
  assigned: string;
  source: string;
  budget?: string;
  documentName?: string;
  documentUrl?: string;
  history: ContactActivityEntry[];
  convertedClientId?: string;
  convertedLeadId?: string;
  createdAtIso: string;
  createdDateLabel: string;
}

import { SERVER_ORIGIN } from '../../utils/api';

export const UPLOAD_BASE_URL = SERVER_ORIGIN;

export const CONTACT_STATUS_OPTIONS: ContactStatus[] = [
  'New',
  'Active',
  'Pending',
  'Completed',
  'Archived',
];

export const CONTACT_CATEGORY_OPTIONS = [
  'Client Inquiry',
  'Lead Prospect',
  'Partner',
  'Vendor',
  'Support',
  'General',
];

export const SERVICE_DOMAIN_OPTIONS = [
  'Static Websites',
  'Dynamic Websites',
  'E-Commerce Websites',
  'Social Media Websites',
  'Booking & Reservation Websites',
  'Educational / E-Learning Websites',
  'Financial Websites',
  'Healthcare Websites',
  'Government / Public-Service Websites',
  'SaaS Websites',
  'AI-Powered Websites',
  'Real-Time Web Applications',
  'Marketplace Websites',
  'Management System Websites',
  'Content-Based Websites',
  'CRM Integration',
  'UI/UX Design',
  'Consulting',
];

export const CONTACT_SOURCE_OPTIONS = [
  'Website',
  'CRM',
  'Referral',
  'Social Media',
  'Email Inquiry',
  'Phone Inquiry',
  'Walk-in',
  'CSV Import',
];

export function normalizeContactStatus(raw?: string): ContactStatus {
  const s = String(raw || 'Active').trim().toLowerCase();
  if (s === 'new' || s === 'new submission') return 'New';
  if (s === 'pending' || s === 'follow up' || s === 'follow-up') return 'Pending';
  if (s === 'completed' || s === 'done' || s === 'closed') return 'Completed';
  if (s === 'archived' || s === 'inactive') return 'Archived';
  return 'Active';
}

export function toIsoDateOnly(raw?: string | null): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(raw?: string | null): string {
  if (!raw) return '-';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  const parts = String(name || 'C').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getContactScheduleBucket(contact: ContactRecord): ContactFollowUpBucket {
  if (contact.followUpStatus === 'Completed' || contact.status === 'Completed') {
    return contact.followUpDate || contact.scheduledDateIso ? 'completed' : 'none';
  }
  const targetIso = contact.followUpDate || contact.scheduledDateIso;
  if (!targetIso) return 'none';
  const todayIso = toIsoDateOnly(new Date().toISOString());
  if (targetIso === todayIso) return 'today';
  if (targetIso < todayIso) return 'overdue';
  return 'upcoming';
}

export function contactStatusBadgeClasses(status: ContactStatus): string {
  switch (status) {
    case 'New':
      return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
    case 'Active':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
    case 'Pending':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'Completed':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'Archived':
      return 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)] border-[var(--border-color)]';
    default:
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
  }
}

export function mapContactFromApi(c: any, idx = 0): ContactRecord {
  const firstName = c.firstName || c.first_name || '';
  const lastName = c.lastName ?? c.last_name ?? '';
  const fullName =
    String(c.name || `${firstName} ${lastName}`.trim() || c.email || 'Unknown').trim();
  const idStr = String(c.id || `tmp-${idx}`);
  const codeSuffix = idStr.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || String(100 + idx);

  const createdRaw = c.createdAt || c.created_at || '';
  const rawSched = c.scheduledDate || c.followUpDate || createdRaw || null;
  const scheduledIso = toIsoDateOnly(rawSched);
  const followUpIso = toIsoDateOnly(c.followUpDate || c.scheduledDate || '');

  const rawService = c.serviceDomain || c.job_title || c.company || '';
  const serviceDomain = rawService && rawService !== '-' ? String(rawService) : '-';

  const rawMsg = c.message && c.message !== '-' ? String(c.message) : '';

  return {
    id: idStr,
    contactCode: `CT-${codeSuffix}`,
    firstName: firstName || fullName.split(' ')[0] || '',
    lastName,
    name: fullName,
    email: c.email && c.email !== '-' ? String(c.email) : '',
    phone: c.phone && c.phone !== '-' ? String(c.phone) : '',
    alternatePhone: c.alternatePhone || '',
    company: c.company || '',
    serviceDomain,
    domain: c.domain || '',
    category: c.category || 'Client Inquiry',
    message: rawMsg,
    requirements: c.requirements || '',
    notes: c.notes || '',
    scheduledDateIso: scheduledIso,
    scheduledDateLabel: rawSched ? formatDisplayDate(rawSched) : '-',
    followUpDate: followUpIso,
    followUpTime: c.followUpTime || '',
    followUpNotes: c.followUpNotes || '',
    followUpStatus: c.followUpStatus,
    followUpHistory: Array.isArray(c.followUpHistory) ? c.followUpHistory : [],
    status: normalizeContactStatus(c.status),
    assigned: c.assigned || '',
    source: c.source || 'CRM',
    budget: c.budget || '',
    documentName: c.documentName || '',
    documentUrl: c.documentUrl
      ? c.documentUrl.startsWith('http')
        ? c.documentUrl
        : `${UPLOAD_BASE_URL}${c.documentUrl.startsWith('/') ? '' : '/'}${c.documentUrl}`
      : '',
    history: Array.isArray(c.history) ? c.history : [],
    convertedClientId: c.convertedClientId,
    convertedLeadId: c.convertedLeadId,
    createdAtIso: createdRaw ? String(createdRaw) : '',
    createdDateLabel: createdRaw ? formatDisplayDate(createdRaw) : '-',
  };
}
