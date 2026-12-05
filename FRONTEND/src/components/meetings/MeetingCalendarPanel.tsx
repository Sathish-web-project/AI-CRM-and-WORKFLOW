import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  Video,
  MapPin,
  Users,
  ExternalLink,
  Calendar as CalendarIcon,
} from 'lucide-react';
import {
  CalendarMode,
  computeDurationLabel,
  formatDateReadable,
  formatTime12h,
  MeetingRecord,
  statusBadgeClass,
  todayISO,
} from './meetingTypes';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_HOURS = Array.from({ length: 13 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`);

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function MeetingCalendarPanel({
  meetings,
  calendarMode,
  onChangeMode,
  onSelectMeeting,
  onAddOnDate,
  onDropReschedule,
}: {
  meetings: MeetingRecord[];
  calendarMode: CalendarMode;
  onChangeMode: (m: CalendarMode) => void;
  onSelectMeeting: (m: MeetingRecord) => void;
  onAddOnDate: (dateIso: string, startTime?: string) => void;
  onDropReschedule: (meeting: MeetingRecord, newDateIso: string, newStartTime?: string) => Promise<void>;
}) {
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => todayISO());
  const [dragMeetingId, setDragMeetingId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const today = todayISO();

  const shiftCursor = (dir: -1 | 1) => {
    const next = new Date(cursor);
    if (calendarMode === 'day') next.setDate(next.getDate() + dir);
    else if (calendarMode === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setCursor(next);
    if (calendarMode === 'day') setSelectedDate(toISODate(next));
  };

  const goToday = () => {
    const now = new Date();
    setCursor(now);
    setSelectedDate(toISODate(now));
  };

  // Monthly grid cells (42 tiles)
  const monthCells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const firstWeekday = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = new Date(y, m - 1, prevDays - i);
      cells.push({ iso: toISODate(d), day: d.getDate(), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(y, m, day);
      cells.push({ iso: toISODate(d), day, inMonth: true });
    }
    while (cells.length < 42) {
      const idx = cells.length - (firstWeekday + daysInMonth) + 1;
      const d = new Date(y, m + 1, idx);
      cells.push({ iso: toISODate(d), day: d.getDate(), inMonth: false });
    }
    return cells;
  }, [cursor]);

  // 7-day week cells
  const weekDays = useMemo(() => {
    const base = new Date(cursor);
    const diffToSun = base.getDay();
    const start = new Date(base);
    start.setDate(base.getDate() - diffToSun);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        iso: toISODate(d),
        label: WEEKDAYS[d.getDay()],
        day: d.getDate(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, [cursor]);

  const meetingsByDate = useMemo(() => {
    const map: Record<string, MeetingRecord[]> = {};
    meetings.forEach((m) => {
      if (!m.meetingDate) return;
      if (!map[m.meetingDate]) map[m.meetingDate] = [];
      map[m.meetingDate].push(m);
    });
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))
    );
    return map;
  }, [meetings]);

  const selectedDayMeetings = meetingsByDate[selectedDate] || [];

  const headerLabel = useMemo(() => {
    if (calendarMode === 'day') return formatDateReadable(selectedDate);
    if (calendarMode === 'week') return `${weekDays[0].month} ${weekDays[0].day} – ${weekDays[6].month} ${weekDays[6].day}`;
    return cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [calendarMode, cursor, selectedDate, weekDays]);

  const groupedAgenda = useMemo(() => {
    const sorted = [...meetings].sort((a, b) =>
      `${a.meetingDate}T${a.startTime}`.localeCompare(`${b.meetingDate}T${b.startTime}`)
    );
    const groups: Array<{ date: string; items: MeetingRecord[] }> = [];
    sorted.forEach((m) => {
      const last = groups[groups.length - 1];
      if (last && last.date === m.meetingDate) last.items.push(m);
      else groups.push({ date: m.meetingDate, items: [m] });
    });
    return groups;
  }, [meetings]);

  const handleDropOnDate = async (e: React.DragEvent, targetIso: string, targetTime?: string) => {
    e.preventDefault();
    setDragOverDate(null);
    const id = e.dataTransfer.getData('text/plain') || dragMeetingId;
    const found = meetings.find((m) => m.id === id);
    if (found && (found.meetingDate !== targetIso || (targetTime && found.startTime !== targetTime))) {
      await onDropReschedule(found, targetIso, targetTime);
    }
    setDragMeetingId(null);
  };

  return (
    <div className="space-y-4">
      {/* Calendar Toolbar */}
      <div className="crm-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => shiftCursor(-1)} className="crm-btn-secondary p-2" aria-label="Previous">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={goToday} className="crm-btn-secondary px-3 py-1.5 text-xs">
            Today
          </button>
          <button type="button" onClick={() => shiftCursor(1)} className="crm-btn-secondary p-2" aria-label="Next">
            <ChevronRight className="w-4 h-4" />
          </button>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 ml-1">{headerLabel}</h3>
        </div>

        <div className="inline-flex rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-0.5 text-xs">
          {(['month', 'week', 'day', 'agenda'] as CalendarMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeMode(mode)}
              className={`px-3 py-1.5 rounded-lg font-semibold capitalize cursor-pointer ${
                calendarMode === mode
                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* A. MONTH VIEW */}
      {calendarMode === 'month' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-9 crm-card overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/65">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-2.5 text-center text-[11px] font-bold uppercase text-[var(--text-secondary)]">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthCells.map((cell) => {
                const dayList = meetingsByDate[cell.iso] || [];
                const isToday = cell.iso === today;
                const isSelected = cell.iso === selectedDate;
                const isDropTarget = dragOverDate === cell.iso;
                return (
                  <div
                    key={cell.iso}
                    onClick={() => setSelectedDate(cell.iso)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverDate(cell.iso);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverDate(null);
                    }}
                    onDrop={(e) => handleDropOnDate(e, cell.iso)}
                    className={`min-h-[96px] p-1.5 sm:p-2 border-r border-b border-[var(--border-color)] transition-colors cursor-pointer flex flex-col gap-1 ${
                      !cell.inMonth ? 'bg-[var(--bg-main)]/40 opacity-55' : ''
                    } ${isSelected ? 'ring-2 ring-inset ring-[var(--color-primary)] bg-[var(--color-primary-soft)]/25' : ''} ${
                      isDropTarget ? 'bg-[var(--color-primary-soft)]/50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                          isToday
                            ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {cell.day}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddOnDate(cell.iso);
                        }}
                        title={`Schedule on ${cell.iso}`}
                        className="opacity-0 hover:opacity-100 focus:opacity-100 p-0.5 text-[var(--color-primary)] bg-transparent border-none cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      {dayList.slice(0, 2).map((m) => (
                        <div
                          key={m.id}
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            e.dataTransfer.setData('text/plain', m.id);
                            setDragMeetingId(m.id);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectMeeting(m);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate border ${statusBadgeClass(m.status)}`}
                        >
                          {formatTime12h(m.startTime)} {m.title}
                        </div>
                      ))}
                      {dayList.length > 2 && (
                        <div className="text-[10px] font-bold text-[var(--color-primary)] pl-1">
                          +{dayList.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Day Side Agenda */}
          <div className="xl:col-span-3 crm-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[var(--text-secondary)]">Selected Date</div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{formatDateReadable(selectedDate)}</div>
              </div>
              <button
                type="button"
                onClick={() => onAddOnDate(selectedDate)}
                className="crm-btn-primary px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {selectedDayMeetings.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl space-y-2">
                <CalendarIcon className="w-6 h-6 mx-auto opacity-50" />
                <div>No meetings scheduled for this day.</div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {selectedDayMeetings.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => onSelectMeeting(m)}
                    className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[var(--color-primary)]">
                        {formatTime12h(m.startTime)} – {formatTime12h(m.endTime)}
                      </span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${statusBadgeClass(m.status)}`}>
                        {m.status}
                      </span>
                    </div>
                    <div className="font-bold text-[var(--text-primary)]">{m.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {m.relatedClient || m.relatedLead || 'Internal'} • {m.assignedEmployee}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* B. WEEK VIEW */}
      {calendarMode === 'week' && (
        <div className="crm-card overflow-x-auto">
          <div className="min-w-[780px] grid grid-cols-7 divide-x divide-[var(--border-color)]">
            {weekDays.map((wd) => {
              const items = meetingsByDate[wd.iso] || [];
              const isToday = wd.iso === today;
              return (
                <div
                  key={wd.iso}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverDate(wd.iso);
                  }}
                  onDrop={(e) => handleDropOnDate(e, wd.iso)}
                  className={`min-h-[380px] flex flex-col ${dragOverDate === wd.iso ? 'bg-[var(--color-primary-soft)]/30' : ''}`}
                >
                  <div className={`p-3 border-b border-[var(--border-color)] flex items-center justify-between ${isToday ? 'bg-[var(--color-primary-soft)]' : 'bg-[var(--bg-elevated)]/60'}`}>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">{wd.label}</div>
                      <div className={`text-sm font-extrabold ${isToday ? 'text-[var(--color-primary)]' : 'text-[var(--text-primary)]'}`}>
                        {wd.month} {wd.day}
                      </div>
                    </div>
                    <button type="button" onClick={() => onAddOnDate(wd.iso)} className="p-1 text-[var(--color-primary)] bg-transparent border-none cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2 space-y-2 flex-1">
                    {items.length === 0 ? (
                      <div className="text-[10px] text-[var(--text-tertiary)] text-center pt-8">Open</div>
                    ) : (
                      items.map((m) => (
                        <div
                          key={m.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', m.id);
                            setDragMeetingId(m.id);
                          }}
                          onClick={() => onSelectMeeting(m)}
                          className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer space-y-1 text-[11px]"
                        >
                          <div className="font-semibold text-[var(--color-primary)]">
                            {formatTime12h(m.startTime)} ({computeDurationLabel(m.startTime, m.endTime)})
                          </div>
                          <div className="font-bold text-[var(--text-primary)] leading-tight">{m.title}</div>
                          <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold border ${statusBadgeClass(m.status)}`}>
                            {m.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* C. DAY TIMELINE VIEW */}
      {calendarMode === 'day' && (
        <div className="crm-card divide-y divide-[var(--border-color)]">
          {DAY_HOURS.map((hourStr) => {
            const hourPrefix = hourStr.slice(0, 2);
            const slotItems = selectedDayMeetings.filter((m) => (m.startTime || '').startsWith(hourPrefix));
            return (
              <div
                key={hourStr}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropOnDate(e, selectedDate, hourStr)}
                className="flex flex-col sm:flex-row sm:items-stretch min-h-[64px]"
              >
                <div className="w-full sm:w-28 px-4 py-3 text-xs font-mono font-semibold text-[var(--text-secondary)] bg-[var(--bg-elevated)]/40 shrink-0 flex items-center justify-between">
                  <span>{formatTime12h(hourStr)}</span>
                  <button
                    type="button"
                    onClick={() => onAddOnDate(selectedDate, hourStr)}
                    title={`Schedule at ${formatTime12h(hourStr)}`}
                    className="p-1 text-[var(--color-primary)] bg-transparent border-none cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex-1 p-2.5 flex flex-wrap gap-2 items-center">
                  {slotItems.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => onSelectMeeting(m)}
                      className="flex-1 min-w-[220px] p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">{m.title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {formatTime12h(m.startTime)} – {formatTime12h(m.endTime)} • {m.relatedClient || m.relatedLead || 'Internal'} • {m.assignedEmployee}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(m.status)}`}>{m.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* D. CHRONOLOGICAL AGENDA VIEW */}
      {calendarMode === 'agenda' && (
        <div className="space-y-4">
          {groupedAgenda.length === 0 ? (
            <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
              You&apos;re all caught up. Schedule your next meeting to populate the chronological agenda.
            </div>
          ) : (
            groupedAgenda.map((group) => (
              <div key={group.date} className="crm-card overflow-hidden">
                <div className="px-5 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--text-primary)]">
                    {formatDateReadable(group.date)} {group.date === today ? '• Today' : ''}
                  </span>
                  <span className="text-[var(--text-secondary)]">{group.items.length} meeting(s)</span>
                </div>
                <div className="divide-y divide-[var(--border-color)]">
                  {group.items.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => onSelectMeeting(m)}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg-elevated)]/40 cursor-pointer text-xs"
                    >
                      <div className="flex items-start gap-3">
                        <div className="px-2.5 py-1.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-mono font-bold shrink-0">
                          {formatTime12h(m.startTime)}
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[var(--text-primary)]">{m.title}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(m.status)}`}>{m.status}</span>
                          </div>
                          <div className="text-[var(--text-secondary)] flex flex-wrap items-center gap-3">
                            <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {computeDurationLabel(m.startTime, m.endTime)}</span>
                            <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" /> {m.relatedClient || m.relatedLead || 'Internal'} ({m.participants.length} participants)</span>
                            <span className="inline-flex items-center gap-1">
                              {m.meetingMode === 'Online' ? <Video className="w-3 h-3 text-[var(--color-primary)]" /> : <MapPin className="w-3 h-3 text-[var(--color-highlight)]" />}
                              {m.platform || m.meetingMode}
                            </span>
                          </div>
                        </div>
                      </div>
                      {m.meetingLink && (
                        <a
                          href={m.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 no-underline shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Join
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
