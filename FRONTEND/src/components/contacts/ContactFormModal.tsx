import React, { useEffect, useState } from 'react';
import { Calendar, Mail, MessageSquare, Phone, Save, ShieldCheck, UserPlus, X } from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  CONTACT_CATEGORY_OPTIONS,
  CONTACT_SOURCE_OPTIONS,
  CONTACT_STATUS_OPTIONS,
  ContactRecord,
  ContactStatus,
  SERVICE_DOMAIN_OPTIONS,
} from './contactTypes';

export interface ContactFormPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  alternatePhone: string;
  company: string;
  serviceDomain: string;
  domain: string;
  category: string;
  source: string;
  message: string;
  requirements: string;
  scheduledDate: string;
  followUpDate: string;
  followUpTime: string;
  followUpNotes: string;
  notes: string;
  status: ContactStatus;
  assigned: string;
}

interface ContactFormModalProps {
  open: boolean;
  editingContact: ContactRecord | null;
  currentUserName: string;
  employeeOptions: string[];
  saving: boolean;
  onClose: () => void;
  onSave: (
    payload: ContactFormPayload,
    editingId: string | null,
    addAnother: boolean
  ) => Promise<boolean>;
}

const buildInitialForm = (
  contact: ContactRecord | null,
  currentUserName: string
): ContactFormPayload => {
  if (contact) {
    return {
      firstName: contact.firstName || contact.name.split(' ')[0] || '',
      lastName: contact.lastName || contact.name.split(' ').slice(1).join(' '),
      email: contact.email || '',
      phone: contact.phone || '',
      alternatePhone: contact.alternatePhone || '',
      company: contact.company || '',
      serviceDomain: contact.serviceDomain === '-' ? '' : contact.serviceDomain || '',
      domain: contact.domain || '',
      category: contact.category || 'Client Inquiry',
      source: contact.source || 'CRM',
      message: contact.message || '',
      requirements: contact.requirements || '',
      scheduledDate: contact.scheduledDateIso || '',
      followUpDate: contact.followUpDate || contact.scheduledDateIso || '',
      followUpTime: contact.followUpTime || '',
      followUpNotes: contact.followUpNotes || '',
      notes: contact.notes || '',
      status: contact.status || 'Active',
      assigned: contact.assigned || currentUserName,
    };
  }
  return {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    alternatePhone: '',
    company: '',
    serviceDomain: '',
    domain: '',
    category: '',
    source: '',
    message: '',
    requirements: '',
    scheduledDate: '',
    followUpDate: '',
    followUpTime: '',
    followUpNotes: '',
    notes: '',
    status: 'Active',
    assigned: '',
  };
};

