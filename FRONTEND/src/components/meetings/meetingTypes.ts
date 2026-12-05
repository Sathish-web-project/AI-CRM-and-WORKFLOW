export type FilterTab = 'all' | 'upcoming' | 'today' | 'completed' | 'cancelled' | 'followups';
export type ViewTab = 'overview' | 'list' | 'calendar' | 'agenda' | 'history' | 'analytics';
export type CalendarMode = 'month' | 'week' | 'day' | 'agenda';

export type MeetingType =
  | 'Client Meeting'
  | 'Sales Meeting'
  | 'Internal Meeting'
  | 'Project Meeting'
  | 'Follow-up Meeting'
  | 'Technical Discussion'
  | 'Review Meeting'
  | 'Demo'
  | 'Follow-up'
  | 'Review';

export type MeetingMode = 'Online' | 'Offline';
export type MeetingPlatform = 'Google Meet' | 'Microsoft Teams' | 'Zoom' | 'Physical Location';
export type ReminderOption = '15 min' | '30 min' | '1 hour' | '1 day';
export type MeetingStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled' | 'Rescheduled' | 'Pending';
export type MeetingPriority = 'High' | 'Medium' | 'Low';

export interface AgendaTopic {
  id: string;
  title: string;
  owner?: string;
  durationMins?: number;
  priority?: MeetingPriority;
}

export interface MeetingHistoryItem {
  action: string;
  details: string;
  timestamp: string;
}

export interface MeetingRecord {
  id: string;
  meetingCode?: string;
  title: string;
  description?: string;
  meetingType: MeetingType;
  priority?: MeetingPriority;
  relatedClient: string;
  relatedLead: string;
  relatedProject?: string;
  contactPerson?: string;
  meetingDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone?: string;
  meetingMode: MeetingMode;
  platform?: MeetingPlatform;
  meetingLink: string;
  location: string;
  assignedEmployee: string;
  participants: string[];
  agenda: string;
  agendaTopics?: AgendaTopic[];
  prepNotes?: string;
  reminder: ReminderOption;
  followUpReminder?: string;
  status: MeetingStatus;
  meetingNotes: string;
  keyDecisions?: string;
  challengesDiscussed?: string;
  outcomes: string;
  invitationSent: boolean;
  history: MeetingHistoryItem[];
  createdAt?: string;
  updatedAt?: string;
}

export const MEETING_TYPES: MeetingType[] = [
  'Client Meeting',
  'Sales Meeting',
  'Internal Meeting',
  'Project Meeting',
  'Follow-up Meeting',
  'Technical Discussion',
  'Review Meeting',
  'Demo',
];

export const REMINDER_OPTIONS: ReminderOption[] = ['15 min', '30 min', '1 hour', '1 day'];
export const STATUS_OPTIONS: MeetingStatus[] = ['Scheduled', 'In Progress', 'Completed', 'Cancelled', 'Rescheduled', 'Pending'];
export const PLATFORMS: MeetingPlatform[] = ['Google Meet', 'Microsoft Teams', 'Zoom', 'Physical Location'];
export const PRIORITIES: MeetingPriority[] = ['High', 'Medium', 'Low'];

const LOCAL_META_KEY = 'nexora_meetings_extended_meta';

