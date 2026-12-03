import React, { useState, useEffect, useMemo, useRef } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    Users,
    Plus,
    Search,
    ArrowLeft,
    Mail,
    Phone,
    Globe,
    MapPin,
    Sparkles,
    Star,
    Upload,
    FileText,
    MessageSquare,
    X,
    Edit3,
    Trash2
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR, resolveMediaUrl } from '../utils/rbac';

type ClientTab = 'all' | 'active' | 'inactive' | 'prospective' | 'individual' | 'corporate' | 'archived';
type ClientProfileTab =
    | 'overview'
    | 'contact'
    | 'leads'
    | 'meetings'
    | 'projects'
    | 'services'
    | 'invoices'
    | 'payments'
    | 'documents'
    | 'communications'
    | 'timeline';

interface ClientRecord {
    id: string;
    clientCode: string;
    clientType: 'Individual' | 'Company';
    name: string;
    companyName?: string;
    contactPerson?: string;
    email?: string;
    phone?: string;
    alternatePhone?: string;
    website?: string;
    industry?: string;
    gstNumber?: string;
    billingAddress?: string;
    location?: string;
    source?: string;
    assignedEmployee?: string;
    status: 'Active' | 'Inactive' | 'Prospective' | 'Archived';
    notes?: string;
    rating?: number;
    feedback?: string;
    servicesPurchased?: string[];
    followUpDate?: string;
    documents?: Array<{ id: string; name: string; url: string; uploadedAt?: string }>;
    communications?: Array<{ id: string; channel: string; summary: string; date: string }>;
    history?: Array<{ id: string; action: string; details: string; timestamp: string }>;
}

const INDUSTRIES = ['IT / Software', 'Education', 'Healthcare', 'E-Commerce', 'Finance', 'Real Estate', 'Manufacturing', 'Other'];
const SOURCES = ['Website', 'Referral', 'Social Media', 'Campaign', 'Cold Outreach'];
const DEFAULT_SERVICE_OFFERINGS = [
    'Website Development',
    'Full-Stack Applications',
    'UI/UX Design',
    'E-Commerce',
    'AI Web Applications',
    'Business Solutions'
];

