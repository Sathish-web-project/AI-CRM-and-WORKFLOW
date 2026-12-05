import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  Mail,
  MessageSquare,
  Phone,
  Sparkles,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  LEAD_PRIORITIES,
  LeadPriority,
  LeadRecord,
  PIPELINE_STAGES,
  formatShortDate,
  getInitials,
  priorityBadgeClasses,
  scoreMeta,
  statusBadgeClasses,
} from './leadTypes';

interface LeadProfileDrawerProps {
  lead: LeadRecord | null;
  canEdit: boolean;
  canDelete: boolean;
  isAnalyzing: boolean;
  analysisStep: string;
  analysisError: string | null;
  onClose: () => void;
  onEdit: (lead: LeadRecord) => void;
  onDelete: (lead: LeadRecord) => void;
  onQuickUpdate: (lead: LeadRecord, updates: Record<string, any>, toastMsg?: string) => Promise<void>;
  onUploadDocument: (leadId: string, file: File) => Promise<void>;
  onRunAnalysis: (leadId: string) => Promise<void>;
  onPreviewDocument: (doc: { url: string; name: string }) => void;
  onOpenConvert: (lead: LeadRecord) => void;
}

export const LeadProfileDrawer: React.FC<LeadProfileDrawerProps> = ({
  lead,
  canEdit,
  canDelete,
  isAnalyzing,
  analysisStep,
  analysisError,
  onClose,
  onEdit,
  onDelete,
  onQuickUpdate,
  onUploadDocument,
  onRunAnalysis,
  onPreviewDocument,
  onOpenConvert,
}) => {
  const [tab, setTab] = useState<'overview' | 'documents' | 'followups' | 'timeline'>('overview');
  const [fuDate, setFuDate] = useState('');
  const [fuTime, setFuTime] = useState('11:00');
  const [fuNotes, setFuNotes] = useState('');
  const [noteInput, setNoteInput] = useState('');

  useEffect(() => {
    if (!lead) return;
    setFuDate(lead.followUpDate || new Date().toISOString().slice(0, 10));
    setFuTime(lead.followUpTime || '11:00');
    setFuNotes(lead.followUpNotes || '');
    setNoteInput('');
  }, [lead]);

  if (!lead) return null;

  const sMeta = scoreMeta(lead.score);

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuDate) return;
    const nextEntry = {
      id: `fu-${Date.now()}`,
      date: fuDate,
      time: fuTime,
      notes: fuNotes.trim(),
      status: 'Scheduled' as const,
    };
    await onQuickUpdate(
      lead,
      {
        status: lead.stageKey === 'New' ? 'Follow Up' : undefined,
        followUpDate: fuDate,
        followUpTime: fuTime,
        followUpNotes: fuNotes.trim(),
        followUpStatus: 'Scheduled',
        followUpHistory: [nextEntry, ...(lead.followUpHistory || [])],
        _activityAction: 'Follow-Up Scheduled',
        _activityDetails: `Scheduled for ${formatShortDate(fuDate)} ${fuTime || ''}`.trim(),
      },
      `Follow-up scheduled for ${formatShortDate(fuDate)}`
    );
  };

  const handleCompleteFollowUp = async () => {
    await onQuickUpdate(
      lead,
      {
        followUpStatus: 'Completed',
        _activityAction: 'Follow-Up Completed',
        _activityDetails: `Marked scheduled follow-up (${formatShortDate(lead.followUpDate)}) completed`,
      },
      'Follow-up marked completed'
    );
  };

  const handleAddTimelineNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await onQuickUpdate(
      lead,
      {
        notes: lead.notes ? `${lead.notes}\n${noteInput.trim()}` : noteInput.trim(),
        _activityAction: 'Note Added',
        _activityDetails: noteInput.trim(),
      },
      'Lead note saved'
    );
    setNoteInput('');
  };

  const tabs: Array<{ id: 'overview' | 'documents' | 'followups' | 'timeline'; label: string }> = [
    { id: 'overview', label: 'Overview & Contact' },
    { id: 'documents', label: `Documents & AI (${lead.documentAvailable ? 1 : 0})` },
    { id: 'followups', label: 'Follow-Ups' },
    { id: 'timeline', label: `Activity Timeline (${(lead.history || []).length})` },
  ];

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex justify-end"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Sticky Top Header */}
          <div className="p-5 border-b border-[var(--border-color)] bg-[var(--bg-main)] space-y-4 shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-bold text-base flex items-center justify-center shrink-0">
                  {getInitials(lead.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--color-primary)]">
                      {lead.leadCode}
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {lead.source} • {lead.date}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate mt-0.5">
                    {lead.name}
                  </h2>
                  {lead.company && (
                    <div className="text-xs text-[var(--text-secondary)] flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-[var(--color-secondary)]" />
                      <span>{lead.company}</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close lead profile"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score, Status, Priority & Quick Actions Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  disabled={!canEdit}
                  value={
                    PIPELINE_STAGES.find((s) => s.key === lead.stageKey)?.apiStatus || 'NEW'
                  }
                  onChange={(e) =>
                    onQuickUpdate(
                      lead,
                      {
                        status: e.target.value,
                        _activityAction: 'Status Changed',
                        _activityDetails: `Moved to ${e.target.value}`,
                      },
                      'Lead status updated'
                    )
                  }
                  aria-label="Lead status"
                  className={`px-2.5 py-1 rounded-lg font-semibold border ${statusBadgeClasses(lead.status)}`}
                >
                  {PIPELINE_STAGES.map((st) => (
                    <option key={st.key} value={st.apiStatus}>
                      {st.key}
                    </option>
                  ))}
                  <option value="Follow Up">Follow Up</option>
                </select>

                <select
                  disabled={!canEdit}
                  value={lead.priority}
                  onChange={(e) =>
                    onQuickUpdate(
                      lead,
                      {
                        priority: e.target.value as LeadPriority,
                        _activityAction: 'Priority Changed',
                        _activityDetails: `Priority changed from ${lead.priority} to ${e.target.value}`,
                      },
                      `Priority set to ${e.target.value}`
                    )
                  }
                  aria-label="Lead priority"
                  className={`px-2.5 py-1 rounded-lg font-semibold border ${priorityBadgeClasses(lead.priority)}`}
                >
                  {LEAD_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p} Priority
                    </option>
                  ))}
                </select>

                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]">
                  <span className={`font-bold ${sMeta.textClass}`}>Score: {lead.score}/100</span>
                  <span className="text-[10px] text-[var(--text-secondary)]">({sMeta.label})</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onOpenConvert(lead)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {lead.stageKey === 'Converted' ? 'Converted Client' : 'Convert to Client'}
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(lead)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                )}
              </div>
            </div>

            {/* Drawer Navigation Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/40'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
            {tab === 'overview' && (
              <div className="space-y-4">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)]">
                    <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">Lead Value</div>
                    <div className="text-sm font-bold text-[var(--text-primary)] mt-1 truncate">{lead.value}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)]">
                    <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">Project Type</div>
                    <div className="text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                      {lead.projectType || 'General'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)]">
                    <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">Assigned Owner</div>
                    <div className="text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                      {lead.assigned || 'Unassigned'}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)]">
                    <div className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">Next Follow-Up</div>
                    <div className="text-sm font-bold text-[var(--color-primary)] mt-1 truncate">
                      {lead.followUpDate ? formatShortDate(lead.followUpDate) : 'Not scheduled'}
                    </div>
                  </div>
                </div>

                {/* Contact & Project Requirement Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-2.5">
                    <div className="font-bold text-sm text-[var(--text-primary)]">Contact Details</div>
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Mail className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                      <span className="text-[var(--text-primary)] truncate">{lead.email || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Phone className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                      <span className="text-[var(--text-primary)]">{lead.phone || '—'}</span>
                    </div>
                    {lead.alternatePhone && (
                      <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                        <User className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                        <span className="text-[var(--text-primary)]">Alt: {lead.alternatePhone}</span>
                      </div>
                    )}
                    {lead.industry && (
                      <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                        <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                        <span className="text-[var(--text-primary)]">{lead.industry}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-2.5">
                    <div className="font-bold text-sm text-[var(--text-primary)]">Lead Score Breakdown</div>
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)]">Current Lead Score</span>
                      <span className={`font-bold text-base ${sMeta.textClass}`}>{lead.score} / 100</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-card)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${lead.score}%`, backgroundColor: sMeta.barColor }}
                      />
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Classification: <strong className="text-[var(--text-primary)]">{sMeta.label}</strong> • Priority:{' '}
                      <strong className="text-[var(--text-primary)]">{lead.priority}</strong>
                    </div>
                  </div>
                </div>

                {/* Project Requirements */}
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-3">
                  <div className="font-bold text-sm text-[var(--text-primary)]">Project Scope &amp; Message</div>
                  <p className="text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                    {lead.message || 'No project message provided.'}
                  </p>
                  {lead.requirements && (
                    <div className="pt-2 border-t border-[var(--border-color)]">
                      <div className="font-semibold text-[var(--text-secondary)] mb-1">Additional Requirements</div>
                      <p className="text-[var(--text-primary)] whitespace-pre-wrap">{lead.requirements}</p>
                    </div>
                  )}
                  {lead.notes && (
                    <div className="pt-2 border-t border-[var(--border-color)]">
                      <div className="font-semibold text-[var(--text-secondary)] mb-1">Internal Notes</div>
                      <p className="text-[var(--text-secondary)] whitespace-pre-wrap">{lead.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'documents' && (
              <div className="space-y-4">
                {/* Requirement Document Card */}
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">Requirement Document</span>
                    {canEdit && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {lead.documentUrl ? 'Replace Document' : 'Upload Document'}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) onUploadDocument(lead.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {lead.documentUrl ? (
                    <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--text-primary)] truncate">
                            {lead.documentName || 'Requirement Document'}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            Uploaded {formatShortDate(lead.documentUploadedAt)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onPreviewDocument({ url: lead.documentUrl, name: lead.documentName })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview
                        </button>
                        <a
                          href={lead.documentUrl}
                          download={lead.documentName || 'Requirement Document'}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl border border-dashed border-[var(--border-color)] text-center text-[var(--text-secondary)]">
                      Upload supporting documents for this lead (PDF, DOC, DOCX).
                    </div>
                  )}
                </div>

                {/* AI Document Analysis */}
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--color-highlight)]" />
                      <span className="text-sm font-bold text-[var(--text-primary)]">AI Document Analysis</span>
                    </div>
                    <button
                      type="button"
                      disabled={isAnalyzing || !lead.documentUrl}
                      onClick={() => onRunAnalysis(lead.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isAnalyzing ? 'Analyzing...' : 'Run AI Analysis'}
                    </button>
                  </div>

                  {analysisError && (
                    <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[var(--color-danger)] flex items-center justify-between gap-2">
                      <span>{analysisError}</span>
                      <button
                        type="button"
                        onClick={() => onRunAnalysis(lead.id)}
                        className="px-2.5 py-1 rounded-lg border border-rose-500/40 font-semibold cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {isAnalyzing ? (
                    <div className="p-6 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-center space-y-2">
                      <div className="w-7 h-7 border-2 border-[var(--border-color)] border-t-[var(--color-primary)] rounded-full animate-spin mx-auto" />
                      <div className="font-semibold text-[var(--text-primary)]">{analysisStep || 'Analyzing document...'}</div>
                    </div>
                  ) : lead.aiAnalysis ? (
                    <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <div className="text-[var(--text-secondary)]">Project Type</div>
                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                          {lead.aiAnalysis?.projectType?.value || lead.aiAnalysis?.projectType || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[var(--text-secondary)]">Estimated Budget</div>
                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                          {lead.aiAnalysis?.estimatedBudget?.value || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[var(--text-secondary)]">Technologies</div>
                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                          {(lead.aiAnalysis?.technologies?.value || lead.aiAnalysis?.technologies || []).join(', ') || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[var(--text-secondary)]">Estimated Duration</div>
                        <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                          {lead.aiAnalysis?.estimatedDuration?.value || '—'}
                        </div>
                      </div>
                      {(lead.aiAnalysis?.keyFeatures || lead.aiAnalysis?.features || []).length > 0 && (
                        <div className="sm:col-span-2">
                          <div className="text-[var(--text-secondary)] mb-1">Key Features</div>
                          <ul className="list-disc pl-4 space-y-0.5 text-[var(--text-primary)]">
                            {(lead.aiAnalysis?.keyFeatures || lead.aiAnalysis?.features || []).map(
                              (f: string, idx: number) => (
                                <li key={idx}>{f}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[var(--text-secondary)]">
                      Run AI Analysis to extract project scope, tech stack, and readiness score from the uploaded document.
                    </p>
                  )}
                </div>
              </div>
            )}

            {tab === 'followups' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleScheduleFollowUp}
                  className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--text-primary)]">Schedule / Reschedule Follow-Up</span>
                    {lead.followUpDate && lead.followUpStatus !== 'Completed' && (
                      <button
                        type="button"
                        onClick={handleCompleteFollowUp}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-[var(--color-success)] font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Mark Completed
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Date</label>
                      <DatePickerField
                        value={fuDate}
                        onChange={setFuDate}
                        placeholder="Enter follow-up date"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Time</label>
                      <input
                        type="time"
                        value={fuTime}
                        onChange={(e) => setFuTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Notes</label>
                    <input
                      value={fuNotes}
                      onChange={(e) => setFuNotes(e.target.value)}
                      placeholder="Enter follow-up agenda or notes"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
                    >
                      Save Follow-Up
                    </button>
                  </div>
                </form>

                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] space-y-2.5">
                  <div className="font-bold text-sm text-[var(--text-primary)]">Follow-Up History</div>
                  {(lead.followUpHistory || []).length === 0 ? (
                    <p className="text-[var(--text-secondary)]">No prior follow-up logs recorded yet.</p>
                  ) : (
                    (lead.followUpHistory || []).map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            {formatShortDate(item.date)} {item.time ? `• ${item.time}` : ''}
                          </div>
                          {item.notes && <div className="text-[var(--text-secondary)] mt-0.5">{item.notes}</div>}
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                          {item.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'timeline' && (
              <div className="space-y-4">
                {canEdit && (
                  <form onSubmit={handleAddTimelineNote} className="flex gap-2">
                    <input
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Enter note or call update"
                      className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={!noteInput.trim()}
                      className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      Add Note
                    </button>
                  </form>
                )}

                <div className="space-y-2">
                  {(lead.history || []).map((ev, idx) => (
                    <div
                      key={ev.id || idx}
                      className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                    >
                      <div>
                        <strong className="text-[var(--color-primary)]">{ev.action}:</strong>{' '}
                        <span className="text-[var(--text-primary)]">{ev.details}</span>
                      </div>
                      <span className="text-[11px] text-[var(--text-tertiary)] shrink-0">
                        {formatShortDate(ev.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="px-5 py-3.5 border-t border-[var(--border-color)] bg-[var(--bg-main)] flex items-center justify-between gap-2 shrink-0">
            {canDelete ? (
              <button
                type="button"
                onClick={() => onDelete(lead)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[var(--color-danger)] text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Lead
              </button>
            ) : (
              <div />
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

interface LeadConversionModalProps {
  lead: LeadRecord | null;
  converting: boolean;
  onClose: () => void;
  onConfirm: (
    lead: LeadRecord,
    clientDraft: {
      clientType: 'Company' | 'Individual';
      name: string;
      companyName: string;
      contactPerson: string;
      email: string;
      phone: string;
      notes: string;
    }
  ) => Promise<void>;
}

export const LeadConversionModal: React.FC<LeadConversionModalProps> = ({
  lead,
  converting,
  onClose,
  onConfirm,
}) => {
  const [clientType, setClientType] = useState<'Company' | 'Individual'>('Company');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!lead) return;
    setClientType(lead.company ? 'Company' : 'Individual');
    setName(lead.company || lead.name);
    setCompanyName(lead.company || '');
    setContactPerson(lead.name);
    setEmail(lead.email || '');
    setPhone(lead.phone || '');
    setNotes(`Converted from Lead ${lead.leadCode}: ${lead.projectType || 'Project Inquiry'}`);
  }, [lead]);

  if (!lead) return null;

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">Convert Lead to Client</h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  Review transferred details. Duplicate prevention checks email and client name automatically.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Type</label>
              <select
                value={clientType}
                onChange={(e) => setClientType(e.target.value as 'Company' | 'Individual')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="Company">Business / Corporate</option>
                <option value="Individual">Individual Client</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Account Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter client account name"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Company Name</label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Enter company name"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Primary Contact</label>
              <input
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Enter contact person name"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[var(--border-color)] font-semibold text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={converting || !name.trim()}
              onClick={() =>
                onConfirm(lead, {
                  clientType,
                  name: name.trim(),
                  companyName: companyName.trim(),
                  contactPerson: contactPerson.trim(),
                  email: email.trim(),
                  phone: phone.trim(),
                  notes: notes.trim(),
                })
              }
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-bold disabled:opacity-50 cursor-pointer"
            >
              {converting ? 'Converting...' : 'Confirm & Convert to Client'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
