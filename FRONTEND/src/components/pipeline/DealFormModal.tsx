import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ModalPortal, { backdropCloseProps } from '../ModalPortal';
import DatePickerField from '../DatePickerField';
import {
  DealPriority,
  DealRecord,
  DEFAULT_OWNERS,
  PRIORITIES,
  SOURCES,
  STAGES,
  StageName,
} from './pipelineTypes';

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

const DEFAULT_SERVICE_OFFERINGS = [
  'Website Development',
  'Full-Stack Web Application',
  'Mobile App Development',
  'E-Commerce Platform',
  'AI & Automation Solutions',
  'UI/UX Design',
  'CRM / Enterprise BMS',
  'Digital Marketing & SEO',
];

export default function DealFormModal({
  open,
  editing,
  presetStage,
  currentUserName,
  leads,
  clients,
  services,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: DealRecord | null;
  presetStage: StageName;
  currentUserName: string;
  leads: any[];
  clients: any[];
  services: any[];
  onClose: () => void;
  onSave: (payload: Partial<DealRecord>, editingId?: string) => Promise<void>;
}) {
  const [dealCode, setDealCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [value, setValue] = useState('50000');
  const [source, setSource] = useState('');
  const [stage, setStage] = useState<StageName | ''>(presetStage || '');

  const [leadName, setLeadName] = useState('');
  const [clientName, setClientName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [salesOwner, setSalesOwner] = useState('');
  const [priority, setPriority] = useState<DealPriority | ''>('');
  const [expectedClosingDate, setExpectedClosingDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 21)));
  const [probability, setProbability] = useState('40');
  const [competitor, setCompetitor] = useState('');

  const [nextFollowUp, setNextFollowUp] = useState(toDateInput(new Date(Date.now() + 86400000 * 2)));
  const [followUpTime, setFollowUpTime] = useState('11:00');
  const [notes, setNotes] = useState('');
  const [lostReason, setLostReason] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setDealCode(editing.dealCode || '');
      setTitle(editing.title || '');
      setDescription(editing.description || '');
      setValue(String(editing.value ?? 0));
      setSource(editing.source || 'Website');
      setStage(editing.stage || 'New Inquiry');

      setLeadName(editing.leadName || '');
      setClientName(editing.clientName || '');
      setServiceName(editing.serviceName || '');
      setContactPerson(editing.contactPerson || '');
      setEmail(editing.email || '');
      setPhone(editing.phone || '');

      setSalesOwner(editing.salesOwner || currentUserName);
      setPriority(editing.priority || 'Medium');
      setExpectedClosingDate(editing.expectedClosingDate || toDateInput());
      setProbability(String(editing.probability ?? 40));
      setCompetitor(editing.competitor || '');

      setNextFollowUp(editing.nextFollowUp || '');
      setFollowUpTime(editing.followUpTime || '11:00');
      setNotes(editing.notes || '');
      setLostReason(editing.lostReason || '');
    } else {
      setDealCode(`DL-${Math.floor(1000 + Math.random() * 9000)}`);
      setTitle('');
      setDescription('');
      setValue('50000');
      setSource('');
      setStage(presetStage || '');

      setLeadName('');
      setClientName('');
      setServiceName('');
      setContactPerson('');
      setEmail('');
      setPhone('');

      setSalesOwner('');
      setPriority('');
      setExpectedClosingDate(toDateInput(new Date(Date.now() + 86400000 * 21)));
      setProbability('40');
      setCompetitor('');

      setNextFollowUp(toDateInput(new Date(Date.now() + 86400000 * 2)));
      setFollowUpTime('11:00');
      setNotes('');
      setLostReason('');
    }
  }, [open, editing, presetStage, currentUserName]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Deal Title is required.');
      return;
    }
    if (stage === 'Lost' && !lostReason.trim()) {
      setError('Lost Reason is required when marking a deal as Lost.');
      return;
    }
    setSaving(true);
    try {
      await onSave(
        {
          dealCode,
          title: title.trim(),
          leadName,
          clientName: clientName || leadName,
          serviceName,
          contactPerson: contactPerson.trim(),
          email: email.trim(),
          phone: phone.trim(),
          value: Number(value) || 0,
          salesOwner: salesOwner || currentUserName,
          stage: (stage || 'New Inquiry') as StageName,
          priority: (priority || 'Medium') as DealPriority,
          expectedClosingDate,
          probability: stage === 'Won' ? 100 : stage === 'Lost' ? 0 : Number(probability) || 0,
          source: source || 'Website',
          competitor: competitor.trim(),
          description: description.trim(),
          nextFollowUp,
          followUpTime,
          notes: notes.trim(),
          lostReason: lostReason.trim(),
        },
        editing?.id
      );
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not save deal.');
    } finally {
      setSaving(false);
    }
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
              <span className="font-mono text-[11px] font-bold text-[var(--color-primary)]">{dealCode}</span>
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                {editing ? 'Edit Sales Deal' : 'Add New Sales Deal'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[var(--color-danger)]">
                {error}
              </div>
            )}

            {/* SECTION A: DEAL INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section A • Deal Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Deal Title *</label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter deal title"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Deal Value (INR)</label>
                  <input placeholder="Enter deal value"
                    type="number"
                    min="0"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Pipeline Stage</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as StageName | '')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select pipeline stage</option>
                    {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Deal Source</label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select deal source</option>
                    {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Service Offering</label>
                  <select
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select service offering</option>
                    {Array.from(
                      new Set([
                        ...services.map((s) => s.name).filter(Boolean),
                        ...DEFAULT_SERVICE_OFFERINGS,
                      ])
                    ).map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Deal Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter deal description"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION B: CUSTOMER INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section B • Customer Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Existing Client / Company</label>
                  <select
                    value={clientName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setClientName(val);
                      const found = clients.find((c) => c.name === val);
                      if (found) {
                        if (!contactPerson && found.contactPerson) setContactPerson(found.contactPerson);
                        if (!email && found.email) setEmail(found.email);
                        if (!phone && found.phone) setPhone(found.phone);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select existing client / company</option>
                    {clients.map((c) => <option key={c.id} value={c.name}>{c.companyName || c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Linked Lead</label>
                  <select
                    value={leadName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLeadName(val);
                      const found = leads.find((l) => (l.title || l.name) === val);
                      if (found) {
                        if (!email && found.email) setEmail(found.email);
                        if (!phone && found.phone) setPhone(found.phone);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select linked lead</option>
                    {leads.map((l) => <option key={l.id} value={l.title || l.name}>{l.title || l.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Contact Person</label>
                  <input placeholder="Enter contact person" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Email</label>
                  <input placeholder="Enter email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Phone Number</label>
                  <input placeholder="Enter phone number" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
              </div>
            </div>

            {/* SECTION C: SALES INFORMATION */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section C • Sales Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Assigned Salesperson</label>
                  <select
                    value={salesOwner}
                    onChange={(e) => setSalesOwner(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select assigned salesperson</option>
                    {Array.from(new Set([currentUserName, ...DEFAULT_OWNERS])).map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as DealPriority | '')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="">Select priority</option>
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Expected Closing Date</label>
                  <DatePickerField placeholder="Enter expected closing date" value={expectedClosingDate} onChange={setExpectedClosingDate} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Win Probability (%)</label>
                  <input placeholder="Enter win probability" type="number" min="0" max="100" value={probability} onChange={(e) => setProbability(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Competitor (optional)</label>
                  <input placeholder="Enter competitor" value={competitor} onChange={(e) => setCompetitor(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
              </div>
            </div>

            {/* SECTION D: FOLLOW-UP */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-color)] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                Section D • Follow-Up &amp; Notes
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Next Follow-Up Date</label>
                  <DatePickerField placeholder="Enter next follow-up date" value={nextFollowUp} onChange={setNextFollowUp} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Time</label>
                  <input type="time" value={followUpTime} onChange={(e) => setFollowUpTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1">Follow-Up Notes</label>
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Enter follow-up notes" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                </div>
              </div>
            </div>

            {stage === 'Lost' && (
              <div>
                <label className="block font-semibold text-[var(--color-danger)] mb-1">Lost Reason *</label>
                <input value={lostReason} onChange={(e) => setLostReason(e.target.value)} placeholder="Enter lost reason" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-rose-500/40 text-xs text-[var(--text-primary)]" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-color)]">
              <button type="button" onClick={onClose} className="crm-btn-secondary px-4 py-2 text-xs">Cancel</button>
              <button type="submit" disabled={saving} className="crm-btn-primary px-5 py-2 text-xs">
                {saving ? 'Saving...' : 'Save Deal'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
