import React, { useState } from 'react';
import { Bell, Play, History, CheckCircle2 } from 'lucide-react';
import api from '../../../utils/api';

interface BillingRemindersAuditViewProps {
  reminderConfig: any;
  auditLogs: any[];
  onDataUpdated: (nextData: any, banner?: { type: 'success' | 'error'; text: string }) => void;
}

const EVENT_LABELS: Array<{ key: string; label: string }> = [
  { key: 'invoiceCreated', label: 'Invoice Created' },
  { key: 'invoiceSent', label: 'Invoice Sent to Client' },
  { key: 'invoiceDueSoon', label: 'Invoice Due Soon Alert' },
  { key: 'invoiceOverdue', label: 'Invoice Overdue Reminder' },
  { key: 'paymentReceived', label: 'Payment Received Confirmation' },
  { key: 'paymentFailed', label: 'Payment Failed Alert' },
  { key: 'paymentRefunded', label: 'Payment Refunded Notification' },
  { key: 'subscriptionRenewed', label: 'Subscription Renewed / Upgraded' },
  { key: 'subscriptionCancelled', label: 'Subscription Cancelled Alert' },
];

export default function BillingRemindersAuditView({
  reminderConfig,
  auditLogs,
  onDataUpdated,
}: BillingRemindersAuditViewProps) {
  const [dueSoonDays, setDueSoonDays] = useState(String(reminderConfig?.dueSoonDays ?? 3));
  const [overdueIntervalDays, setOverdueIntervalDays] = useState(String(reminderConfig?.overdueIntervalDays ?? 3));
  const [events, setEvents] = useState<Record<string, boolean>>(reminderConfig?.events || {});
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);

  const dispatchLog = reminderConfig?.dispatchLog || [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/settings/billing/reminders', {
        dueSoonDays: Number(dueSoonDays || 3),
        overdueIntervalDays: Number(overdueIntervalDays || 3),
        events,
      });
      onDataUpdated(res.data?.data, { type: 'success', text: 'Automated payment reminder schedules updated.' });
    } catch (err: any) {
      onDataUpdated(null, { type: 'error', text: err?.response?.data?.message || 'Failed to save reminder preferences.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRunNow = async () => {
    setRunning(true);
    try {
      const res = await api.post('/settings/billing/reminders/run');
      onDataUpdated(res.data?.data, {
        type: 'success',
        text: res.data?.message || 'Reminder scan completed.',
      });
    } catch (err: any) {
      onDataUpdated(null, { type: 'error', text: err?.response?.data?.message || 'Unable to execute reminder scan.' });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <form onSubmit={handleSave} className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--color-primary)]" /> Payment Reminders &amp; Automated Notifications
            </h3>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
              Deduplicated dispatch engine respects client notification preferences and logs every alert.
            </p>
          </div>
          <button
            type="button"
            disabled={running}
            onClick={handleRunNow}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" /> {running ? 'Scanning Invoices...' : 'Run Due & Overdue Check Now'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Notify Days Before Due Date</label>
            <input type="number" min="1" max="30" value={dueSoonDays} onChange={(e) => setDueSoonDays(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>
          <div>
            <label className="block font-semibold text-[var(--text-secondary)] mb-1">Overdue Reminder Repeat Interval (Days)</label>
            <input type="number" min="1" max="30" value={overdueIntervalDays} onChange={(e) => setOverdueIntervalDays(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {EVENT_LABELS.map((ev) => (
            <label key={ev.key} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-[var(--text-primary)] font-semibold">{ev.label}</span>
              <input
                type="checkbox"
                checked={events[ev.key] !== false}
                onChange={(e) => setEvents((p) => ({ ...p, [ev.key]: e.target.checked }))}
                className="accent-[var(--color-primary)] w-4 h-4"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
            <CheckCircle2 className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Reminder Rules'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="font-bold text-sm text-[var(--text-primary)]">Notification Dispatch History (Deduplicated)</div>
          {dispatchLog.length === 0 ? (
            <p className="text-[var(--text-tertiary)] py-4">No reminder notifications dispatched yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {dispatchLog.slice(0, 20).map((d: any, i: number) => (
                <div key={d.key + i} className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3 py-2">
                  <div className="font-semibold text-[var(--text-primary)]">{d.title}</div>
                  <div className="text-[10px] text-[var(--text-tertiary)]">{d.eventKey} • {String(d.sentAt || '').slice(0, 16).replace('T', ' ')}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          <div className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
            <History className="w-4 h-4 text-[var(--color-primary)]" /> Financial &amp; Gateway Audit Log
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-[var(--text-tertiary)] py-4">No financial audit entries recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {auditLogs.slice(0, 20).map((l: any, idx: number) => (
                <div key={l.id || idx} className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] px-3 py-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">{l.actionType || l.target || l.module}</span>
                    <span className="text-[10px] text-[var(--text-tertiary)]">{String(l.timestamp || l.createdAt || '').slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <div className="text-[10px] text-[var(--text-secondary)]">{l.details}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
