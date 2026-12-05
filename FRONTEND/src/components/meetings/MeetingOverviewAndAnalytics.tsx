import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Bell,
  Video,
  ExternalLink,
  Search,
  History,
  BarChart3,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  computeDurationLabel,
  computeDurationMinutes,
  formatDateReadable,
  formatTime12h,
  MeetingRecord,
  statusBadgeClass,
  todayISO,
} from './meetingTypes';

// 1. OVERVIEW PANEL
export function MeetingOverviewPanel({
  meetings,
  onSelectMeeting,
  onAddMeeting,
}: {
  meetings: MeetingRecord[];
  onSelectMeeting: (m: MeetingRecord) => void;
  onAddMeeting: () => void;
}) {
  const today = todayISO();

  const todaysMeetings = useMemo(
    () =>
      meetings
        .filter((m) => m.meetingDate === today && m.status !== 'Cancelled')
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [meetings, today]
  );

  const upcomingMeetings = useMemo(
    () =>
      meetings
        .filter((m) => m.meetingDate >= today && m.status !== 'Completed' && m.status !== 'Cancelled')
        .sort((a, b) => `${a.meetingDate}T${a.startTime}`.localeCompare(`${b.meetingDate}T${b.startTime}`))
        .slice(0, 6),
    [meetings, today]
  );

  const pendingFollowUps = useMemo(
    () => meetings.filter((m) => m.status === 'Completed' && !m.outcomes?.trim()).slice(0, 5),
    [meetings]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-5">
        {/* Today's Meetings */}
        <div className="crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--color-primary)]" /> Today&apos;s Schedule ({todaysMeetings.length})
            </h3>
            <button type="button" onClick={onAddMeeting} className="crm-btn-secondary px-3 py-1 text-xs inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {todaysMeetings.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              No meetings scheduled for today.
            </div>
          ) : (
            <div className="space-y-2.5">
              {todaysMeetings.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onSelectMeeting(m)}
                  className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">{m.title}</div>
                    <div className="text-[var(--text-secondary)]">
                      {formatTime12h(m.startTime)} – {formatTime12h(m.endTime)} • {m.relatedClient || m.relatedLead || 'Internal'}
                    </div>
                  </div>
                  {m.meetingLink && (
                    <a href={m.meetingLink} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 no-underline">
                      <Video className="w-3.5 h-3.5" /> Join
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Pipeline */}
        <div className="crm-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Upcoming Meetings ({upcomingMeetings.length})</h3>
          {upcomingMeetings.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              You&apos;re all caught up. Schedule your next meeting to get started.
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingMeetings.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onSelectMeeting(m)}
                  className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)] truncate">{m.title}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(m.status)}`}>{m.status}</span>
                    </div>
                    <div className="text-[var(--text-secondary)] mt-0.5">
                      {formatDateReadable(m.meetingDate)} at {formatTime12h(m.startTime)} • {m.assignedEmployee}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar: Pending Outcomes & Reminders */}
      <div className="lg:col-span-5 space-y-5">
        <div className="crm-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Bell className="w-4 h-4 text-[var(--color-highlight)]" /> Needs Meeting Outcomes ({pendingFollowUps.length})
          </h3>
          {pendingFollowUps.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              All completed meetings have recorded notes &amp; outcomes.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingFollowUps.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onSelectMeeting(m)}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer text-xs flex justify-between items-center gap-2"
                >
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">{m.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{formatDateReadable(m.meetingDate)} • {m.relatedClient || 'Client'}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--color-primary)]">Add Minutes &rarr;</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 2. MEETING HISTORY VIEW
export function MeetingHistoryView({
  meetings,
  onSelectMeeting,
}: {
  meetings: MeetingRecord[];
  onSelectMeeting: (m: MeetingRecord) => void;
}) {
  const [filter, setFilter] = useState<'all_past' | 'Completed' | 'Cancelled' | 'Rescheduled'>('all_past');
  const [search, setSearch] = useState('');
  const today = todayISO();

  const historyList = useMemo(() => {
    return meetings
      .filter((m) => {
        if (filter === 'Completed') return m.status === 'Completed';
        if (filter === 'Cancelled') return m.status === 'Cancelled';
        if (filter === 'Rescheduled') return m.status === 'Rescheduled';
        return m.status === 'Completed' || m.status === 'Cancelled' || m.status === 'Rescheduled' || m.meetingDate < today;
      })
      .filter((m) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return `${m.title} ${m.relatedClient} ${m.assignedEmployee} ${m.outcomes}`.toLowerCase().includes(q);
      })
      .sort((a, b) => `${b.meetingDate}T${b.startTime}`.localeCompare(`${a.meetingDate}T${a.startTime}`));
  }, [meetings, filter, search, today]);

  return (
    <div className="space-y-4">
      <div className="crm-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <History className="w-4 h-4 text-[var(--color-primary)] mr-1" />
          {([
            ['all_past', 'All Past'],
            ['Completed', 'Completed'],
            ['Cancelled', 'Cancelled'],
            ['Rescheduled', 'Rescheduled'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                filter === id
                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search history & outcomes..." className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
        </div>
      </div>

      {historyList.length === 0 ? (
        <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
          Your completed and past meetings will appear here.
        </div>
      ) : (
        <div className="crm-card overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-[var(--text-secondary)] bg-[var(--bg-elevated)]/60">
                <th className="py-3 px-4">Meeting</th>
                <th className="py-3 px-3">Client / Lead</th>
                <th className="py-3 px-3">Date &amp; Duration</th>
                <th className="py-3 px-3">Host</th>
                <th className="py-3 px-3">Outcome Summary</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {historyList.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => onSelectMeeting(m)}
                  className="border-b border-[var(--border-color)]/60 hover:bg-[var(--bg-elevated)]/40 cursor-pointer"
                >
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">{m.title}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">{m.relatedClient || m.relatedLead || 'Internal'}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">
                    {formatDateReadable(m.meetingDate)} ({computeDurationLabel(m.startTime, m.endTime)})
                  </td>
                  <td className="py-3 px-3 text-[var(--text-secondary)]">{m.assignedEmployee}</td>
                  <td className="py-3 px-3 text-[var(--text-secondary)] max-w-xs truncate">{m.outcomes || m.meetingNotes || '—'}</td>
                  <td className="py-3 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(m.status)}`}>{m.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// 3. MEETING ANALYTICS VIEW (STRICTLY REAL RECORDS)
export function MeetingAnalyticsView({ meetings }: { meetings: MeetingRecord[] }) {
  const stats = useMemo(() => {
    const completed = meetings.filter((m) => m.status === 'Completed').length;
    const cancelled = meetings.filter((m) => m.status === 'Cancelled').length;
    const rate = meetings.length ? Math.round((completed / meetings.length) * 100) : 0;
    const totalMins = meetings.reduce((s, m) => s + computeDurationMinutes(m.startTime, m.endTime), 0);
    const avgDuration = meetings.length ? Math.round(totalMins / meetings.length) : 0;

    const byTypeMap: Record<string, number> = {};
    const byEmpMap: Record<string, number> = {};
    const byMonthMap: Record<string, number> = {};

    meetings.forEach((m) => {
      byTypeMap[m.meetingType] = (byTypeMap[m.meetingType] || 0) + 1;
      byEmpMap[m.assignedEmployee] = (byEmpMap[m.assignedEmployee] || 0) + 1;
      const ym = String(m.meetingDate || '').slice(0, 7) || 'Unknown';
      byMonthMap[ym] = (byMonthMap[ym] || 0) + 1;
    });

    return {
      total: meetings.length,
      completed,
      cancelled,
      rate,
      avgDuration,
      byType: Object.entries(byTypeMap).map(([name, count]) => ({ name, count })),
      byEmployee: Object.entries(byEmpMap).map(([name, count]) => ({ name, count })),
      byMonth: Object.entries(byMonthMap).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })),
    };
  }, [meetings]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Total Meetings</div>
          <div className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">{stats.total}</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Completed</div>
          <div className="text-2xl font-extrabold text-[var(--color-success)] mt-1">{stats.completed}</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Cancelled</div>
          <div className="text-2xl font-extrabold text-[var(--color-danger)] mt-1">{stats.cancelled}</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Completion Rate</div>
          <div className="text-2xl font-extrabold text-[var(--color-primary)] mt-1">{stats.rate}%</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Avg Duration</div>
          <div className="text-2xl font-extrabold text-[var(--color-highlight)] mt-1">{stats.avgDuration}m</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[var(--color-primary)]" /> Meetings by Category Type
          </h4>
          {stats.byType.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[var(--text-tertiary)]">No meetings recorded yet.</div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byType}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Meetings" fill="#269B76" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Monthly Meeting Trend</h4>
          {stats.byMonth.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-[var(--text-tertiary)]">No timeline records yet.</div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.byMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name="Meetings" stroke="#174C3C" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="crm-card p-5 space-y-3">
        <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Meetings Hosted by Team Member</h4>
        {stats.byEmployee.length === 0 ? (
          <div className="text-xs text-[var(--text-tertiary)]">No team data yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {stats.byEmployee.map((e) => (
              <div key={e.name} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between items-center">
                <span className="font-semibold text-[var(--text-primary)]">{e.name}</span>
                <span className="font-bold text-[var(--color-primary)]">{e.count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
