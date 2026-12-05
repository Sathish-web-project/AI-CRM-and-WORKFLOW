import React, { useEffect, useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Filter,
  MoreVertical,
  Paperclip,
  Plus,
  PlusCircle,
  Printer,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { exportToExcelCSV, formatINR, printDocumentHTML } from '../utils/rbac';
import {
  InvoiceDeleteModal,
  InvoiceDetailsDrawer,
  InvoiceItem,
  InvoiceLineItem,
  InvoiceStatus,
  invoiceStatusBadge,
} from '../components/invoices/InvoiceDetailsDrawer';

type InvoiceTab =
  | 'all'
  | 'draft'
  | 'sent'
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled';

const TEMPLATES = ['Modern Enterprise', 'Minimalist Tax Invoice', 'Classic Consulting'];
const PAYMENT_TERMS = ['Net 7', 'Net 15', 'Net 30', 'Custom'];
const INVOICE_STATUSES: InvoiceStatus[] = [
  'Draft',
  'Pending Approval',
  'Sent',
  'Viewed',
  'Unpaid',
  'Partially Paid',
  'Paid',
  'Cancelled',
];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

export default function Invoices() {
  const { profile } = useUser();
  const currentUserName =
    `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Admin';

  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [clients, setClients] = useState<string[]>([]);
  const [crmContactsRaw, setCrmContactsRaw] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<InvoiceTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Pagination & menus
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals & Drawers
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InvoiceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // AI Draft state
  const [selectedAIProjectId, setSelectedAIProjectId] = useState('');
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiBannerMsg, setAiBannerMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  // Add / Edit Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formPreviewMode, setFormPreviewMode] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceItem | null>(null);
  const [formNumber, setFormNumber] = useState('');
  const [formClient, setFormClient] = useState('');
  const [formClientCompany, setFormClientCompany] = useState('');
  const [formClientEmail, setFormClientEmail] = useState('');
  const [formClientPhone, setFormClientPhone] = useState('');
  const [formProject, setFormProject] = useState('');
  const [formInvoiceDate, setFormInvoiceDate] = useState(toDateInput());
  const [formDueDate, setFormDueDate] = useState(toDateInput(new Date(Date.now() + 86400000 * 30)));
  const [formAddress, setFormAddress] = useState('');
  const [formGSTNumber, setFormGSTNumber] = useState('');
  const [formItems, setFormItems] = useState<InvoiceLineItem[]>([
    { description: 'Consulting & Development Services', quantity: 1, unitPrice: 25000 },
  ]);
  const [formDiscount, setFormDiscount] = useState('0');
  const [formDiscountType, setFormDiscountType] = useState<'percent' | 'flat'>('percent');
  const [formTaxMode, setFormTaxMode] = useState<'cgst_sgst' | 'igst'>('cgst_sgst');
  const [formGstRate, setFormGstRate] = useState('18');
  const [formAdditionalCharges, setFormAdditionalCharges] = useState('0');
  const [formPaymentTerms, setFormPaymentTerms] = useState('');
  const [formTemplate, setFormTemplate] = useState('');
  const [formStatus, setFormStatus] = useState<InvoiceStatus | ''>('');
  const [formNotes, setFormNotes] = useState('Thank you for your business. Please remit payment by due date.');
  const [formTermsText, setFormTermsText] = useState('Payments are due within the agreed net terms. Late balances may attract standard interest.');
  const [formAttachmentName, setFormAttachmentName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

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
        api.get('/crm/companies'),
      ]);
      if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
        setInvoices(invRes.value.data.data || []);
      }
      if (projRes.status === 'fulfilled' && projRes.value.data?.success) {
        setProjects(projRes.value.data.data || []);
      }
      const cSet = new Set<string>();
      const rawList: any[] = [];
      if (compRes.status === 'fulfilled' && compRes.value.data?.success) {
        (compRes.value.data.data || []).forEach((c: any) => {
          if (c.name) cSet.add(c.name);
          rawList.push(c);
        });
      }
      if (contactRes.status === 'fulfilled' && contactRes.value.data?.success) {
        (contactRes.value.data.data || []).forEach((c: any) => {
          if (c.name) cSet.add(c.name);
          rawList.push(c);
        });
      }
      setCrmContactsRaw(rawList);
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

  // Auto-populate contact metadata when selecting an existing CRM client
  const handleSelectClientName = (val: string) => {
    setFormClient(val);
    const match = crmContactsRaw.find(
      (c) => String(c.name || '').trim().toLowerCase() === val.trim().toLowerCase()
    );
    if (match) {
      if (!formClientEmail && match.email) setFormClientEmail(match.email);
      if (!formClientPhone && match.phone) setFormClientPhone(match.phone);
      if (!formClientCompany && match.company) setFormClientCompany(match.company);
    }
  };

  // Live Form Calculations
  const calcSummary = useMemo(() => {
    const subtotal = formItems.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
      0
    );
    const discRaw = Number(formDiscount) || 0;
    const discountAmt = formDiscountType === 'percent' ? (subtotal * discRaw) / 100 : discRaw;
    const additional = Math.max(0, Number(formAdditionalCharges) || 0);
    const afterDiscount = Math.max(0, subtotal - discountAmt + additional);
    const gstRateNum = Number(formGstRate) || 0;
    const gstAmt = (afterDiscount * gstRateNum) / 100;
    const cgstAmt = formTaxMode === 'cgst_sgst' ? Math.round((gstAmt / 2) * 100) / 100 : 0;
    const sgstAmt = formTaxMode === 'cgst_sgst' ? Math.round((gstAmt / 2) * 100) / 100 : 0;
    const igstAmt = formTaxMode === 'igst' ? Math.round(gstAmt * 100) / 100 : 0;
    const totalAmount = Math.round((afterDiscount + gstAmt) * 100) / 100;
    return { subtotal, discountAmt, additional, gstAmt, cgstAmt, sgstAmt, igstAmt, totalAmount };
  }, [formItems, formDiscount, formDiscountType, formGstRate, formAdditionalCharges, formTaxMode]);

  // Real summary statistics
  const kpiStats = useMemo(() => {
    const totalBilled = invoices.reduce((s, i) => s + (Number(i.totalAmount) || 0), 0);
    const totalPaid = invoices.reduce((s, i) => s + (Number(i.paidAmount) || 0), 0);
    const totalBalance = invoices.reduce((s, i) => s + (Number(i.balanceAmount) || 0), 0);
    const overdueCount = invoices.filter((i) => i.isOverdue).length;
    const draftCount = invoices.filter((i) => i.status === 'Draft').length;
    return { totalBilled, totalPaid, totalBalance, overdueCount, draftCount };
  }, [invoices]);

  const tabCounts = useMemo(() => {
    return {
      all: invoices.length,
      draft: invoices.filter((i) => i.status === 'Draft' || i.status === 'Pending Approval').length,
      sent: invoices.filter((i) => i.status === 'Sent' || i.status === 'Viewed').length,
      unpaid: invoices.filter((i) => i.status === 'Unpaid' || i.status === 'Sent').length,
      partially_paid: invoices.filter((i) => i.status === 'Partially Paid').length,
      paid: invoices.filter((i) => i.status === 'Paid').length,
      overdue: invoices.filter((i) => i.isOverdue).length,
      cancelled: invoices.filter((i) => i.status === 'Cancelled').length,
    };
  }, [invoices]);

  const allClientFilterOptions = useMemo(() => {
    const s = new Set<string>(clients);
    invoices.forEach((inv) => {
      if (inv.clientName) s.add(inv.clientName);
    });
    return Array.from(s).sort((a, b) => a.localeCompare(b));
  }, [clients, invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((i) => {
      if (activeTab === 'draft' && i.status !== 'Draft' && i.status !== 'Pending Approval') return false;
      if (activeTab === 'sent' && i.status !== 'Sent' && i.status !== 'Viewed') return false;
      if (activeTab === 'unpaid' && i.status !== 'Unpaid' && i.status !== 'Sent') return false;
      if (activeTab === 'partially_paid' && i.status !== 'Partially Paid') return false;
      if (activeTab === 'paid' && i.status !== 'Paid') return false;
      if (activeTab === 'overdue' && !i.isOverdue) return false;
      if (activeTab === 'cancelled' && i.status !== 'Cancelled') return false;

      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      if (paymentFilter === 'Paid' && i.status !== 'Paid') return false;
      if (paymentFilter === 'Partially Paid' && i.status !== 'Partially Paid') return false;
      if (paymentFilter === 'Unpaid' && (Number(i.paidAmount) || 0) > 0) return false;
      if (clientFilter !== 'All' && i.clientName !== clientFilter) return false;
      if (dateFrom && (i.invoiceDate || '') < dateFrom) return false;
      if (dateTo && (i.invoiceDate || '') > dateTo) return false;

      if (q) {
        const hay = [i.invoiceNumber, i.clientName, i.projectName, i.gstNumber]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, activeTab, statusFilter, paymentFilter, clientFilter, dateFrom, dateTo, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, statusFilter, paymentFilter, clientFilter, dateFrom, dateTo, searchQuery, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedInvoices = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredInvoices.slice(start, start + pageSize);
  }, [filteredInvoices, safePage, pageSize]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (statusFilter !== 'All') chips.push({ key: 'st', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') });
    if (paymentFilter !== 'All') chips.push({ key: 'pay', label: `Payment: ${paymentFilter}`, clear: () => setPaymentFilter('All') });
    if (clientFilter !== 'All') chips.push({ key: 'cli', label: `Client: ${clientFilter}`, clear: () => setClientFilter('All') });
    if (dateFrom) chips.push({ key: 'df', label: `From: ${dateFrom}`, clear: () => setDateFrom('') });
    if (dateTo) chips.push({ key: 'dt', label: `To: ${dateTo}`, clear: () => setDateTo('') });
    return chips;
  }, [statusFilter, paymentFilter, clientFilter, dateFrom, dateTo]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setPaymentFilter('All');
    setClientFilter('All');
    setDateFrom('');
    setDateTo('');
  };

  const openCreateModal = () => {
    setEditingInvoice(null);
    setFormPreviewMode(false);
    setFormError(null);
    setFormNumber(`INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`);
    setFormClient('');
    setFormClientCompany('');
    setFormClientEmail('');
    setFormClientPhone('');
    setFormProject('');
    setFormInvoiceDate(toDateInput());
    setFormDueDate(toDateInput(new Date(Date.now() + 86400000 * 30)));
    setFormAddress('');
    setFormGSTNumber('');
    setFormItems([{ description: 'Software Engineering & Delivery', quantity: 1, unitPrice: 25000 }]);
    setFormDiscount('0');
    setFormDiscountType('percent');
    setFormTaxMode('cgst_sgst');
    setFormGstRate('18');
    setFormAdditionalCharges('0');
    setFormPaymentTerms('');
    setFormTemplate('');
    setFormStatus('');
    setFormNotes('Thank you for partnering with SR WEBWORKS BMS.');
    setFormTermsText('Payments are due within the agreed net terms. Late balances may attract standard interest.');
    setFormAttachmentName('');
    setIsFormOpen(true);
  };

  const openEditModal = (inv: InvoiceItem) => {
    setEditingInvoice(inv);
    setFormPreviewMode(false);
    setFormError(null);
    setFormNumber(inv.invoiceNumber);
    setFormClient(inv.clientName);
    setFormClientCompany(inv.clientCompany || '');
    setFormClientEmail(inv.clientEmail || '');
    setFormClientPhone(inv.clientPhone || '');
    setFormProject(inv.projectName || '');
    setFormInvoiceDate((inv.invoiceDate || '').slice(0, 10) || toDateInput());
    setFormDueDate((inv.dueDate || '').slice(0, 10) || toDateInput());
    setFormAddress(inv.billingAddress || '');
    setFormGSTNumber(inv.gstNumber || '');
    setFormItems(
      inv.items?.length
        ? inv.items
        : [{ description: 'Project Services', quantity: 1, unitPrice: inv.totalAmount || 0 }]
    );
    setFormDiscount(String(inv.discount || 0));
    setFormDiscountType(inv.discountType || 'percent');
    setFormTaxMode(inv.taxMode || 'cgst_sgst');
    setFormGstRate(String(inv.gstRate ?? 18));
    setFormAdditionalCharges(String(inv.additionalCharges || 0));
    setFormPaymentTerms(inv.paymentTerms || 'Net 30');
    setFormTemplate(inv.template || 'Modern Enterprise');
    setFormStatus(inv.status);
    setFormNotes(inv.notes || '');
    setFormTermsText(inv.termsAndConditions || '');
    setFormAttachmentName(inv.attachmentName || '');
    setIsFormOpen(true);
  };

  const submitWithStatus = async (overrideStatus?: InvoiceStatus) => {
    if (!formClient.trim()) {
      setFormError('Client Name is required.');
      return;
    }
    if (formItems.length === 0 || formItems.every((it) => !it.description.trim())) {
      setFormError('Add at least one invoice line item with a description.');
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      const targetStatus = (overrideStatus || formStatus || 'Draft') as InvoiceStatus;
      const payload = {
        invoiceNumber: formNumber,
        clientName: formClient.trim(),
        clientCompany: formClientCompany.trim(),
        clientEmail: formClientEmail.trim(),
        clientPhone: formClientPhone.trim(),
        projectName: formProject,
        invoiceDate: formInvoiceDate,
        dueDate: formDueDate,
        billingAddress: formAddress,
        gstNumber: formGSTNumber,
        items: formItems,
        discount: Number(formDiscount) || 0,
        discountType: formDiscountType,
        taxMode: formTaxMode,
        cgstAmount: calcSummary.cgstAmt,
        sgstAmount: calcSummary.sgstAmt,
        igstAmount: calcSummary.igstAmt,
        additionalCharges: calcSummary.additional,
        gstRate: Number(formGstRate) || 0,
        subtotal: calcSummary.subtotal,
        totalAmount: calcSummary.totalAmount,
        paymentTerms: formPaymentTerms || 'Net 30',
        template: formTemplate || 'Modern Enterprise',
        status: targetStatus,
        requiresApproval: targetStatus === 'Draft' || targetStatus === 'Pending Approval',
        notes: formNotes,
        termsAndConditions: formTermsText,
        attachmentName: formAttachmentName,
        actor: currentUserName,
      };

      if (editingInvoice) {
        await api.put(`/finance/invoices/${editingInvoice.id}`, payload);
        showToast(`Invoice ${formNumber} updated.`);
      } else {
        await api.post('/finance/invoices', payload);
        showToast(`Invoice ${formNumber} saved as ${targetStatus}.`);
      }
      setIsFormOpen(false);
      await loadAll();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Failed to save invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitWithStatus();
  };

  const handleAIGenerateFromProject = async () => {
    const proj = projects.find((p) => String(p.id) === selectedAIProjectId) || projects[0];
    if (!proj) {
      setAiBannerMsg({ text: 'Create a project first to generate an AI draft invoice.', tone: 'error' });
      return;
    }
    setGeneratingAI(true);
    setAiBannerMsg(null);
    try {
      const metaRaw = localStorage.getItem('nexora_projects_extended_meta');
      const meta = metaRaw ? JSON.parse(metaRaw)[String(proj.id)] || {} : {};
      const res = await api.post('/finance/invoices/ai-from-project', {
        projectId: proj.id,
        projectName: proj.name,
        clientName: meta.client || proj.client,
        budget: meta.budget ?? proj.budget,
        technologies: meta.technologies || proj.technologies,
        milestones: meta.milestones || proj.milestones,
      });
      await loadAll();
      setActiveTab('draft');
      const msg = `AI Draft Invoice "${res.data?.data?.invoiceNumber}" created (Approval required before sending).`;
      setAiBannerMsg({ text: msg, tone: 'success' });
      showToast(msg);
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || 'AI generation failed.';
      setAiBannerMsg({ text: errMsg, tone: 'error' });
      showToast(errMsg);
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleSendInvoice = async (inv: InvoiceItem) => {
    try {
      await api.post(`/finance/invoices/${inv.id}/send`, {
        approved: true,
        actor: currentUserName,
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/finance/invoices/${deleteTarget.id}`);
      if (previewInvoice?.id === deleteTarget.id) setPreviewInvoice(null);
      setDeleteTarget(null);
      await loadAll();
      showToast(`Invoice ${deleteTarget.invoiceNumber} deleted.`);
    } catch {
      showToast('Failed to delete invoice.');
    } finally {
      setDeleting(false);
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
           <div class="brand">SR WEBWORKS ENTERPRISE INVOICE</div>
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
    { id: 'cancelled', label: 'Cancelled Invoices', count: tabCounts.cancelled },
  ];

  return (
    <div
      className="space-y-4 pb-12"
      onClick={() => {
        if (openMenuId) setOpenMenuId(null);
      }}
    >
      {toast && (
        <div className="fixed bottom-6 right-6 z-[120] px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/40 text-[var(--text-primary)] text-xs font-semibold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Enterprise Page Header */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight m-0">
                Invoice Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                {invoices.length} Invoices
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">
              GST billing, AI draft generation from completed projects, templates, reminders & PDF invoices
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToExcelCSV(
                'sr-webworks-invoices',
                ['Invoice #', 'Client', 'Project', 'Invoice Date', 'Due Date', 'Terms', 'Total', 'Paid', 'Balance', 'Status'],
                filteredInvoices.map((i) => [
                  i.invoiceNumber,
                  i.clientName,
                  i.projectName,
                  i.invoiceDate,
                  i.dueDate,
                  i.paymentTerms,
                  i.totalAmount,
                  i.paidAmount,
                  i.balanceAmount,
                  i.status,
                ])
              )
            }
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Invoice
          </button>
        </div>
      </div>

      {/* 4 Compact Financial Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/45 p-4 transition-all cursor-pointer"
        >
          <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center justify-between">
            <span>Total Billed (Incl. GST)</span>
            <FileText className="w-4 h-4 text-[var(--color-primary)]" />
          </div>
          <div className="text-2xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums">
            {formatINR(kpiStats.totalBilled)}
          </div>
          <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{invoices.length} total invoice(s)</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('paid')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-emerald-500/45 p-4 transition-all cursor-pointer"
        >
          <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center justify-between">
            <span>Collected Revenue</span>
            <Wallet className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 mt-1.5 tabular-nums">
            {formatINR(kpiStats.totalPaid)}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Paid: {tabCounts.paid} • Partial: {tabCounts.partially_paid}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('unpaid')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-amber-500/45 p-4 transition-all cursor-pointer"
        >
          <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center justify-between">
            <span>Outstanding Balance</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 mt-1.5 tabular-nums">
            {formatINR(kpiStats.totalBalance)}
          </div>
          <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">Awaiting client remittance</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('overdue')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-rose-500/45 p-4 transition-all cursor-pointer"
        >
          <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center justify-between">
            <span>Overdue & Pending Drafts</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 mt-1.5 tabular-nums">
            {kpiStats.overdueCount}
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Overdue • Drafts needing review: {kpiStats.draftCount}
          </div>
        </button>
      </div>

      {/* AI Project-to-Invoice Automation Panel */}
      <div className="rounded-2xl border border-[var(--color-primary)]/35 bg-[var(--color-primary-soft)] p-4 space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/30 text-[var(--color-primary)] shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                  AI Project-to-Invoice Automation
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                  <ShieldAlert className="w-3 h-3" /> Approval Required Before Sending
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">
                Automatically drafts an itemized GST invoice from project milestones, budget, and client details without sending automatically.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedAIProjectId}
              onChange={(e) => setSelectedAIProjectId(e.target.value)}
              aria-label="Select project for AI draft invoice"
              className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="">Select project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.status || 'Active'})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={generatingAI || projects.length === 0}
              onClick={handleAIGenerateFromProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className={`w-3.5 h-3.5 ${generatingAI ? 'animate-spin' : ''}`} />
              {generatingAI ? 'Generating Draft...' : 'AI Draft Invoice'}
            </button>
          </div>
        </div>

        {aiBannerMsg && (
          <div
            className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
              aiBannerMsg.tone === 'error'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                : 'bg-[var(--bg-card)] border-[var(--color-primary)]/30 text-[var(--color-primary)]'
            }`}
          >
            {aiBannerMsg.text}
          </div>
        )}
      </div>

      {/* 8 Status Management Pills */}
      <div className="flex items-center md:flex-wrap gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Advanced Search & Filter Toolbar */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter invoice #, client name, project name, or GST number to search..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--color-primary)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
              showFilters || activeFilterChips.length > 0
                ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-color)] text-[var(--text-primary)]'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filters
            {activeFilterChips.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[10px] font-bold">
                {activeFilterChips.length}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                Invoice Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">Select Status (All)</option>
                {INVOICE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                Payment Status
              </label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">Select Payment (All)</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                Client
              </label>
              <select
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                <option value="All">Select Client (All)</option>
                {allClientFilterOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                Date From
              </label>
              <DatePickerField value={dateFrom} onChange={setDateFrom} placeholder="Enter start date" />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                Date To
              </label>
              <DatePickerField value={dateTo} onChange={setDateTo} placeholder="Enter end date" />
            </div>
          </div>
        )}

        {(activeFilterChips.length > 0 || searchQuery.trim()) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--text-tertiary)] font-semibold">
                {filteredInvoices.length} matching invoice(s):
              </span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30 font-semibold cursor-pointer"
                >
                  {chip.label}
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold underline cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Invoices Directory Table + Mobile Cards */}
      {loading ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-12 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          {filteredInvoices.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <FileText className="w-9 h-9 text-[var(--color-primary)] mx-auto opacity-80" />
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                {invoices.length === 0 ? 'No invoices created yet' : 'No invoices match your filters'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                Create an itemized GST invoice manually or generate an AI draft from a project.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                {(activeFilterChips.length > 0 || searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create Invoice
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 10-Column Enterprise Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
                      <th className="py-3.5 px-4">Invoice #</th>
                      <th className="py-3.5 px-3">Client & Project</th>
                      <th className="py-3.5 px-3">Invoice Date</th>
                      <th className="py-3.5 px-3">Due Date</th>
                      <th className="py-3.5 px-3">Terms</th>
                      <th className="py-3.5 px-3">Total (Incl. GST)</th>
                      <th className="py-3.5 px-3">Paid</th>
                      <th className="py-3.5 px-3">Balance</th>
                      <th className="py-3.5 px-3">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-xs">
                    {paginatedInvoices.map((inv) => {
                      const canSend = inv.status !== 'Paid' && inv.status !== 'Cancelled';
                      const canRemind = !['Paid', 'Cancelled', 'Draft'].includes(inv.status);
                      const menuOpen = openMenuId === inv.id;

                      return (
                        <tr
                          key={inv.id}
                          onClick={() => setPreviewInvoice(inv)}
                          className="hover:bg-[var(--hover-bg)] cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <div className="font-mono font-bold text-[var(--color-primary)]">
                              {inv.invoiceNumber}
                            </div>
                            {inv.aiGenerated && (
                              <span className="inline-block mt-1 px-1.5 py-0.2 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                                AI Draft {inv.requiresApproval ? '• Approval' : ''}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <div className="font-bold text-[var(--text-primary)] max-w-[175px] truncate">
                              {inv.clientName}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] max-w-[175px] truncate">
                              {inv.projectName || 'Standalone'}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 align-top whitespace-nowrap text-[var(--text-secondary)]">
                            {inv.invoiceDate}
                          </td>

                          <td
                            className={`py-3.5 px-3 align-top whitespace-nowrap font-medium ${
                              inv.isOverdue ? 'text-rose-400 font-semibold' : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {inv.dueDate}
                          </td>

                          <td className="py-3.5 px-3 align-top whitespace-nowrap text-[var(--text-secondary)]">
                            {inv.paymentTerms || 'Net 30'}
                          </td>

                          <td className="py-3.5 px-3 align-top whitespace-nowrap font-bold text-[var(--text-primary)] tabular-nums">
                            {formatINR(inv.totalAmount)}
                            <div className="text-[10px] font-normal text-[var(--text-tertiary)]">
                              GST {inv.gstRate}%
                            </div>
                          </td>

                          <td className="py-3.5 px-3 align-top whitespace-nowrap font-semibold text-emerald-400 tabular-nums">
                            {formatINR(inv.paidAmount)}
                          </td>

                          <td className="py-3.5 px-3 align-top whitespace-nowrap font-bold text-amber-300 tabular-nums">
                            {formatINR(inv.balanceAmount)}
                          </td>

                          <td className="py-3.5 px-3 align-top whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${invoiceStatusBadge(
                                inv.status,
                                inv.isOverdue
                              )}`}
                            >
                              {inv.isOverdue && !['Paid', 'Cancelled', 'Draft'].includes(inv.status)
                                ? `${inv.status} (Overdue)`
                                : inv.status}
                            </span>
                          </td>

                          <td
                            className="py-3.5 px-4 align-top text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1 justify-end">
                              <button
                                type="button"
                                onClick={() => setPreviewInvoice(inv)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                                title="View Invoice Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!canSend}
                                onClick={() => handleSendInvoice(inv)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sky-400 hover:bg-sky-500/10 disabled:opacity-35 cursor-pointer"
                                title={inv.requiresApproval ? 'Approve & Send Email' : 'Send Invoice Email'}
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePrintPDF(inv)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] cursor-pointer"
                                title="Download / Print PDF"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              {/* Three-dot Menu */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() => setOpenMenuId(menuOpen ? null : inv.id)}
                                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                  title="More Actions"
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>
                                {menuOpen && (
                                  <div className="absolute right-0 mt-1 w-44 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] shadow-xl py-1.5 z-30 text-left text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        openEditModal(inv);
                                      }}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" /> Edit Invoice
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleDuplicate(inv);
                                      }}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                                    >
                                      <Copy className="w-3.5 h-3.5" /> Duplicate Invoice
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!canRemind}
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleRemind(inv);
                                      }}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-amber-400 hover:bg-[var(--hover-bg)] disabled:opacity-35 cursor-pointer"
                                    >
                                      <Bell className="w-3.5 h-3.5" /> Send Reminder
                                    </button>
                                    <div className="my-1 border-t border-[var(--border-color)]" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setDeleteTarget(inv);
                                      }}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Delete Invoice
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Small Tablet Cards */}
              <div className="md:hidden divide-y divide-[var(--border-color)]">
                {paginatedInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    onClick={() => setPreviewInvoice(inv)}
                    className="p-4 space-y-2.5 hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--color-primary)]">
                          {inv.invoiceNumber}
                        </span>
                        <div className="font-bold text-sm text-[var(--text-primary)]">{inv.clientName}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {inv.projectName || 'Standalone'} • Due {inv.dueDate}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${invoiceStatusBadge(
                          inv.status,
                          inv.isOverdue
                        )}`}
                      >
                        {inv.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="font-bold text-[var(--text-primary)]">{formatINR(inv.totalAmount)}</span>
                      <span className="text-emerald-400">Paid: {formatINR(inv.paidAmount)}</span>
                      <span className="text-amber-300">Bal: {formatINR(inv.balanceAmount)}</span>
                    </div>

                    <div
                      className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handlePrintPDF(inv)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[11px] font-semibold"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(inv)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-primary)]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(inv)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-400 text-[11px] font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Bar */}
              <div className="px-4 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span>
                    Showing{' '}
                    <strong className="text-[var(--text-primary)]">
                      {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredInvoices.length)}
                    </strong>{' '}
                    of <strong className="text-[var(--text-primary)]">{filteredInvoices.length}</strong> invoices
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold text-[var(--text-primary)]">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* CREATE / EDIT INVOICE MODAL (10-Section Structured Workflow) */}
      {isFormOpen && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setIsFormOpen(false))}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
                    {editingInvoice ? `Edit ${editingInvoice.invoiceNumber}` : 'Create New Invoice'}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)] m-0">
                    Structured GST billing workflow with live totals, tax mode & preview.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFormPreviewMode((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--color-primary)] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {formPreviewMode ? 'Back to Edit' : 'Preview Invoice'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {formPreviewMode ? (
                <div className="p-6 overflow-y-auto space-y-5 text-xs">
                  <div className="flex items-start justify-between border-b border-[var(--border-color)] pb-4">
                    <div>
                      <div className="font-mono font-bold text-sm text-[var(--color-primary)]">{formNumber}</div>
                      <h3 className="text-lg font-bold text-[var(--text-primary)] m-0 mt-1">{formClient || 'Client Name'}</h3>
                      <div className="text-[var(--text-secondary)]">{formAddress || 'Billing address not set'}</div>
                      {formGSTNumber && <div className="font-mono mt-1">GSTIN: {formGSTNumber}</div>}
                    </div>
                    <div className="text-right text-[var(--text-secondary)]">
                      <div>Date: <strong className="text-[var(--text-primary)]">{formInvoiceDate}</strong></div>
                      <div>Due: <strong className="text-[var(--text-primary)]">{formDueDate}</strong></div>
                      <div>Terms: <strong className="text-[var(--text-primary)]">{formPaymentTerms || 'Net 30'}</strong></div>
                    </div>
                  </div>

                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-color)] text-[10px] uppercase text-[var(--text-tertiary)]">
                        <th className="py-2">Description</th>
                        <th className="py-2 text-right">Qty</th>
                        <th className="py-2 text-right">Rate</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-color)]">
                      {formItems.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2 font-medium text-[var(--text-primary)]">{it.description}</td>
                          <td className="py-2 text-right">{it.quantity}</td>
                          <td className="py-2 text-right">{formatINR(it.unitPrice)}</td>
                          <td className="py-2 text-right font-semibold">{formatINR(it.quantity * it.unitPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-1.5 max-w-xs ml-auto">
                    <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(calcSummary.subtotal)}</span></div>
                    <div className="flex justify-between"><span>Discount</span><span>- {formatINR(calcSummary.discountAmt)}</span></div>
                    {calcSummary.additional > 0 && (
                      <div className="flex justify-between"><span>Additional Charges</span><span>+ {formatINR(calcSummary.additional)}</span></div>
                    )}
                    {formTaxMode === 'igst' ? (
                      <div className="flex justify-between"><span>IGST ({formGstRate}%)</span><span>+ {formatINR(calcSummary.igstAmt)}</span></div>
                    ) : (
                      <>
                        <div className="flex justify-between"><span>CGST ({Number(formGstRate) / 2}%)</span><span>+ {formatINR(calcSummary.cgstAmt)}</span></div>
                        <div className="flex justify-between"><span>SGST ({Number(formGstRate) / 2}%)</span><span>+ {formatINR(calcSummary.sgstAmt)}</span></div>
                      </>
                    )}
                    <div className="flex justify-between font-bold text-sm border-t border-[var(--border-color)] pt-2 text-[var(--color-primary)]">
                      <span>Grand Total</span>
                      <span>{formatINR(calcSummary.totalAmount)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <form id="invoice-form" onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
                  {formError && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold">
                      {formError}
                    </div>
                  )}

                  {/* Section 1-3: Client, Project & Invoice Information */}
                  <div className="space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      1. Client, Project & Invoice Details
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Invoice Number</label>
                        <input
                          readOnly
                          value={formNumber}
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] font-mono text-[var(--color-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Name *</label>
                        <input
                          list="invoice-clients-list"
                          required
                          value={formClient}
                          onChange={(e) => handleSelectClientName(e.target.value)}
                          placeholder="Enter or select client name"
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                        <datalist id="invoice-clients-list">
                          {clients.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Project Name</label>
                        <select
                          value={formProject}
                          onChange={(e) => setFormProject(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Invoice Date</label>
                        <DatePickerField value={formInvoiceDate} onChange={setFormInvoiceDate} placeholder="Enter invoice date" />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Due Date</label>
                        <DatePickerField value={formDueDate} onChange={setFormDueDate} placeholder="Enter due date" />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment Terms</label>
                        <select
                          value={formPaymentTerms}
                          onChange={(e) => setFormPaymentTerms(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        >
                          <option value="">Select payment terms</option>
                          {PAYMENT_TERMS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Template</label>
                        <select
                          value={formTemplate}
                          onChange={(e) => setFormTemplate(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        >
                          <option value="">Select template</option>
                          {TEMPLATES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Billing Info */}
                  <div className="space-y-3 pt-4 border-t border-[var(--border-color)]">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      2. Billing Information
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Company Name</label>
                        <input
                          value={formClientCompany}
                          onChange={(e) => setFormClientCompany(e.target.value)}
                          placeholder="Enter company name"
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Email</label>
                        <input
                          type="email"
                          value={formClientEmail}
                          onChange={(e) => setFormClientEmail(e.target.value)}
                          placeholder="Enter client email"
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Phone</label>
                        <input
                          type="tel"
                          value={formClientPhone}
                          onChange={(e) => setFormClientPhone(e.target.value)}
                          placeholder="Enter client phone"
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      <div className="md:col-span-2">
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Billing Address</label>
                        <input
                          value={formAddress}
                          onChange={(e) => setFormAddress(e.target.value)}
                          placeholder="Enter billing address"
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">GSTIN</label>
                        <input
                          value={formGSTNumber}
                          onChange={(e) => setFormGSTNumber(e.target.value)}
                          placeholder="Enter GSTIN"
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 5: Invoice Line Items */}
                  <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                        3. Invoice Items / Services
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormItems((prev) => [...prev, { description: '', quantity: 1, unitPrice: 0 }])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> Add Item
                      </button>
                    </div>
                    {formItems.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          className="col-span-6 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          placeholder="Enter item or service description"
                          value={item.description}
                          onChange={(e) =>
                            setFormItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                            )
                          }
                        />
                        <input
                          type="number"
                          min="1"
                          className="col-span-2 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          placeholder="Enter qty"
                          value={item.quantity}
                          onChange={(e) =>
                            setFormItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, quantity: Number(e.target.value) || 0 } : it
                              )
                            )
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          className="col-span-3 px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          placeholder="Enter rate"
                          value={item.unitPrice}
                          onChange={(e) =>
                            setFormItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, unitPrice: Number(e.target.value) || 0 } : it
                              )
                            )
                          }
                        />
                        <button
                          type="button"
                          disabled={formItems.length === 1}
                          onClick={() => setFormItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="col-span-1 text-center text-[var(--text-secondary)] hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 mx-auto" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Section 6-10: Tax Calculation, Notes, Terms, Attachment & Live Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start pt-2">
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="block font-semibold text-[var(--text-secondary)] mb-1">Tax Mode</label>
                          <select
                            value={formTaxMode}
                            onChange={(e) => setFormTaxMode(e.target.value as 'cgst_sgst' | 'igst')}
                            className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          >
                            <option value="cgst_sgst">CGST+SGST</option>
                            <option value="igst">IGST</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-[var(--text-secondary)] mb-1">GST (%)</label>
                          <input
                            placeholder="Enter GST"
                            type="number"
                            min="0"
                            max="28"
                            value={formGstRate}
                            onChange={(e) => setFormGstRate(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-[var(--text-secondary)] mb-1">Discount</label>
                          <input
                            placeholder="Enter discount"
                            type="number"
                            min="0"
                            value={formDiscount}
                            onChange={(e) => setFormDiscount(e.target.value)}
                            className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-[var(--text-secondary)] mb-1">Type</label>
                          <select
                            value={formDiscountType}
                            onChange={(e) => setFormDiscountType(e.target.value as 'percent' | 'flat')}
                            className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          >
                            <option value="percent">%</option>
                            <option value="flat">Flat ₹</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-[var(--text-secondary)] mb-1">Additional Charges (₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={formAdditionalCharges}
                            onChange={(e) => setFormAdditionalCharges(e.target.value)}
                            placeholder="Enter additional charges"
                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                          <select
                            value={formStatus}
                            onChange={(e) => setFormStatus(e.target.value as InvoiceStatus | '')}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                          >
                            <option value="">Select status</option>
                            {INVOICE_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Notes</label>
                        <textarea
                          placeholder="Enter invoice notes"
                          rows={2}
                          value={formNotes}
                          onChange={(e) => setFormNotes(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Terms & Conditions</label>
                        <textarea
                          placeholder="Enter terms and conditions"
                          rows={2}
                          value={formTermsText}
                          onChange={(e) => setFormTermsText(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">Reference Attachment</label>
                        <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] cursor-pointer text-[var(--text-secondary)] hover:border-[var(--color-primary)]">
                          <Paperclip className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                          <span className="truncate">{formAttachmentName || 'Attach supporting SOW / PO filename'}</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => setFormAttachmentName(e.target.files?.[0]?.name || '')}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Live Invoice Summary Card */}
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-5 space-y-2.5 text-xs">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                        Final Invoice Summary
                      </div>
                      <div className="flex justify-between text-[var(--text-secondary)]">
                        <span>Subtotal</span>
                        <span>{formatINR(calcSummary.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-[var(--text-secondary)]">
                        <span>Discount</span>
                        <span>- {formatINR(calcSummary.discountAmt)}</span>
                      </div>
                      {calcSummary.additional > 0 && (
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Additional Charges</span>
                          <span>+ {formatINR(calcSummary.additional)}</span>
                        </div>
                      )}
                      {formTaxMode === 'igst' ? (
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>IGST ({formGstRate || 0}%)</span>
                          <span>+ {formatINR(calcSummary.igstAmt)}</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between text-[var(--text-secondary)]">
                            <span>CGST ({(Number(formGstRate) || 0) / 2}%)</span>
                            <span>+ {formatINR(calcSummary.cgstAmt)}</span>
                          </div>
                          <div className="flex justify-between text-[var(--text-secondary)]">
                            <span>SGST ({(Number(formGstRate) || 0) / 2}%)</span>
                            <span>+ {formatINR(calcSummary.sgstAmt)}</span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between text-base font-bold text-[var(--text-primary)] border-t border-[var(--border-color)] pt-3">
                        <span>Grand Total</span>
                        <span className="text-emerald-400">{formatINR(calcSummary.totalAmount)}</span>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* Form Modal Footer */}
              <div className="px-6 py-4 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submitWithStatus('Draft')}
                    className="px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submitWithStatus('Pending Approval')}
                    className="px-3.5 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-xs font-semibold text-[var(--color-primary)] cursor-pointer"
                  >
                    Submit for Approval
                  </button>
                  <button
                    type="submit"
                    form="invoice-form"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Saving...' : editingInvoice ? 'Update Invoice' : 'Save Invoice'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Invoice Details Slide-Over Drawer */}
      <InvoiceDetailsDrawer
        invoice={previewInvoice}
        matchedProject={projects.find(
          (p) =>
            (previewInvoice?.projectId && String(p.id) === String(previewInvoice.projectId)) ||
            (previewInvoice?.projectName &&
              String(p.name || '').toLowerCase() === previewInvoice.projectName.toLowerCase())
        )}
        onClose={() => setPreviewInvoice(null)}
        onEdit={openEditModal}
        onSend={handleSendInvoice}
        onRemind={handleRemind}
        onDuplicate={handleDuplicate}
        onPrintPDF={handlePrintPDF}
      />

      {/* Delete Confirmation Modal */}
      <InvoiceDeleteModal
        invoice={deleteTarget}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
