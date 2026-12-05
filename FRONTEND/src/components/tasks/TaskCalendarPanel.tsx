import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import {
  CalendarMode,
  formatDateShort,
  getInitials,
  priorityBadgeStyle,
  statusBadgeStyle,
  TaskItem,
  toDateInput,
} from './taskTypes';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function TaskCalendarPanel({
  tasks,
  calendarMode,
  onChangeMode,
  onSelectTask,
  onAddOnDate,
}: {
  tasks: TaskItem[];
  calendarMode: CalendarMode;
  onChangeMode: (m: CalendarMode) => void;
  onSelectTask: (t: TaskItem) => void;
  onAddOnDate: (dateIso: string) => void;
}) {
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => toDateInput(new Date()));
  const today = toDateInput(new Date());

  const shiftCursor = (dir: -1 | 1) => {
    const next = new Date(cursor);
    if (calendarMode === 'day') next.setDate(next.getDate() + dir);
    else if (calendarMode === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setCursor(next);
    if (calendarMode === 'day') setSelectedDate(toDateInput(next));
  };

  const goToday = () => {
    const now = new Date();
    setCursor(now);
    setSelectedDate(toDateInput(now));
  };

  const tasksByDate = useMemo(() => {
    const map: Record<string, TaskItem[]> = {};
    tasks.forEach((t) => {
      const iso = String(t.dueDate || '').slice(0, 10);
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      if (!map[iso]) map[iso] = [];
      map[iso].push(t);
    });
    return map;
  }, [tasks]);

  const monthCells = useMemo(() => {
    const y = cursor.getFullYear();
    const m = cursor.getMonth();
    const first = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

    for (let i = first - 1; i >= 0; i--) {
      cells.push({ iso: toDateInput(new Date(y, m - 1, prevDays - i)), day: prevDays - i, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toDateInput(new Date(y, m, d)), day: d, inMonth: true });
    }
    while (cells.length < 42) {
      const d = cells.length - (first + daysInMonth) + 1;
      cells.push({ iso: toDateInput(new Date(y, m + 1, d)), day: d, inMonth: false });
    }
    return cells;
  }, [cursor]);

  const weekDays = useMemo(() => {
    const base = new Date(cursor);
    const start = new Date(base);
    start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        iso: toDateInput(d),
        label: WEEKDAYS[d.getDay()],
        day: d.getDate(),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, [cursor]);

  const selectedDayTasks = tasksByDate[selectedDate] || [];

  const groupedAgenda = useMemo(() => {
    const sorted = [...tasks]
      .filter((t) => Boolean(t.dueDate))
      .sort((a, b) => String(a.dueDate || '').localeCompare(String(b.dueDate || '')));
    const groups: Array<{ date: string; items: TaskItem[] }> = [];
    sorted.forEach((t) => {
      const iso = String(t.dueDate || '').slice(0, 10);
      const last = groups[groups.length - 1];
      if (last && last.date === iso) last.items.push(t);
      else groups.push({ date: iso, items: [t] });
    });
    return groups;
  }, [tasks]);

  const headerLabel = useMemo(() => {
    if (calendarMode === 'day') return formatDateShort(selectedDate);
    if (calendarMode === 'week') return `${weekDays[0].month} ${weekDays[0].day} – ${weekDays[6].month} ${weekDays[6].day}`;
    return cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [calendarMode, cursor, selectedDate, weekDays]);

  return (
    <div className="space-y-4">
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

      {/* MONTH VIEW */}
      {calendarMode === 'month' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-9 crm-card overflow-hidden">
            <div className="grid grid-cols-7 border-b border-[var(--border-color)] bg-[var(--bg-elevated)]/65">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-2.5 text-center text-[11px] font-bold uppercase text-[var(--text-secondary)]">
                  {w}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthCells.map((cell) => {
                const list = tasksByDate[cell.iso] || [];
                const isToday = cell.iso === today;
                const isSelected = cell.iso === selectedDate;
                return (
                  <div
                    key={cell.iso}
                    onClick={() => setSelectedDate(cell.iso)}
                    className={`min-h-[92px] p-1.5 sm:p-2 border-r border-b border-[var(--border-color)] cursor-pointer flex flex-col gap-1 transition-colors ${
                      !cell.inMonth ? 'bg-[var(--bg-main)]/40 opacity-55' : ''
                    } ${isSelected ? 'ring-2 ring-inset ring-[var(--color-primary)] bg-[var(--color-primary-soft)]/25' : ''}`}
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
                        title={`Create task for ${cell.iso}`}
                        className="opacity-0 hover:opacity-100 focus:opacity-100 p-0.5 text-[var(--color-primary)] bg-transparent border-none cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      {list.slice(0, 2).map((t) => (
                        <div
                          key={String(t.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTask(t);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold truncate border ${priorityBadgeStyle(t.priority)}`}
                        >
                          {t.isOverdue ? '⚠ ' : ''}{t.title}
                        </div>
                      ))}
                      {list.length > 2 && (
                        <div className="text-[10px] font-bold text-[var(--color-primary)] pl-1">+{list.length - 2} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-3 crm-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[var(--text-secondary)]">Selected Due Date</div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{formatDateShort(selectedDate)}</div>
              </div>
              <button type="button" onClick={() => onAddOnDate(selectedDate)} className="crm-btn-primary px-2.5 py-1.5 text-xs inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {selectedDayTasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl space-y-2">
                <CalendarIcon className="w-6 h-6 mx-auto opacity-50" />
                <div>No tasks due on this date.</div>
              </div>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {selectedDayTasks.map((t) => (
                  <div
                    key={String(t.id)}
                    onClick={() => onSelectTask(t)}
                    className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${priorityBadgeStyle(t.priority)}`}>{t.priority}</span>
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${statusBadgeStyle(t.status)}`}>{t.status}</span>
                    </div>
                    <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{t.assignedTo || 'Unassigned'}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {calendarMode === 'week' && (
        <div className="crm-card overflow-x-auto">
          <div className="min-w-[780px] grid grid-cols-7 divide-x divide-[var(--border-color)]">
            {weekDays.map((wd) => {
              const items = tasksByDate[wd.iso] || [];
              const isToday = wd.iso === today;
              return (
                <div key={wd.iso} className="min-h-[360px] flex flex-col">
                  <div className={`p-3 border-b border-[var(--border-color)] flex items-center justify-between ${isToday ? 'bg-[var(--color-primary-soft)]' : 'bg-[var(--bg-elevated)]/60'}`}>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">{wd.label}</div>
                      <div className={`text-sm font-extrabold ${isToday ? 'text-[var(--color-primary)]' : 'text-[var(--text-primary)]'}`}>{wd.month} {wd.day}</div>
                    </div>
                    <button type="button" onClick={() => onAddOnDate(wd.iso)} className="p-1 text-[var(--color-primary)] bg-transparent border-none cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2 space-y-2 flex-1">
                    {items.length === 0 ? (
                      <div className="text-[10px] text-[var(--text-tertiary)] text-center pt-8">Clear</div>
                    ) : (
                      items.map((t) => (
                        <div
                          key={String(t.id)}
                          onClick={() => onSelectTask(t)}
                          className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer space-y-1 text-[11px]"
                        >
                          <div className="font-bold text-[var(--text-primary)] leading-tight">{t.title}</div>
                          <div className="flex items-center justify-between gap-1">
                            <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${priorityBadgeStyle(t.priority)}`}>{t.priority}</span>
                            <span className="text-[10px] text-[var(--text-tertiary)]">{getInitials(t.assignedTo)}</span>
                          </div>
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

      {/* DAY VIEW */}
      {calendarMode === 'day' && (
        <div className="crm-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">Tasks Due on {formatDateShort(selectedDate)}</h4>
            <button type="button" onClick={() => onAddOnDate(selectedDate)} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          </div>
          {selectedDayTasks.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
              No tasks scheduled for {formatDateShort(selectedDate)}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDayTasks.map((t) => (
                <div
                  key={String(t.id)}
                  onClick={() => onSelectTask(t)}
                  className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {t.assignedTo} • {t.relatedProject || t.relatedClient || 'Internal'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${priorityBadgeStyle(t.priority)}`}>{t.priority}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyle(t.status)}`}>{t.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AGENDA VIEW */}
      {calendarMode === 'agenda' && (
        <div className="space-y-4">
          {groupedAgenda.length === 0 ? (
            <div className="crm-card p-10 text-center text-xs text-[var(--text-tertiary)]">
              No scheduled task deadlines yet.
            </div>
          ) : (
            groupedAgenda.map((g) => (
              <div key={g.date} className="crm-card overflow-hidden">
                <div className="px-5 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between text-xs">
                  <span className="font-bold text-[var(--text-primary)]">
                    {formatDateShort(g.date)} {g.date === today ? '• Today' : ''}
                  </span>
                  <span className="text-[var(--text-secondary)]">{g.items.length} task(s)</span>
                </div>
                <div className="divide-y divide-[var(--border-color)]">
                  {g.items.map((t) => (
                    <div
                      key={String(t.id)}
                      onClick={() => onSelectTask(t)}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--bg-elevated)]/40 cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {t.status === 'Completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--color-success)]" />
                        ) : t.isOverdue ? (
                          <AlertTriangle className="w-4 h-4 text-[var(--color-danger)]" />
                        ) : (
                          <Clock className="w-4 h-4 text-[var(--color-primary)]" />
                        )}
                        <div>
                          <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {t.assignedTo} {t.relatedProject ? `• ${t.relatedProject}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${priorityBadgeStyle(t.priority)}`}>{t.priority}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyle(t.status)}`}>{t.status}</span>
                      </div>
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
