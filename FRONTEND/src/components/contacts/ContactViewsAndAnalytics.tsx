import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Eye,
  Mail,
  Phone,
  TrendingUp,
} from 'lucide-react';
import {
  ContactRecord,
  contactStatusBadgeClasses,
  formatDisplayDate,
  getContactScheduleBucket,
  getInitials,
} from './contactTypes';

type FollowUpFilter = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';

interface ContactFollowUpsPanelProps {
  contacts: ContactRecord[];
  canEdit: boolean;
  onSelectContact: (contact: ContactRecord) => void;
  onReschedule: (contact: ContactRecord) => void;
  onMarkCompleted: (contact: ContactRecord) => Promise<void>;
}

export const ContactFollowUpsPanel: React.FC<ContactFollowUpsPanelProps> = ({
  contacts,
  canEdit,
  onSelectContact,
  onReschedule,
  onMarkCompleted,
}) => {
  const [filter, setFilter] = useState<FollowUpFilter>('all');

  const scheduledContacts = useMemo(
    () => contacts.filter((c) => Boolean(c.followUpDate || c.scheduledDateIso)),
    [contacts]
  );

  const counts = useMemo(() => {
    return {
      all: scheduledContacts.length,
      today: scheduledContacts.filter((c) => getContactScheduleBucket(c) === 'today').length,
      upcoming: scheduledContacts.filter((c) => getContactScheduleBucket(c) === 'upcoming').length,
      overdue: scheduledContacts.filter((c) => getContactScheduleBucket(c) === 'overdue').length,
      completed: scheduledContacts.filter((c) => getContactScheduleBucket(c) === 'completed').length,
    };
  }, [scheduledContacts]);

  const displayed = useMemo(() => {
    if (filter === 'all') return scheduledContacts;
    return scheduledContacts.filter((c) => getContactScheduleBucket(c) === filter);
  }, [scheduledContacts, filter]);

  const filterPills: Array<{ id: FollowUpFilter; label: string; count: number }> = [
    { id: 'all', label: 'All Scheduled', count: counts.all },
    { id: 'today', label: 'Today', count: counts.today },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {filterPills.map((p) => {
          const active = filter === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setFilter(p.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                active
                  ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{p.label}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-[var(--bg-elevated)] text-[10px] font-bold">
                {p.count}
              </span>
            </button>
          );
        })}
      </div>

      {displayed.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-10 text-center space-y-2">
          <Calendar className="w-7 h-7 text-[var(--text-tertiary)] mx-auto" />
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
            No upcoming contact activities.
          </h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">
            Scheduled contacts and follow-up activities for this filter will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {displayed.map((contact) => {
            const bucket = getContactScheduleBucket(contact);
            return (
              <div
                key={contact.id}
                onClick={() => onSelectContact(contact)}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/50 p-4 space-y-3 cursor-pointer transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] flex items-center justify-center text-xs font-bold text-[var(--color-primary)] shrink-0">
                      {getInitials(contact.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--text-primary)] truncate">
                        {contact.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {contact.serviceDomain !== '-' ? contact.serviceDomain : contact.category}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${contactStatusBadgeClasses(
                      contact.status
                    )}`}
                  >
                    {contact.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px] text-[var(--text-secondary)]">
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold ${
                      bucket === 'overdue'
                        ? 'bg-rose-500/15 text-rose-400'
                        : bucket === 'today'
                        ? 'bg-amber-500/15 text-amber-400'
                        : bucket === 'completed'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    {bucket === 'overdue' ? (
                      <AlertTriangle className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {formatDisplayDate(contact.followUpDate || contact.scheduledDateIso)}
                    {bucket === 'overdue' && ' • Overdue'}
                    {bucket === 'today' && ' • Today'}
                  </div>

                  {contact.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3 h-3 shrink-0" /> {contact.email}
                    </div>
                  )}
                  {contact.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 shrink-0" /> {contact.phone}
                    </div>
                  )}
                  {contact.followUpNotes && (
                    <p className="text-[var(--text-primary)] line-clamp-2 pt-1 m-0">
                      {contact.followUpNotes}
                    </p>
                  )}
                </div>

                <div
                  className="pt-2.5 border-t border-[var(--border-color)] flex items-center justify-between gap-2 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onSelectContact(contact)}
                    className="inline-flex items-center gap-1 text-[var(--color-primary)] font-semibold hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  {canEdit && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onReschedule(contact)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer"
                      >
                        Reschedule
                      </button>
                      {bucket !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => onMarkCompleted(contact)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Done
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ContactAnalyticsPanel: React.FC<{ contacts: ContactRecord[] }> = ({ contacts }) => {
  const [range, setRange] = useState<'all' | '7d' | '30d' | '90d'>('all');

  const scopedContacts = useMemo(() => {
    if (range === 'all') return contacts;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 86400000;
    return contacts.filter((c) => {
      const ts = new Date(c.createdAtIso || c.scheduledDateIso || 0).getTime();
      return !Number.isNaN(ts) && ts >= cutoff;
    });
  }, [contacts, range]);

  const byService = useMemo(() => {
    const map = new Map<string, number>();
    scopedContacts.forEach((c) => {
      const key = c.serviceDomain && c.serviceDomain !== '-' ? c.serviceDomain : 'Unspecified';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [scopedContacts]);

  const byStatus = useMemo(() => {
    const colors: Record<string, string> = {
      New: '#3985B9',
      Active: '#269B76',
      Pending: '#D69A35',
      Completed: '#25865D',
      Archived: '#68746C',
    };
    const counts = new Map<string, number>();
    scopedContacts.forEach((c) => counts.set(c.status, (counts.get(c.status) || 0) + 1));
    return Array.from(counts.entries()).map(([name, value]) => ({
      name,
      value,
      color: colors[name] || '#55B58D',
    }));
  }, [scopedContacts]);

  const overTime = useMemo(() => {
    const buckets = new Map<string, number>();
    scopedContacts.forEach((c) => {
      const label = c.createdDateLabel !== '-' ? c.createdDateLabel : c.scheduledDateLabel;
      if (label && label !== '-') {
        buckets.set(label, (buckets.get(label) || 0) + 1);
      }
    });
    return Array.from(buckets.entries())
      .slice(-10)
      .map(([date, count]) => ({ date, count }));
  }, [scopedContacts]);

  const activeCount = scopedContacts.filter((c) => c.status === 'Active' || c.status === 'New').length;
  const completedCount = scopedContacts.filter((c) => c.status === 'Completed').length;
  const upcomingCount = scopedContacts.filter(
    (c) => getContactScheduleBucket(c) === 'today' || getContactScheduleBucket(c) === 'upcoming'
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[var(--color-primary)]" />
          <span className="text-sm font-bold text-[var(--text-primary)]">
            Contact Intelligence & Submissions Analytics
          </span>
        </div>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value as any)}
          className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
        >
          <option value="all">Select Date Range: All Time</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
        </select>
      </div>

      {/* Real KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Scoped Contacts</div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{scopedContacts.length}</div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Active & New</div>
          <div className="text-2xl font-bold text-[var(--color-primary)] mt-1">{activeCount}</div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Completed</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{completedCount}</div>
        </div>
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Upcoming Activities</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{upcomingCount}</div>
        </div>
      </div>

      {scopedContacts.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-10 text-center text-xs text-[var(--text-secondary)]">
          No contact records available in the selected range to render charts.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Submissions Over Time */}
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
              Contacts Over Time
            </h4>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="count" stroke="var(--color-primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Requested Services */}
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
              Most Requested Services
            </h4>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byService}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="var(--color-secondary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Distribution Donut */}
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 space-y-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
              Status Distribution
            </h4>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byStatus}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {byStatus.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--chart-tooltip-bg)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