export const ContactFormModal: React.FC<ContactFormModalProps> = ({
  open,
  editingContact,
  currentUserName,
  employeeOptions,
  saving,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<ContactFormPayload>(() =>
    buildInitialForm(editingContact, currentUserName)
  );
  const [fullNameInput, setFullNameInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const init = buildInitialForm(editingContact, currentUserName);
    setForm(init);
    setFullNameInput(
      editingContact ? editingContact.name : ''
    );
    setErrors({});
  }, [open, editingContact, currentUserName]);

  if (!open) return null;

  const updateField = <K extends keyof ContactFormPayload>(key: K, value: ContactFormPayload[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateAndSubmit = async (addAnother: boolean) => {
    const trimmedName = fullNameInput.trim();
    const trimmedEmail = form.email.trim();
    const nextErrors: Record<string, string> = {};

    if (!trimmedName) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const parts = trimmedName.split(/\s+/);
    const payload: ContactFormPayload = {
      ...form,
      firstName: parts[0] || trimmedName,
      lastName: parts.slice(1).join(' '),
      email: trimmedEmail,
      phone: form.phone.trim(),
      alternatePhone: form.alternatePhone.trim(),
      company: form.company.trim(),
      serviceDomain: form.serviceDomain || 'General Inquiry',
      category: form.category || 'Client Inquiry',
      source: form.source || 'CRM',
      assigned: form.assigned || currentUserName,
    };

    const ok = await onSave(payload, editingContact?.id || null, addAnother);
    if (ok && addAnother) {
      setForm(buildInitialForm(null, currentUserName));
      setFullNameInput('');
      setErrors({});
    }
  };

  const allServices = Array.from(
    new Set([
      ...SERVICE_DOMAIN_OPTIONS,
      ...(form.serviceDomain ? [form.serviceDomain] : []),
    ])
  );

  return (
    <ModalPortal>
      <div
        {...backdropCloseProps(onClose)}
        className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                <UserPlus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
                  {editingContact ? 'Edit Contact Record' : 'Add New Contact'}
                </h2>
                <p className="text-[11px] text-[var(--text-secondary)] m-0">
                  {editingContact
                    ? `Updating ${editingContact.name} (${editingContact.contactCode})`
                    : 'Capture client inquiries, communication details, and scheduled follow-ups.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close contact form"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Form Body */}
          <div className="p-6 overflow-y-auto space-y-6 text-xs">
            {/* Section A: Basic Contact Information */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                <Mail className="w-3.5 h-3.5" />
                Section A — Basic Contact Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullNameInput}
                    onChange={(e) => {
                      setFullNameInput(e.target.value);
                      if (errors.fullName) {
                        setErrors((p) => {
                          const next = { ...p };
                          delete next.fullName;
                          return next;
                        });
                      }
                    }}
                    placeholder="Enter full name"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)] ${
                      errors.fullName ? 'border-rose-500' : 'border-[var(--border-color)]'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="text-[11px] text-rose-400 mt-1">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Email Address <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="Enter email address"
                    className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)] ${
                      errors.email ? 'border-rose-500' : 'border-[var(--border-color)]'
                    }`}
                  />
                  {errors.email && (
                    <p className="text-[11px] text-rose-400 mt-1">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="Enter mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Alternate Number / Company
                  </label>
                  <input
                    type="text"
                    value={form.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    placeholder="Enter company or alternate phone"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>
            </section>

            {/* Section B: Service Information */}
            <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                <Phone className="w-3.5 h-3.5" />
                Section B — Service Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Service / Project Type
                  </label>
                  <select
                    value={form.serviceDomain}
                    onChange={(e) => updateField('serviceDomain', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">Select service / domain</option>
                    {allServices.map((svc) => (
                      <option key={svc} value={svc}>
                        {svc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Industry / Business Domain
                  </label>
                  <input
                    type="text"
                    value={form.domain}
                    onChange={(e) => updateField('domain', e.target.value)}
                    placeholder="Enter business domain"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Contact Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">Select contact category</option>
                    {CONTACT_CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Contact Source
                  </label>
                  <select
                    value={form.source}
                    onChange={(e) => updateField('source', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">Select contact source</option>
                    {CONTACT_SOURCE_OPTIONS.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Section C: Inquiry Details */}
            <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                <MessageSquare className="w-3.5 h-3.5" />
                Section C — Inquiry Details
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Message
                  </label>
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={(e) => updateField('message', e.target.value)}
                    placeholder="Enter contact message or inquiry details"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)] resize-y"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Additional Requirements / Scope
                  </label>
                  <textarea
                    rows={2}
                    value={form.requirements}
                    onChange={(e) => updateField('requirements', e.target.value)}
                    placeholder="Enter project requirements or additional description"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)] resize-y"
                  />
                </div>
              </div>
            </section>

            {/* Section D: Scheduling */}
            <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                <Calendar className="w-3.5 h-3.5" />
                Section D — Scheduling & Follow-Up
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Scheduled Date
                  </label>
                  <DatePickerField
                    value={form.scheduledDate}
                    onChange={(v) => updateField('scheduledDate', v)}
                    placeholder="Enter scheduled date"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Follow-Up Date
                  </label>
                  <DatePickerField
                    value={form.followUpDate}
                    onChange={(v) => updateField('followUpDate', v)}
                    placeholder="Enter follow-up date"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Follow-Up / Scheduling Notes
                  </label>
                  <input
                    type="text"
                    value={form.followUpNotes}
                    onChange={(e) => updateField('followUpNotes', e.target.value)}
                    placeholder="Enter scheduling or follow-up notes"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>
            </section>

            {/* Section E: Status & Classification */}
            <section className="space-y-3 pt-4 border-t border-[var(--border-color)]">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                <ShieldCheck className="w-3.5 h-3.5" />
                Section E — Status & Assignment
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Contact Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value as ContactStatus)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">Select contact status</option>
                    {CONTACT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Assigned Employee
                  </label>
                  <select
                    value={form.assigned}
                    onChange={(e) => updateField('assigned', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">Select assigned employee</option>
                    {employeeOptions.map((emp) => (
                      <option key={emp} value={emp}>
                        {emp}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Internal Remarks
                  </label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="Enter internal contact remarks"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Footer Buttons */}
          <div className="px-6 py-4 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            {!editingContact && (
              <button
                type="button"
                disabled={saving}
                onClick={() => validateAndSubmit(true)}
                className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-xs font-semibold text-[var(--color-primary)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                Save & Add Another
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => validateAndSubmit(false)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving
                ? 'Saving...'
                : editingContact
                ? 'Update Contact'
                : 'Save Contact'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
