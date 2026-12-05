import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  History,
  Mail,
  MessageSquare,
  Phone,
  Target,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  CONTACT_STATUS_OPTIONS,
  ContactRecord,
  ContactStatus,
  contactStatusBadgeClasses,
  formatDisplayDate,
  getContactScheduleBucket,
  getInitials,
} from './contactTypes';

interface ContactProfileDrawerProps {
  contact: ContactRecord | null;
  canEdit: boolean;
  canDelete: boolean;
  canConvertLead: boolean;
  canConvertClient: boolean;
  onClose: () => void;
  onEdit: (contact: ContactRecord) => void;
  onDelete: (contact: ContactRecord) => void;
  onCopy: (text: string, label: string) => void;
  onQuickUpdate: (
    contact: ContactRecord,
    updates: Record<string, any>,
    toastMsg?: string
  ) => Promise<void>;
  onOpenConvert: (contact: ContactRecord, target: 'lead' | 'client') => void;
}

export const ContactProfileDrawer: React.FC<ContactProfileDrawerProps> = ({
  contact,
  canEdit,
  canDelete,
  canConvertLead,
  canConvertClient,
  onClose,
  onEdit,
  onDelete,
  onCopy,
  onQuickUpdate,
  onOpenConvert,
}) => {
  const [tab, setTab] = useState<'overview' | 'scheduling' | 'activity'>('overview');
  const [schedDate, setSchedDate] = useState('');
  const [schedNotes, setSchedNotes] = useState('');
  const [savingSched, setSavingSched] = useState(false);

  useEffect(() => {
    if (!contact) return;
    setTab('overview');
    setSchedDate(contact.followUpDate || contact.scheduledDateIso || '');
    setSchedNotes(contact.followUpNotes || '');
  }, [contact?.id]);

  if (!contact) return null;

  const scheduleBucket = getContactScheduleBucket(contact);

  const handleSaveSchedule = async () => {
    if (!schedDate) return;
    setSavingSched(true);
    try {
      const nextHistory = [
        {
          id: `fu-${Date.now()}`,
          date: schedDate,
          notes: schedNotes.trim() || 'Follow-up scheduled',
          status: 'Scheduled' as const,
        },
        ...(contact.followUpHistory || []),
      ];
      await onQuickUpdate(
        contact,
        {
          scheduledDate: schedDate,
          followUpDate: schedDate,
          followUpNotes: schedNotes.trim(),
          followUpStatus: 'Scheduled',
          followUpHistory: nextHistory,
          _activityAction: 'Schedule Updated',
          _activityDetails: `Follow-up scheduled for ${formatDisplayDate(schedDate)}`,
        },
        `Schedule saved for ${formatDisplayDate(schedDate)}`
      );
    } finally {
      setSavingSched(false);
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[95] bg-black/55 backdrop-blur-[2px] flex justify-end"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl h-full bg-[var(--bg-card)] border-l border-[var(--border-color)] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Sticky Header (Section A) */}
          <div className="px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-start justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center text-base font-bold text-[var(--color-primary)] shrink-0">
                {getInitials(contact.name)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[var(--text-primary)] truncate m-0">
                    {contact.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-color)] text-[10px] font-mono text-[var(--text-tertiary)]">
                    {contact.contactCode}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[var(--text-secondary)]">
                  <span>{contact.serviceDomain !== '-' ? contact.serviceDomain : contact.category}</span>
                  <span>•</span>
                  <span>Submitted {contact.createdDateLabel}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile drawer"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Inline Quick Status & Tabs */}
          <div className="px-6 py-3 bg-[var(--bg-card)] border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1">
              <button
                type="button"
                onClick={() => setTab('overview')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'overview'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Overview & Inquiry
              </button>
              <button
                type="button"
                onClick={() => setTab('scheduling')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'scheduling'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Scheduling & Notes
              </button>
              <button
                type="button"
                onClick={() => setTab('activity')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  tab === 'activity'
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Activity ({contact.history.length})
              </button>
            </div>

            {canEdit ? (
              <select
                value={contact.status}
                onChange={(e) => {
                  const next = e.target.value as ContactStatus;
                  onQuickUpdate(
                    contact,
                    {
                      status: next,
                      _activityAction: 'Status Changed',
                      _activityDetails: `Status updated from ${contact.status} to ${next}`,
                    },
                    `Status changed to ${next}`
                  );
                }}
                aria-label="Update contact status"
                className="px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                {CONTACT_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    Status: {st}
                  </option>
                ))}
              </select>
            ) : (
              <span
                className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${contactStatusBadgeClasses(
                  contact.status
                )}`}
              >
                {contact.status}
              </span>
            )}
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {tab === 'overview' && (
              <>
                {/* Section B: Contact Information */}
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-3">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] m-0">
                    Contact Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Email</div>
                        <a
                          href={contact.email ? `mailto:${contact.email}` : undefined}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)] truncate block"
                        >
                          {contact.email || '—'}
                        </a>
                      </div>
                      {contact.email && (
                        <button
                          type="button"
                          onClick={() => onCopy(contact.email, 'Email')}
                          className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--text-secondary)] cursor-pointer shrink-0"
                          title="Copy Email"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Mobile</div>
                        <a
                          href={contact.phone ? `tel:${contact.phone}` : undefined}
                          className="font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)] block"
                        >
                          {contact.phone || '—'}
                        </a>
                      </div>
                      {contact.phone && (
                        <button
                          type="button"
                          onClick={() => onCopy(contact.phone, 'Mobile number')}
                          className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--text-secondary)] cursor-pointer shrink-0"
                          title="Copy Mobile"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Company / Domain</div>
                      <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                        {contact.company || contact.domain || '—'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Category & Source</div>
                      <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {contact.category} • {contact.source}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section C: Inquiry Details */}
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] m-0">
                      Inquiry Details
                    </h3>
                    {contact.budget && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                        Budget: {contact.budget}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Requested Service</div>
                      <div className="font-semibold text-[var(--color-primary)] flex items-center gap-1.5 mt-0.5">
                        <Briefcase className="w-3.5 h-3.5" />
                        {contact.serviceDomain}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Assigned Owner</div>
                      <div className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {contact.assigned || 'Unassigned'}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1">
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Message</div>
                    <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed m-0">
                      {contact.message || 'No message details available.'}
                    </p>
                  </div>

                  {contact.requirements && (
                    <div className="p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-1">
                      <div className="text-[10px] uppercase text-[var(--text-tertiary)]">
                        Additional Requirements
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap m-0">
                        {contact.requirements}
                      </p>
                    </div>
                  )}

                  {contact.documentUrl && (
                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                        <span className="font-semibold text-[var(--text-primary)] truncate">
                          {contact.documentName || 'Attachment Document'}
                        </span>
                      </div>
                      <a
                        href={contact.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold shrink-0 no-underline"
                      >
                        <ExternalLink className="w-3 h-3" /> Open
                      </a>
                    </div>
                  )}
                </div>

                {/* CRM Linkage / Conversion Status */}
                {(contact.convertedLeadId || contact.convertedClientId) && (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 flex items-center gap-2 text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {contact.convertedClientId
                        ? 'Linked / converted to a Client account.'
                        : 'Linked / converted to a Lead record.'}
                    </span>
                  </div>
                )}
              </>
            )}

            {tab === 'scheduling' && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)] m-0">
                      Current Schedule & Follow-Up
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        scheduleBucket === 'overdue'
                          ? 'bg-rose-500/15 text-rose-400'
                          : scheduleBucket === 'today'
                          ? 'bg-amber-500/15 text-amber-400'
                          : scheduleBucket === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {scheduleBucket === 'none' ? 'Not Scheduled' : scheduleBucket.toUpperCase()}
                    </span>
                  </div>

                  {canEdit && (
                    <div className="space-y-3 pt-1">
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                          Follow-Up / Scheduled Date
                        </label>
                        <DatePickerField
                          value={schedDate}
                          onChange={setSchedDate}
                          placeholder="Enter scheduled follow-up date"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                          Follow-Up Notes
                        </label>
                        <textarea
                          rows={2}
                          value={schedNotes}
                          onChange={(e) => setSchedNotes(e.target.value)}
                          placeholder="Enter call or follow-up notes"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!schedDate || savingSched}
                          onClick={handleSaveSchedule}
                          className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold disabled:opacity-50 cursor-pointer"
                        >
                          {savingSched ? 'Saving...' : 'Save Schedule'}
                        </button>
                        {scheduleBucket !== 'completed' && (
                          <button
                            type="button"
                            onClick={() =>
                              onQuickUpdate(
                                contact,
                                {
                                  followUpStatus: 'Completed',
                                  status: 'Completed',
                                  _activityAction: 'Follow-Up Completed',
                                  _activityDetails: 'Marked contact follow-up as completed',
                                },
                                'Follow-up marked completed'
                              )
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 font-semibold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {contact.notes && (
                  <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4">
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)] mb-1">Internal Notes</div>
                    <p className="text-xs text-[var(--text-primary)] m-0">{contact.notes}</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'activity' && (
              <div className="space-y-3">
                {contact.history.length === 0 ? (
                  <div className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-8 text-center">
                    <History className="w-6 h-6 text-[var(--text-tertiary)] mx-auto mb-2" />
                    <p className="font-semibold text-[var(--text-primary)] m-0">No activity recorded yet</p>
                    <p className="text-[var(--text-secondary)] mt-1 m-0">
                      Status changes, edits, scheduling, and conversions will appear here automatically.
                    </p>
                  </div>
                ) : (
                  contact.history.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">{item.action}</div>
                        <div className="text-[var(--text-secondary)] mt-0.5">{item.details}</div>
                        {item.actor && (
                          <div className="text-[10px] text-[var(--text-tertiary)] mt-1">
                            By {item.actor}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                        {formatDisplayDate(item.timestamp)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Section F: Quick Actions Footer */}
          <div className="px-6 py-3.5 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(contact)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
              )}
              {canConvertLead && (
                <button
                  type="button"
                  onClick={() => onOpenConvert(contact, 'lead')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 font-semibold text-[var(--color-primary)] cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" /> To Lead
                </button>
              )}
              {canConvertClient && (
                <button
                  type="button"
                  onClick={() => onOpenConvert(contact, 'client')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" /> To Client
                </button>
              )}
            </div>

            {canDelete && (
              <button
                type="button"
                onClick={() => onDelete(contact)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 font-semibold hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

interface ContactMessageModalProps {
  contact: ContactRecord | null;
  onClose: () => void;
}

export const ContactMessageModal: React.FC<ContactMessageModalProps> = ({ contact, onClose }) => {
  if (!contact) return null;

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
        >
          <div className="px-5 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4 text-[var(--color-primary)]" />
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  Contact Message — {contact.name}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] m-0">
                  {contact.serviceDomain} • Submitted {contact.createdDateLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Email</div>
                <div className="font-semibold text-[var(--text-primary)] truncate">
                  {contact.email || '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)]">Mobile</div>
                <div className="font-semibold text-[var(--text-primary)]">
                  {contact.phone || '—'}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
              <div className="text-[10px] uppercase text-[var(--text-tertiary)] mb-1.5">
                Full Message
              </div>
              <div className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                {contact.message || 'No message details available.'}
              </div>
            </div>

            {contact.requirements && (
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <div className="text-[10px] uppercase text-[var(--text-tertiary)] mb-1">
                  Requirements
                </div>
                <div className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap">
                  {contact.requirements}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

interface ContactConversionModalProps {
  contact: ContactRecord | null;
  target: 'lead' | 'client';
  converting: boolean;
  onClose: () => void;
  onConfirm: (
    contact: ContactRecord,
    target: 'lead' | 'client',
    draft: {
      name: string;
      companyName: string;
      email: string;
      phone: string;
      projectType: string;
      notes: string;
    }
  ) => Promise<void>;
}

export const ContactConversionModal: React.FC<ContactConversionModalProps> = ({
  contact,
  target,
  converting,
  onClose,
  onConfirm,
}) => {
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [projectType, setProjectType] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!contact) return;
    setName(contact.name);
    setCompanyName(contact.company || '');
    setEmail(contact.email || '');
    setPhone(contact.phone || '');
    setProjectType(contact.serviceDomain === '-' ? 'General Inquiry' : contact.serviceDomain);
    setNotes(
      contact.message
        ? `From Contact (${contact.contactCode}): ${contact.message}`
        : `Converted from Contact ${contact.contactCode}`
    );
  }, [contact, target]);

  if (!contact) return null;

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] shrink-0">
                {target === 'client' ? (
                  <UserCheck className="w-5 h-5" />
                ) : (
                  <Target className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  Convert Contact to {target === 'client' ? 'Client' : 'Lead'}
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
                  Duplicate prevention automatically checks existing {target} records by email and name before creating.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                Destination Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter name"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Enter company name"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter mobile number"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                Service / Project Type
              </label>
              <input
                type="text"
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                placeholder="Enter service or project type"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                Transfer Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter notes to transfer"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!name.trim() || converting}
              onClick={() =>
                onConfirm(contact, target, {
                  name,
                  companyName,
                  email,
                  phone,
                  projectType,
                  notes,
                })
              }
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold disabled:opacity-50 cursor-pointer"
            >
              {converting
                ? 'Converting...'
                : `Confirm & Convert to ${target === 'client' ? 'Client' : 'Lead'}`}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

interface CsvParsedRow {
  name: string;
  email: string;
  phone: string;
  serviceDomain: string;
  message: string;
  valid: boolean;
  duplicate: boolean;
  reason?: string;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

interface ContactCsvImportModalProps {
  open: boolean;
  existingEmails: Set<string>;
  onClose: () => void;
  onImportRows: (
    rows: Array<{
      name: string;
      email: string;
      phone: string;
      serviceDomain: string;
      message: string;
    }>
  ) => Promise<{ created: number; failed: number }>;
}

export const ContactCsvImportModal: React.FC<ContactCsvImportModalProps> = ({
  open,
  existingEmails,
  onClose,
  onImportRows,
}) => {
  const [parsedRows, setParsedRows] = useState<CsvParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setParsedRows([]);
      setResultMsg(null);
    }
  }, [open]);

  if (!open) return null;

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setResultMsg('CSV file must include a header row and at least one contact row.');
        setParsedRows([]);
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
      const nameIdx = headers.findIndex((h) => h.includes('name'));
      const emailIdx = headers.findIndex((h) => h.includes('email'));
      const phoneIdx = headers.findIndex((h) => h.includes('phone') || h.includes('mobile'));
      const svcIdx = headers.findIndex((h) => h.includes('service') || h.includes('domain'));
      const msgIdx = headers.findIndex((h) => h.includes('message') || h.includes('notes'));

      const seenInFile = new Set<string>();
      const rows: CsvParsedRow[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const name = (nameIdx >= 0 ? cols[nameIdx] : cols[0]) || '';
        const email = ((emailIdx >= 0 ? cols[emailIdx] : cols[1]) || '').toLowerCase();
        const phone = (phoneIdx >= 0 ? cols[phoneIdx] : cols[2]) || '';
        const serviceDomain = (svcIdx >= 0 ? cols[svcIdx] : cols[3]) || 'General Inquiry';
        const message = (msgIdx >= 0 ? cols[msgIdx] : cols[4]) || '';

        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        const dup = emailOk && (existingEmails.has(email) || seenInFile.has(email));
        if (emailOk) seenInFile.add(email);

        rows.push({
          name: name.trim(),
          email,
          phone: phone.trim(),
          serviceDomain: serviceDomain.trim(),
          message: message.trim(),
          valid: Boolean(name.trim() && emailOk),
          duplicate: dup,
          reason: !name.trim()
            ? 'Missing name'
            : !emailOk
            ? 'Invalid email'
            : dup
            ? 'Duplicate email'
            : undefined,
        });
      }
      setParsedRows(rows);
      setResultMsg(null);
    };
    reader.readAsText(file);
  };

  const readyRows = parsedRows.filter((r) => r.valid && !r.duplicate);
  const dupCount = parsedRows.filter((r) => r.duplicate).length;
  const invalidCount = parsedRows.filter((r) => !r.valid).length;

  const handleConfirmImport = async () => {
    if (readyRows.length === 0) return;
    setImporting(true);
    try {
      const res = await onImportRows(readyRows);
      setResultMsg(
        `Imported ${res.created} contact(s)${res.failed ? `, ${res.failed} failed` : ''}${
          dupCount ? `, ${dupCount} duplicate(s) skipped` : ''
        }.`
      );
      setParsedRows([]);
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[105] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-5 space-y-4 text-xs"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                  Import Contacts from CSV
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
                  Columns supported: Name, Email, Mobile/Phone, Service/Domain, Message. Validates emails & skips duplicates.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-[var(--hover-bg)] text-[var(--text-secondary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <label className="block border-2 border-dashed border-[var(--border-color)] hover:border-[var(--color-primary)] rounded-xl p-5 text-center cursor-pointer bg-[var(--bg-elevated)]">
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            />
            <Upload className="w-6 h-6 text-[var(--color-primary)] mx-auto mb-1.5" />
            <div className="font-semibold text-[var(--text-primary)]">
              Select a CSV file to validate and preview
            </div>
          </label>

          {resultMsg && (
            <div className="p-3 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-semibold">
              {resultMsg}
            </div>
          )}

          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold">
                  Ready: {readyRows.length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400 font-semibold">
                  Duplicates skipped: {dupCount}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 font-semibold">
                  Invalid rows: {invalidCount}
                </span>
              </div>

              <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--border-color)] divide-y divide-[var(--border-color)]">
                {parsedRows.slice(0, 30).map((r, idx) => (
                  <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-semibold text-[var(--text-primary)]">{r.name || '—'}</span>
                      <span className="text-[var(--text-secondary)] ml-2">{r.email || '—'}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold shrink-0 ${
                        r.reason ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {r.reason || 'Valid'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={readyRows.length === 0 || importing}
              onClick={handleConfirmImport}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-bold disabled:opacity-50 cursor-pointer"
            >
              {importing ? 'Importing...' : `Import ${readyRows.length} Contact(s)`}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