export function getLocalMetaMap(): Record<string, Partial<MeetingRecord>> {
  try {
    const raw = localStorage.getItem(LOCAL_META_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLocalMeta(id: string, patch: Partial<MeetingRecord>) {
  try {
    const map = getLocalMetaMap();
    map[id] = { ...(map[id] || {}), ...patch };
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function removeLocalMeta(id: string) {
  try {
    const map = getLocalMetaMap();
    delete map[id];
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateReadable(iso: string): string {
  if (!iso) return '-';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr || '00'} ${suffix}`;
}

export function reminderToMinutes(rem: ReminderOption): number {
  switch (rem) {
    case '15 min':
      return 15;
    case '30 min':
      return 30;
    case '1 hour':
      return 60;
    case '1 day':
      return 1440;
    default:
      return 30;
  }
}

export function getMeetingDateTime(m: MeetingRecord): Date | null {
  if (!m.meetingDate) return null;
  const timePart = m.startTime || '09:00';
  const dt = new Date(`${m.meetingDate}T${timePart}:00`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function computeDurationMinutes(start: string, end: string): number {
  if (!start || !end) return 30;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 30;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 30;
}

export function computeDurationLabel(start: string, end: string): string {
  const diff = computeDurationMinutes(start, end);
  if (diff >= 60) {
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return m ? `${h}h ${m}m` : `${h} hr`;
  }
  return `${diff} min`;
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Scheduled':
      return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
    case 'In Progress':
      return 'bg-teal-500/15 text-[var(--color-secondary)] border-teal-500/30';
    case 'Completed':
      return 'bg-emerald-500/15 text-[var(--color-success)] border-emerald-500/30';
    case 'Cancelled':
      return 'bg-rose-500/15 text-[var(--color-danger)] border-rose-500/30';
    case 'Rescheduled':
      return 'bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] border-[var(--color-highlight)]/30';
    default:
      return 'bg-amber-500/15 text-[var(--color-warning)] border-amber-500/30';
  }
}

export function getInitials(name?: string): string {
  const parts = String(name || 'M').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

export function normalizeMeeting(raw: any): MeetingRecord {
  const localMeta = getLocalMetaMap()[String(raw.id)] || {};
  const merged = { ...raw, ...localMeta };
  const datePart = String(merged.meetingDate || merged.date || todayISO()).slice(0, 10);
  const startTime = merged.startTime || merged.time || '10:00';
  const link = String(merged.meetingLink || '');
  const detectedPlatform: MeetingPlatform =
    merged.platform ||
    (/zoom\.us/i.test(link)
      ? 'Zoom'
      : /teams\.microsoft/i.test(link)
        ? 'Microsoft Teams'
        : merged.meetingMode === 'Offline'
          ? 'Physical Location'
          : 'Google Meet');

  return {
    id: String(merged.id),
    meetingCode: merged.meetingCode || `MTG-${String(merged.id).slice(0, 4).toUpperCase()}`,
    title: merged.title || 'Untitled Meeting',
    description: merged.description || '',
    meetingType: (merged.meetingType || merged.type || 'Client Meeting') as MeetingType,
    priority: (merged.priority || 'Medium') as MeetingPriority,
    relatedClient: merged.relatedClient || merged.company || '',
    relatedLead: merged.relatedLead || '',
    relatedProject: merged.relatedProject || '',
    contactPerson: merged.contactPerson || '',
    meetingDate: datePart,
    startTime,
    endTime: merged.endTime || '10:30',
    timezone: merged.timezone || 'IST (UTC+5:30)',
    meetingMode: merged.meetingMode === 'Offline' ? 'Offline' : 'Online',
    platform: detectedPlatform,
    meetingLink: link,
    location: merged.location || '',
    assignedEmployee: merged.assignedEmployee || 'Sathishkumar A',
    participants: Array.isArray(merged.participants) ? merged.participants : [],
    agenda: merged.agenda || '',
    agendaTopics: Array.isArray(merged.agendaTopics) ? merged.agendaTopics : [],
    prepNotes: merged.prepNotes || '',
    reminder: (merged.reminder || '30 min') as ReminderOption,
    followUpReminder: merged.followUpReminder || '',
    status: (merged.status || 'Scheduled') as MeetingStatus,
    meetingNotes: merged.meetingNotes || '',
    keyDecisions: merged.keyDecisions || '',
    challengesDiscussed: merged.challengesDiscussed || '',
    outcomes: merged.outcomes || '',
    invitationSent: Boolean(merged.invitationSent),
    history: Array.isArray(merged.history) ? merged.history : [],
    createdAt: merged.createdAt,
    updatedAt: merged.updatedAt,
  };
}
