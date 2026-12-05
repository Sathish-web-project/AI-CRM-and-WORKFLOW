import React, { useMemo } from 'react';
import {
  History,
  Bell,
  AlertTriangle,
  Clock,
  CheckCircle2,
  BarChart3,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  formatDateShort,
  getInitials,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  TaskItem,
} from './taskTypes';

// 1. TASK GLOBAL ACTIVITY TIMELINE VIEW
export function TaskActivityView({
  tasks,
  onSelectTask,
}: {
  tasks: TaskItem[];
  onSelectTask: (t: TaskItem) => void;
}) {
  const feed = useMemo(() => {
    const events: Array<{
      id: string;
      taskId: string | number;
      taskTitle: string;
      action: string;
      details: string;
      actor: string;
      timestamp: string;
    }> = [];

    tasks.forEach((t) => {
      (t.history || []).forEach((h) => {
        events.push({
          id: `${t.id}-${h.id}`,
          taskId: t.id,
          taskTitle: t.title,
          action: h.action,
          details: h.details,
          actor: h.actor || t.assignedTo || 'System',
          timestamp: h.timestamp,
        });
      });
    });

    return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 60);
  }, [tasks]);

  return (
    <div className="crm-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--color-primary)]" /> Workspace Activity Timeline ({feed.length})
          </h3>
          <p className="text-xs text-[var(--text-secondary)] m-0">Chronological log of task creations, status transitions, assignments &amp; checklists</p>
        </div>
      </div>

      {feed.length === 0 ? (
        <div className="p-10 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
          Task activity history will populate automatically as your team creates and updates tasks.
        </div>
      ) : (
        <div className="space-y-2.5">
          {feed.map((ev) => (
            <div
              key={ev.id}
              onClick={() => {
                const found = tasks.find((t) => String(t.id) === String(ev.taskId));
                if (found) onSelectTask(found);
              }}
              className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold text-[10px] flex items-center justify-center shrink-0">
                  {getInitials(ev.actor)}
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-[var(--text-primary)] truncate">
                    {ev.action} — <span className="text-[var(--color-primary)]">{ev.taskTitle}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {ev.actor}: {ev.details}
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                {new Date(ev.timestamp).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 2. TASK NOTIFICATIONS & REMINDERS VIEW
export function TaskNotificationsView({
  tasks,
  dismissedIds,
  onDismiss,
  onSelectTask,
}: {
  tasks: TaskItem[];
  dismissedIds: string[];
  onDismiss: (id: string) => void;
  onSelectTask: (t: TaskItem) => void;
}) {
  const alerts = useMemo(() => {
    const overdue = tasks.filter((t) => t.isOverdue && !dismissedIds.includes(`over-${t.id}`));
    const upcoming = tasks.filter(
      (t) =>
        !t.isOverdue &&
        t.status !== 'Completed' &&
        t.dueDate &&
        !dismissedIds.includes(`due-${t.id}`)
    );
    const completed = tasks.filter((t) => t.status === 'Completed' && !dismissedIds.includes(`done-${t.id}`)).slice(0, 8);
    return { overdue, upcoming, completed };
  }, [tasks, dismissedIds]);

  return (
    <div className="space-y-4">
      <div className="crm-card p-5 space-y-3">
        <h3 className="text-sm font-bold text-[var(--color-danger)] m-0 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Overdue Task Alerts ({alerts.overdue.length})
        </h3>
        {alerts.overdue.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
            Zero overdue tasks right now. Great work!
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.overdue.map((t) => (
              <div key={String(t.id)} className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between gap-2 text-xs">
                <div onClick={() => onSelectTask(t)} className="cursor-pointer">
                  <strong className="text-[var(--text-primary)]">{t.title}</strong>
                  <div className="text-[11px] text-[var(--color-danger)]">Due: {formatDateShort(t.dueDate)} • Assigned: {t.assignedTo}</div>
                </div>
                <button type="button" onClick={() => onDismiss(`over-${t.id}`)} className="crm-btn-secondary px-2.5 py-1 text-[10px]">Dismiss</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="crm-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--color-primary)]" /> Upcoming Deadlines ({alerts.upcoming.length})
          </h3>
          {alerts.upcoming.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-tertiary)]">No upcoming task reminders.</div>
          ) : (
            <div className="space-y-2">
              {alerts.upcoming.slice(0, 8).map((t) => (
                <div key={String(t.id)} onClick={() => onSelectTask(t)} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Due {formatDateShort(t.dueDate)} • Reminder: {t.reminder}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--color-primary)]">{t.assignedTo}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="crm-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[var(--color-success)]" /> Recently Completed ({alerts.completed.length})
          </h3>
          {alerts.completed.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-tertiary)]">No completed task notifications yet.</div>
          ) : (
            <div className="space-y-2">
              {alerts.completed.map((t) => (
                <div key={String(t.id)} onClick={() => onSelectTask(t)} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)] cursor-pointer flex justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">Completed by {t.assignedTo}</div>
                  </div>
                  <span className="text-[10px] text-[var(--color-success)] font-bold">Done</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 3. TASK ANALYTICS & EMPLOYEE WORKLOAD VIEW (100% REAL RECORDS)
export function TaskAnalyticsAndWorkloadView({ tasks }: { tasks: TaskItem[] }) {
  const analytics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const overdue = tasks.filter((t) => t.isOverdue).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const overdueRate = total > 0 ? Math.round((overdue / total) * 100) : 0;

    const byPriority = PRIORITY_OPTIONS.map((p) => ({
      name: p,
      count: tasks.filter((t) => t.priority === p).length,
    }));

    const byStatus = STATUS_OPTIONS.map((s) => ({
      name: s,
      count: tasks.filter((t) => t.status === s).length,
    }));

    const empMap: Record<string, { name: string; total: number; pending: number; completed: number; overdue: number }> = {};
    tasks.forEach((t) => {
      const name = t.assignedTo || 'Unassigned';
      if (!empMap[name]) empMap[name] = { name, total: 0, pending: 0, completed: 0, overdue: 0 };
      empMap[name].total += 1;
      if (t.status === 'Completed') empMap[name].completed += 1;
      else empMap[name].pending += 1;
      if (t.isOverdue) empMap[name].overdue += 1;
    });

    const projectMap: Record<string, number> = {};
    tasks.forEach((t) => {
      const p = t.relatedProject || 'General / Internal';
      projectMap[p] = (projectMap[p] || 0) + 1;
    });

    return {
      total,
      completed,
      overdue,
      completionRate,
      overdueRate,
      byPriority,
      byStatus,
      workload: Object.values(empMap).sort((a, b) => b.total - a.total),
      byProject: Object.entries(projectMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    };
  }, [tasks]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Total Tracked Tasks</div>
          <div className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">{analytics.total}</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Completion Rate</div>
          <div className="text-2xl font-extrabold text-[var(--color-success)] mt-1">{analytics.completionRate}%</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Overdue Rate</div>
          <div className="text-2xl font-extrabold text-[var(--color-danger)] mt-1">{analytics.overdueRate}%</div>
        </div>
        <div className="crm-card p-4">
          <div className="text-[11px] text-[var(--text-secondary)]">Active Projects</div>
          <div className="text-2xl font-extrabold text-[var(--color-primary)] mt-1">{analytics.byProject.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[var(--color-primary)]" /> Tasks by Priority
          </h4>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.byPriority}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip />
                <Bar dataKey="count" name="Tasks" fill="#269B76" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[var(--color-primary)]" /> Employee Workload Distribution
          </h4>
          {analytics.workload.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-[var(--text-tertiary)]">Assign tasks to view team workload balance.</div>
          ) : (
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1 text-xs">
              {analytics.workload.map((w) => (
                <div key={w.name} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold text-[10px] flex items-center justify-center">
                      {getInitials(w.name)}
                    </span>
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">{w.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {w.pending} pending • {w.completed} done {w.overdue > 0 ? `• ${w.overdue} overdue` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="font-extrabold text-[var(--color-primary)]">{w.total} tasks</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
