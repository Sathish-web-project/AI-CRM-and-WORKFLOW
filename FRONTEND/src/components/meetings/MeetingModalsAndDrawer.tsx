import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Send,
  Calendar,
  Clock,
  Users,
  Video,
  MapPin,
  FileText,
  CheckCircle2,
  CheckSquare,
  RefreshCw,
  Edit3,
  Trash2,
  ExternalLink,
  XCircle,
  Bell,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import api from '../../utils/api';
import {
  computeDurationLabel,
  formatDateReadable,
  formatTime12h,
  getInitials,
  MEETING_TYPES,
  MeetingMode,
  MeetingPlatform,
  MeetingPriority,
  MeetingRecord,
  MeetingStatus,
  MeetingType,
  PLATFORMS,
  PRIORITIES,
  REMINDER_OPTIONS,
  ReminderOption,
  STATUS_OPTIONS,
  statusBadgeClass,
  todayISO,
} from './meetingTypes';

// 1. 7-SECTION ADD / EDIT MEETING MODAL
export function MeetingFormModal({
  open,
  editing,
  prefillDate,
  prefillTime,
  currentUserName,
  clientsList,
  leadsList,
  projectsList,
  employeesList,
  saving,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: MeetingRecord | null;
  prefillDate?: string;
  prefillTime?: string;
  currentUserName: string;
  clientsList: string[];
  leadsList: Array<{ id: string; name: string; email?: string }>;
  projectsList: any[];
  employeesList: string[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (formData: Partial<MeetingRecord>, editingId: string | null) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [meetingType, setMeetingType] = useState<MeetingType | ''>('');
  const [priority, setPriority] = useState<MeetingPriority | ''>('');
  const [status, setStatus] = useState<MeetingStatus | ''>('');

  const [relatedClient, setRelatedClient] = useState('');
  const [relatedLead, setRelatedLead] = useState('');
  const [relatedProject, setRelatedProject] = useState('');
  const [contactPerson, setContactPerson] = useState('');

  const [meetingDate, setMeetingDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('10:30');
  const [timezone, setTimezone] = useState('IST (UTC+5:30)');

  const [assignedEmployee, setAssignedEmployee] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [participantInput, setParticipantInput] = useState('');

  const [meetingMode, setMeetingMode] = useState<MeetingMode>('Online');
  const [platform, setPlatform] = useState<MeetingPlatform | ''>('');
  const [meetingLink, setMeetingLink] = useState('');
  const [location, setLocation] = useState('');

  const [agenda, setAgenda] = useState('');
  const [prepNotes, setPrepNotes] = useState('');
  const [reminder, setReminder] = useState<ReminderOption | ''>('');
  const [followUpReminder, setFollowUpReminder] = useState('None');
  const [outcomes, setOutcomes] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setParticipantInput('');
    if (editing) {
      setTitle(editing.title || '');
      setDescription(editing.description || '');
      setMeetingType(editing.meetingType || 'Client Meeting');
      setPriority(editing.priority || 'Medium');
      setStatus(editing.status || 'Scheduled');
      setRelatedClient(editing.relatedClient || '');
      setRelatedLead(editing.relatedLead || '');
      setRelatedProject(editing.relatedProject || '');
      setContactPerson(editing.contactPerson || '');
      setMeetingDate(editing.meetingDate || todayISO());
      setStartTime(editing.startTime || '10:00');
      setEndTime(editing.endTime || '10:30');
      setTimezone(editing.timezone || 'IST (UTC+5:30)');
      setAssignedEmployee(editing.assignedEmployee || currentUserName);
      setParticipants([...(editing.participants || [])]);
      setMeetingMode(editing.meetingMode || 'Online');
      setPlatform(editing.platform || 'Google Meet');
      setMeetingLink(editing.meetingLink || '');
      setLocation(editing.location || '');
      setAgenda(editing.agenda || '');
      setPrepNotes(editing.prepNotes || '');
      setReminder(editing.reminder || '30 min');
      setFollowUpReminder(editing.followUpReminder || 'None');
      setOutcomes(editing.outcomes || '');
    } else {
      setTitle('');
      setDescription('');
      setMeetingType('');
      setPriority('');
      setStatus('');
      setRelatedClient('');
      setRelatedLead('');
      setRelatedProject('');
      setContactPerson('');
      setMeetingDate(prefillDate || todayISO());
      setStartTime(prefillTime || '10:00');
      setEndTime(prefillTime ? `${String(Math.min(23, Number(prefillTime.slice(0, 2)) + 1)).padStart(2, '0')}:00` : '10:30');
      setTimezone('IST (UTC+5:30)');
      setAssignedEmployee('');
      setParticipants([]);
      setMeetingMode('Online');
      setPlatform('');
      setMeetingLink('');
      setLocation('');
      setAgenda('');
      setPrepNotes('');
      setReminder('');
      setFollowUpReminder('None');
      setOutcomes('');
    }
  }, [open, editing, prefillDate, prefillTime, currentUserName]);

  if (!open) return null;

  const addParticipant = () => {
    const val = participantInput.trim();
    if (!val) return;
    const parts = val.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    setParticipants((prev) => Array.from(new Set([...prev, ...parts])));
    setParticipantInput('');
    setErrors((e) => ({ ...e, participants: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const typed = participantInput.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    const finalParticipants = Array.from(new Set([...participants, ...typed]));
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validEmails = finalParticipants.filter((p) => emailRegex.test(p));

    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Meeting title is required.';
    if (!meetingDate) errs.meetingDate = 'Meeting date is required.';
    if (!startTime || !endTime) errs.time = 'Start & end times are required.';
    if (startTime && endTime && endTime <= startTime) errs.time = 'End time must be after start time.';
    if (meetingMode === 'Online' && meetingLink && !/^https?:\/\//i.test(meetingLink.trim())) {
      errs.meetingLink = 'Meeting link must begin with http:// or https://';
    }
    if (validEmails.length === 0) {
      errs.participants = 'Add at least one valid participant email ID to send meeting notifications via Gmail.';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    await onSubmit(
      {
        title: title.trim(),
        description: description.trim(),
        meetingType: (meetingType || 'Client Meeting') as MeetingType,
        priority: (priority || 'Medium') as MeetingPriority,
        status: (status || 'Scheduled') as MeetingStatus,
        relatedClient,
        relatedLead,
        relatedProject,
        contactPerson: contactPerson.trim(),
        meetingDate,
        startTime,
        endTime,
        timezone,
        assignedEmployee: assignedEmployee || currentUserName,
        participants: finalParticipants,
        meetingMode,
        platform: (platform || 'Google Meet') as MeetingPlatform,
        meetingLink: meetingLink.trim(),
        location: location.trim(),
        agenda: agenda.trim(),
        prepNotes: prepNotes.trim(),
        reminder: (reminder || '30 min') as ReminderOption,
        followUpReminder,
        outcomes: outcomes.trim(),
      },
      editing?.id || null
    );
  };

  const durationLabel = computeDurationLabel(startTime, endTime);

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
                {editing ? `Edit Meeting • ${editing.title}` : 'Schedule New Meeting'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] m-0">Structured agenda, participant invites &amp; automated reminder setup</p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {Object.values(errors).some(Boolean) && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--color-danger)] space-y-0.5">
                {Object.values(errors).filter(Boolean).map((msg, i) => <div key={i}>• {msg}</div>)}
              </div>
            )}

            {/* SECTION A: BASIC MEETING DETAILS */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section A • Basic Meeting Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Meeting Title *</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter meeting title" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Meeting Type</label>
                  <select value={meetingType} onChange={(e) => setMeetingType(e.target.value as MeetingType | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select meeting type</option>
                    {MEETING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
                    <select value={priority} onChange={(e) => setPriority(e.target.value as MeetingPriority | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <option value="">Select priority</option>
                      {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value as MeetingStatus | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                      <option value="">Select status</option>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Short Description</label>
                  <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter short description" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
              </div>
            </div>

            {/* SECTION B: CLIENT & RELATED INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section B • Client, Lead &amp; Project Association
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client / Company</label>
                  <select value={relatedClient} onChange={(e) => setRelatedClient(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select client / company</option>
                    {clientsList.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Related Lead</label>
                  <select
                    value={relatedLead}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRelatedLead(val);
                      const found = leadsList.find((l) => l.name === val);
                      if (found?.email && !participants.includes(found.email)) {
                        setParticipants((prev) => [...prev, found.email!]);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]"
                  >
                    <option value="">Select related lead</option>
                    {leadsList.map((l) => <option key={l.id} value={l.name}>{l.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Related Project</label>
                  <select value={relatedProject} onChange={(e) => setRelatedProject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select related project</option>
                    {projectsList.map((p) => <option key={p.id} value={p.name}>{p.projectCode ? `${p.projectCode} — ` : ''}{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Contact Person</label>
                  <input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Enter contact person" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
              </div>
            </div>

            {/* SECTION C: DATE AND TIME */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  Section C • Date &amp; Time
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  Duration: {durationLabel}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Meeting Date *</label>
                  <DatePickerField placeholder="Enter meeting date" value={meetingDate} onChange={setMeetingDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Start Time *</label>
                  <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">End Time *</label>
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
              </div>
            </div>

            {/* SECTION D & E: PARTICIPANTS + MEETING PLATFORM */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section D &amp; E • Owner, Participants &amp; Platform
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Employee / Host</label>
                  <select value={assignedEmployee} onChange={(e) => setAssignedEmployee(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select assigned employee</option>
                    {employeesList.map((emp) => <option key={emp} value={emp}>{emp}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Meeting Platform</label>
                  <select
                    value={platform}
                    onChange={(e) => {
                      const val = e.target.value as MeetingPlatform | '';
                      setPlatform(val);
                      setMeetingMode(val === 'Physical Location' ? 'Offline' : 'Online');
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]"
                  >
                    <option value="">Select meeting platform</option>
                    {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                {meetingMode === 'Online' ? (
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Meeting Join URL ({platform})</label>
                    <input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="Enter meeting join URL" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                  </div>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Physical Meeting Location</label>
                    <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Enter physical meeting location" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                  </div>
                )}

                <div className="sm:col-span-2 space-y-2">
                  <label className="block font-semibold text-[var(--text-secondary)]">Participant Emails * (invitations emailed automatically)</label>
                  <div className="flex gap-2">
                    <input
                      value={participantInput}
                      onChange={(e) => setParticipantInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addParticipant();
                        }
                      }}
                      placeholder="Enter email address and press Enter..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]"
                    />
                    <button type="button" onClick={addParticipant} className="crm-btn-secondary px-3 py-2">Add</button>
                  </div>
                  {participants.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {participants.map((p) => (
                        <span key={p} className="px-2.5 py-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-medium inline-flex items-center gap-1.5">
                          {p}
                          <button type="button" onClick={() => setParticipants((prev) => prev.filter((x) => x !== p))} className="bg-transparent border-none cursor-pointer p-0 text-[var(--color-primary)]">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION F & G: AGENDA + REMINDERS */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section F &amp; G • Agenda &amp; Reminders
              </div>
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Discussion Agenda &amp; Talking Points</label>
                <textarea rows={3} value={agenda} onChange={(e) => setAgenda(e.target.value)} placeholder="Enter discussion agenda & talking points" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Preparation Notes</label>
                  <input value={prepNotes} onChange={(e) => setPrepNotes(e.target.value)} placeholder="Enter preparation notes" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reminder Before Meeting</label>
                  <select value={reminder} onChange={(e) => setReminder(e.target.value as ReminderOption | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]">
                    <option value="">Select reminder</option>
                    {REMINDER_OPTIONS.map((r) => <option key={r} value={r}>{r} before</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button type="submit" disabled={saving} className="crm-btn-primary px-5 py-2 text-xs">
                {saving ? 'Saving & Sending Invite...' : editing ? 'Update Meeting' : 'Schedule Meeting'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

// 2. COMPLETE MEETING DETAILS SLIDE-OVER DRAWER
export function MeetingDetailsDrawer({
  meeting,
  onClose,
  onEdit,
  onReschedule,
  onSendInvite,
  onConvertToTask,
  onQuickStatus,
  onSaveNotes,
  onDelete,
}: {
  meeting: MeetingRecord | null;
  onClose: () => void;
  onEdit: (m: MeetingRecord) => void;
  onReschedule: (m: MeetingRecord) => void;
  onSendInvite: (m: MeetingRecord) => Promise<void>;
  onConvertToTask: (m: MeetingRecord) => void;
  onQuickStatus: (m: MeetingRecord, status: MeetingStatus) => Promise<void>;
  onSaveNotes: (notes: string, outcomes: string, markCompleted: boolean, extra?: { keyDecisions?: string; challengesDiscussed?: string }) => Promise<void>;
  onDelete: (m: MeetingRecord) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'agenda' | 'tasks' | 'history'>('overview');
  const [notes, setNotes] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [decisions, setDecisions] = useState('');
  const [challenges, setChallenges] = useState('');
  const [linkedTasks, setLinkedTasks] = useState<any[]>([]);

  useEffect(() => {
    if (!meeting) return;
    setTab('overview');
    setNotes(meeting.meetingNotes || '');
    setOutcomes(meeting.outcomes || '');
    setDecisions(meeting.keyDecisions || '');
    setChallenges(meeting.challengesDiscussed || '');
    api
      .get('/work/tasks')
      .then((res) => {
        const all = res.data?.data || [];
        const needle = meeting.title.toLowerCase();
        setLinkedTasks(
          all.filter(
            (t: any) =>
              String(t.sourceMeetingId || '') === meeting.id ||
              String(t.title || '').toLowerCase().includes(needle)
          )
        );
      })
      .catch(() => setLinkedTasks([]));
  }, [meeting]);

  if (!meeting) return null;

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
                <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{meeting.meetingCode}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(meeting.status)}`}>
                  {meeting.status}
                </span>
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">{meeting.meetingType}</span>
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0 truncate">{meeting.title}</h2>
              <div className="text-xs text-[var(--text-secondary)]">
                {formatDateReadable(meeting.meetingDate)} • {formatTime12h(meeting.startTime)} – {formatTime12h(meeting.endTime)} ({computeDurationLabel(meeting.startTime, meeting.endTime)})
              </div>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Nav */}
          <div className="px-6 pt-3 pb-2 border-b border-[var(--border-color)] flex flex-wrap gap-1.5 text-xs">
            {([
              ['overview', 'Overview & Participants'],
              ['agenda', 'Agenda & Minutes'],
              ['tasks', `Follow-Up Tasks (${linkedTasks.length})`],
              ['history', `Timeline (${meeting.history.length})`],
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)] font-bold">Client &amp; Lead Context</div>
                    <div className="font-bold text-[var(--text-primary)]">{meeting.relatedClient || 'Internal'}</div>
                    {meeting.relatedLead && <div className="text-[var(--text-secondary)]">Lead: {meeting.relatedLead}</div>}
                    {meeting.relatedProject && <div className="text-[var(--color-primary)]">Project: {meeting.relatedProject}</div>}
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                    <div className="text-[10px] uppercase text-[var(--text-tertiary)] font-bold">Platform &amp; Reminder</div>
                    <div className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                      {meeting.meetingMode === 'Online' ? <Video className="w-3.5 h-3.5 text-[var(--color-primary)]" /> : <MapPin className="w-3.5 h-3.5 text-[var(--color-highlight)]" />}
                      {meeting.platform || meeting.meetingMode}
                    </div>
                    <div className="text-[var(--text-secondary)] inline-flex items-center gap-1 ml-3">
                      <Bell className="w-3 h-3" /> {meeting.reminder} before
                    </div>
                    {meeting.meetingLink && (
                      <div>
                        <a href={meeting.meetingLink} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] font-semibold inline-flex items-center gap-1">
                          {meeting.meetingLink} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                    {meeting.location && <div className="text-[var(--text-secondary)]">Location: {meeting.location}</div>}
                  </div>
                </div>

                {/* Organizer & Participants */}
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[var(--color-primary)]" /> Organizer &amp; Participants ({meeting.participants.length})
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meeting.invitationSent ? 'bg-emerald-500/15 text-[var(--color-success)]' : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)]'}`}>
                      {meeting.invitationSent ? 'Invitation Emailed' : 'Invite Ready to Send'}
                    </span>
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Organizer: <strong className="text-[var(--text-primary)]">{meeting.assignedEmployee}</strong>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {meeting.participants.map((p) => (
                      <span key={p} className="px-2.5 py-1 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] inline-flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[9px] font-bold flex items-center justify-center">
                          {getInitials(p)}
                        </span>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                {meeting.agenda && (
                  <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1">
                    <div className="font-bold text-[var(--text-primary)]">Meeting Agenda</div>
                    <p className="m-0 whitespace-pre-wrap text-[var(--text-secondary)] leading-relaxed">{meeting.agenda}</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'agenda' && (
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Discussion Summary &amp; Meeting Minutes</label>
                  <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Enter discussion summary & meeting minutes" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Key Decisions</label>
                    <textarea rows={3} value={decisions} onChange={(e) => setDecisions(e.target.value)} placeholder="Enter key decisions" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Challenges Discussed</label>
                    <textarea rows={3} value={challenges} onChange={(e) => setChallenges(e.target.value)} placeholder="Enter challenges discussed" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Agreed Next Steps &amp; Outcomes</label>
                  <textarea rows={3} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} placeholder="Enter agreed next steps & outcomes" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveNotes(notes, outcomes, false, { keyDecisions: decisions, challengesDiscussed: challenges })}
                    className="crm-btn-secondary px-4 py-2 text-xs"
                  >
                    Save Minutes Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveNotes(notes, outcomes, true, { keyDecisions: decisions, challengesDiscussed: challenges })}
                    className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Save &amp; Mark Completed
                  </button>
                </div>
              </div>
            )}

            {tab === 'tasks' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text-primary)]">Action Items &amp; Follow-up Tasks</span>
                  <button type="button" onClick={() => onConvertToTask(meeting)} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Create Follow-up Task
                  </button>
                </div>
                {linkedTasks.length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)] border border-dashed border-[var(--border-color)] rounded-xl">
                    No follow-up tasks created from this meeting yet.
                  </div>
                ) : (
                  linkedTasks.map((t) => (
                    <div key={t.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">Assignee: {t.assignedTo || t.assignee || '-'} • Priority: {t.priority}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                        {t.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'history' && (
              <div className="space-y-2.5">
                {meeting.history.length === 0 ? (
                  <div className="p-8 text-center text-[var(--text-tertiary)]">No activity history yet.</div>
                ) : (
                  [...meeting.history].reverse().map((h, i) => (
                    <div key={i} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">{h.action}</div>
                        <div className="text-[var(--text-secondary)]">{h.details}</div>
                      </div>
                      <span className="text-[10px] text-[var(--text-tertiary)] shrink-0">
                        {new Date(h.timestamp).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Drawer Footer Quick Actions */}
          <div className="px-6 py-3.5 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-elevated)]/40">
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => onSendInvite(meeting)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <Send className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Invite
              </button>
              <button type="button" onClick={() => onReschedule(meeting)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5" /> Reschedule
              </button>
              <button type="button" onClick={() => onConvertToTask(meeting)} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <CheckSquare className="w-3.5 h-3.5" /> Task
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {meeting.status !== 'Completed' && (
                <button type="button" onClick={() => onQuickStatus(meeting, 'Completed')} className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                </button>
              )}
              {meeting.status !== 'Cancelled' && (
                <button type="button" onClick={() => onQuickStatus(meeting, 'Cancelled')} className="crm-btn-secondary px-3 py-1.5 text-xs text-[var(--color-danger)] inline-flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
              <button type="button" onClick={() => { onClose(); onEdit(meeting); }} className="crm-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1">
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button type="button" onClick={() => onDelete(meeting)} className="crm-btn-danger px-2.5 py-1.5 text-xs">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

// 3. RESCHEDULE MODAL
export function RescheduleMeetingModal({
  target,
  onClose,
  onConfirm,
}: {
  target: MeetingRecord | null;
  onClose: () => void;
  onConfirm: (date: string, startTime: string, endTime: string, reason: string) => Promise<void>;
}) {
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!target) return;
    setDate(target.meetingDate);
    setStartTime(target.startTime);
    setEndTime(target.endTime);
    setReason('');
  }, [target]);

  if (!target) return null;

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Reschedule Meeting</h3>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)] block">{target.title}</strong>
            Current: {formatDateReadable(target.meetingDate)} ({formatTime12h(target.startTime)} – {formatTime12h(target.endTime)})
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onConfirm(date, startTime, endTime, reason);
            }}
            className="space-y-3"
          >
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">New Date *</label>
              <DatePickerField placeholder="Enter new date" value={date} onChange={setDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Start Time</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">End Time</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Rescheduling Reason</label>
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Enter rescheduling reason" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2">Cancel</button>
              <button type="submit" className="crm-btn-primary px-4 py-2">Confirm Reschedule</button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}

// 4. CONVERT TO TASK MODAL
export function ConvertToTaskModal({
  target,
  employeesList,
  currentUserName,
  onClose,
  onConfirm,
}: {
  target: MeetingRecord | null;
  employeesList: string[];
  currentUserName: string;
  onClose: () => void;
  onConfirm: (data: { title: string; priority: string; dueDate: string; assignedTo: string }) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('High');
  const [dueDate, setDueDate] = useState(todayISO());
  const [assignedTo, setAssignedTo] = useState(currentUserName);

  useEffect(() => {
    if (!target) return;
    const base = target.outcomes?.trim() || target.agenda?.trim() || target.title;
    setTitle(`Follow-up: ${base.slice(0, 80)}`);
    setPriority('High');
    setDueDate(todayISO());
    setAssignedTo(target.assignedEmployee || currentUserName);
  }, [target, currentUserName]);

  if (!target) return null;

  return (
    <ModalPortal>
      <div {...backdropCloseProps(onClose)} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Create Follow-Up Task</h3>
            <button type="button" onClick={onClose} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"><X className="w-5 h-5" /></button>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onConfirm({ title, priority, dueDate, assignedTo });
            }}
            className="space-y-3"
          >
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Task Title *</label>
              <input placeholder="Enter task title" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assignee</label>
                <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  {employeesList.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--text-secondary)] mb-1">Due Date</label>
              <DatePickerField placeholder="Enter due date" value={dueDate} onChange={setDueDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2">Cancel</button>
              <button type="submit" className="crm-btn-primary px-4 py-2">Create Task</button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