export default function Clients() {
    const { profile } = useUser();
    const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Sathishkumar A';

    const [clients, setClients] = useState<ClientRecord[]>([]);
    const [leads, setLeads] = useState<any[]>([]);
    const [meetings, setMeetings] = useState<any[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [services, setServices] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [payments, setPayments] = useState<any[]>([]);
    const [employeesList, setEmployeesList] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState<ClientTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [profileTab, setProfileTab] = useState<ClientProfileTab>('overview');

    // Add / Edit Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<ClientRecord | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formType, setFormType] = useState<'Individual' | 'Company'>('Company');
    const [formName, setFormName] = useState('');
    const [formCompanyName, setFormCompanyName] = useState('');
    const [formContactPerson, setFormContactPerson] = useState('');
    const [formEmail, setFormEmail] = useState('');
    const [formPhone, setFormPhone] = useState('');
    const [formAltPhone, setFormAltPhone] = useState('');
    const [formWebsite, setFormWebsite] = useState('');
    const [formIndustry, setFormIndustry] = useState('IT / Software');
    const [formGST, setFormGST] = useState('');
    const [formBillingAddress, setFormBillingAddress] = useState('');
    const [formLocation, setFormLocation] = useState('');
    const [formSource, setFormSource] = useState('Website');
    const [formAssigned, setFormAssigned] = useState(currentUserName);
    const [formStatus, setFormStatus] = useState<'Active' | 'Inactive' | 'Prospective' | 'Archived'>('Active');
    const [formNotes, setFormNotes] = useState('');
    const [formFeedback, setFormFeedback] = useState('');
    const [formRating, setFormRating] = useState('5');
    const [formServices, setFormServices] = useState<string[]>([]);
    const [formFollowUp, setFormFollowUp] = useState('');

    // Profile interactions
    const [commChannel, setCommChannel] = useState('Call');
    const [commSummary, setCommSummary] = useState('');
    const [aiInsights, setAiInsights] = useState<any>(null);
    const docRef = useRef<HTMLInputElement | null>(null);

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (m: string) => {
        setToast(m);
        setTimeout(() => setToast(null), 4000);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [cR, lR, mR, pR, sR, iR, payR, empR] = await Promise.allSettled([
                api.get('/modules/clients'),
                api.get('/crm/leads'),
                api.get('/work/meetings'),
                api.get('/work/projects'),
                api.get('/modules/services'),
                api.get('/finance/invoices'),
                api.get('/finance/payments'),
                api.get('/admin/employees')
            ]);
            if (cR.status === 'fulfilled') setClients(cR.value.data?.data || []);
            if (lR.status === 'fulfilled') setLeads(lR.value.data?.data || []);
            if (mR.status === 'fulfilled') setMeetings(mR.value.data?.data || []);
            if (pR.status === 'fulfilled') setProjects(pR.value.data?.data || []);
            if (sR.status === 'fulfilled') setServices(sR.value.data?.data || []);
            if (iR.status === 'fulfilled') setInvoices(iR.value.data?.data || []);
            if (payR.status === 'fulfilled') setPayments(payR.value.data?.data || []);
            if (empR.status === 'fulfilled' && empR.value.data?.success) {
                const names = (empR.value.data.data || []).map((e: any) => String(e.fullName || e.name || '').trim()).filter(Boolean);
                setEmployeesList(names);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
        if (sessionStorage.getItem('bms_quick_action') === 'clients') {
            sessionStorage.removeItem('bms_quick_action');
            openCreate();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const selectedClient = useMemo(() => clients.find((c) => c.id === selectedClientId) || null, [clients, selectedClientId]);

    const filtered = useMemo(() => {
        return clients.filter((c) => {
            if (activeTab === 'active' && c.status !== 'Active') return false;
            if (activeTab === 'inactive' && c.status !== 'Inactive') return false;
            if (activeTab === 'prospective' && c.status !== 'Prospective') return false;
            if (activeTab === 'individual' && c.clientType !== 'Individual') return false;
            if (activeTab === 'corporate' && c.clientType !== 'Company') return false;
            if (activeTab === 'archived' && c.status !== 'Archived') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                if (!`${c.clientCode} ${c.name} ${c.companyName || ''} ${c.email || ''} ${c.industry || ''}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [clients, activeTab, searchQuery]);

    const openCreate = () => {
        setEditing(null);
        setFormCode(`CL-${Math.floor(1000 + Math.random() * 9000)}`);
        setFormType('Company');
        setFormName('');
        setFormCompanyName('');
        setFormContactPerson('');
        setFormEmail('');
        setFormPhone('');
        setFormAltPhone('');
        setFormWebsite('');
        setFormIndustry('IT / Software');
        setFormGST('');
        setFormBillingAddress('');
        setFormLocation('');
        setFormSource('Website');
        setFormAssigned(currentUserName);
        setFormStatus('Active');
        setFormNotes('');
        setFormFeedback('');
        setFormRating('5');
        setFormServices([]);
        setFormFollowUp('');
        setIsFormOpen(true);
    };

    const openEdit = (c: ClientRecord) => {
        setEditing(c);
        setFormCode(c.clientCode);
        setFormType(c.clientType);
        setFormName(c.name);
        setFormCompanyName(c.companyName || '');
        setFormContactPerson(c.contactPerson || '');
        setFormEmail(c.email || '');
        setFormPhone(c.phone || '');
        setFormAltPhone(c.alternatePhone || '');
        setFormWebsite(c.website || '');
        setFormIndustry(c.industry || 'IT / Software');
        setFormGST(c.gstNumber || '');
        setFormBillingAddress(c.billingAddress || '');
        setFormLocation(c.location || '');
        setFormSource(c.source || 'Website');
        setFormAssigned(c.assignedEmployee || currentUserName);
        setFormStatus(c.status);
        setFormNotes(c.notes || '');
        setFormFeedback(c.feedback || '');
        setFormRating(String(c.rating ?? 5));
        setFormServices(Array.isArray(c.servicesPurchased) ? c.servicesPurchased : []);
        setFormFollowUp(c.followUpDate || '');
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formName.trim()) return;
        const payload = {
            clientCode: formCode,
            clientType: formType,
            name: formName.trim(),
            companyName: formCompanyName.trim() || formName.trim(),
            contactPerson: formContactPerson.trim(),
            email: formEmail.trim(),
            phone: formPhone.trim(),
            alternatePhone: formAltPhone.trim(),
            website: formWebsite.trim(),
            industry: formIndustry,
            gstNumber: formGST.trim(),
            billingAddress: formBillingAddress.trim(),
            location: formLocation.trim(),
            source: formSource,
            assignedEmployee: formAssigned,
            status: formStatus,
            notes: formNotes.trim(),
            feedback: formFeedback.trim(),
            rating: Number(formRating) || 5,
            servicesPurchased: formServices,
            followUpDate: formFollowUp
        };
        if (editing) {
            await api.put(`/modules/clients/${editing.id}`, payload);
            showToast(`Updated client "${formName}".`);
        } else {
            const res = await api.post('/modules/clients', payload);
            showToast(res.data?.linkedExisting ? `Linked to existing client "${res.data?.data?.name}" (prevented duplicate).` : `Client "${formName}" created.`);
        }
        setIsFormOpen(false);
        loadAll();
    };

    const handleConvertLeadToClient = async (lead: any) => {
        const res = await api.post('/modules/clients', {
            clientType: lead.company ? 'Company' : 'Individual',
            name: lead.company || lead.name || lead.title,
            companyName: lead.company || '',
            contactPerson: lead.name || '',
            email: lead.email || '',
            phone: lead.phone || '',
            source: lead.source || 'Converted Lead',
            status: 'Active',
            notes: `Converted from Lead: ${lead.title || lead.name}`
        });
        await loadAll();
        showToast(res.data?.linkedExisting ? `Lead linked to existing client "${res.data?.data?.name}".` : `Lead converted into new Client "${res.data?.data?.name}"!`);
    };

    const handleRunAIInsights = async (c: ClientRecord) => {
        const res = await api.post('/modules/clients/ai-insights', {
            clientName: c.name,
            feedback: c.feedback,
            notes: c.notes,
            status: c.status
        });
        setAiInsights(res.data?.data || null);
    };

    // PROFILE VIEW
    if (selectedClient) {
        const keyName = selectedClient.name.toLowerCase();
        const clientLeads = leads.filter((l) => `${l.name} ${l.company} ${l.email}`.toLowerCase().includes(keyName));
        const clientMeetings = meetings.filter((m) => `${m.relatedClient} ${m.title}`.toLowerCase().includes(keyName));
        const clientProjects = projects.filter((p) => `${p.client} ${p.name}`.toLowerCase().includes(keyName));
        const clientInvoices = invoices.filter((i) => `${i.clientName}`.toLowerCase().includes(keyName));
        const clientPayments = payments.filter((p) => `${p.clientName}`.toLowerCase().includes(keyName));

        const profileTabs: Array<{ id: ClientProfileTab; label: string }> = [
            { id: 'overview', label: 'Overview' },
            { id: 'contact', label: 'Contact Information' },
            { id: 'leads', label: `Leads (${clientLeads.length})` },
            { id: 'meetings', label: `Meetings (${clientMeetings.length})` },
            { id: 'projects', label: `Projects (${clientProjects.length})` },
            { id: 'services', label: 'Services Purchased' },
            { id: 'invoices', label: `Invoices (${clientInvoices.length})` },
            { id: 'payments', label: `Payments (${clientPayments.length})` },
            { id: 'documents', label: `Documents (${(selectedClient.documents || []).length})` },
            { id: 'communications', label: `Communication History (${(selectedClient.communications || []).length})` },
            { id: 'timeline', label: `Activity Timeline (${(selectedClient.history || []).length})` }
        ];

        return (
            <div className="space-y-6 animate-slide-up pb-12">
                {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">{toast}</div>}
                <button onClick={() => { setSelectedClientId(null); setAiInsights(null); }} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)]">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Clients
                </button>

                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-[var(--color-primary)]">{selectedClient.clientCode}</span>
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[10px] text-[var(--text-secondary)]">{selectedClient.clientType}</span>
                            <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">{selectedClient.status}</span>
                        </div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1">{selectedClient.name}</h1>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                            {selectedClient.industry} • Account Manager: {selectedClient.assignedEmployee || 'Admin'} • Rating: {'★'.repeat(selectedClient.rating || 5)}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button onClick={() => handleRunAIInsights(selectedClient)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                            <Sparkles className="w-3.5 h-3.5" /> AI Client Insights
                        </button>
                        <button onClick={() => openEdit(selectedClient)} className="px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]">
                            Edit Client
                        </button>
                    </div>
                </div>

                {aiInsights && (
                    <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-5 space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                            <strong className="text-[var(--text-primary)] text-sm flex items-center gap-2"><Sparkles className="w-4 h-4 text-[var(--color-primary)]" /> AI Client Insights & Sentiment ({aiInsights.sentiment})</strong>
                            <button onClick={() => setAiInsights(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><X className="w-4 h-4" /></button>
                        </div>
                        <p className="text-[var(--text-primary)]">{aiInsights.summary}</p>
                        <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] whitespace-pre-wrap text-[var(--text-secondary)]">{aiInsights.followUpMessage}</div>
                    </div>
                )}

                <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                    {profileTabs.map((t) => (
                        <button key={t.id} onClick={() => setProfileTab(t.id)} className={`px-3 py-2 rounded-xl text-xs font-semibold border ${profileTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}>
                            {t.label}
                        </button>
                    ))}
                </div>

                {profileTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                            <div className="text-[var(--text-secondary)]">Total Billed</div>
                            <div className="text-xl font-bold text-[var(--text-primary)] mt-1">{formatINR(clientInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0))}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                            <div className="text-[var(--text-secondary)]">Total Paid</div>
                            <div className="text-xl font-bold text-[var(--color-primary)] mt-1">{formatINR(clientPayments.filter((p) => p.status === 'Successful').reduce((s, p) => s + Number(p.amount || 0), 0))}</div>
                        </div>
                        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
                            <div className="text-[var(--text-secondary)]">Feedback & Notes</div>
                            <div className="text-[var(--text-primary)] mt-1">{selectedClient.feedback || selectedClient.notes || 'No feedback recorded yet.'}</div>
                        </div>
                    </div>
                )}

                {profileTab === 'contact' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div><span className="text-[var(--text-secondary)] block">Contact Person</span><span className="text-[var(--text-primary)] font-semibold">{selectedClient.contactPerson || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Email</span><span className="text-[var(--text-primary)]">{selectedClient.email || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Phone / Alt</span><span className="text-[var(--text-primary)]">{selectedClient.phone || '—'} {selectedClient.alternatePhone ? `/ ${selectedClient.alternatePhone}` : ''}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Website</span><span className="text-[var(--color-primary)]">{selectedClient.website || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">GST Number</span><span className="text-[var(--text-primary)] font-mono">{selectedClient.gstNumber || '—'}</span></div>
                        <div><span className="text-[var(--text-secondary)] block">Location</span><span className="text-[var(--text-primary)]">{selectedClient.location || '—'}</span></div>
                        <div className="md:col-span-2"><span className="text-[var(--text-secondary)] block">Billing Address</span><span className="text-[var(--text-primary)]">{selectedClient.billingAddress || '—'}</span></div>
                    </div>
                )}

                {profileTab === 'leads' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2 text-xs">
                        {clientLeads.length === 0 ? <p className="text-[var(--text-secondary)]">No leads linked.</p> : clientLeads.map((l) => <div key={l.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between text-[var(--text-primary)]"><span>{l.title || l.name}</span><span className="text-[var(--color-primary)]">{l.status}</span></div>)}
                    </div>
                )}

                {profileTab === 'meetings' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2 text-xs">
                        {clientMeetings.length === 0 ? <p className="text-[var(--text-secondary)]">No meetings recorded.</p> : clientMeetings.map((m) => <div key={m.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between text-[var(--text-primary)]"><span>{m.title}</span><span className="text-[var(--color-primary)]">{m.meetingDate || m.status}</span></div>)}
                    </div>
                )}

                {profileTab === 'projects' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2 text-xs">
                        {clientProjects.length === 0 ? <p className="text-[var(--text-secondary)]">No projects linked.</p> : clientProjects.map((p) => <div key={p.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between text-[var(--text-primary)]"><span>{p.name}</span><span className="text-[var(--color-primary)]">{p.status} ({p.progress || 0}%)</span></div>)}
                    </div>
                )}

                {profileTab === 'services' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-4 text-xs">
                        <div className="font-semibold text-[var(--text-primary)]">Services Purchased / Subscribed</div>
                        <div className="flex flex-wrap gap-2">
                            {Array.from(new Set([...DEFAULT_SERVICE_OFFERINGS, ...services.map((s) => s.name)])).map((srvName) => {
                                const purchased = (selectedClient.servicesPurchased || []).includes(srvName);
                                return (
                                    <button
                                        key={srvName}
                                        onClick={async () => {
                                            const current = selectedClient.servicesPurchased || [];
                                            const next = purchased ? current.filter((x) => x !== srvName) : [...current, srvName];
                                            await api.put(`/modules/clients/${selectedClient.id}`, { servicesPurchased: next });
                                            loadAll();
                                        }}
                                        className={`px-3 py-1.5 rounded-xl border font-medium transition-all ${ purchased ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                                    >
                                        {purchased ? '✓ ' : '+ '}
                                        {srvName}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {profileTab === 'invoices' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2 text-xs">
                        {clientInvoices.length === 0 ? <p className="text-[var(--text-secondary)]">No invoices billed to this client.</p> : clientInvoices.map((i) => <div key={i.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between text-[var(--text-primary)]"><span>{i.invoiceNumber} — {i.status}</span><span className="text-[var(--color-primary)]">{formatINR(i.totalAmount)}</span></div>)}
                    </div>
                )}

                {profileTab === 'payments' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2 text-xs">
                        {clientPayments.length === 0 ? <p className="text-[var(--text-secondary)]">No payments received from this client.</p> : clientPayments.map((p) => <div key={p.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between text-[var(--text-primary)]"><span>{p.paymentCode} ({p.paymentMethod})</span><span className="text-[var(--color-primary)]">{formatINR(p.amount)}</span></div>)}
                    </div>
                )}

                {profileTab === 'documents' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3 text-xs">
                        <button onClick={() => docRef.current?.click()} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold">
                            <Upload className="w-3.5 h-3.5" /> Upload Client Document
                        </button>
                        <input
                            ref={docRef}
                            type="file"
                            multiple
                            className="hidden"
                            onChange={async (e) => {
                                if (!e.target.files?.length) return;
                                const fd = new FormData();
                                Array.from(e.target.files).forEach((f) => fd.append('files', f));
                                await api.post(`/modules/clients/${selectedClient.id}/documents`, fd, { headers: { 'Content-Type': undefined } });
                                loadAll();
                            }}
                        />
                        {(selectedClient.documents || []).map((d) => (
                            <a key={d.id} href={resolveMediaUrl(d.url)} target="_blank" rel="noreferrer" className="block p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)]">
                                {d.name}
                            </a>
                        ))}
                    </div>
                )}

                {profileTab === 'communications' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-3 text-xs">
                        <div className="flex gap-2">
                            <select value={commChannel} onChange={(e) => setCommChannel(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]">
                                <option>Call</option>
                                <option>Email</option>
                                <option>Meeting</option>
                                <option>WhatsApp</option>
                            </select>
                            <input value={commSummary} onChange={(e) => setCommSummary(e.target.value)} placeholder="Log communication note..." className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]" />
                            <button
                                onClick={async () => {
                                    if (!commSummary.trim()) return;
                                    const entry = { id: `comm-${Date.now()}`, channel: commChannel, summary: commSummary.trim(), date: new Date().toLocaleString() };
                                    await api.put(`/modules/clients/${selectedClient.id}`, { communications: [entry, ...(selectedClient.communications || [])] });
                                    setCommSummary('');
                                    loadAll();
                                }}
                                className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold"
                            >
                                Log
                            </button>
                        </div>
                        {(selectedClient.communications || []).map((c) => (
                            <div key={c.id} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="font-semibold text-[var(--color-primary)]">{c.channel} • {c.date}</div>
                                <div className="text-[var(--text-primary)] mt-1">{c.summary}</div>
                            </div>
                        ))}
                    </div>
                )}

                {profileTab === 'timeline' && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-2 text-xs">
                        {(selectedClient.history || []).map((h, i) => (
                            <div key={i} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] flex justify-between">
                                <div><strong className="text-[var(--color-primary)]">{h.action}:</strong> <span className="text-[var(--text-primary)]">{h.details}</span></div>
                                <span className="text-[var(--text-tertiary)]">{new Date(h.timestamp).toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    const tabs: Array<{ id: ClientTab; label: string }> = [
        { id: 'all', label: `All Clients (${clients.length})` },
        { id: 'active', label: `Active (${clients.filter((c) => c.status === 'Active').length})` },
        { id: 'inactive', label: `Inactive (${clients.filter((c) => c.status === 'Inactive').length})` },
        { id: 'prospective', label: `Prospective (${clients.filter((c) => c.status === 'Prospective').length})` },
        { id: 'individual', label: `Individual (${clients.filter((c) => c.clientType === 'Individual').length})` },
        { id: 'corporate', label: `Business / Corporate (${clients.filter((c) => c.clientType === 'Company').length})` },
        { id: 'archived', label: `Archived (${clients.filter((c) => c.status === 'Archived').length})` }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">{toast}</div>}

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg">
                        <Users className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Client Management</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Individual & corporate accounts, 360° timelines, invoices/payments & duplicate-free lead conversion
                        </p>
                    </div>
                </div>
                <button onClick={openCreate} className="self-start lg:self-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                    <Plus className="w-4 h-4" /> Add Client
                </button>
            </div>

            {leads.length > 0 && (
                <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-primary)]">Quick-convert a Lead into a Client record (prevents duplicates automatically):</span>
                    <div className="flex flex-wrap gap-1.5">
                        {leads.slice(0, 3).map((l) => (
                            <button key={l.id} onClick={() => handleConvertLeadToClient(l)} className="px-2.5 py-1 rounded-lg bg-[var(--color-primary)] text-[var(--text-on-primary)] font-semibold">
                                Convert: {l.company || l.name || l.title}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((t) => (
                    <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3 py-2 rounded-xl text-xs font-semibold border ${activeTab === t.id ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search clients, GST, email or industry..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">Loading clients...</div>
            ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--bg-card)]/60 p-12 text-center text-[var(--text-secondary)] text-sm">
                    No clients in this tab. Click "Add Client" to create a customer record.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filtered.map((c) => (
                        <div key={c.id} onClick={() => { setSelectedClientId(c.id); setProfileTab('overview'); }} className="cursor-pointer rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 hover:border-[var(--color-primary)]/35 space-y-3">
                            <div className="flex justify-between items-start">
                                <div>
                                    <span className="font-mono text-[11px] text-[var(--color-primary)]">{c.clientCode} • {c.clientType}</span>
                                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">{c.name}</h3>
                                    <p className="text-xs text-[var(--text-secondary)]">{c.industry} • {c.location || 'India'}</p>
                                </div>
                                <span className="px-2 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/35 text-[11px] font-semibold">{c.status}</span>
                            </div>
                            <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-2 border-t border-[var(--border-color)]">
                                <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> {c.email || '—'}</div>
                                <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-[var(--text-tertiary)]" /> {c.phone || '—'}</div>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-[var(--border-color)] text-xs" onClick={(e) => e.stopPropagation()}>
                                <span className="text-amber-400">{'★'.repeat(c.rating || 5)}</span>
                                <div className="flex gap-1">
                                    <button onClick={() => openEdit(c)} className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><Edit3 className="w-4 h-4" /></button>
                                    <button onClick={async () => { await api.delete(`/modules/clients/${c.id}`); loadAll(); }} className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ADD / EDIT CLIENT MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">{editing ? 'Edit Client' : 'Add Client'}</h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client ID</label><input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Type</label><select value={formType} onChange={(e) => setFormType(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"><option value="Company">Company</option><option value="Individual">Individual</option></select></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Name *</label><input required value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Company Name</label><input value={formCompanyName} onChange={(e) => setFormCompanyName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Contact Person</label><input value={formContactPerson} onChange={(e) => setFormContactPerson(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Email</label><input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Phone</label><input value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Alternate Phone</label><input value={formAltPhone} onChange={(e) => setFormAltPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Website</label><input value={formWebsite} onChange={(e) => setFormWebsite(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Industry</label><select value={formIndustry} onChange={(e) => setFormIndustry(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">{INDUSTRIES.map((ind) => <option key={ind}>{ind}</option>)}</select></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">GST Number</label><input value={formGST} onChange={(e) => setFormGST(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] font-mono" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Source</label><select value={formSource} onChange={(e) => setFormSource(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label><select value={formStatus} onChange={(e) => setFormStatus(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"><option>Active</option><option>Inactive</option><option>Prospective</option><option>Archived</option></select></div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">City / State / Country</label><input value={formLocation} onChange={(e) => setFormLocation(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Assigned Employee</label><select value={formAssigned} onChange={(e) => setFormAssigned(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">{Array.from(new Set([currentUserName, ...employeesList].filter(Boolean))).map((emp) => <option key={emp}>{emp}</option>)}</select></div>
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Follow-up Reminder</label><DatePickerField value={formFollowUp} onChange={(val) => setFormFollowUp(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                            </div>

                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-3.5 space-y-2">
                                <label className="block text-xs font-semibold text-[var(--text-secondary)]">Services Purchased</label>
                                <div className="flex flex-wrap gap-2">
                                    {Array.from(new Set([...DEFAULT_SERVICE_OFFERINGS, ...services.map((s) => s.name)])).map((srv) => {
                                        const active = formServices.includes(srv);
                                        return (
                                            <button
                                                type="button"
                                                key={srv}
                                                onClick={() => setFormServices((p) => (active ? p.filter((x) => x !== srv) : [...p, srv]))}
                                                className={`px-2.5 py-1 rounded-lg text-xs border transition-all ${ active ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]' : 'bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                                            >
                                                {active ? '✓ ' : ''}{srv}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Rating (1-5)</label><input type="number" min="1" max="5" value={formRating} onChange={(e) => setFormRating(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                                <div className="md:col-span-2"><label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Billing Address</label><input value={formBillingAddress} onChange={(e) => setFormBillingAddress(e.target.value)} placeholder="Billing Address..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" /></div>
                            </div>
                            <textarea rows={2} value={formFeedback} onChange={(e) => setFormFeedback(e.target.value)} placeholder="Client Feedback (used for AI Sentiment Analysis)..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                            <textarea rows={2} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Notes..." className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />

                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">Save Client</button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}
        </div>
    );
}
