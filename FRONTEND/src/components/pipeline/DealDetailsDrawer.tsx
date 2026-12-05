import React, { useEffect, useState } from 'react';
import {
  X,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  User,
  Building2,
  Phone,
  Mail,
  FileText,
  ListTodo,
  Plus,
  Send,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import api from '../../utils/api';
import { formatINR } from '../../utils/rbac';
import {
  DealRecord,
  getOwnerInitials,
  isDateOverdue,
  priorityBadgeClass,
  STAGES,
  StageName,
  STAGE_META,
} from './pipelineTypes';

type DrawerTab = 'overview' | 'timeline' | 'tasks' | 'notes' | 'files';

export default function DealDetailsDrawer({
  deal,
  onClose,
  onEdit,
  onMoveStage,
  onDelete,
  onUpdated,
}: {
  deal: DealRecord | null;
  onClose: () => void;
  onEdit: (d: DealRecord) => void;
  onMoveStage: (d: DealRecord, stage: StageName) => Promise<void> | void;
  onDelete: (d: DealRecord) => Promise<void> | void;
  onUpdated: () => Promise<void> | void;
}) {
  const [tab, setTab] = useState<DrawerTab>('overview');
  const [tasks, setTasks] = useState<any[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!deal) return;
    setTab('overview');
    setNoteInput('');
    setTaskTitle('');
    api
      .get('/work/tasks')
      .then((res) => {
        const all = res.data?.data || [];
        const needle = `${deal.dealCode} ${deal.title} ${deal.clientName || ''}`.toLowerCase();
        const related = all.filter(
          (t: any) =>
            String(t.dealId || '') === deal.id ||
            needle.includes(String(t.projectName || '').toLowerCase() || '___') ||
            String(t.title || '').toLowerCase().includes(deal.title.toLowerCase())
        );
        setTasks(related);
      })
      .catch(() => setTasks([]));
  }, [deal]);

  if (!deal) return null;

  const meta = STAGE_META[deal.stage] || STAGE_META['New Inquiry'];

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setBusy(true);
    try {
      const nextTimeline = [
        {
          id: `tl-${Date.now()}`,
          action: 'Note Added',
          details: noteInput.trim(),
          timestamp: new Date().toISOString(),
        },
        ...(deal.timeline || []),
      ];
      await api.put(`/modules/deals/${deal.id}`, {
        notes: deal.notes ? `${deal.notes}\n• ${noteInput.trim()}` : noteInput.trim(),
        timeline: nextTimeline,
      });
      setNoteInput('');
      await onUpdated();
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setBusy(true);
    try {
      const res = await api.post('/work/tasks', {
        title: taskTitle.trim(),
        description: `Follow-up task for deal ${deal.dealCode} (${deal.title})`,
        status: 'To Do',
        priority: deal.priority || 'Medium',
        assignee: deal.salesOwner || 'Sathishkumar A',
        dueDate: deal.nextFollowUp || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
        projectName: deal.title,
      });
      if (res.data?.data) setTasks((prev) => [res.data.data, ...prev]);
      setTaskTitle('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9998] flex justify-end bg-black/65 backdrop-blur-xs"
      >
        <div className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col animate-slide-up">
          {/* Drawer Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-start justify-between gap-3 bg-[var(--bg-elevated)]/40">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{deal.dealCode}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badgeClass}`}>
                  {deal.stage}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${priorityBadgeClass(deal.priority)}`}>
                  {deal.priority || 'Medium'} Priority
                </span>
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0 truncate">{deal.title}</h2>
              <div className="text-xs text-[var(--text-secondary)]">
                {deal.clientName || deal.leadName || 'Prospect'} • <strong className="text-[var(--color-primary)]">{formatINR(deal.value)}</strong> ({deal.probability}% probability)
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Tabs */}
          <div className="px-6 pt-3 pb-2 border-b border-[var(--border-color)] flex flex-wrap gap-1.5 text-xs">
            {([
              ['overview', 'Overview'],
              ['timeline', `Timeline (${(deal.timeline || []).length})`],
              ['tasks', `Tasks (${tasks.length})`],
              ['notes', 'Notes'],
              ['files', `Files (${(deal.attachments || []).length})`],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer border ${
                  tab === id
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {tab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Deal Value</div>
                    <div className="text-base font-extrabold text-[var(--color-primary)] mt-0.5">{formatINR(deal.value)}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Expected Close</div>
                    <div className="font-bold text-[var(--text-primary)] mt-1 inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                      {deal.expectedClosingDate || 'Not set'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                    <div className="text-[10px] text-[var(--text-tertiary)] uppercase">Next Follow-up</div>
                    <div className={`font-bold mt-1 inline-flex items-center gap-1 ${isDateOverdue(deal.nextFollowUp) && deal.stage !== 'Won' && deal.stage !== 'Lost' ? 'text-[var(--color-danger)]' : 'text-[var(--text-primary)]'}`}>
                      <Clock className="w-3.5 h-3.5" />
                      {deal.nextFollowUp || 'None'}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2.5">
                  <div className="font-bold text-[var(--text-primary)]">Customer &amp; Ownership</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[var(--text-secondary)]">
                    <div className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Client: <strong className="text-[var(--text-primary)]">{deal.clientName || deal.leadName || '—'}</strong></div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[10px] font-bold flex items-center justify-center">
                        {getOwnerInitials(deal.salesOwner)}
                      </span>
                      Owner: <strong className="text-[var(--text-primary)]">{deal.salesOwner}</strong>
                    </div>
                    {deal.contactPerson && <div className="flex items-center gap-2"><User className="w-3.5 h-3.5" /> {deal.contactPerson}</div>}
                    {deal.email && <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> {deal.email}</div>}
                    {deal.phone && <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {deal.phone}</div>}
                    {deal.serviceName && <div>Service: <strong className="text-[var(--text-primary)]">{deal.serviceName}</strong></div>}
                    <div>Source: <strong className="text-[var(--text-primary)]">{deal.source || 'Direct'}</strong></div>
                    {deal.competitor && <div>Competitor: <strong className="text-[var(--text-primary)]">{deal.competitor}</strong></div>}
                  </div>
                </div>

                {deal.description && (
                  <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                    <div className="font-bold text-[var(--text-primary)]">Scope &amp; Description</div>
                    <p className="m-0 text-[var(--text-secondary)] whitespace-pre-wrap leading-relaxed">{deal.description}</p>
                  </div>
                )}

                {deal.stage === 'Lost' && deal.lostReason && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--color-danger)]">
                    <strong>Lost Reason:</strong> {deal.lostReason}
                  </div>
                )}

                {/* Quick Stage Switch */}
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">Move Pipeline Stage</span>
                  <select
                    value={deal.stage}
                    onChange={(e) => onMoveStage(deal, e.target.value as StageName)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {tab === 'timeline' && (
              <div className="space-y-3">
                {(deal.timeline || []).length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No activity recorded yet. Add a note or update stage to build timeline history.
                  </div>
                ) : (
                  (deal.timeline || []).map((t) => (
                    <div key={t.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">{t.action}</div>
                        <div className="text-[var(--text-secondary)]">{t.details}</div>
                      </div>
                      <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                        {new Date(t.timestamp).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'tasks' && (
              <div className="space-y-3">
                <form onSubmit={handleCreateTask} className="flex gap-2">
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Enter deal follow-up task"
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                  />
                  <button type="submit" disabled={busy} className="crm-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add Task
                  </button>
                </form>
                {tasks.length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No tasks linked to this deal yet.
                  </div>
                ) : (
                  tasks.map((t) => (
                    <div key={t.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ListTodo className="w-4 h-4 text-[var(--color-primary)]" />
                        <div>
                          <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                          <div className="text-[10px] text-[var(--text-secondary)]">Due: {t.dueDate || '-'} • Assignee: {t.assignee || '-'}</div>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                        {t.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'notes' && (
              <div className="space-y-3">
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Enter internal deal note or call summary"
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                  />
                  <button type="submit" disabled={busy} className="crm-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" /> Save Note
                  </button>
                </form>
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] whitespace-pre-wrap text-[var(--text-secondary)] min-h-[120px]">
                  {deal.notes || 'No internal notes recorded yet.'}
                </div>
              </div>
            )}

            {tab === 'files' && (
              <div className="space-y-2">
                {(deal.attachments || []).length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No files or proposals attached to this deal yet.
                  </div>
                ) : (
                  (deal.attachments || []).map((att, idx) => (
                    <a
                      key={att.id || idx}
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center gap-2 text-[var(--text-primary)] no-underline hover:border-[var(--color-primary)]"
                    >
                      <FileText className="w-4 h-4 text-[var(--color-primary)]" /> {att.name}
                    </a>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Drawer Footer Actions */}
          <div className="px-6 py-3.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-elevated)]/40">
            <div className="flex flex-wrap gap-2">
              {deal.stage !== 'Won' && (
                <button
                  type="button"
                  onClick={() => onMoveStage(deal, 'Won')}
                  className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Won
                </button>
              )}
              {deal.stage !== 'Lost' && (
                <button
                  type="button"
                  onClick={() => onMoveStage(deal, 'Lost')}
                  className="crm-btn-danger px-3 py-1.5 text-xs inline-flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" /> Mark Lost
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDelete(deal)}
                className="crm-btn-secondary px-3 py-1.5 text-xs text-[var(--color-danger)] inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(deal);
                }}
                className="crm-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Deal
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
