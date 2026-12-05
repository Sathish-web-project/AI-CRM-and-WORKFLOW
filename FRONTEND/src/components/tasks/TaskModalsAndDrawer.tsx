import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Plus,
  Check,
  Trash2,
  Edit3,
  Paperclip,
  Upload,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  Send,
  Briefcase,
  Building2,
  User,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  formatDateShort,
  getInitials,
  PRIORITY_OPTIONS,
  priorityBadgeStyle,
  REMINDER_OPTIONS,
  resolveFileUrl,
  SelectOption,
  STATUS_OPTIONS,
  statusBadgeStyle,
  TaskAttachment,
  TaskChecklistItem,
  TaskItem,
  TaskPriority,
  TaskStatus,
  toDateInput,
} from './taskTypes';

// 1. 5-SECTION ADD / EDIT TASK FORM MODAL
export function TaskFormModal({
  open,
  editingTask,
  presetStatus,
  presetDueDate,
  currentUserName,
  employeeOptions,
  clients,
  leads,
  projects,
  saving,
  onClose,
  onSave,
}: {
  open: boolean;
  editingTask: TaskItem | null;
  presetStatus: TaskStatus;
  presetDueDate?: string;
  currentUserName: string;
  employeeOptions: string[];
  clients: SelectOption[];
  leads: SelectOption[];
  projects: SelectOption[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, any>, pendingFiles: File[], editingId?: string | number) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [status, setStatus] = useState<TaskStatus | ''>('');

  const [assignedTo, setAssignedTo] = useState('');
  const [createdBy, setCreatedBy] = useState<'Admin' | 'Employee' | ''>('');
  const [relatedClient, setRelatedClient] = useState('');
  const [relatedLead, setRelatedLead] = useState('');
  const [relatedProject, setRelatedProject] = useState('');

  const [startDate, setStartDate] = useState(toDateInput(new Date()));
  const [dueDate, setDueDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 3)));
  const [estimatedHours, setEstimatedHours] = useState('4');
  const [reminder, setReminder] = useState('');

  const [checklist, setChecklist] = useState<TaskChecklistItem[]>([]);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPendingFiles([]);
    setSubtaskInput('');
    if (editingTask) {
      setTitle(editingTask.title || '');
      setDescription(editingTask.description || '');
      setPriority(editingTask.priority || 'Medium');
      setStatus(editingTask.status || 'To Do');
      setAssignedTo(editingTask.assignedTo || currentUserName);
      setCreatedBy(editingTask.createdBy === 'Employee' ? 'Employee' : 'Admin');
      setRelatedClient(editingTask.relatedClient || '');
      setRelatedLead(editingTask.relatedLead || '');
      setRelatedProject(editingTask.relatedProject || '');
      setStartDate(editingTask.startDate ? String(editingTask.startDate).slice(0, 10) : toDateInput(new Date()));
      setDueDate(editingTask.dueDate ? String(editingTask.dueDate).slice(0, 10) : toDateInput(new Date()));
      setEstimatedHours(String(editingTask.estimatedHours ?? '4'));
      setReminder(editingTask.reminder || 'None');
      setChecklist([...(editingTask.checklist || [])]);
      setAttachments([...(editingTask.attachments || [])]);
    } else {
      setTitle('');
      setDescription('');
      setPriority('');
      setStatus(presetStatus || '');
      setAssignedTo('');
      setCreatedBy('');
      setRelatedClient('');
      setRelatedLead('');
      setRelatedProject('');
      setStartDate(toDateInput(new Date()));
      setDueDate(presetDueDate || toDateInput(new Date(Date.now() + 86400000 * 3)));
      setEstimatedHours('4');
      setReminder('');
      setChecklist([]);
      setAttachments([]);
    }
  }, [open, editingTask, presetStatus, presetDueDate, currentUserName]);

  if (!open) return null;

  const addChecklistItem = () => {
    const t = subtaskInput.trim();
    if (!t) return;
    setChecklist((prev) => [...prev, { id: `sub-${Date.now()}-${prev.length}`, title: t, done: false }]);
    setSubtaskInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Task Title is required.');
      return;
    }
    if (startDate && dueDate && dueDate < startDate) {
      setError('Due Date cannot be earlier than Start Date.');
      return;
    }
    await onSave(
      {
        title: title.trim(),
        description: description.trim(),
        company: relatedClient || relatedProject || 'Internal',
        relatedClient,
        relatedLead,
        relatedProject,
        assignedTo: assignedTo || currentUserName,
        createdBy: createdBy || 'Admin',
        startDate,
        dueDate,
        priority: (priority || 'Medium') as TaskPriority,
        status: (status || 'To Do') as TaskStatus,
        estimatedHours: estimatedHours ? Number(estimatedHours) : 0,
        reminder: reminder || 'None',
        checklist,
        attachments,
        actor: currentUserName,
      },
      pendingFiles,
      editingTask?.id
    );
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
      >
        <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                {editingTask ? `Edit Task • ${editingTask.title}` : 'Create New Task'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] m-0">Organize deliverables, assignees, checklist subtasks &amp; deadlines</p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--color-danger)]">
                {error}
              </div>
            )}

            {/* SECTION A: TASK INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section A • Task Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Task Title *</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter task title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select priority</option>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status Column</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select status</option>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Task Description</label>
                  <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter task description" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
              </div>
            </div>

            {/* SECTION B: ASSIGNMENT */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section B • Assignment &amp; Associations
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Employee</label>
                  <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select assigned employee</option>
                    {employeeOptions.map((emp) => <option key={emp} value={emp}>{emp}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Created By Role</label>
                  <select value={createdBy} onChange={(e) => setCreatedBy(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select role</option>
                    <option value="Admin">Admin</option>
                    <option value="Employee">Employee</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Related Project</label>
                  <select value={relatedProject} onChange={(e) => setRelatedProject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select related project</option>
                    {projects.map((p) => <option key={p.id} value={p.label}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Related Client</label>
                  <select value={relatedClient} onChange={(e) => setRelatedClient(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select related client</option>
                    {clients.map((c) => <option key={c.id} value={c.label}>{c.label}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Related Lead (optional)</label>
                  <select value={relatedLead} onChange={(e) => setRelatedLead(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select related lead</option>
                    {leads.map((l) => <option key={l.id} value={l.label}>{l.label}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION C: SCHEDULING */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section C • Scheduling &amp; Reminders
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Start Date</label>
                  <DatePickerField placeholder="Enter start date" value={startDate} onChange={setStartDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Due Date *</label>
                  <DatePickerField placeholder="Enter due date" value={dueDate} onChange={setDueDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Est. Hours</label>
                  <input placeholder="Enter est. hours" type="number" min="0" value={estimatedHours} onChange={(e) => setEstimatedHours(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reminder</label>
                  <select value={reminder} onChange={(e) => setReminder(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select reminder</option>
                    {REMINDER_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION D: CHECKLIST SUBTASKS */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  Section D • Checklist Subtasks ({checklist.filter((c) => c.done).length}/{checklist.length})
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  value={subtaskInput}
                  onChange={(e) => setSubtaskInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addChecklistItem();
                    }
                  }}
                  placeholder="Enter a subtask step and press enter"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]"
                />
                <button type="button" onClick={addChecklistItem} className="crm-btn-secondary px-3 py-2 inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              {checklist.length > 0 && (
                <div className="space-y-1.5">
                  {checklist.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() =>
                          setChecklist((prev) => prev.map((c) => (c.id === item.id ? { ...c, done: !c.done } : c)))
                        }
                      />
                      <input placeholder="Enter subtask title"
                        value={item.title}
                        onChange={(e) =>
                          setChecklist((prev) => prev.map((c) => (c.id === item.id ? { ...c, title: e.target.value } : c)))
                        }
                        className={`flex-1 bg-transparent border-none text-xs ${item.done ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'}`}
                      />
                      <button
                        type="button"
                        onClick={() => setChecklist((prev) => prev.filter((c) => c.id !== item.id))}
                        className="text-[var(--color-danger)] bg-transparent border-none cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION E: ATTACHMENTS */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section E • Attachments &amp; Files
              </div>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => fileRef.current?.click()} className="crm-btn-secondary px-3 py-1.5 inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Attach Files ({pendingFiles.length} queued)
                </button>
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && setPendingFiles((p) => [...p, ...Array.from(e.target.files!)])} />
              </div>
              {pendingFiles.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {pendingFiles.map((f, i) => (
                    <span key={i} className="px-2 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[11px]">
                      {f.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button type="submit" disabled={saving} className="crm-btn-primary px-5 py-2 text-xs">
                {saving ? 'Saving Task...' : editingTask ? 'Save Changes' : 'Save Task'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

// 2. TASK DETAILS SLIDE-OVER DRAWER
export function TaskDetailsDrawer({
  task,
  employeeOptions,
  uploadingFiles,
  onClose,
  onEdit,
  onQuickUpdate,
  onToggleChecklist,
  onAddChecklist,
  onDeleteChecklist,
  onAddComment,
  onUploadFiles,
  onDeleteTask,
}: {
  task: TaskItem | null;
  employeeOptions: string[];
  uploadingFiles: boolean;
  onClose: () => void;
  onEdit: (t: TaskItem) => void;
  onQuickUpdate: (t: TaskItem, updates: Partial<TaskItem>, toastTitle?: string) => Promise<void>;
  onToggleChecklist: (t: TaskItem, itemId: string) => Promise<void>;
  onAddChecklist: (t: TaskItem, text: string) => Promise<void>;
  onDeleteChecklist: (t: TaskItem, itemId: string) => Promise<void>;
  onAddComment: (t: TaskItem, text: string) => Promise<void>;
  onUploadFiles: (t: TaskItem, files: FileList | null) => Promise<void>;
  onDeleteTask: (t: TaskItem) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'checklist' | 'comments' | 'files' | 'activity'>('overview');
  const [subInput, setSubInput] = useState('');
  const [commentInput, setCommentInput] = useState('');
  const detailFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (task) {
      setTab('overview');
      setSubInput('');
      setCommentInput('');
    }
  }, [task?.id]);

  if (!task) return null;

  const doneCount = (task.checklist || []).filter((c) => c.done).length;
  const totalCount = (task.checklist || []).length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : task.status === 'Completed' ? 100 : 0;

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9998] flex justify-end bg-black/65 backdrop-blur-xs"
      >
        <div className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-start justify-between gap-3 bg-[var(--bg-elevated)]/40">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeStyle(task.status)}`}>{task.status}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${priorityBadgeStyle(task.priority)}`}>{task.priority}</span>
                {task.isOverdue && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-[var(--color-danger)] inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Overdue
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">{task.title}</h2>
              <div className="text-xs text-[var(--text-secondary)]">
                Due: {formatDateShort(task.dueDate)} • Assigned to: <strong className="text-[var(--text-primary)]">{task.assignedTo}</strong>
              </div>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Tabs */}
          <div className="px-6 pt-3 pb-2 border-b border-[var(--border-color)] flex flex-wrap gap-1.5 text-xs">
            {([
              ['overview', 'Overview'],
              ['checklist', `Checklist (${doneCount}/${totalCount})`],
              ['comments', `Comments (${(task.comments || []).length})`],
              ['files', `Attachments (${(task.attachments || []).length})`],
              ['activity', `Timeline (${(task.history || []).length})`],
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

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {tab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[var(--text-tertiary)] mb-1">Status</label>
                    <select
                      value={task.status}
                      onChange={(e) => onQuickUpdate(task, { status: e.target.value as TaskStatus }, 'Status Updated')}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[var(--text-tertiary)] mb-1">Priority</label>
                    <select
                      value={task.priority}
                      onChange={(e) => onQuickUpdate(task, { priority: e.target.value as TaskPriority }, 'Priority Updated')}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                    >
                      {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[var(--text-tertiary)] mb-1">Assignee</label>
                    <select
                      value={task.assignedTo || ''}
                      onChange={(e) => onQuickUpdate(task, { assignedTo: e.target.value }, 'Employee Reassigned')}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                    >
                      {employeeOptions.map((e) => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-2">
                  <div className="font-bold text-[var(--text-primary)]">Description</div>
                  <p className="m-0 whitespace-pre-wrap text-[var(--text-secondary)] leading-relaxed">
                    {task.description || 'No description provided.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <Building2 className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Client: <strong className="text-[var(--text-primary)]">{task.relatedClient || task.company || 'Internal'}</strong>
                  </div>
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Project: <strong className="text-[var(--text-primary)]">{task.relatedProject || '—'}</strong>
                  </div>
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <User className="w-3.5 h-3.5" /> Creator: <strong className="text-[var(--text-primary)]">{task.createdBy || 'Admin'}</strong>
                  </div>
                  <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <Clock className="w-3.5 h-3.5" /> Start: <strong className="text-[var(--text-primary)]">{formatDateShort(task.startDate)}</strong> • Est: {task.estimatedHours || 0}h
                  </div>
                </div>
              </div>
            )}

            {tab === 'checklist' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5">
                  <div className="flex justify-between font-semibold">
                    <span>Subtask Progress</span>
                    <span className="text-[var(--color-primary)]">{doneCount}/{totalCount} completed ({progressPct}%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--bg-card)] overflow-hidden">
                    <div className="h-full bg-[var(--color-primary)] transition-all" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!subInput.trim()) return;
                    const txt = subInput.trim();
                    setSubInput('');
                    await onAddChecklist(task, txt);
                  }}
                  className="flex gap-2"
                >
                  <input value={subInput} onChange={(e) => setSubInput(e.target.value)} placeholder="Enter new subtask" className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  <button type="submit" className="crm-btn-primary px-3.5 py-2 inline-flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>

                {(task.checklist || []).length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No checklist items yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(task.checklist || []).map((c) => (
                      <div key={c.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                          <input type="checkbox" checked={c.done} onChange={() => onToggleChecklist(task, c.id)} />
                          <span className={c.done ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)] font-medium'}>
                            {c.title}
                          </span>
                        </label>
                        <button type="button" onClick={() => onDeleteChecklist(task, c.id)} className="text-[var(--color-danger)] bg-transparent border-none cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'comments' && (
              <div className="space-y-3">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!commentInput.trim()) return;
                    const txt = commentInput.trim();
                    setCommentInput('');
                    await onAddComment(task, txt);
                  }}
                  className="flex gap-2"
                >
                  <input value={commentInput} onChange={(e) => setCommentInput(e.target.value)} placeholder="Enter an update or internal comment" className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  <button type="submit" className="crm-btn-primary px-3.5 py-2 inline-flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" /> Post
                  </button>
                </form>

                {(task.comments || []).length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No comments yet.
                  </div>
                ) : (
                  (task.comments || []).map((c) => (
                    <div key={c.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[9px] flex items-center justify-center">
                            {getInitials(c.author)}
                          </span>
                          {c.author}
                        </span>
                        <span className="text-[10px] text-[var(--text-tertiary)]">{new Date(c.createdAt).toLocaleString('en-IN')}</span>
                      </div>
                      <p className="m-0 text-[var(--text-secondary)]">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'files' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[var(--text-primary)]">Uploaded Attachments</span>
                  <button type="button" disabled={uploadingFiles} onClick={() => detailFileRef.current?.click()} className="crm-btn-primary px-3 py-1.5 inline-flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" /> {uploadingFiles ? 'Uploading...' : 'Upload Files'}
                  </button>
                  <input ref={detailFileRef} type="file" multiple className="hidden" onChange={(e) => onUploadFiles(task, e.target.files)} />
                </div>
                {(task.attachments || []).length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No attachments uploaded yet.
                  </div>
                ) : (
                  (task.attachments || []).map((a, idx) => (
                    <a key={a.id || idx} href={resolveFileUrl(a.url)} target="_blank" rel="noreferrer" className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center gap-2 no-underline text-[var(--text-primary)] hover:border-[var(--color-primary)]">
                      <Paperclip className="w-3.5 h-3.5 text-[var(--color-primary)]" /> {a.name}
                    </a>
                  ))
                )}
              </div>
            )}

            {tab === 'activity' && (
              <div className="space-y-2.5">
                {(task.history || []).length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)]">No timeline entries yet.</div>
                ) : (
                  [...(task.history || [])].reverse().map((h) => (
                    <div key={h.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">{h.action}</div>
                        <div className="text-[var(--text-secondary)]">{h.details}</div>
                      </div>
                      <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">{new Date(h.timestamp).toLocaleString('en-IN')}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-3.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-elevated)]/40">
            <div>
              {task.status !== 'Completed' && (
                <button type="button" onClick={() => onQuickUpdate(task, { status: 'Completed' }, 'Task Completed')} className="crm-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Complete
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => onDeleteTask(task)} className="crm-btn-danger px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
              <button type="button" onClick={() => { onClose(); onEdit(task); }} className="crm-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1">
                <Edit3 className="w-3.5 h-3.5" /> Edit Task
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
