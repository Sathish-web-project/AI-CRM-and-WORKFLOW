import React, { useState, useEffect, useMemo } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    FileText,
    Plus,
    Search,
    Send,
    Copy,
    Bell,
    Printer,
    Sparkles,
    Trash2,
    Edit3,
    X,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Download,
    PlusCircle
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR, printDocumentHTML, exportToExcelCSV } from '../utils/rbac';

type InvoiceTab =
    | 'all'
    | 'draft'
    | 'sent'
    | 'unpaid'
    | 'partially_paid'
    | 'paid'
    | 'overdue'
    | 'cancelled';

type InvoiceStatus = 'Draft' | 'Sent' | 'Unpaid' | 'Partially Paid' | 'Paid' | 'Cancelled';

interface InvoiceLineItem {
    description: string;
    quantity: number;
    unitPrice: number;
}

interface InvoiceItem {
    id: string;
    invoiceNumber: string;
    clientName: string;
    projectName: string;
    invoiceDate: string;
    dueDate: string;
    billingAddress: string;
    gstNumber: string;
    items: InvoiceLineItem[];
    discount: number;
    discountType: 'percent' | 'flat';
    gstRate: number;
    subtotal: number;
    totalAmount: number;
    paidAmount: number;
    balanceAmount: number;
    paymentTerms: string;
    template: string;
    notes: string;
    status: InvoiceStatus;
    isOverdue?: boolean;
    aiGenerated?: boolean;
    requiresApproval?: boolean;
    reminderSentAt?: string;
    paymentHistory?: Array<{
        paymentCode: string;
        receiptNumber: string;
        amount: number;
        paymentMethod: string;
        paymentDate: string;
    }>;
}

