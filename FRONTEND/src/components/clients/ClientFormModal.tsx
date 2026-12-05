import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  FileText,
  Globe,
  MapPin,
  Plus,
  Star,
  Upload,
  User,
  X,
} from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  ALL_COUNTRIES,
  CLIENT_CATEGORIES,
  CLIENT_STATUSES,
  COMPANY_SIZES,
  COMPANY_TYPES,
  ClientRecord,
  DEFAULT_SERVICE_OFFERINGS,
  INDUSTRIES,
  SOURCES,
} from './clientTypes';

interface ClientFormModalProps {
  open: boolean;
  editing: ClientRecord | null;
  currentUserName: string;
  employeeOptions: string[];
  services: any[];
  saving: boolean;
  onClose: () => void;
  onSave: (
    payload: Record<string, any>,
    pendingFiles: File[],
    editingId?: string,
    addAnother?: boolean
  ) => Promise<boolean>;
}

export const ClientFormModal: React.FC<ClientFormModalProps> = ({
  open,
  editing,
  currentUserName,
  employeeOptions,
  services,
  saving,
  onClose,
  onSave,
}) => {
  const [formCode, setFormCode] = useState('');
  const [formType, setFormType] = useState<'Individual' | 'Company'>('Company');

  // Basic Info
  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formName, setFormName] = useState('');
  const [formGender, setFormGender] = useState('');
  const [formDob, setFormDob] = useState('');

  // Business Info
  const [formCompanyName, setFormCompanyName] = useState('');
  const [formContactPerson, setFormContactPerson] = useState('');
  const [formCompanyType, setFormCompanyType] = useState('');
  const [formCompanySize, setFormCompanySize] = useState('');
  const [formIndustry, setFormIndustry] = useState('');
  const [formGST, setFormGST] = useState('');
  const [formRegNo, setFormRegNo] = useState('');

  // Contact Details
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAltPhone, setFormAltPhone] = useState('');
  const [formWebsite, setFormWebsite] = useState('');

  // Address Info
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formCountry, setFormCountry] = useState('');
  const [formPostalCode, setFormPostalCode] = useState('');
  const [formBillingAddress, setFormBillingAddress] = useState('');

  // Classification
  const [formStatus, setFormStatus] = useState<ClientRecord['status'] | ''>('');
  const [formCategory, setFormCategory] = useState('');
  const [formRating, setFormRating] = useState<number>(5);
  const [formAssigned, setFormAssigned] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formFollowUp, setFormFollowUp] = useState('');

  // Additional Info
  const [formServices, setFormServices] = useState<string[]>([]);
  const [formFeedback, setFormFeedback] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resetForm = () => {
    setFormCode(`CL-${Math.floor(1000 + Math.random() * 9000)}`);
    setFormType('Company');
    setFormFirstName('');
    setFormLastName('');
    setFormName('');
    setFormGender('');
    setFormDob('');
    setFormCompanyName('');
    setFormContactPerson('');
    setFormCompanyType('');
    setFormCompanySize('');
    setFormIndustry('');
    setFormGST('');
    setFormRegNo('');
    setFormEmail('');
    setFormPhone('');
    setFormAltPhone('');
    setFormWebsite('');
    setFormCity('');
    setFormState('');
    setFormCountry('');
    setFormPostalCode('');
    setFormBillingAddress('');
    setFormStatus('');
    setFormCategory('');
    setFormRating(5);
    setFormAssigned('');
    setFormSource('');
    setFormFollowUp('');
    setFormServices([]);
    setFormFeedback('');
    setFormNotes('');
    setPendingFiles([]);
    setErrorMsg('');
  };

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setPendingFiles([]);
    if (editing) {
      setFormCode(editing.clientCode || `CL-${Math.floor(1000 + Math.random() * 9000)}`);
      setFormType(editing.clientType || 'Company');
      const parts = String(editing.name || '').trim().split(/\s+/);
      setFormFirstName(editing.firstName || parts[0] || '');
      setFormLastName(editing.lastName || parts.slice(1).join(' ') || '');
      setFormName(editing.name || '');
      setFormGender(editing.gender || '');
      setFormDob(editing.dateOfBirth || '');
      setFormCompanyName(editing.companyName || '');
      setFormContactPerson(editing.contactPerson || '');
      setFormCompanyType(editing.companyType || 'Private Limited');
      setFormCompanySize(editing.companySize || '11–50');
      setFormIndustry(editing.industry || 'IT / Software');
      setFormGST(editing.gstNumber || '');
      setFormRegNo(editing.registrationNumber || '');
      setFormEmail(editing.email || '');
      setFormPhone(editing.phone || '');
      setFormAltPhone(editing.alternatePhone || '');
      setFormWebsite(editing.website || '');

      const locParts = String(editing.location || '').split(',').map((s) => s.trim()).filter(Boolean);
      setFormCity(editing.city || (locParts.length >= 2 ? locParts[0] : '') || '');
      setFormState(editing.state || (locParts.length >= 3 ? locParts[1] : '') || '');
      setFormCountry(editing.country || locParts[locParts.length - 1] || 'India');
      setFormPostalCode(editing.postalCode || '');
      setFormBillingAddress(editing.billingAddress || '');

      setFormStatus(editing.status || 'Active');
      setFormCategory(editing.category || 'Retainer');
      setFormRating(typeof editing.rating === 'number' ? editing.rating : 5);
      setFormAssigned(editing.assignedEmployee || currentUserName);
      setFormSource(editing.source || 'Website');
      setFormFollowUp(editing.followUpDate || '');
      setFormServices(Array.isArray(editing.servicesPurchased) ? editing.servicesPurchased : []);
      setFormFeedback(editing.feedback || '');
      setFormNotes(editing.notes || '');
    } else {
      resetForm();
    }
  }, [open, editing, currentUserName]);

  if (!open) return null;

  const serviceList = Array.from(new Set([...DEFAULT_SERVICE_OFFERINGS, ...services.map((s) => s.name).filter(Boolean)]));

  const handleIndividualNameChange = (first: string, last: string, display: string) => {
    setFormFirstName(first);
    setFormLastName(last);
    if (display !== undefined) {
      setFormName(display);
    }
  };

  const submitForm = async (addAnother = false) => {
    setErrorMsg('');
    const computedIndividualName = `${formFirstName.trim()} ${formLastName.trim()}`.trim();
    const effectiveName =
      formType === 'Individual'
        ? formName.trim() || computedIndividualName
        : formName.trim() || formCompanyName.trim();

    if (!effectiveName) {
      setErrorMsg(
        formType === 'Individual'
          ? 'Please enter the client name (First/Last or Display Name).'
          : 'Please enter the Company Name or Display Name.'
      );
      return;
    }
    if (formEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim())) {
      setErrorMsg('Please enter a valid primary email address.');
      return;
    }

    const composedLocation = [formCity.trim(), formState.trim(), formCountry.trim()].filter(Boolean).join(', ');

    const payload: Record<string, any> = {
      clientCode: formCode,
      clientType: formType,
      name: effectiveName,
      firstName: formType === 'Individual' ? formFirstName.trim() : undefined,
      lastName: formType === 'Individual' ? formLastName.trim() : undefined,
      gender: formType === 'Individual' && formGender ? formGender : undefined,
      dateOfBirth: formType === 'Individual' && formDob ? formDob : undefined,
      companyName:
        formType === 'Company'
          ? formCompanyName.trim() || effectiveName
          : formCompanyName.trim() || effectiveName,
      companyType: formType === 'Company' ? formCompanyType || undefined : undefined,
      companySize: formType === 'Company' ? formCompanySize || undefined : undefined,
      registrationNumber: formType === 'Company' ? formRegNo.trim() : undefined,
      contactPerson: formContactPerson.trim(),
      email: formEmail.trim(),
      phone: formPhone.trim(),
      alternatePhone: formAltPhone.trim(),
      website: formWebsite.trim(),
      industry: formIndustry || 'IT / Software',
      gstNumber: formType === 'Company' ? formGST.trim() : '',
      billingAddress: formBillingAddress.trim(),
      location: composedLocation || formCountry.trim() || 'India',
      city: formCity.trim(),
      state: formState.trim(),
      country: formCountry.trim() || 'India',
      postalCode: formPostalCode.trim(),
      category: formCategory || 'Retainer',
      source: formSource || 'Website',
      assignedEmployee: formAssigned || currentUserName,
      status: formStatus || 'Active',
      notes: formNotes.trim(),
      feedback: formFeedback.trim(),
      rating: formRating,
      servicesPurchased: formServices,
      followUpDate: formFollowUp,
    };

    const ok = await onSave(payload, pendingFiles, editing?.id, addAnother);
    if (ok && addAnother && !editing) {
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
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  {formCode}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {editing ? 'Update Client Record' : 'Register New Client Account'}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                {editing ? `Edit Client — ${editing.name}` : 'Add Client'}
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
            {errorMsg && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[var(--color-danger)] font-semibold">
                {errorMsg}
              </div>
            )}

            {/* SECTION A: CLIENT TYPE */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section A • Client Type
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormType('Company')}
                  className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                    formType === 'Company'
                      ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]/40'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)]">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">Business / Corporate</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Companies, enterprises &amp; organizations with GST &amp; billing profiles
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormType('Individual')}
                  className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                    formType === 'Individual'
                      ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--text-primary)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]/40'
                  }`}
                >
                  <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--color-primary)]">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">Individual Client</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      Founders, solo consultants &amp; personal client engagements
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* SECTION B: BASIC / CORPORATE INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section B • {formType === 'Individual' ? 'Basic Information' : 'Company & Business Information'}
              </div>

              {formType === 'Individual' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">First Name *</label>
                    <input
                      value={formFirstName}
                      onChange={(e) => {
                        const f = e.target.value;
                        const autoDisplay = `${f} ${formLastName}`.trim();
                        handleIndividualNameChange(f, formLastName, autoDisplay);
                      }}
                      placeholder="Enter your first name"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Last Name</label>
                    <input
                      value={formLastName}
                      onChange={(e) => {
                        const l = e.target.value;
                        const autoDisplay = `${formFirstName} ${l}`.trim();
                        handleIndividualNameChange(formFirstName, l, autoDisplay);
                      }}
                      placeholder="Enter your last name"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Display Name *</label>
                    <input
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Enter display name"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Gender (Optional)</label>
                    <select
                      value={formGender}
                      onChange={(e) => setFormGender(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    >
                      <option value="">Select your gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Date of Birth</label>
                    <DatePickerField
                      value={formDob}
                      onChange={setFormDob}
                      placeholder="Enter date of birth"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Industry / Domain</label>
                    <select
                      value={formIndustry}
                      onChange={(e) => setFormIndustry(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    >
                      <option value="">Select industry</option>
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Company Name *</label>
                    <input
                      value={formCompanyName}
                      onChange={(e) => {
                        setFormCompanyName(e.target.value);
                        if (!editing || formName === editing.companyName) {
                          setFormName(e.target.value);
                        }
                      }}
                      placeholder="Enter company name"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Account Display Name *</label>
                    <input
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Enter account display name"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Business Contact Person</label>
                    <input
                      value={formContactPerson}
                      onChange={(e) => setFormContactPerson(e.target.value)}
                      placeholder="Enter business contact person"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Company Type</label>
                    <select
                      value={formCompanyType}
                      onChange={(e) => setFormCompanyType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    >
                      <option value="">Select company type</option>
                      {COMPANY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Industry</label>
                    <select
                      value={formIndustry}
                      onChange={(e) => setFormIndustry(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    >
                      <option value="">Select industry</option>
                      {INDUSTRIES.map((ind) => (
                        <option key={ind} value={ind}>
                          {ind}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">GST / Tax Number</label>
                    <input
                      value={formGST}
                      onChange={(e) => setFormGST(e.target.value)}
                      placeholder="Enter GST / tax number"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-mono text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Company Size</label>
                    <select
                      value={formCompanySize}
                      onChange={(e) => setFormCompanySize(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    >
                      <option value="">Select company size</option>
                      {COMPANY_SIZES.map((s) => (
                        <option key={s} value={s}>
                          {s} employees
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                      Business Registration / CIN (Optional)
                    </label>
                    <input
                      value={formRegNo}
                      onChange={(e) => setFormRegNo(e.target.value)}
                      placeholder="Enter business registration / CIN"
                      className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SECTION C: CONTACT DETAILS */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section C • Contact Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Primary Email</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="Enter primary email"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Phone Number</label>
                  <input
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="Enter phone number"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Alternate Phone</label>
                  <input
                    value={formAltPhone}
                    onChange={(e) => setFormAltPhone(e.target.value)}
                    placeholder="Enter alternate phone number"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Website</label>
                  <input
                    value={formWebsite}
                    onChange={(e) => setFormWebsite(e.target.value)}
                    placeholder="Enter website URL"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION D: ADDRESS INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section D • Address Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">City</label>
                  <input
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="Enter city"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">State / Region</label>
                  <input
                    value={formState}
                    onChange={(e) => setFormState(e.target.value)}
                    placeholder="Enter state / region"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Country</label>
                  <select
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select country</option>
                    {Array.from(new Set([...(formCountry ? [formCountry] : []), ...ALL_COUNTRIES])).map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Postal Code</label>
                  <input
                    value={formPostalCode}
                    onChange={(e) => setFormPostalCode(e.target.value)}
                    placeholder="Enter postal code"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Street / Billing Address
                  </label>
                  <input
                    value={formBillingAddress}
                    onChange={(e) => setFormBillingAddress(e.target.value)}
                    placeholder="Enter street / billing address"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION E: CLIENT CLASSIFICATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section E • Classification &amp; Ownership
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as ClientRecord['status'] | '')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select client status</option>
                    {CLIENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select client category</option>
                    {CLIENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Employee</label>
                  <select
                    value={formAssigned}
                    onChange={(e) => setFormAssigned(e.target.value)}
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
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Source</label>
                  <select
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  >
                    <option value="">Select client source</option>
                    {SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-up Reminder</label>
                  <DatePickerField
                    value={formFollowUp}
                    onChange={setFormFollowUp}
                    placeholder="Enter follow-up reminder"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Client Rating ({formRating}/5)
                  </label>
                  <div className="h-[34px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormRating(star)}
                        className="cursor-pointer transition-transform hover:scale-110"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= formRating
                              ? 'text-[var(--color-highlight)] fill-[var(--color-highlight)]'
                              : 'text-[var(--text-tertiary)]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION F: SERVICES & ADDITIONAL INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section F • Services, Notes &amp; Documents
              </div>

              <div>
                <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">Services Purchased</label>
                <div className="flex flex-wrap gap-2">
                  {serviceList.map((srv) => {
                    const active = formServices.includes(srv);
                    return (
                      <button
                        key={srv}
                        type="button"
                        onClick={() =>
                          setFormServices((prev) => (active ? prev.filter((x) => x !== srv) : [...prev, srv]))
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                            : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{srv}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                    Client Feedback (AI Sentiment Input)
                  </label>
                  <textarea
                    rows={2}
                    value={formFeedback}
                    onChange={(e) => setFormFeedback(e.target.value)}
                    placeholder="Enter client feedback"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Internal Notes</label>
                  <textarea
                    rows={2}
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="Enter internal notes"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-[var(--text-secondary)]">Supporting Documents</label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)] text-[var(--color-primary)] font-semibold cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Attach Files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files ? Array.from(e.target.files) : [];
                      if (files.length > 0) setPendingFiles((p) => [...p, ...files]);
                      e.target.value = '';
                    }}
                  />
                </div>
                {pendingFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingFiles.map((f, i) => (
                      <span
                        key={`${f.name}-${i}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      >
                        <FileText className="w-3 h-3 text-[var(--color-primary)]" />
                        <span className="truncate max-w-[160px]">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => setPendingFiles((p) => p.filter((_, idx) => idx !== i))}
                          className="text-[var(--text-secondary)] hover:text-[var(--color-danger)] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 bg-[var(--bg-card)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            {!editing && (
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
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Client'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};

export default ClientFormModal;
