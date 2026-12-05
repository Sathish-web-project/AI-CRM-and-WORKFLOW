import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  FileText,
  Globe,
  History,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Sparkles,
  Star,
  Target,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { formatINR, resolveMediaUrl } from '../../utils/rbac';
import {
  CLIENT_STATUSES,
  ClientProfileTab,
  ClientRecord,
  ClientRelatedData,
  DEFAULT_SERVICE_OFFERINGS,
  buildClientTimeline,
  extractCountry,
  formatShortDate,
  getInitials,
  matchesClientRecord,
  statusBadgeClasses,
} from './clientTypes';

interface ClientProfileViewProps {
  client: ClientRecord;
  related: ClientRelatedData;
  aiInsights: any;
  loadingAI: boolean;
  onBack: () => void;
  onCloseAI: () => void;
  onRunAIInsights: (client: ClientRecord) => void;
  onEdit: (client: ClientRecord) => void;
  onRequestStatusChange: (client: ClientRecord, nextStatus: ClientRecord['status']) => void;
  onUpdateRating: (client: ClientRecord, rating: number) => Promise<void>;
  onToggleService: (client: ClientRecord, srvName: string) => Promise<void>;
  onUploadDocuments: (client: ClientRecord, files: FileList) => Promise<void>;
  onLogCommunication: (client: ClientRecord, channel: string, summary: string) => Promise<void>;
  onQuickActionNavigate?: (modulePage: string) => void;
}