const TEMPLATES = ['Modern Enterprise', 'Minimalist Tax Invoice', 'Classic Consulting'];
const PAYMENT_TERMS = ['Net 7', 'Net 15', 'Net 30', 'Custom'];
const INVOICE_STATUSES: InvoiceStatus[] = ['Draft', 'Sent', 'Unpaid', 'Partially Paid', 'Paid', 'Cancelled'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

const statusStyle = (status: string, isOverdue?: boolean) => {
    if (isOverdue && !['Paid', 'Cancelled', 'Draft'].includes(status)) {
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    }
    switch (status) {
        case 'Paid':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Partially Paid':
            return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
        case 'Sent':
        case 'Unpaid':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        case 'Cancelled':
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        default:
            return 'bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/30';
    }
};

export default function Invoices() {
    const { profile } = useUser();
    const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Admin';

    const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
    const [clients, setClients] = useState<string[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [activeTab, setActiveTab] = useState<InvoiceTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [previewInvoice, setPreviewInvoice] = useState<InvoiceItem | null>(null);
    const [selectedAIProjectId, setSelectedAIProjectId] = useState('');
    const [generatingAI, setGeneratingAI] = useState(false);

    // Add / Edit Modal state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<InvoiceItem | null>(null);
    const [formNumber, setFormNumber] = useState('');
    const [formClient, setFormClient] = useState('');
    const [formProject, setFormProject] = useState('');
    const [formInvoiceDate, setFormInvoiceDate] = useState(toDateInput());
    const [formDueDate, setFormDueDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 30)));
    const [formAddress, setFormAddress] = useState('');
    const [formGSTNumber, setFormGSTNumber] = useState('');
    const [formItems, setFormItems] = useState<InvoiceLineItem[]>([{ description: 'Consulting & Development Services', quantity: 1, unitPrice: 25000 }]);
    const [formDiscount, setFormDiscount] = useState('0');
    const [formDiscountType, setFormDiscountType] = useState<'percent' | 'flat'>('percent');
    const [formGstRate, setFormGstRate] = useState('18');
    const [formPaymentTerms, setFormPaymentTerms] = useState('');
    const [formTemplate, setFormTemplate] = useState('');
    const [formStatus, setFormStatus] = useState<InvoiceStatus | ''>('');
    const [formNotes, setFormNotes] = useState('Thank you for your business. Please remit payment by due date.');

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4000);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [invRes, projRes, contactRes, compRes] = await Promise.allSettled([
                api.get('/finance/invoices'),
                api.get('/work/projects'),
                api.get('/crm/contacts'),
                api.get('/crm/companies')
            ]);
            if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
                setInvoices(invRes.value.data.data || []);
            }
            if (projRes.status === 'fulfilled' && projRes.value.data?.success) {
                setProjects(projRes.value.data.data || []);
            }
            const cSet = new Set<string>();
            if (compRes.status === 'fulfilled' && compRes.value.data?.success) {
                (compRes.value.data.data || []).forEach((c: any) => c.name && cSet.add(c.name));
            }
            if (contactRes.status === 'fulfilled' && contactRes.value.data?.success) {
                (contactRes.value.data.data || []).forEach((c: any) => c.name && cSet.add(c.name));
            }
            setClients(Array.from(cSet));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
        if (sessionStorage.getItem('bms_quick_action') === 'invoice') {
            sessionStorage.removeItem('bms_quick_action');
            openCreateModal();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Live Form Calculations
    const calcSummary = useMemo(() => {
        const subtotal = formItems.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), 0);
        const discRaw = Number(formDiscount) || 0;
        const discountAmt = formDiscountType === 'percent' ? (subtotal * discRaw) / 100 : discRaw;
        const afterDiscount = Math.max(0, subtotal - discountAmt);
        const gstRateNum = Number(formGstRate) || 0;
        const gstAmt = (afterDiscount * gstRateNum) / 100;
        const totalAmount = Math.round((afterDiscount + gstAmt) * 100) / 100;
        return { subtotal, discountAmt, gstAmt, totalAmount };
    }, [formItems, formDiscount, formDiscountType, formGstRate]);

    const tabCounts = useMemo(() => {
        return {
            all: invoices.length,
            draft: invoices.filter((i) => i.status === 'Draft').length,
            sent: invoices.filter((i) => i.status === 'Sent').length,
            unpaid: invoices.filter((i) => i.status === 'Unpaid' || i.status === 'Sent').length,
            partially_paid: invoices.filter((i) => i.status === 'Partially Paid').length,
            paid: invoices.filter((i) => i.status === 'Paid').length,
            overdue: invoices.filter((i) => i.isOverdue).length,
            cancelled: invoices.filter((i) => i.status === 'Cancelled').length
        };
    }, [invoices]);

    const filteredInvoices = useMemo(() => {
        return invoices.filter((i) => {
            if (activeTab === 'draft' && i.status !== 'Draft') return false;
            if (activeTab === 'sent' && i.status !== 'Sent') return false;
            if (activeTab === 'unpaid' && i.status !== 'Unpaid' && i.status !== 'Sent') return false;
            if (activeTab === 'partially_paid' && i.status !== 'Partially Paid') return false;
            if (activeTab === 'paid' && i.status !== 'Paid') return false;
            if (activeTab === 'overdue' && !i.isOverdue) return false;
            if (activeTab === 'cancelled' && i.status !== 'Cancelled') return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [i.invoiceNumber, i.clientName, i.projectName, i.gstNumber].filter(Boolean).join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [invoices, activeTab, searchQuery]);

    const openCreateModal = () => {
        setEditingInvoice(null);
        setFormNumber(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
        setFormClient('');
        setFormProject('');
        setFormInvoiceDate(toDateInput());
        setFormDueDate(toDateInput(new Date(Date.now() + 86400000 * 30)));
        setFormAddress('');
        setFormGSTNumber('');
        setFormItems([{ description: 'Software Engineering & Delivery', quantity: 1, unitPrice: 25000 }]);
        setFormDiscount('0');
        setFormDiscountType('percent');
        setFormGstRate('18');
        setFormPaymentTerms('');
        setFormTemplate('');
        setFormStatus('');
        setFormNotes('Thank you for partnering with NEXORA BMS.');
        setIsFormOpen(true);
    };

    const openEditModal = (inv: InvoiceItem) => {
        setEditingInvoice(inv);
        setFormNumber(inv.invoiceNumber);
        setFormClient(inv.clientName);
        setFormProject(inv.projectName || '');
        setFormInvoiceDate((inv.invoiceDate || '').slice(0, 10) || toDateInput());
        setFormDueDate((inv.dueDate || '').slice(0, 10) || toDateInput());
        setFormAddress(inv.billingAddress || '');
        setFormGSTNumber(inv.gstNumber || '');
        setFormItems(inv.items?.length ? inv.items : [{ description: 'Project Services', quantity: 1, unitPrice: inv.totalAmount || 0 }]);
        setFormDiscount(String(inv.discount || 0));
        setFormDiscountType(inv.discountType || 'percent');
        setFormGstRate(String(inv.gstRate ?? 18));
        setFormPaymentTerms(inv.paymentTerms || 'Net 30');
        setFormTemplate(inv.template || 'Modern Enterprise');
        setFormStatus(inv.status);
        setFormNotes(inv.notes || '');
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formClient.trim()) {
            showToast('Please enter or select a Client Name.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                invoiceNumber: formNumber,
                clientName: formClient.trim(),
                projectName: formProject,
                invoiceDate: formInvoiceDate,
                dueDate: formDueDate,
                billingAddress: formAddress,
                gstNumber: formGSTNumber,
                items: formItems,
                discount: Number(formDiscount) || 0,
                discountType: formDiscountType,
                gstRate: Number(formGstRate) || 0,
                subtotal: calcSummary.subtotal,
                totalAmount: calcSummary.totalAmount,
                paymentTerms: formPaymentTerms || 'Net 30',
                template: formTemplate || 'Modern Enterprise',
                status: (formStatus || 'Draft') as InvoiceStatus,
                notes: formNotes,
                actor: currentUserName
            };

            if (editingInvoice) {
                await api.put(`/finance/invoices/${editingInvoice.id}`, payload);
                showToast(`Invoice ${formNumber} updated.`);
            } else {
                await api.post('/finance/invoices', payload);
                showToast(`Invoice ${formNumber} created.`);
            }
            setIsFormOpen(false);
            await loadAll();
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to save invoice.');
        } finally {
            setSaving(false);
        }
    };

    const handleAIGenerateFromProject = async () => {
        const proj = projects.find((p) => String(p.id) === selectedAIProjectId) || projects[0];
        if (!proj) {
            showToast('Create a project first to generate an AI draft invoice.');
            return;
        }
        setGeneratingAI(true);
        try {
            const metaRaw = localStorage.getItem('nexora_projects_extended_meta');
            const meta = metaRaw ? JSON.parse(metaRaw)[String(proj.id)] || {} : {};
            const res = await api.post('/finance/invoices/ai-from-project', {
                projectId: proj.id,
                projectName: proj.name,
                clientName: meta.client || proj.client,
                budget: meta.budget ?? proj.budget,
                technologies: meta.technologies || proj.technologies,
                milestones: meta.milestones || proj.milestones
            });
            await loadAll();
            setActiveTab('draft');
            showToast(`AI Draft Invoice "${res.data?.data?.invoiceNumber}" created (Approval required before sending).`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'AI generation failed.');
        } finally {
            setGeneratingAI(false);
        }
    };

    const handleSendInvoice = async (inv: InvoiceItem) => {
        try {
            await api.post(`/finance/invoices/${inv.id}/send`, {
                approved: true,
                actor: currentUserName
            });
            await loadAll();
            showToast(`Invoice ${inv.invoiceNumber} approved & sent to ${inv.clientName}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not send invoice.');
        }
    };

    const handleDuplicate = async (inv: InvoiceItem) => {
        try {
            await api.post(`/finance/invoices/${inv.id}/duplicate`, { actor: currentUserName });
            await loadAll();
            showToast(`Duplicated ${inv.invoiceNumber} as a new Draft.`);
        } catch {
            showToast('Could not duplicate invoice.');
        }
    };

    const handleRemind = async (inv: InvoiceItem) => {
        try {
            await api.post(`/finance/invoices/${inv.id}/remind`, { actor: currentUserName });
            await loadAll();
            showToast(`Payment reminder sent to ${inv.clientName}.`);
        } catch {
            showToast('Failed to send reminder.');
        }
    };

    const handlePrintPDF = (inv: InvoiceItem) => {
        const rows = (inv.items || [])
            .map(
                (it) =>
                    `<tr><td>${it.description}</td><td>${it.quantity}</td><td>${formatINR(it.unitPrice)}</td><td>${formatINR(
                        it.quantity * it.unitPrice
                    )}</td></tr>`
            )
            .join('');
        printDocumentHTML(
            inv.invoiceNumber,
            `<div class="header">
               <div>
                 <div class="brand">NEXORA ENTERPRISE INVOICE</div>
                 <div style="font-size:12px;color:#475569;margin-top:4px;">Template: ${inv.template || 'Modern Enterprise'}</div>
                 <div style="margin-top:12px;"><strong>Bill To:</strong> ${inv.clientName}<br/>${inv.billingAddress || ''}${inv.gstNumber ? `<br/>GSTIN: ${inv.gstNumber}` : ''}</div>
               </div>
               <div class="meta">
                 <div style="font-size:16px;font-weight:700;color:#0f172a;">${inv.invoiceNumber}</div>
                 <div>Date: ${inv.invoiceDate}</div>
                 <div>Due Date: ${inv.dueDate}</div>
                 <div>Terms: ${inv.paymentTerms}</div>
                 <div>Status: <strong>${inv.status}</strong></div>
               </div>
             </div>
             ${inv.projectName ? `<p style="font-size:13px;"><strong>Project:</strong> ${inv.projectName}</p>` : ''}
             <table><thead><tr><th>Description / Service</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead><tbody>${rows}</tbody></table>
             <div class="totals">
               <div><span>Subtotal</span><span>${formatINR(inv.subtotal)}</span></div>
               <div><span>GST (${inv.gstRate || 0}%)</span><span>${formatINR(Math.max(0, (inv.totalAmount || 0) - (inv.subtotal || 0)))}</span></div>
               <div><span>Paid Amount</span><span>${formatINR(inv.paidAmount || 0)}</span></div>
               <div class="grand"><span>Total / Balance Due</span><span>${formatINR(inv.balanceAmount ?? inv.totalAmount)}</span></div>
             </div>
             ${inv.notes ? `<p style="margin-top:24px;font-size:12px;color:#475569;"><strong>Notes:</strong> ${inv.notes}</p>` : ''}`
        );
    };

    const tabs: Array<{ id: InvoiceTab; label: string; count: number }> = [
        { id: 'all', label: 'All Invoices', count: tabCounts.all },
        { id: 'draft', label: 'Draft Invoices', count: tabCounts.draft },
        { id: 'sent', label: 'Sent Invoices', count: tabCounts.sent },
        { id: 'unpaid', label: 'Unpaid Invoices', count: tabCounts.unpaid },
        { id: 'partially_paid', label: 'Partially Paid', count: tabCounts.partially_paid },
        { id: 'paid', label: 'Paid Invoices', count: tabCounts.paid },
        { id: 'overdue', label: 'Overdue Invoices', count: tabCounts.overdue },
        { id: 'cancelled', label: 'Cancelled Invoices', count: tabCounts.cancelled }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && (
                <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl">
                    {toast}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shadow-black/15">
                        <FileText className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Invoice Management</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            GST billing, AI draft generation from completed projects, templates, reminders & PDF invoices
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() =>
                            exportToExcelCSV(
                                'nexora-invoices',
                                ['Invoice #', 'Client', 'Project', 'Invoice Date', 'Due Date', 'Total', 'Paid', 'Balance', 'Status'],
                                filteredInvoices.map((i) => [
                                    i.invoiceNumber,
                                    i.clientName,
                                    i.projectName,
                                    i.invoiceDate,
                                    i.dueDate,
                                    i.totalAmount,
                                    i.paidAmount,
                                    i.balanceAmount,
                                    i.status
                                ])
                            )
                        }
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                        <Download className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
                    </button>
                    <button
                        onClick={openCreateModal}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold shadow-lg shadow-black/15"
                    >
                        <Plus className="w-4 h-4" /> Create Invoice
                    </button>
                </div>
            </div>

            {/* AI Automation Banner */}
            <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                            AI Project-to-Invoice Automation
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                            Generate a draft invoice from a project's completed milestones, budget, and client details. Approval is required before sending.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        value={selectedAIProjectId}
                        onChange={(e) => setSelectedAIProjectId(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                    >
                        <option value="">Select project</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name} ({p.status || 'Active'})
                            </option>
                        ))}
                    </select>
                    <button
                        disabled={generatingAI || projects.length === 0}
                        onClick={handleAIGenerateFromProject}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold disabled:opacity-50"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        {generatingAI ? 'Generating...' : 'AI Draft Invoice'}
                    </button>
                </div>
            </div>

            {/* 8 Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${ active ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                        >
                            <span>{tab.label}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px]">{tab.count}</span>
                        </button>
                    );
                })}
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search invoice #, client, project or GST..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                />
            </div>

            {/* Table */}
            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">
                    Loading invoices...
                </div>
            ) : (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                                    <th className="py-3.5 px-4">Invoice #</th>
                                    <th className="py-3.5 px-4">Client & Project</th>
                                    <th className="py-3.5 px-4">Dates & Terms</th>
                                    <th className="py-3.5 px-4">Total (incl. GST)</th>
                                    <th className="py-3.5 px-4">Paid / Balance</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)] text-xs">
                                {filteredInvoices.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)]">
                                            No invoices in this category. Click "Create Invoice" or use AI Draft Invoice.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredInvoices.map((inv) => (
                                        <tr
                                            key={inv.id}
                                            onClick={() => setPreviewInvoice(inv)}
                                            className="hover:bg-[var(--bg-elevated)]/40 cursor-pointer"
                                        >
                                            <td className="py-3.5 px-4">
                                                <div className="font-mono font-bold text-[var(--color-primary)]">{inv.invoiceNumber}</div>
                                                {inv.aiGenerated && (
                                                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                                                        AI Draft {inv.requiresApproval ? '• Needs Approval' : ''}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-sm font-semibold text-[var(--text-primary)]">{inv.clientName}</div>
                                                <div className="text-[var(--text-secondary)]">{inv.projectName || 'Standalone'}</div>
                                            </td>
                                            <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                                                <div>Due: {inv.dueDate}</div>
                                                <div className="text-[var(--text-secondary)]">{inv.paymentTerms}</div>
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-[var(--text-primary)]">
                                                {formatINR(inv.totalAmount)}
                                                <div className="text-[10px] text-[var(--text-secondary)] font-normal">GST {inv.gstRate}%</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-emerald-400 font-semibold">Paid: {formatINR(inv.paidAmount)}</div>
                                                <div className="text-amber-300">Bal: {formatINR(inv.balanceAmount)}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`px-2 py-0.5 rounded-md font-semibold border ${statusStyle(inv.status, inv.isOverdue)}`}>
                                                    {inv.isOverdue && !['Paid', 'Cancelled', 'Draft'].includes(inv.status) ? `${inv.status} (Overdue)` : inv.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        onClick={() => handleSendInvoice(inv)}
                                                        className="p-1.5 rounded-lg text-sky-400 hover:bg-sky-500/10"
                                                        title={inv.requiresApproval ? 'Approve & Send Email' : 'Send Invoice Email'}
                                                    >
                                                        <Send className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handlePrintPDF(inv)}
                                                        className="p-1.5 rounded-lg text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                                                        title="Download / Print PDF"
                                                    >
                                                        <Printer className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDuplicate(inv)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                                        title="Duplicate Invoice"
                                                    >
                                                        <Copy className="w-4 h-4" />
                                                    </button>
                                                    {inv.status !== 'Paid' && (
                                                        <button
                                                            onClick={() => handleRemind(inv)}
                                                            className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/10"
                                                            title="Send Payment Reminder"
                                                        >
                                                            <Bell className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => openEditModal(inv)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={async () => {
                                                            await api.delete(`/finance/invoices/${inv.id}`);
                                                            loadAll();
                                                        }}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* CREATE / EDIT INVOICE MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">
                                {editingInvoice ? `Edit ${editingInvoice.invoiceNumber}` : 'Add Invoice'}
                            </h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Invoice Number</label>
                                    <input readOnly value={formNumber} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Name *</label>
                                    <input
                                        list="invoice-clients-list"
                                        required
                                        value={formClient}
                                        onChange={(e) => setFormClient(e.target.value)}
                                        placeholder="Enter client name"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                    <datalist id="invoice-clients-list">
                                        {clients.map((c) => (
                                            <option key={c} value={c} />
                                        ))}
                                    </datalist>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project Name</label>
                                    <select
                                        value={formProject}
                                        onChange={(e) => setFormProject(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select project name</option>
                                        {projects.map((p) => (
                                            <option key={p.id} value={p.name}>
                                                {p.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Invoice Date</label>
                                    <DatePickerField placeholder="Enter invoice date" value={formInvoiceDate} onChange={(val) => setFormInvoiceDate(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Due Date</label>
                                    <DatePickerField placeholder="Enter due date" value={formDueDate} onChange={(val) => setFormDueDate(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Terms</label>
                                    <select value={formPaymentTerms} onChange={(e) => setFormPaymentTerms(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select payment terms</option>
                                        {PAYMENT_TERMS.map((t) => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Template</label>
                                    <select value={formTemplate} onChange={(e) => setFormTemplate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select template</option>
                                        {TEMPLATES.map((t) => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Billing Address</label>
                                    <input value={formAddress} onChange={(e) => setFormAddress(e.target.value)} placeholder="Enter billing address" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">GST Number</label>
                                    <input value={formGSTNumber} onChange={(e) => setFormGSTNumber(e.target.value)} placeholder="Enter GST number" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)] font-mono" />
                                </div>
                            </div>

                            {/* Line Items Builder */}
                            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[var(--text-secondary)]">Items / Services</label>
                                    <button
                                        type="button"
                                        onClick={() => setFormItems((prev) => [...prev, { description: '', quantity: 1, unitPrice: 0 }])}
                                        className="flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary)]"
                                    >
                                        <PlusCircle className="w-3.5 h-3.5" /> Add Item
                                    </button>
                                </div>
                                {formItems.map((item, idx) => (
                                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                                        <input
                                            className="col-span-6 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                            placeholder="Enter item or service description"
                                            value={item.description}
                                            onChange={(e) =>
                                                setFormItems((prev) => prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))
                                            }
                                        />
                                        <input
                                            type="number"
                                            min="1"
                                            className="col-span-2 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                            placeholder="Enter quantity"
                                            value={item.quantity}
                                            onChange={(e) =>
                                                setFormItems((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: Number(e.target.value) || 0 } : it)))
                                            }
                                        />
                                        <input
                                            type="number"
                                            min="0"
                                            className="col-span-3 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                                            placeholder="Enter unit price"
                                            value={item.unitPrice}
                                            onChange={(e) =>
                                                setFormItems((prev) => prev.map((it, i) => (i === idx ? { ...it, unitPrice: Number(e.target.value) || 0 } : it)))
                                            }
                                        />
                                        <button
                                            type="button"
                                            disabled={formItems.length === 1}
                                            onClick={() => setFormItems((prev) => prev.filter((_, i) => i !== idx))}
                                            className="col-span-1 text-center text-[var(--text-secondary)] hover:text-rose-400 disabled:opacity-30"
                                        >
                                            <Trash2 className="w-4 h-4 mx-auto" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Totals & Tax */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                <div className="space-y-3">
                                    <div className="grid grid-cols-3 gap-2">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Discount</label>
                                            <input placeholder="Enter discount" type="number" min="0" value={formDiscount} onChange={(e) => setFormDiscount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Type</label>
                                            <select value={formDiscountType} onChange={(e) => setFormDiscountType(e.target.value as 'percent' | 'flat')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]">
                                                <option value="percent">%</option>
                                                <option value="flat">Flat ₹</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">GST (%)</label>
                                            <input placeholder="Enter GST" type="number" min="0" max="28" value={formGstRate} onChange={(e) => setFormGstRate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                                        <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as InvoiceStatus | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                            <option value="">Select status</option>
                                            {INVOICE_STATUSES.map((s) => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Notes</label>
                                        <textarea placeholder="Enter notes" rows={2} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]" />
                                    </div>
                                </div>

                                <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2 text-xs">
                                    <div className="flex justify-between text-[var(--text-secondary)]">
                                        <span>Subtotal</span>
                                        <span>{formatINR(calcSummary.subtotal)}</span>
                                    </div>
                                    <div className="flex justify-between text-[var(--text-secondary)]">
                                        <span>Discount</span>
                                        <span>- {formatINR(calcSummary.discountAmt)}</span>
                                    </div>
                                    <div className="flex justify-between text-[var(--text-secondary)]">
                                        <span>GST ({formGstRate}%)</span>
                                        <span>+ {formatINR(calcSummary.gstAmt)}</span>
                                    </div>
                                    <div className="flex justify-between text-base font-bold text-[var(--text-primary)] border-t border-[var(--border-color)] pt-2">
                                        <span>Total Amount</span>
                                        <span className="text-emerald-400">{formatINR(calcSummary.totalAmount)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                                    {saving ? 'Saving...' : editingInvoice ? 'Update Invoice' : 'Save Invoice'}
                                </button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* INVOICE PREVIEW & PAYMENT HISTORY MODAL */}
            {previewInvoice && (
                <div {...backdropCloseProps(() => setPreviewInvoice(null))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <div className="font-mono text-[var(--color-primary)] font-bold text-sm">{previewInvoice.invoiceNumber}</div>
                                <h3 className="text-xl font-bold text-[var(--text-primary)]">{previewInvoice.clientName}</h3>
                                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                                    Project: {previewInvoice.projectName || 'General'} • Template: {previewInvoice.template}
                                </div>
                            </div>
                            <button onClick={() => setPreviewInvoice(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-3 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[var(--text-secondary)]">Total Amount</div>
                                <div className="text-base font-bold text-[var(--text-primary)] mt-0.5">{formatINR(previewInvoice.totalAmount)}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[var(--text-secondary)]">Paid Amount</div>
                                <div className="text-base font-bold text-emerald-400 mt-0.5">{formatINR(previewInvoice.paidAmount)}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                                <div className="text-[var(--text-secondary)]">Remaining Balance</div>
                                <div className="text-base font-bold text-amber-400 mt-0.5">{formatINR(previewInvoice.balanceAmount)}</div>
                            </div>
                        </div>

                        <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2 text-xs">
                            <div className="font-semibold text-[var(--text-primary)] mb-2">Invoice Payment History</div>
                            {(previewInvoice.paymentHistory || []).length === 0 ? (
                                <p className="text-[var(--text-tertiary)]">No payments recorded against this invoice yet.</p>
                            ) : (
                                (previewInvoice.paymentHistory || []).map((ph, idx) => (
                                    <div key={idx} className="flex justify-between py-1.5 border-b border-[var(--border-color)] last:border-0 text-[var(--text-secondary)]">
                                        <span>{ph.paymentCode} ({ph.receiptNumber}) • {ph.paymentMethod}</span>
                                        <span className="text-emerald-400 font-semibold">{formatINR(ph.amount)}</span>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="flex justify-end gap-2">
                            <button onClick={() => handlePrintPDF(previewInvoice)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                                <Printer className="w-3.5 h-3.5" /> Download / Print PDF
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
