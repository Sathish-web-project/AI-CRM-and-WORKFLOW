import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  Bell,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Check,
  X,
  HelpCircle,
  HeartPulse,
} from 'lucide-react';
import type { Page } from '../../App';
import {
  AlertCategory,
  BusinessHealthReport,
  SmartAlertItem,
} from './dashboardAnalytics';

interface BusinessHealthAndAlertsProps {
  health: BusinessHealthReport;
  alerts: SmartAlertItem[];
  readAlertIds: Record<string, boolean>;
  dismissedAlertIds: Record<string, boolean>;
  onMarkAlertRead: (alert: SmartAlertItem) => void;
  onDismissAlert: (alert: SmartAlertItem) => void;
  onMarkAllRead: () => void;
  onNavigate?: (page: Page) => void;
}

const ALERT_CATEGORIES: Array<'All' | AlertCategory> = [
  'All',
  'Financial',
  'Sales',
  'Project',
  'Task',
  'Client',
  'System',
];

const priorityBadgeClass = (priority: SmartAlertItem['priority']) => {
  if (priority === 'Critical') return 'bg-rose-500/15 text-[var(--color-danger)] border-rose-500/30';
  if (priority === 'High') return 'bg-amber-500/15 text-[var(--color-warning)] border-amber-500/30';
  if (priority === 'Medium') return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30';
  return 'bg-[var(--bg-main)] text-[var(--text-secondary)] border-[var(--border-color)]';
};

const formatRelativeTime = (iso: string) => {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toISOString().slice(0, 10);
};

export default function BusinessHealthAndAlerts({
  health,
  alerts,
  readAlertIds,
  dismissedAlertIds,
  onMarkAlertRead,
  onDismissAlert,
  onMarkAllRead,
  onNavigate,
}: BusinessHealthAndAlertsProps) {
  const [alertFilter, setAlertFilter] = useState<'All' | AlertCategory>('All');
  const [showMethodology, setShowMethodology] = useState(false);

  const visibleAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (dismissedAlertIds[a.id]) return false;
      if (alertFilter !== 'All' && a.category !== alertFilter) return false;
      return true;
    });
  }, [alerts, dismissedAlertIds, alertFilter]);

  const unreadCount = useMemo(
    () => alerts.filter((a) => !dismissedAlertIds[a.id] && !readAlertIds[a.id]).length,
    [alerts, dismissedAlertIds, readAlertIds]
  );

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (Math.min(100, Math.max(0, health.overallScore)) / 100) * circumference;
  const scoreStrokeColor =
    health.overallScore >= 80
      ? 'var(--color-success)'
      : health.overallScore >= 60
        ? 'var(--color-primary)'
        : health.overallScore >= 45
          ? 'var(--color-warning)'
          : 'var(--color-danger)';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* 8. Business Health Score */}
      <div className="xl:col-span-6 crm-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Business Health Score</h3>
              <p className="text-[11px] text-[var(--text-secondary)] m-0">{health.summary}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMethodology((p) => !p)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5" /> {showMethodology ? 'Hide Formula' : 'Methodology'}
          </button>
        </div>

        {showMethodology && (
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] text-[var(--text-secondary)] leading-relaxed animate-slide-up">
            <strong className="text-[var(--text-primary)] block mb-0.5">Transparent Scoring Methodology:</strong>
            {health.methodology}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)]">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="var(--border-color)"
                strokeWidth="8"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke={scoreStrokeColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold font-numbers text-[var(--text-primary)]">
                {health.overallScore}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                / 100
              </span>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
            {health.categories.map((cat) => (
              <div
                key={cat.key}
                title={cat.explanation}
                className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {cat.label} ({cat.weight}%)
                  </span>
                  <span className="font-bold text-[var(--color-primary)] shrink-0">{cat.score}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${cat.score}%`,
                      backgroundColor:
                        cat.insufficientData
                          ? 'var(--text-tertiary)'
                          : cat.score >= 70
                            ? 'var(--color-success)'
                            : cat.score >= 50
                              ? 'var(--color-warning)'
                              : 'var(--color-danger)',
                    }}
                  />
                </div>
                <div className="text-[10px] text-[var(--text-secondary)] truncate">{cat.metricValue}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20 space-y-1.5">
            <div className="font-bold text-[var(--color-success)] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Positive Indicators
            </div>
            {health.positives.slice(0, 3).map((p, idx) => (
              <div key={idx} className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                • {p}
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-amber-500/8 border border-amber-500/20 space-y-1.5">
            <div className="font-bold text-[var(--color-warning)] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Areas Requiring Attention
            </div>
            {health.attentionItems.length === 0 ? (
              <div className="text-[11px] text-[var(--text-secondary)]">
                All measured BMS indicators are operating cleanly.
              </div>
            ) : (
              health.attentionItems.slice(0, 3).map((a, idx) => (
                <div key={idx} className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  • {a}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 9. Smart Alerts & Notifications Center */}
      <div className="xl:col-span-6 crm-card p-5 flex flex-col space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-highlight-soft)] text-[var(--color-highlight)] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Smart Alerts &amp; Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-danger)] text-white">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] m-0">
                Real-time operational &amp; financial exceptions prioritized for action
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--color-primary)] cursor-pointer"
            >
              <Check className="w-3 h-3" /> Mark all read
            </button>
          )}
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ALERT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setAlertFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                alertFilter === cat
                  ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-[var(--color-primary)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Alert Feed */}
        <div className="flex-1 space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
          {visibleAlerts.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-[var(--border-color)] text-center space-y-1.5">
              <ShieldAlert className="w-7 h-7 text-[var(--text-tertiary)] mx-auto" />
              <div className="text-xs font-bold text-[var(--text-primary)]">No active alerts in {alertFilter}</div>
              <p className="text-[11px] text-[var(--text-secondary)] m-0">
                Everything is clear or dismissed for this category.
              </p>
            </div>
          ) : (
            visibleAlerts.map((alert) => {
              const isRead = Boolean(readAlertIds[alert.id]);
              return (
                <div
                  key={alert.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 ${
                    isRead
                      ? 'bg-[var(--bg-main)] border-[var(--border-color)] opacity-80'
                      : 'bg-[var(--bg-elevated)] border-[var(--color-primary)]/35'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isRead && <span className="w-2 h-2 rounded-full bg-[var(--color-primary)] shrink-0" />}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${priorityBadgeClass(alert.priority)}`}>
                        {alert.priority}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                        {alert.category}
                      </span>
                      <span className="text-[10px] text-[var(--text-tertiary)]">• {formatRelativeTime(alert.timestamp)}</span>
                    </div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">{alert.title}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{alert.description}</div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onMarkAlertRead(alert);
                        onNavigate?.(alert.targetPage);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--color-primary)] hover:border-[var(--color-primary)] cursor-pointer"
                    >
                      Open <ArrowUpRight className="w-3 h-3" />
                    </button>
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => onMarkAlertRead(alert)}
                        title="Mark as read"
                        className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-success)] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDismissAlert(alert)}
                      title="Dismiss alert"
                      className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-danger)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