export const ClientProfileView: React.FC<ClientProfileViewProps> = ({
  client,
  related,
  aiInsights,
  loadingAI,
  onBack,
  onCloseAI,
  onRunAIInsights,
  onEdit,
  onRequestStatusChange,
  onUpdateRating,
  onToggleService,
  onUploadDocuments,
  onLogCommunication,
  onQuickActionNavigate,
}) => {
  const [profileTab, setProfileTab] = useState<ClientProfileTab>('overview');
  const [commChannel, setCommChannel] = useState('Call');
  const [commSummary, setCommSummary] = useState('');
  const [loggingComm, setLoggingComm] = useState(false);
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const docRef = useRef<HTMLInputElement | null>(null);

  // Filter real related records
  const clientRelated = useMemo<ClientRelatedData>(() => {
    const clientLeads = related.leads.filter((l) =>
      matchesClientRecord(`${l.name || ''} ${l.company || ''} ${l.email || ''} ${l.title || ''}`, client)
    );
    const clientContacts = related.contacts.filter((ct) =>
      matchesClientRecord(
        `${ct.firstName || ''} ${ct.lastName || ''} ${ct.company || ''} ${ct.email || ''}`,
        client
      )
    );
    const clientMeetings = related.meetings.filter((m) =>
      matchesClientRecord(`${m.relatedClient || ''} ${m.clientName || ''} ${m.title || ''}`, client)
    );
    const clientProjects = related.projects.filter((p) =>
      matchesClientRecord(`${p.client || ''} ${p.clientName || ''} ${p.name || ''}`, client)
    );
    const clientTasks = related.tasks.filter((t) =>
      matchesClientRecord(`${t.relatedClient || ''} ${t.company || ''} ${t.title || ''}`, client)
    );
    const clientInvoices = related.invoices.filter((i) =>
      matchesClientRecord(`${i.clientName || ''} ${i.companyName || ''}`, client)
    );
    const clientPayments = related.payments.filter((p) =>
      matchesClientRecord(`${p.clientName || ''} ${p.companyName || ''}`, client)
    );

    return {
      leads: clientLeads,
      contacts: clientContacts,
      meetings: clientMeetings,
      projects: clientProjects,
      tasks: clientTasks,
      services: related.services,
      invoices: clientInvoices,
      payments: clientPayments,
    };
  }, [client, related]);

  const timelineEvents = useMemo(
    () => buildClientTimeline(client, clientRelated),
    [client, clientRelated]
  );

  const totalBilled = useMemo(
    () => clientRelated.invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0),
    [clientRelated.invoices]
  );
  const totalPaid = useMemo(
    () =>
      clientRelated.payments
        .filter((p) => !p.status || p.status === 'Successful' || p.status === 'Completed' || p.status === 'Paid')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [clientRelated.payments]
  );

  const profileTabs: Array<{ id: ClientProfileTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'contact', label: 'Contact & Business' },
    { id: 'leads', label: `Leads (${clientRelated.leads.length})` },
    { id: 'contacts', label: `Contacts (${clientRelated.contacts.length})` },
    { id: 'projects', label: `Projects (${clientRelated.projects.length})` },
    { id: 'meetings', label: `Meetings (${clientRelated.meetings.length})` },
    { id: 'tasks', label: `Tasks (${clientRelated.tasks.length})` },
    { id: 'services', label: `Services (${(client.servicesPurchased || []).length})` },
    { id: 'invoices', label: `Invoices (${clientRelated.invoices.length})` },
    { id: 'payments', label: `Payments (${clientRelated.payments.length})` },
    { id: 'documents', label: `Documents (${(client.documents || []).length})` },
    { id: 'communications', label: `Communications (${(client.communications || []).length})` },
    { id: 'timeline', label: `Timeline (${timelineEvents.length})` },
  ];

  const allServicesList = useMemo(
    () => Array.from(new Set([...DEFAULT_SERVICE_OFFERINGS, ...related.services.map((s) => s.name).filter(Boolean)])),
    [related.services]
  );

  const ratingVal = typeof client.rating === 'number' && client.rating > 0 ? client.rating : 0;

  return (
    <div className="space-y-5 animate-fade-in pb-10">
      {/* Top Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--color-primary)] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Client Directory
        </button>
        <div className="text-[11px] text-[var(--text-secondary)] hidden sm:block">
          Account Created: <span className="font-semibold text-[var(--text-primary)]">{formatShortDate(client.createdAt)}</span>
        </div>
      </div>

      {/* 360° CLIENT HERO CARD */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center font-bold text-lg shrink-0">
              {getInitials(client.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-[var(--color-primary)]">{client.clientCode}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[10px] font-semibold text-[var(--text-secondary)]">
                  {client.clientType === 'Individual' ? (
                    <User className="w-2.5 h-2.5" />
                  ) : (
                    <Building2 className="w-2.5 h-2.5" />
                  )}
                  {client.clientType === 'Company' ? 'Business / Corporate' : 'Individual'}
                </span>
                <select
                  value={client.status}
                  aria-label="Change client status"
                  onChange={(e) => onRequestStatusChange(client, e.target.value as ClientRecord['status'])}
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${statusBadgeClasses(client.status)}`}
                >
                  {CLIENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1 truncate">
                {client.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] mt-1">
                {client.clientType === 'Company' && client.companyName && client.companyName !== client.name && (
                  <span className="font-medium text-[var(--text-primary)]">{client.companyName}</span>
                )}
                <span>{client.industry || 'General'}</span>
                <span>•</span>
                <span>{extractCountry(client)}</span>
                <span>•</span>
                <span>Owner: {client.assignedEmployee || 'Admin'}</span>
                <span>•</span>
                <span
                  className="inline-flex items-center gap-0.5"
                  aria-label={ratingVal ? `Rated ${ratingVal} out of 5` : 'Unrated'}
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => onUpdateRating(client, star)}
                      title={`Set rating to ${star} star${star > 1 ? 's' : ''}`}
                      className="cursor-pointer hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          star <= ratingVal
                            ? 'text-[var(--color-highlight)] fill-[var(--color-highlight)]'
                            : 'text-[var(--text-tertiary)]'
                        }`}
                      />
                    </button>
                  ))}
                  {ratingVal === 0 && <span className="ml-1 text-[10px] text-[var(--text-tertiary)]">Unrated</span>}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingAI}
              onClick={() => onRunAIInsights(client)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-semibold transition cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {loadingAI ? 'Analyzing...' : 'AI Client Insights'}
            </button>
            <button
              type="button"
              onClick={() => onEdit(client)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Client
            </button>
          </div>
        </div>

        {/* Quick Module Actions Bar */}
        {onQuickActionNavigate && (
          <div className="pt-4 border-t border-[var(--border-color)] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] mr-1">Quick Actions:</span>
            <button
              type="button"
              onClick={() => onQuickActionNavigate('meetings')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[var(--text-primary)] font-medium cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Create Meeting
            </button>
            <button
              type="button"
              onClick={() => onQuickActionNavigate('tasks')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[var(--text-primary)] font-medium cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Create Task
            </button>
            <button
              type="button"
              onClick={() => onQuickActionNavigate('projects-all')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[var(--text-primary)] font-medium cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Create Project
            </button>
            <button
              type="button"
              onClick={() => onQuickActionNavigate('invoice')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 text-[var(--text-primary)] font-medium cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Create Invoice
            </button>
          </div>
        )}
      </div>

      {/* AI INSIGHTS CALLOUT */}
      {aiInsights && (
        <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-5 space-y-2.5 text-xs">
          <div className="flex justify-between items-center gap-2">
            <strong className="text-[var(--text-primary)] text-sm flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--color-primary)]" />
              AI Client Insights &amp; Sentiment ({aiInsights.sentiment})
            </strong>
            <button
              type="button"
              onClick={onCloseAI}
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[var(--text-primary)] leading-relaxed">{aiInsights.summary}</p>
          {Array.isArray(aiInsights.insights) && aiInsights.insights.length > 0 && (
            <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
              {aiInsights.insights.map((ins: string, idx: number) => (
                <li key={idx}>{ins}</li>
              ))}
            </ul>
          )}
          {aiInsights.followUpMessage && (
            <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] whitespace-pre-wrap text-[var(--text-secondary)]">
              {aiInsights.followUpMessage}
            </div>
          )}
        </div>
      )}

      {/* 360° NAVIGATION TABS */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[var(--border-color)]">
        {profileTabs.map((t) => {
          const active = profileTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setProfileTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      {profileTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
              <div className="text-[var(--text-secondary)]">Total Billed</div>
              <div className="text-xl font-bold text-[var(--text-primary)] mt-1">{formatINR(totalBilled)}</div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-1">
                {clientRelated.invoices.length} invoice(s)
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
              <div className="text-[var(--text-secondary)]">Total Paid</div>
              <div className="text-xl font-bold text-[var(--color-primary)] mt-1">{formatINR(totalPaid)}</div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-1">
                {clientRelated.payments.length} payment(s)
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
              <div className="text-[var(--text-secondary)]">Outstanding Balance</div>
              <div className="text-xl font-bold text-[var(--color-highlight)] mt-1">
                {formatINR(Math.max(0, totalBilled - totalPaid))}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-1">Calculated from billing</div>
            </div>
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
              <div className="text-[var(--text-secondary)]">Active Engagements</div>
              <div className="text-xl font-bold text-[var(--text-primary)] mt-1">
                {clientRelated.projects.length + clientRelated.meetings.length + clientRelated.tasks.length}
              </div>
              <div className="text-[11px] text-[var(--text-tertiary)] mt-1">
                {clientRelated.projects.length} projects • {clientRelated.meetings.length} meetings •{' '}
                {clientRelated.tasks.length} tasks
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">A. Account Overview</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[var(--text-secondary)] block">Client Source</span>
                  <span className="font-semibold text-[var(--text-primary)]">{client.source || '—'}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Category</span>
                  <span className="font-semibold text-[var(--text-primary)]">{client.category || 'Standard'}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Assigned Employee</span>
                  <span className="font-semibold text-[var(--text-primary)]">{client.assignedEmployee || 'Admin'}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Follow-Up Reminder</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {formatShortDate(client.followUpDate)}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block mb-1.5">Subscribed / Purchased Services</span>
                {(client.servicesPurchased || []).length === 0 ? (
                  <span className="text-[var(--text-tertiary)]">No services assigned yet.</span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(client.servicesPurchased || []).map((srv) => (
                      <span
                        key={srv}
                        className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25 font-semibold"
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">Feedback &amp; Account Notes</h3>
              <div>
                <span className="text-[var(--text-secondary)] block mb-1">Client Feedback</span>
                <p className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] leading-relaxed">
                  {client.feedback || 'No feedback recorded yet.'}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block mb-1">Internal Notes</span>
                <p className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] leading-relaxed">
                  {client.notes || 'No additional notes recorded.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {profileTab === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">B. Contact &amp; Address Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <span className="text-[var(--text-secondary)] block">Contact Person</span>
                <span className="font-semibold text-[var(--text-primary)]">{client.contactPerson || '—'}</span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block">Primary Email</span>
                <span className="text-[var(--text-primary)]">{client.email || '—'}</span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block">Phone Number</span>
                <span className="text-[var(--text-primary)]">{client.phone || '—'}</span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block">Alternate Phone</span>
                <span className="text-[var(--text-primary)]">{client.alternatePhone || '—'}</span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block">Website</span>
                <span className="text-[var(--color-primary)] break-all">{client.website || '—'}</span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block">City / State / Country</span>
                <span className="text-[var(--text-primary)]">
                  {[client.city, client.state, client.country].filter(Boolean).join(', ') || client.location || '—'}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)] block">Postal Code</span>
                <span className="text-[var(--text-primary)]">{client.postalCode || '—'}</span>
              </div>
              {client.clientType === 'Individual' && (
                <>
                  <div>
                    <span className="text-[var(--text-secondary)] block">Gender</span>
                    <span className="text-[var(--text-primary)]">{client.gender || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)] block">Date of Birth</span>
                    <span className="text-[var(--text-primary)]">{formatShortDate(client.dateOfBirth)}</span>
                  </div>
                </>
              )}
              <div className="sm:col-span-2">
                <span className="text-[var(--text-secondary)] block">Street / Billing Address</span>
                <span className="text-[var(--text-primary)]">{client.billingAddress || '—'}</span>
              </div>
            </div>
          </div>

          {client.clientType === 'Company' && (
            <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">C. Corporate &amp; Tax Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <span className="text-[var(--text-secondary)] block">Company Name</span>
                  <span className="font-semibold text-[var(--text-primary)]">{client.companyName || client.name}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Industry</span>
                  <span className="text-[var(--text-primary)]">{client.industry || '—'}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">GST / Tax Number</span>
                  <span className="font-mono text-[var(--text-primary)]">{client.gstNumber || '—'}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Company Type</span>
                  <span className="text-[var(--text-primary)]">{client.companyType || '—'}</span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Company Size</span>
                  <span className="text-[var(--text-primary)]">
                    {client.companySize ? `${client.companySize} employees` : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)] block">Registration Ref</span>
                  <span className="font-mono text-[var(--text-primary)]">{client.registrationNumber || '—'}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {profileTab === 'leads' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.leads.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No leads linked to this client.</p>
          ) : (
            clientRelated.leads.map((l) => (
              <div
                key={l.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{l.title || l.name}</div>
                  <div className="text-[var(--text-secondary)]">{l.email || l.phone || l.source || 'Lead'}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                  {l.status || 'New'}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'contacts' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.contacts.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No directory contacts linked to this client.</p>
          ) : (
            clientRelated.contacts.map((ct) => (
              <div
                key={ct.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {`${ct.firstName || ''} ${ct.lastName || ''}`.trim() || ct.email}
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    {ct.role || ct.company || 'Stakeholder'} • {ct.email || ct.phone || ''}
                  </div>
                </div>
                <span className="text-[var(--color-primary)] font-semibold">{ct.phone || 'Contact'}</span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'projects' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.projects.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No projects linked to this client.</p>
          ) : (
            clientRelated.projects.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{p.name}</div>
                  <div className="text-[var(--text-secondary)]">
                    Due {formatShortDate(p.endDate || p.deadline)}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                  {p.status} ({p.progress || 0}%)
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'meetings' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.meetings.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No meetings recorded for this client.</p>
          ) : (
            clientRelated.meetings.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{m.title}</div>
                  <div className="text-[var(--text-secondary)]">
                    {formatShortDate(m.meetingDate)} • {m.startTime || ''}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                  {m.status || 'Scheduled'}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'tasks' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.tasks.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No tasks linked to this client.</p>
          ) : (
            clientRelated.tasks.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                  <div className="text-[var(--text-secondary)]">
                    Assignee: {t.assignedTo || 'Unassigned'} • Due {formatShortDate(t.dueDate)}
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold">
                  {t.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'services' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3 text-xs">
          <div className="font-bold text-sm text-[var(--text-primary)]">Services Purchased / Subscribed</div>
          <div className="flex flex-wrap gap-2">
            {allServicesList.map((srvName) => {
              const purchased = (client.servicesPurchased || []).includes(srvName);
              return (
                <button
                  key={srvName}
                  type="button"
                  onClick={() => onToggleService(client, srvName)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold transition cursor-pointer ${
                    purchased
                      ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {purchased ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {srvName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {profileTab === 'invoices' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.invoices.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No invoices billed to this client.</p>
          ) : (
            clientRelated.invoices.map((i) => (
              <div
                key={i.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{i.invoiceNumber}</div>
                  <div className="text-[var(--text-secondary)]">{i.status} • {formatShortDate(i.issueDate)}</div>
                </div>
                <span className="font-bold text-[var(--color-primary)]">{formatINR(i.totalAmount)}</span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'payments' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          {clientRelated.payments.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No payments received from this client.</p>
          ) : (
            clientRelated.payments.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{p.paymentCode || p.id}</div>
                  <div className="text-[var(--text-secondary)]">
                    {p.paymentMethod} • {formatShortDate(p.paymentDate)}
                  </div>
                </div>
                <span className="font-bold text-[var(--color-primary)]">{formatINR(p.amount)}</span>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'documents' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-primary)]">Client Documents</span>
            <button
              type="button"
              disabled={uploadingDocs}
              onClick={() => docRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" /> {uploadingDocs ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
          <input
            ref={docRef}
            type="file"
            multiple
            className="hidden"
            onChange={async (e) => {
              if (!e.target.files?.length) return;
              setUploadingDocs(true);
              try {
                await onUploadDocuments(client, e.target.files);
              } finally {
                setUploadingDocs(false);
                e.target.value = '';
              }
            }}
          />
          {(client.documents || []).length === 0 ? (
            <p className="text-[var(--text-secondary)]">No documents uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(client.documents || []).map((d) => (
                <a
                  key={d.id}
                  href={resolveMediaUrl(d.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/40 flex items-center justify-between gap-2 text-[var(--color-primary)] font-semibold"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="truncate">{d.name}</span>
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)] shrink-0">
                    {formatShortDate(d.uploadedAt)}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {profileTab === 'communications' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={commChannel}
              onChange={(e) => setCommChannel(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
            >
              <option>Call</option>
              <option>Email</option>
              <option>Meeting</option>
              <option>WhatsApp</option>
              <option>Note</option>
            </select>
            <input
              value={commSummary}
              onChange={(e) => setCommSummary(e.target.value)}
              placeholder="Enter interaction note or call summary"
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
            />
            <button
              type="button"
              disabled={loggingComm || !commSummary.trim()}
              onClick={async () => {
                if (!commSummary.trim()) return;
                setLoggingComm(true);
                try {
                  await onLogCommunication(client, commChannel, commSummary.trim());
                  setCommSummary('');
                } finally {
                  setLoggingComm(false);
                }
              }}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] font-semibold disabled:opacity-50 cursor-pointer"
            >
              {loggingComm ? 'Logging...' : 'Log Interaction'}
            </button>
          </div>
          {(client.communications || []).length === 0 ? (
            <p className="text-[var(--text-secondary)]">No interaction logs yet.</p>
          ) : (
            <div className="space-y-2">
              {(client.communications || []).map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
                >
                  <div className="font-semibold text-[var(--color-primary)]">
                    {c.channel} • {c.date}
                  </div>
                  <div className="text-[var(--text-primary)] mt-1">{c.summary}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {profileTab === 'timeline' && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-2.5 text-xs">
          <h3 className="text-sm font-bold text-[var(--text-primary)] mb-2">360° Activity Timeline</h3>
          {timelineEvents.length === 0 ? (
            <p className="text-[var(--text-secondary)]">No recorded timeline activity yet.</p>
          ) : (
            timelineEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <strong className="text-[var(--color-primary)]">{ev.action}:</strong>{' '}
                  <span className="text-[var(--text-primary)]">{ev.details}</span>
                  {ev.actor && (
                    <span className="ml-2 text-[10px] text-[var(--text-secondary)]">by {ev.actor}</span>
                  )}
                </div>
                <span className="text-[11px] text-[var(--text-tertiary)] shrink-0">
                  {formatShortDate(ev.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ClientProfileView;
