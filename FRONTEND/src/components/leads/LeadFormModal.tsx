import React, { useEffect, useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  BUDGET_OPTIONS,
  CURRENCY_OPTIONS,
  LEAD_INDUSTRIES,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LeadPriority,
  LeadRecord,
  PIPELINE_STAGES,
  PROJECT_TYPE_OPTIONS,
  REMINDER_OPTIONS,
} from './leadTypes';

interface LeadFormModalProps {
  open: boolean;
  editingLead: LeadRecord | null;
  presetStageStatus?: string;
  currentUserName: string;
  employeeOptions: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (
    payload: {
      name: string;
      company: string;
      email: string;
      phone: string;
      alternatePhone: string;
      projectType: string;
      industry: string;
      message: string;
      requirements: string;
      value: string;
      minBudget: string;
      maxBudget: string;
      currency: string;
      source: string;
      status: string;
      priority: LeadPriority;
      score?: string;
      assigned: string;
      followUpDate: string;
      followUpTime: string;
      followUpReminder: string;
      followUpNotes: string;
      notes: string;
      document: File | null;
    },
    editingId: string | null,
    addAnother: boolean
  ) => Promise<boolean>;
}

export const LeadFormModal: React.FC<LeadFormModalProps> = ({
  open,
  editingLead,
  presetStageStatus,
  currentUserName,
  employeeOptions,
  saving,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');

  const [projectType, setProjectType] = useState('');
  const [industry, setIndustry] = useState('');
  const [message, setMessage] = useState('');
  const [requirements, setRequirements] = useState('');

  const [value, setValue] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [currency, setCurrency] = useState('');

  const [source, setSource] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState<LeadPriority | ''>('');
  const [score, setScore] = useState('');
  const [assigned, setAssigned] = useState('');

  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpTime, setFollowUpTime] = useState('11:00');
  const [followUpReminder, setFollowUpReminder] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  const [notes, setNotes] = useState('');
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setName('');
    setCompany('');
    setEmail('');
    setPhone('');
    setAlternatePhone('');
    setProjectType('');
    setIndustry('');
    setMessage('');
    setRequirements('');
    setValue('');
    setMinBudget('');
    setMaxBudget('');
    setCurrency('');
    setSource('');
    setStatus(presetStageStatus || '');
    setPriority('');
    setScore('');
    setAssigned('');
    setFollowUpDate('');
    setFollowUpTime('11:00');
    setFollowUpReminder('');
    setFollowUpNotes('');
    setNotes('');
    setDocumentFile(null);
    setErrors({});
  };

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setDocumentFile(null);
    if (editingLead) {
      setName(editingLead.name === 'Unknown' ? '' : editingLead.name || '');
      setCompany(editingLead.company || '');
      setEmail(editingLead.email || '');
      setPhone(editingLead.phone || '');
      setAlternatePhone(editingLead.alternatePhone || '');
      setProjectType(editingLead.projectType || '');
      setIndustry(editingLead.industry || '');
      setMessage(editingLead.message || '');
      setRequirements(editingLead.requirements || '');
      setValue(
        editingLead.value && editingLead.value !== '—'
          ? editingLead.value
          : ''
      );
      setMinBudget(editingLead.minBudget || '');
      setMaxBudget(editingLead.maxBudget || '');
      setCurrency(editingLead.currency || '');
      setSource(editingLead.source || '');
      setStatus(
        PIPELINE_STAGES.find((st) => st.key === editingLead.stageKey)?.apiStatus ||
          editingLead.status?.toUpperCase() ||
          'NEW'
      );
      setPriority(editingLead.priority || 'Medium');
      setScore(editingLead.score ? String(editingLead.score) : '');
      setAssigned(
        editingLead.assigned && editingLead.assigned !== 'Unassigned' ? editingLead.assigned : ''
      );
      setFollowUpDate(editingLead.followUpDate || '');
      setFollowUpTime(editingLead.followUpTime || '11:00');
      setFollowUpReminder(editingLead.followUpReminder || '');
      setFollowUpNotes(editingLead.followUpNotes || '');
      setNotes(editingLead.notes || '');
    } else {
      resetForm();
    }
  }, [open, editingLead, presetStageStatus]);

  if (!open) return null;

  const submitForm = async (addAnother = false) => {
    const nextErrs: Record<string, string> = {};
    if (!name.trim() || /\d/.test(name)) {
      nextErrs.name = 'Required. Enter a valid name without numbers.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrs.email = 'Valid email address is required.';
    }
    if (!phone.trim() || !/^\d{1,15}$/.test(phone.trim())) {
      nextErrs.phone = 'Required. Enter digits only (max 15 digits).';
    }
    if (!projectType) {
      nextErrs.projectType = 'Please select a project type.';
    }
    if (!value) {
      nextErrs.value = 'Please select a budget range.';
    }
    if (!editingLead && !documentFile) {
      nextErrs.document = 'Requirement document (PDF/DOC/DOCX) is required.';
    }

    if (Object.keys(nextErrs).length > 0) {
      setErrors(nextErrs);
      return;
    }

    setErrors({});
    const ok = await onSave(
      {
        name: name.trim(),
        company: company.trim(),
        email: email.trim(),
        phone: phone.trim(),
        alternatePhone: alternatePhone.trim(),
        projectType,
        industry,
        message: message.trim(),
        requirements: requirements.trim(),
        value,
        minBudget: minBudget.trim(),
        maxBudget: maxBudget.trim(),
        currency: currency || 'INR (₹)',
        source: source || 'Manual',
        status: status || 'NEW',
        priority: (priority || 'Medium') as LeadPriority,
        score: score.trim() || undefined,
        assigned: assigned || currentUserName,
        followUpDate,
        followUpTime,
        followUpReminder: followUpReminder || 'None',
        followUpNotes: followUpNotes.trim(),
        notes: notes.trim(),
        document: documentFile,
      },
      editingLead?.id || null,
      addAnother
    );

    if (ok && addAnother && !editingLead) {
      resetForm();
    }
  };

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
        >
          {/* Sticky Header */}
          <div className="px-6 py-4 bg-[var(--bg-card)] border-b border-[var(--border-color)] flex items-center justify-between gap-3 shrink-0">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                {editingLead ? `${editingLead.leadCode} • Update Lead` : 'CRM Lead Intake'}
              </span>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {editingLead ? `Edit Lead — ${editingLead.name}` : 'Add New Lead'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-6 overflow-y-auto space-y-5 text-xs">
            {/* SECTION A: BASIC INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section A • Basic Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Lead Name *</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border ${
                      errors.name ? 'border-rose-500' : 'border-[var(--border-color)]'
                    } text-[var(--text-primary)]`}
                  />
                  {errors.name && <div className="text-[var(--color-danger)] text-[11px] mt-1">{errors.name}</div>}
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Company Name</label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Enter company name"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Email Address *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border ${
                      errors.email ? 'border-rose-500' : 'border-[var(--border-color)]'
                    } text-[var(--text-primary)]`}
                  />
                  {errors.email && <div className="text-[var(--color-danger)] text-[11px] mt-1">{errors.email}</div>}
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Mobile Number *</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter mobile number"
                    className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border ${
                      errors.phone ? 'border-rose-500' : 'border-[var(--border-color)]'
                    } text-[var(--text-primary)]`}
                  />
                  {errors.phone && <div className="text-[var(--color-danger)] text-[11px] mt-1">{errors.phone}</div>}
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Alternate Contact</label>
                  <input
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value)}
                    placeholder="Enter alternate phone number or contact"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION B: PROJECT INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section B • Project Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Project Type *</label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border ${
                      errors.projectType ? 'border-rose-500' : 'border-[var(--border-color)]'
                    } text-[var(--text-primary)]`}
                  >
                    <option value="">Select project type</option>
                    {PROJECT_TYPE_OPTIONS.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                  {errors.projectType && (
                    <div className="text-[var(--color-danger)] text-[11px] mt-1">{errors.projectType}</div>
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Industry</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select industry</option>
                    {LEAD_INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Project Description / Message
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Enter project description"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Project Requirements</label>
                  <textarea
                    rows={3}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Enter key technical or functional requirements"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION C: BUDGET INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section C • Budget Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="lg:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Budget Range (INR) *</label>
                  <select
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border ${
                      errors.value ? 'border-rose-500' : 'border-[var(--border-color)]'
                    } text-[var(--text-primary)]`}
                  >
                    <option value="">Select budget range</option>
                    {BUDGET_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                    {value && !BUDGET_OPTIONS.includes(value) && <option value={value}>{value}</option>}
                  </select>
                  {errors.value && <div className="text-[var(--color-danger)] text-[11px] mt-1">{errors.value}</div>}
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Min Budget</label>
                  <input
                    type="number"
                    min="0"
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    placeholder="Enter minimum budget"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Max Budget &amp; Currency</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      value={maxBudget}
                      onChange={(e) => setMaxBudget(e.target.value)}
                      placeholder="Enter max budget"
                      className="w-1/2 px-2.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-1/2 px-2 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    >
                      <option value="">Select currency</option>
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION D: LEAD CLASSIFICATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section D • Lead Classification &amp; Ownership
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Lead Source</label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select lead source</option>
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Lead Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select lead status</option>
                    {PIPELINE_STAGES.map((st) => (
                      <option key={st.key} value={st.apiStatus}>
                        {st.key}
                      </option>
                    ))}
                    <option value="Follow Up">Follow Up</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as LeadPriority | '')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select priority</option>
                    {LEAD_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Employee</label>
                  <select
                    value={assigned}
                    onChange={(e) => setAssigned(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select assigned employee</option>
                    {employeeOptions.map((emp) => (
                      <option key={emp} value={emp}>
                        {emp}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Score (0–100)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    placeholder="Enter lead score (auto if empty)"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION E: FOLLOW-UP INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section E • Follow-Up Schedule
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Date</label>
                  <DatePickerField
                    value={followUpDate}
                    onChange={setFollowUpDate}
                    placeholder="Enter follow-up date"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Time</label>
                  <input
                    type="time"
                    value={followUpTime}
                    onChange={(e) => setFollowUpTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reminder Preference</label>
                  <select
                    value={followUpReminder}
                    onChange={(e) => setFollowUpReminder(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select reminder preference</option>
                    {REMINDER_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Notes</label>
                  <input
                    value={followUpNotes}
                    onChange={(e) => setFollowUpNotes(e.target.value)}
                    placeholder="Enter follow-up agenda or talking points"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION F & G: REQUIREMENT DOCUMENT & INTERNAL NOTES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  Section F • Requirement Document {!editingLead && '*'}
                </div>
                <div
                  className={`relative px-3.5 py-3 rounded-xl border border-dashed ${
                    errors.document ? 'border-rose-500' : 'border-[var(--border-color)]'
                  } bg-[var(--bg-card)] flex items-center justify-between gap-2`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0 relative">
                    <input
                      key={documentFile ? documentFile.name : 'empty-lead-doc'}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => setDocumentFile(e.target.files?.[0] || null)}
                      className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-[1]"
                    />
                    <Upload className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="truncate text-[var(--text-secondary)]">
                      {documentFile
                        ? documentFile.name
                        : editingLead?.documentName
                          ? `Current: ${editingLead.documentName} (Click to replace)`
                          : 'Upload PDF, DOC, or DOCX'}
                    </span>
                  </div>
                  {documentFile && (
                    <button
                      type="button"
                      onClick={() => setDocumentFile(null)}
                      className="text-[var(--color-danger)] p-1 z-[2] cursor-pointer"
                      title="Remove selected file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {errors.document && (
                  <div className="text-[var(--color-danger)] text-[11px]">{errors.document}</div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                  Section G • Internal Notes
                </div>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter internal sales notes"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 bg-[var(--bg-card)] border-t border-[var(--border-color)] flex flex-wrap justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            {!editingLead && (
              <button
                type="button"
                disabled={saving}
                onClick={() => submitForm(true)}
                className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/35 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/20 disabled:opacity-50 cursor-pointer"
              >
                Save &amp; Add Another
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => submitForm(false)}
              className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editingLead ? 'Update Lead' : 'Save Lead'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

export default LeadFormModal;
