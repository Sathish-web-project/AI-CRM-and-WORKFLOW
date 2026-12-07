import React, { useEffect, useMemo, useState } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Edit3,
  Eye,
  Filter,
  History,
  Mail,
  MoreVertical,
  Paperclip,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { exportToExcelCSV, formatINR, printDocumentHTML, resolveMediaUrl } from '../utils/rbac';
import PayInvoiceBillModal, { PaymentGatewayConfig } from '../components/payments/PayInvoiceBillModal';
import {
  InvoiceRef,
  PaymentDeleteModal,
  PaymentDetailsDrawer,
  PaymentGateway,
  PaymentMethod,
  PaymentReceiptModal,
  PaymentRecord,
  PaymentRefundModal,
  PaymentStatus,
  numberToWordsINR,
  paymentStatusBadgeStyle,
} from '../components/payments/PaymentDrawersAndModals';

type PaymentTab =
  | 'all'
  | 'successful'
  | 'pending'
  | 'failed'
  | 'refunded'
  | 'partially_refunded'
  | 'history';

const METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Bank Transfer', 'Card'];
const GATEWAYS_BY_METHOD: Record<PaymentMethod, PaymentGateway[]> = {
  UPI: ['Gpay', 'PAYTM', 'PhonePe', 'BHIM'],
  'Bank Transfer': ['RazorPay'],
  Cash: ['Manual'],
  Card: ['RazorPay', 'Stripe', 'Manual'],
};
const GATEWAYS: PaymentGateway[] = [
  'Gpay',
  'PAYTM',
  'PhonePe',
  'BHIM',
  'RazorPay',
  'Stripe',
  'Manual',
];
const FORM_STATUSES: PaymentStatus[] = ['Pending', 'Processing', 'Successful', 'Failed'];
const ALL_STATUSES: PaymentStatus[] = [
  'Successful',
  'Pending',
  'Processing',
  'Failed',
  'Partially Refunded',
  'Refunded',
  'Cancelled',
  'Reversed',
];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

export default function Payments() {
  const { profile } = useUser();
  const currentUserName =
    `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Admin';

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRef[]>([]);
  const [clients, setClients] = useState<string[]>([]);
  const [projects, setProjects] = useState<string[]>([]);
  const [employeesList, setEmployeesList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<PaymentTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [gatewayFilter, setGatewayFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [invoiceFilter, setInvoiceFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minAmountFilter, setMinAmountFilter] = useState('');
  const [maxAmountFilter, setMaxAmountFilter] = useState('');

  // Pagination & menus
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Drawers & Modals
  const [detailPayment, setDetailPayment] = useState<PaymentRecord | null>(null);
  const [receiptModal, setReceiptModal] = useState<PaymentRecord | null>(null);
  const [refundTarget, setRefundTarget] = useState<PaymentRecord | null>(null);
  const [processingRefund, setProcessingRefund] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PaymentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Record / Edit Modal state
  const [isPayBillOpen, setIsPayBillOpen] = useState(false);
  const [gatewayConfig, setGatewayConfig] = useState<PaymentGatewayConfig>({
    razorpay: { connected: false, keyId: '', mode: 'test' },
    upiQr: {
      connected: true,
      upiId: 'sathishkumar978981@okaxis',
      payeeName: 'Sathishkumar A',
      qrImageUrl: '/uploads/upi-qr-sathishkumar.jpg',
      apps: ['Gpay', 'PAYTM', 'PhonePe', 'BHIM'],
    },
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
  const [formPaymentCode, setFormPaymentCode] = useState('');
  const [formClient, setFormClient] = useState('');
  const [formInvoiceId, setFormInvoiceId] = useState('');
  const [formInvoiceNumber, setFormInvoiceNumber] = useState('');
  const [formProject, setFormProject] = useState('');
  const [formDate, setFormDate] = useState(toDateInput());
  const [formAmount, setFormAmount] = useState('');
  const [formMethod, setFormMethod] = useState<PaymentMethod | ''>('');
  const [formTxId, setFormTxId] = useState('');
  const [formBankRef, setFormBankRef] = useState('');
  const [formGateway, setFormGateway] = useState<PaymentGateway | ''>('');
  const [formReceivedBy, setFormReceivedBy] = useState('');
  const [formStatus, setFormStatus] = useState<PaymentStatus | ''>('');
  const [formRemarks, setFormRemarks] = useState('');
  const [formInternalRemarks, setFormInternalRemarks] = useState('');
  const [formAttachmentName, setFormAttachmentName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [payRes, invRes, projRes, compRes, empRes, gwRes] = await Promise.allSettled([
        api.get('/finance/payments'),
        api.get('/finance/invoices'),
        api.get('/work/projects'),
        api.get('/crm/companies'),
        api.get('/admin/employees'),
        api.get('/finance/payments/gateway-config'),
      ]);
      if (gwRes.status === 'fulfilled' && gwRes.value.data?.success && gwRes.value.data?.data) {
        setGatewayConfig(gwRes.value.data.data);
      }
      if (payRes.status === 'fulfilled' && payRes.value.data?.success) {
        setPayments(payRes.value.data.data || []);
      }
      if (invRes.status === 'fulfilled' && invRes.value.data?.success) {
        setInvoices(invRes.value.data.data || []);
      }
      if (projRes.status === 'fulfilled' && projRes.value.data?.success) {
        setProjects((projRes.value.data.data || []).map((p: any) => p.name).filter(Boolean));
      }
      if (compRes.status === 'fulfilled' && compRes.value.data?.success) {
        setClients((compRes.value.data.data || []).map((c: any) => c.name).filter(Boolean));
      }
      if (empRes.status === 'fulfilled' && empRes.value.data?.success) {
        const names = (empRes.value.data.data || [])
          .map((e: any) => String(e.fullName || e.name || '').trim())
          .filter(Boolean);
        setEmployeesList(names);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    if (sessionStorage.getItem('bms_quick_action') === 'payment') {
      sessionStorage.removeItem('bms_quick_action');
      openRecordModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Selected Invoice metadata for Section A & D
  const selectedInvoiceObj = useMemo(
    () => invoices.find((i) => String(i.id) === String(formInvoiceId)) || null,
    [invoices, formInvoiceId]
  );

  // Real summary statistics
  const kpiStats = useMemo(() => {
    const successfulList = payments.filter((p) => p.status === 'Successful');
    const pendingList = payments.filter((p) => p.status === 'Pending' || p.status === 'Processing');
    const failedList = payments.filter((p) => p.status === 'Failed' || p.status === 'Cancelled');
    const refundedList = payments.filter(
      (p) => p.status === 'Refunded' || p.status === 'Partially Refunded' || p.status === 'Reversed'
    );

    const collectedRevenue = successfulList.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const pendingAmount = pendingList.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const failedAmount = failedList.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const totalRefunded = refundedList.reduce(
      (s, p) => s + (Number(p.refundedAmount ?? p.amount) || 0),
      0
    );
    const outstandingReceivables = invoices
      .filter((i) => !['Cancelled', 'Draft', 'Paid'].includes(i.status))
      .reduce((s, i) => s + Math.max(0, Number(i.balanceAmount) || 0), 0);

    return {
      collectedRevenue,
      successfulCount: successfulList.length,
      pendingCount: pendingList.length,
      pendingAmount,
      failedCount: failedList.length,
      failedAmount,
      refundedCount: refundedList.length,
      totalRefunded,
      outstandingReceivables,
    };
  }, [payments, invoices]);

  const tabCounts = useMemo(() => {
    return {
      all: payments.length,
      successful: payments.filter((p) => p.status === 'Successful').length,
      pending: payments.filter((p) => p.status === 'Pending' || p.status === 'Processing').length,
      failed: payments.filter((p) => p.status === 'Failed' || p.status === 'Cancelled').length,
      refunded: payments.filter((p) => p.status === 'Refunded' || p.status === 'Reversed').length,
      partially_refunded: payments.filter((p) => p.status === 'Partially Refunded').length,
    };
  }, [payments]);

  // All chronological audit logs for the Payment History tab
  const auditLogs = useMemo(() => {
    const entries: Array<{
      id: string;
      paymentCode: string;
      receiptNumber: string;
      clientName: string;
      action: string;
      details: string;
      actor: string;
      timestamp: string;
    }> = [];
    payments.forEach((p) => {
      (p.history || []).forEach((h, idx) => {
        entries.push({
          id: `${p.id}-${h.id || idx}`,
          paymentCode: p.paymentCode,
          receiptNumber: p.receiptNumber,
          clientName: p.clientName,
          action: h.action,
          details: h.details,
          actor: h.actor || p.receivedBy || 'Admin',
          timestamp: h.timestamp || p.paymentDate,
        });
      });
    });
    return entries.sort(
      (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime()
    );
  }, [payments]);

  const allClientOptions = useMemo(() => {
    const set = new Set<string>(clients);
    payments.forEach((p) => p.clientName && set.add(p.clientName));
    invoices.forEach((i) => i.clientName && set.add(i.clientName));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [clients, payments, invoices]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (activeTab === 'successful' && p.status !== 'Successful') return false;
      if (activeTab === 'pending' && p.status !== 'Pending' && p.status !== 'Processing') return false;
      if (activeTab === 'failed' && p.status !== 'Failed' && p.status !== 'Cancelled') return false;
      if (activeTab === 'refunded' && p.status !== 'Refunded' && p.status !== 'Reversed') return false;
      if (activeTab === 'partially_refunded' && p.status !== 'Partially Refunded') return false;

      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (methodFilter !== 'All' && p.paymentMethod !== methodFilter) return false;
      if (
        gatewayFilter !== 'All' &&
        p.paymentGateway !== gatewayFilter &&
        !(gatewayFilter === 'RazorPay' && p.paymentGateway === 'Razorpay')
      ) {
        return false;
      }
      if (clientFilter !== 'All' && p.clientName !== clientFilter) return false;
      if (invoiceFilter !== 'All' && p.invoiceNumber !== invoiceFilter) return false;
      if (dateFrom && (p.paymentDate || '') < dateFrom) return false;
      if (dateTo && (p.paymentDate || '') > dateTo) return false;
      if (minAmountFilter && (Number(p.amount) || 0) < Number(minAmountFilter)) return false;
      if (maxAmountFilter && (Number(p.amount) || 0) > Number(maxAmountFilter)) return false;

      if (q) {
        const hay = [
          p.paymentCode,
          p.receiptNumber,
          p.clientName,
          p.invoiceNumber,
          p.transactionId,
          p.project,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    payments,
    activeTab,
    statusFilter,
    methodFilter,
    gatewayFilter,
    clientFilter,
    invoiceFilter,
    dateFrom,
    dateTo,
    minAmountFilter,
    maxAmountFilter,
    searchQuery,
  ]);

  useEffect(() => {
    setPage(1);
  }, [
    activeTab,
    statusFilter,
    methodFilter,
    gatewayFilter,
    clientFilter,
    invoiceFilter,
    dateFrom,
    dateTo,
    minAmountFilter,
    maxAmountFilter,
    searchQuery,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedPayments = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredPayments.slice(start, start + pageSize);
  }, [filteredPayments, safePage]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (statusFilter !== 'All') chips.push({ key: 'st', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') });
    if (methodFilter !== 'All') chips.push({ key: 'mt', label: `Method: ${methodFilter}`, clear: () => setMethodFilter('All') });
    if (gatewayFilter !== 'All') chips.push({ key: 'gw', label: `Gateway: ${gatewayFilter}`, clear: () => setGatewayFilter('All') });
    if (clientFilter !== 'All') chips.push({ key: 'cl', label: `Client: ${clientFilter}`, clear: () => setClientFilter('All') });
    if (invoiceFilter !== 'All') chips.push({ key: 'iv', label: `Invoice: ${invoiceFilter}`, clear: () => setInvoiceFilter('All') });
    if (dateFrom) chips.push({ key: 'df', label: `From: ${dateFrom}`, clear: () => setDateFrom('') });
    if (dateTo) chips.push({ key: 'dt', label: `To: ${dateTo}`, clear: () => setDateTo('') });
    if (minAmountFilter) chips.push({ key: 'min', label: `Min: ₹${minAmountFilter}`, clear: () => setMinAmountFilter('') });
    if (maxAmountFilter) chips.push({ key: 'max', label: `Max: ₹${maxAmountFilter}`, clear: () => setMaxAmountFilter('') });
    return chips;
  }, [
    statusFilter,
    methodFilter,
    gatewayFilter,
    clientFilter,
    invoiceFilter,
    dateFrom,
    dateTo,
    minAmountFilter,
    maxAmountFilter,
  ]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setMethodFilter('All');
    setGatewayFilter('All');
    setClientFilter('All');
    setInvoiceFilter('All');
    setDateFrom('');
    setDateTo('');
    setMinAmountFilter('');
    setMaxAmountFilter('');
  };

  const openRecordModal = () => {
    setEditingPayment(null);
    setFormError(null);
    setFormPaymentCode(`PAY-${Math.floor(10000 + Math.random() * 90000)}`);
    setFormClient('');
    setFormInvoiceId('');
    setFormInvoiceNumber('');
    setFormProject('');
    setFormDate(toDateInput());
    setFormAmount('');
    setFormMethod('');
    setFormTxId(`TXN-${Date.now().toString().slice(-8)}`);
    setFormBankRef('');
    setFormGateway('');
    setFormReceivedBy('');
    setFormStatus('');
    setFormRemarks('');
    setFormInternalRemarks('');
    setFormAttachmentName('');
    setIsFormOpen(true);
  };

  const openEditModal = (p: PaymentRecord) => {
    setEditingPayment(p);
    setFormError(null);
    setFormPaymentCode(p.paymentCode);
    setFormClient(p.clientName || '');
    setFormInvoiceId(p.invoiceId ? String(p.invoiceId) : '');
    setFormInvoiceNumber(p.invoiceNumber || '');
    setFormProject(p.project || '');
    setFormDate((p.paymentDate || '').slice(0, 10) || toDateInput());
    setFormAmount(String(p.amount || ''));
    const method = (p.paymentMethod || 'UPI') as PaymentMethod;
    setFormMethod(method);
    setFormTxId(p.transactionId || '');
    setFormBankRef(p.bankReference || '');
    const normalizedGateway = (
      p.paymentGateway === 'Razorpay' ? 'RazorPay' : p.paymentGateway || ''
    ) as PaymentGateway | '';
    const allowedGateways = GATEWAYS_BY_METHOD[method] || GATEWAYS;
    setFormGateway(
      method === 'Cash'
        ? 'Manual'
        : method === 'Bank Transfer'
        ? 'RazorPay'
        : allowedGateways.includes(normalizedGateway as PaymentGateway)
        ? normalizedGateway
        : ''
    );
    setFormReceivedBy(p.receivedBy || currentUserName);
    setFormStatus(p.status || 'Pending');
    setFormRemarks(p.remarks || '');
    setFormInternalRemarks(p.internalRemarks || '');
    setFormAttachmentName(p.attachmentName || '');
    setIsFormOpen(true);
  };

  const handleInvoiceSelection = (invId: string) => {
    setFormInvoiceId(invId);
    const inv = invoices.find((i) => String(i.id) === invId);
    if (inv) {
      setFormInvoiceNumber(inv.invoiceNumber);
      setFormClient(inv.clientName);
      setFormProject(inv.projectName || '');
      setFormAmount(String(inv.balanceAmount > 0 ? inv.balanceAmount : inv.totalAmount));
    } else {
      setFormInvoiceNumber('');
    }
  };

  const submitPayment = async (overrideStatus?: PaymentStatus, openReceiptAfter = false) => {
    const numericAmount = Number(formAmount) || 0;
    if (!formClient.trim()) {
      setFormError('Client Name is required.');
      return;
    }
    if (numericAmount <= 0) {
      setFormError('Please enter a payment amount greater than 0.');
      return;
    }
    if (
      !editingPayment &&
      selectedInvoiceObj &&
      selectedInvoiceObj.balanceAmount > 0 &&
      numericAmount > selectedInvoiceObj.balanceAmount
    ) {
      setFormError(
        `Payment amount exceeds invoice outstanding balance (${formatINR(
          selectedInvoiceObj.balanceAmount
        )}).`
      );
      return;
    }

    const effectiveMethod = (formMethod || 'UPI') as PaymentMethod;
    const effectiveGateway = (
      effectiveMethod === 'Cash'
        ? 'Manual'
        : effectiveMethod === 'Bank Transfer'
        ? 'RazorPay'
        : formGateway || GATEWAYS_BY_METHOD[effectiveMethod][0] || 'Gpay'
    ) as PaymentGateway;
    const effectiveStatus = (
      overrideStatus ||
      formStatus ||
      (effectiveGateway === 'Manual' ? 'Successful' : 'Pending')
    ) as PaymentStatus;

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        paymentCode: formPaymentCode,
        clientName: formClient.trim(),
        invoiceId: formInvoiceId || undefined,
        invoiceNumber: formInvoiceNumber || undefined,
        project: formProject,
        paymentDate: formDate,
        amount: numericAmount,
        paymentMethod: effectiveMethod,
        transactionId: effectiveMethod === 'Cash' ? '' : formTxId.trim(),
        bankReference: formBankRef.trim(),
        paymentGateway: effectiveGateway,
        receivedBy: formReceivedBy || currentUserName,
        status: effectiveStatus,
        remarks: formRemarks.trim(),
        internalRemarks: formInternalRemarks.trim(),
        attachmentName: formAttachmentName,
      };

      const res = editingPayment
        ? await api.put(`/finance/payments/${editingPayment.id}`, payload)
        : await api.post('/finance/payments', payload);

      setIsFormOpen(false);
      setEditingPayment(null);
      await loadAll();
      const saved = res.data?.data as PaymentRecord;
      const inv = res.data?.invoice;
      if ((openReceiptAfter || !editingPayment) && saved) setReceiptModal(saved);

      showToast(
        editingPayment
          ? `Payment ${saved?.paymentCode || formPaymentCode} updated.`
          : inv
          ? `Payment ${saved?.paymentCode} recorded! Invoice ${inv.invoiceNumber} updated to "${inv.status}" (Balance: ${formatINR(inv.balanceAmount)}).`
          : `Payment ${saved?.paymentCode} recorded (${effectiveStatus}).`
      );
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Could not save payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitPayment(undefined, true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/finance/payments/${deleteTarget.id}`);
      if (receiptModal?.id === deleteTarget.id) setReceiptModal(null);
      if (detailPayment?.id === deleteTarget.id) setDetailPayment(null);
      setDeleteTarget(null);
      await loadAll();
      showToast(`Payment ${deleteTarget.paymentCode} deleted.`);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to delete payment.');
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmRefund = async (
    p: PaymentRecord,
    refundData: {
      refundAmount: number;
      reason: string;
      method: string;
      reference: string;
      refundDate: string;
    }
  ) => {
    setProcessingRefund(true);
    try {
      const totalRefunded = (Number(p.refundedAmount) || 0) + refundData.refundAmount;
      const isPartial = totalRefunded < (Number(p.amount) || 0);

      if (!isPartial) {
        await api.post(`/finance/payments/${p.id}/refund`, {
          actor: currentUserName,
          remarks: `${refundData.reason} (${refundData.reference})`,
        });
      } else {
        await api.put(`/finance/payments/${p.id}`, {
          status: 'Partially Refunded',
          refundedAmount: totalRefunded,
          refundReason: refundData.reason,
          refundMethod: refundData.method,
          refundReference: refundData.reference,
          refundDate: refundData.refundDate,
          remarks: `${p.remarks ? p.remarks + ' • ' : ''}Partial Refund ${formatINR(
            refundData.refundAmount
          )}: ${refundData.reason}`,
          receivedBy: currentUserName,
        });
      }

      setRefundTarget(null);
      await loadAll();
      showToast(
        `${isPartial ? 'Partial refund' : 'Full refund'} (${formatINR(
          refundData.refundAmount
        )}) processed for ${p.paymentCode}.`
      );
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Refund failed.');
    } finally {
      setProcessingRefund(false);
    }
  };

  const handleEmailReceipt = async (p: PaymentRecord) => {
    try {
      await api.put(`/finance/payments/${p.id}`, {
        confirmationSent: true,
        receivedBy: currentUserName,
      });
      await loadAll();
      showToast(`Receipt ${p.receiptNumber} queued for ${p.clientName}.`);
    } catch {
      showToast(`Receipt notification logged for ${p.clientName}.`);
    }
  };

  const handlePrintReceipt = (p: PaymentRecord) => {
    printDocumentHTML(
      p.receiptNumber || p.paymentCode,
      `<div class="header">
          <div>
            <div class="brand">SR WEBWORKS ENTERPRISE BMS — PAYMENT RECEIPT</div>
            <div>Receipt #: <strong>${p.receiptNumber || p.paymentCode}</strong></div>
          </div>
          <div class="meta">Date: ${p.paymentDate}<br/>Payment ID: ${p.paymentCode}</div>
       </div>
       <table>
         <tbody>
           <tr><th>Client Name</th><td>${p.clientName}</td></tr>
           <tr><th>Related Invoice</th><td>${p.invoiceNumber || 'Direct Payment'}</td></tr>
           <tr><th>Project</th><td>${p.project || '-'}</td></tr>
           <tr><th>Payment Method / Gateway</th><td>${p.paymentMethod} (${p.paymentGateway})</td></tr>
           <tr><th>Transaction Reference</th><td>${p.transactionId || '-'}</td></tr>
           <tr><th>Received By</th><td>${p.receivedBy}</td></tr>
           <tr><th>Status</th><td><strong>${p.status}</strong></td></tr>
           <tr><th>Amount Received</th><td style="font-size:16px;font-weight:800;">${formatINR(p.amount)}</td></tr>
           <tr><th>Amount in Words</th><td>${numberToWordsINR(p.amount)}</td></tr>
         </tbody>
       </table>
       ${p.remarks ? `<p style="font-size:12px;color:#475569;"><strong>Notes:</strong> ${p.remarks}</p>` : ''}
       <div style="margin-top:36px;display:flex;justify-content:space-between;font-size:12px;color:#475569;">
         <div>Provisional/Official Status: <strong>${p.status}</strong></div>
         <div style="border-top:1px solid #94a3b8;padding-top:4px;min-width:160px;text-align:center;">Authorized Signature</div>
       </div>`
    );
  };

  const tabs: Array<{ id: PaymentTab; label: string; count?: number }> = [
    { id: 'all', label: 'All Payments', count: tabCounts.all },
    { id: 'successful', label: 'Successful Payments', count: tabCounts.successful },
    { id: 'pending', label: 'Pending Payments', count: tabCounts.pending },
    { id: 'failed', label: 'Failed Payments', count: tabCounts.failed },
    { id: 'refunded', label: 'Refunded Payments', count: tabCounts.refunded },
    { id: 'partially_refunded', label: 'Partially Refunded', count: tabCounts.partially_refunded },
    { id: 'history', label: 'Payment History', count: auditLogs.length },
  ];

  const livePaidBefore = Number(selectedInvoiceObj?.paidAmount) || 0;
  const liveCurrentPayment = Number(formAmount) || 0;
  const liveInvoiceTotal = Number(selectedInvoiceObj?.totalAmount) || 0;
  const liveNewTotalPaid = livePaidBefore + liveCurrentPayment;
  const liveRemainingBalance = Math.max(0, liveInvoiceTotal - liveNewTotalPaid);

  return (
    <div
      className="space-y-4 pb-12"
      onClick={() => {
        if (openMenuId) setOpenMenuId(null);
      }}
    >
      {toast && (
        <div className="fixed bottom-6 right-6 z-[120] px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/40 text-[var(--text-primary)] text-xs font-semibold shadow-2xl max-w-md flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Enterprise Header */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5 text-[var(--color-primary)]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold text-[var(--text-primary)] tracking-tight m-0">
                Payments & Receipts
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/25">
                {payments.length} Transactions
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0">
              Partial & multi-installment invoice tracking, Razorpay/Stripe gateways, receipts & refunds
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportToExcelCSV(
                `sr-webworks-payments-${activeTab}`,
                ['Payment ID', 'Receipt #', 'Client', 'Invoice', 'Project', 'Method', 'Gateway', 'Transaction ID', 'Date', 'Amount', 'Status', 'Received By'],
                filteredPayments.map((p) => [
                  p.paymentCode,
                  p.receiptNumber,
                  p.clientName,
                  p.invoiceNumber || 'Direct',
                  p.project || '-',
                  p.paymentMethod,
                  p.paymentGateway,
                  p.transactionId || '-',
                  p.paymentDate,
                  p.amount,
                  p.status,
                  p.receivedBy,
                ])
              )
            }
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setIsPayBillOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/40 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/20 text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <QrCode className="w-4 h-4" /> Pay Invoice Bill
          </button>
          <button
            type="button"
            onClick={openRecordModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Record Payment
          </button>
        </div>
      </div>

      {/* 6 Financial Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('successful')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-emerald-500/45 p-3.5 transition-all cursor-pointer"
        >
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-1">
            <span className="truncate">Total Collected</span>
            <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-emerald-400 mt-1.5 tabular-nums truncate">
            {formatINR(kpiStats.collectedRevenue)}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Verified revenue</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('successful')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-emerald-500/45 p-3.5 transition-all cursor-pointer"
        >
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-1">
            <span className="truncate">Successful</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="text-xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums">
            {kpiStats.successfulCount}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
            {payments.length > 0
              ? `${Math.round((kpiStats.successfulCount / payments.length) * 100)}% success rate`
              : 'No records'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-amber-500/45 p-3.5 transition-all cursor-pointer"
        >
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-1">
            <span className="truncate">Pending</span>
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <div className="text-xl font-bold text-amber-400 mt-1.5 tabular-nums">
            {kpiStats.pendingCount}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5 truncate">
            {formatINR(kpiStats.pendingAmount)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('failed')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-rose-500/45 p-3.5 transition-all cursor-pointer"
        >
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-1">
            <span className="truncate">Failed</span>
            <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
          </div>
          <div className="text-xl font-bold text-rose-400 mt-1.5 tabular-nums">
            {kpiStats.failedCount}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5 truncate">
            {formatINR(kpiStats.failedAmount)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('refunded')}
          className="text-left rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--color-primary)]/45 p-3.5 transition-all cursor-pointer"
        >
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-1">
            <span className="truncate">Total Refunded</span>
            <RotateCcw className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-1.5 tabular-nums truncate">
            {formatINR(kpiStats.totalRefunded)}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">
            {kpiStats.refundedCount} refund(s)
          </div>
        </button>

        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5">
          <div className="text-[11px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-1">
            <span className="truncate">Receivables</span>
            <Banknote className="w-4 h-4 text-amber-300 shrink-0" />
          </div>
          <div className="text-lg sm:text-xl font-bold text-amber-300 mt-1.5 tabular-nums truncate">
            {formatINR(kpiStats.outstandingReceivables)}
          </div>
          <div className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Open invoice balance</div>
        </div>
      </div>

      {/* 7 Segmented Status Tabs */}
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
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-tertiary)]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Advanced Search & Filter Bar */}
      {activeTab !== 'history' && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-3.5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter payment ID, receipt #, client, invoice #, or transaction ID to search..."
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
            <div className="pt-3 border-t border-[var(--border-color)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Payment Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Status (All)</option>
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Payment Method
                </label>
                <select
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Method (All)</option>
                  {METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Payment Gateway
                </label>
                <select
                  value={gatewayFilter}
                  onChange={(e) => setGatewayFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Gateway (All)</option>
                  {GATEWAYS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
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
                  {allClientOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                  Related Invoice
                </label>
                <select
                  value={invoiceFilter}
                  onChange={(e) => setInvoiceFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                >
                  <option value="All">Select Invoice (All)</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.invoiceNumber}>
                      {inv.invoiceNumber} — {inv.clientName}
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

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                    Min ₹
                  </label>
                  <input
                    type="number"
                    value={minAmountFilter}
                    onChange={(e) => setMinAmountFilter(e.target.value)}
                    placeholder="Enter min"
                    className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-1">
                    Max ₹
                  </label>
                  <input
                    type="number"
                    value={maxAmountFilter}
                    onChange={(e) => setMaxAmountFilter(e.target.value)}
                    placeholder="Enter max"
                    className="w-full px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </div>
          )}

          {(activeFilterChips.length > 0 || searchQuery.trim()) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[var(--text-tertiary)] font-semibold">
                  {filteredPayments.length} matching transaction(s):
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
      )}

      {/* Main Content */}
      {loading ? (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-12 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
          ))}
        </div>
      ) : activeTab === 'history' ? (
        /* Immutable Financial Audit Log */
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          <div className="px-5 py-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <History className="w-4 h-4 text-[var(--color-primary)]" />
            Immutable Payment & Refund Audit Log
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
              No payment audit entries recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-color)]">
              {auditLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[var(--hover-bg)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[var(--color-primary)]">{entry.paymentCode}</span>
                      <span className="font-semibold text-[var(--text-primary)]">{entry.action}</span>
                      <span className="text-[var(--text-tertiary)]">• {entry.clientName}</span>
                    </div>
                    <div className="text-[var(--text-secondary)] mt-0.5">{entry.details}</div>
                  </div>
                  <div className="text-[11px] text-[var(--text-tertiary)] sm:text-right shrink-0">
                    <div>By {entry.actor}</div>
                    <div>{entry.timestamp ? new Date(entry.timestamp).toLocaleString('en-IN') : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
          {filteredPayments.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <CreditCard className="w-9 h-9 text-[var(--color-primary)] mx-auto opacity-80" />
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                {payments.length === 0 ? 'No payments recorded yet' : 'No transactions match your filters'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] m-0">
                Record a payment against an invoice or clear your active search filters.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                {(activeFilterChips.length > 0 || searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={openRecordModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Record Payment
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 12-Column Enterprise Payment Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-color)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-tertiary)] bg-[var(--bg-elevated)]">
                      <th className="py-3.5 px-4">Payment / Receipt</th>
                      <th className="py-3.5 px-3">Client</th>
                      <th className="py-3.5 px-3">Invoice</th>
                      <th className="py-3.5 px-3">Project</th>
                      <th className="py-3.5 px-3">Method</th>
                      <th className="py-3.5 px-3">Gateway</th>
                      <th className="py-3.5 px-3">Txn Ref</th>
                      <th className="py-3.5 px-3">Date</th>
                      <th className="py-3.5 px-3">Received By</th>
                      <th className="py-3.5 px-3">Amount</th>
                      <th className="py-3.5 px-3">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)] text-xs">
                    {paginatedPayments.map((p) => {
                      const isGatewayConfirmed =
                        p.status === 'Successful' &&
                        (p.paymentGateway === 'RazorPay' ||
                          p.paymentGateway === 'Razorpay' ||
                          p.paymentGateway === 'Stripe');
                      const canRefund =
                        (p.status === 'Successful' || p.status === 'Partially Refunded') &&
                        (Number(p.amount) || 0) - (Number(p.refundedAmount) || 0) > 0;
                      const menuOpen = openMenuId === p.id;

                      return (
                        <tr
                          key={p.id}
                          onClick={() => setDetailPayment(p)}
                          className="hover:bg-[var(--hover-bg)] cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <div className="font-mono font-bold text-[var(--color-primary)]">
                              {p.paymentCode}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                              {p.receiptNumber}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 align-top font-bold text-[var(--text-primary)] max-w-[140px] truncate">
                            {p.clientName}
                          </td>
                          <td className="py-3.5 px-3 align-top font-mono text-[11px] text-[var(--color-primary)] whitespace-nowrap">
                            {p.invoiceNumber || 'Direct'}
                          </td>
                          <td className="py-3.5 px-3 align-top text-[var(--text-secondary)] max-w-[130px] truncate">
                            {p.project || '—'}
                          </td>
                          <td className="py-3.5 px-3 align-top text-[var(--text-primary)] whitespace-nowrap">
                            {p.paymentMethod}
                          </td>
                          <td className="py-3.5 px-3 align-top text-[var(--text-secondary)] whitespace-nowrap">
                            {p.paymentGateway}
                          </td>
                          <td className="py-3.5 px-3 align-top font-mono text-[11px] text-[var(--text-secondary)] max-w-[125px] truncate">
                            {p.transactionId || '—'}
                          </td>
                          <td className="py-3.5 px-3 align-top text-[var(--text-secondary)] whitespace-nowrap">
                            {p.paymentDate}
                          </td>
                          <td className="py-3.5 px-3 align-top text-[var(--text-secondary)] max-w-[120px] truncate">
                            {p.receivedBy}
                          </td>
                          <td className="py-3.5 px-3 align-top font-bold text-[var(--text-primary)] whitespace-nowrap tabular-nums">
                            {formatINR(p.amount)}
                          </td>
                          <td className="py-3.5 px-3 align-top whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${paymentStatusBadgeStyle(
                                p.status
                              )}`}
                            >
                              {p.status}
                            </span>
                          </td>
                          <td
                            className="py-3.5 px-4 align-top text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1 justify-end">
                              <button
                                type="button"
                                onClick={() => setDetailPayment(p)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] cursor-pointer"
                                title="View Payment Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setReceiptModal(p)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                                title="Preview Receipt"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePrintReceipt(p)}
                                className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] cursor-pointer"
                                title="Print / Download Receipt PDF"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              {/* Three-Dot Secondary Menu */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() => setOpenMenuId(menuOpen ? null : p.id)}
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
                                        handleEmailReceipt(p);
                                      }}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                                    >
                                      <Mail className="w-3.5 h-3.5" />
                                      {p.confirmationSent ? 'Resend Receipt' : 'Email Receipt'}
                                    </button>
                                    {!isGatewayConfirmed && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          openEditModal(p);
                                        }}
                                        className="w-full px-3 py-1.5 flex items-center gap-2 text-[var(--text-primary)] hover:bg-[var(--hover-bg)] cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" /> Edit Details
                                      </button>
                                    )}
                                    {canRefund && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setRefundTarget(p);
                                        }}
                                        className="w-full px-3 py-1.5 flex items-center gap-2 text-amber-400 hover:bg-[var(--hover-bg)] cursor-pointer"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" /> Initiate Refund
                                      </button>
                                    )}
                                    <div className="my-1 border-t border-[var(--border-color)]" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setDeleteTarget(p);
                                      }}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Delete Record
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
                {paginatedPayments.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setDetailPayment(p)}
                    className="p-4 space-y-2.5 hover:bg-[var(--hover-bg)] cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-[var(--color-primary)]">
                          {p.paymentCode} • {p.receiptNumber}
                        </span>
                        <div className="font-bold text-sm text-[var(--text-primary)]">{p.clientName}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {p.invoiceNumber || 'Direct'} • {p.paymentDate}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${paymentStatusBadgeStyle(
                          p.status
                        )}`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        {p.paymentMethod} ({p.paymentGateway})
                      </span>
                      <span className="font-bold text-emerald-400">{formatINR(p.amount)}</span>
                    </div>

                    <div
                      className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-color)]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setReceiptModal(p)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[11px] font-semibold"
                      >
                        Receipt
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailPayment(p)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[11px] font-semibold text-[var(--text-primary)]"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Clean Pagination Footer (without rows-per-page dropdown) */}
              <div className="px-4 py-3 bg-[var(--bg-elevated)] border-t border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <span className="text-[var(--text-secondary)]">
                  Showing{' '}
                  <strong className="text-[var(--text-primary)]">
                    {(safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, filteredPayments.length)}
                  </strong>{' '}
                  of <strong className="text-[var(--text-primary)]">{filteredPayments.length}</strong> payments
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((pg) => Math.max(1, pg - 1))}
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
                    onClick={() => setPage((pg) => Math.min(totalPages, pg + 1))}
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

      {/* RECORD / EDIT PAYMENT MODAL (Sections A–D) */}
      {isFormOpen && (
        <ModalPortal>
          <div
            {...backdropCloseProps(() => setIsFormOpen(false))}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[var(--bg-elevated)] border-b border-[var(--border-color)] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
                    {editingPayment
                      ? `Edit Payment ${editingPayment.paymentCode}`
                      : 'Record Client Payment (Partial / Full Installment)'}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)] m-0">
                    Auto-recalculates linked invoice balance & generates verifiable receipt numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form id="payment-form" onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* SECTION A: CLIENT & INVOICE */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    Section A — Client & Invoice Selection
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Client Name *</label>
                      <input
                        list="pay-clients-list"
                        required
                        value={formClient}
                        onChange={(e) => setFormClient(e.target.value)}
                        placeholder="Enter or select client name"
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                      <datalist id="pay-clients-list">
                        {allClientOptions.map((c) => (
                          <option key={c} value={c} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Project</label>
                      <select
                        value={formProject}
                        onChange={(e) => setFormProject(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      >
                        <option value="">Select project</option>
                        {projects.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                        Link Invoice
                      </label>
                      <select
                        value={formInvoiceId}
                        onChange={(e) => handleInvoiceSelection(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      >
                        <option value="">Select invoice (optional)</option>
                        {invoices.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.invoiceNumber} • {inv.clientName} (Bal: {formatINR(inv.balanceAmount)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {selectedInvoiceObj && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                      <div>
                        <div className="text-[10px] text-[var(--text-tertiary)]">Invoice Total</div>
                        <div className="font-bold text-[var(--text-primary)]">{formatINR(selectedInvoiceObj.totalAmount)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--text-tertiary)]">Previously Paid</div>
                        <div className="font-bold text-emerald-400">{formatINR(selectedInvoiceObj.paidAmount)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--text-tertiary)]">Outstanding Balance</div>
                        <div className="font-bold text-amber-300">{formatINR(selectedInvoiceObj.balanceAmount)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--text-tertiary)]">Installments</div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {(selectedInvoiceObj.paymentHistory || []).length} recorded
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* SECTION B: PAYMENT DETAILS */}
                <div className="space-y-3 pt-4 border-t border-[var(--border-color)]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    Section B — Payment Details
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment ID</label>
                      <input
                        readOnly
                        value={formPaymentCode}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] font-mono text-[var(--color-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment Amount (INR) *</label>
                      <input
                        type="number"
                        required
                        min="1"
                        step="0.01"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                        placeholder="Enter payment amount"
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment Date</label>
                      <DatePickerField value={formDate} onChange={setFormDate} placeholder="Enter payment date" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment Method</label>
                      <select
                        value={formMethod}
                        onChange={(e) => {
                          const nextM = e.target.value as PaymentMethod | '';
                          setFormMethod(nextM);
                          if (nextM === 'Cash') {
                            setFormGateway('Manual');
                          } else if (nextM === 'Bank Transfer') {
                            setFormGateway('RazorPay');
                          } else if (nextM) {
                            const valid = GATEWAYS_BY_METHOD[nextM] || GATEWAYS;
                            if (!valid.includes(formGateway as PaymentGateway)) {
                              setFormGateway(valid.length === 1 ? valid[0] : '');
                            }
                          }
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      >
                        <option value="">Select method</option>
                        {METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Gateway</label>
                      <select
                        value={formGateway}
                        disabled={formMethod === 'Cash'}
                        onChange={(e) => setFormGateway(e.target.value as PaymentGateway | '')}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)] disabled:opacity-50"
                      >
                        <option value="">Select gateway</option>
                        {(formMethod ? GATEWAYS_BY_METHOD[formMethod] : GATEWAYS).map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    {formMethod !== 'Cash' && (
                      <div>
                        <label className="block font-semibold text-[var(--text-secondary)] mb-1">
                          {formMethod === 'Bank Transfer'
                            ? 'UTR / Bank Reference'
                            : formMethod === 'UPI'
                            ? 'UPI Transaction ID'
                            : 'Gateway Transaction ID'}
                        </label>
                        <input
                          value={formTxId}
                          onChange={(e) => setFormTxId(e.target.value)}
                          placeholder={
                            formMethod === 'Bank Transfer'
                              ? 'Enter bank UTR reference'
                              : 'Enter transaction ID'
                          }
                          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] font-mono text-[var(--text-primary)]"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                      <select
                        value={formStatus}
                        onChange={(e) => setFormStatus(e.target.value as PaymentStatus | '')}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      >
                        <option value="">Select status</option>
                        {FORM_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--text-secondary)] mb-1">Received By</label>
                    <input
                      list="pay-employees-list"
                      value={formReceivedBy}
                      onChange={(e) => setFormReceivedBy(e.target.value)}
                      placeholder="Enter staff name"
                      className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                    />
                    <datalist id="pay-employees-list">
                      {[currentUserName, ...employeesList].map((emp) => (
                        <option key={emp} value={emp} />
                      ))}
                    </datalist>
                  </div>

                  {formMethod === 'UPI' && (
                    <div className="rounded-xl border border-[var(--color-primary)]/30 bg-[var(--bg-elevated)] p-3.5 flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-24 h-24 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center border border-[var(--border-color)] overflow-hidden">
                        <img
                          src={resolveMediaUrl(gatewayConfig.upiQr.qrImageUrl)}
                          alt={`UPI QR ${gatewayConfig.upiQr.upiId}`}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 space-y-1 text-center sm:text-left">
                        <div className="font-bold text-[var(--text-primary)] flex items-center justify-center sm:justify-start gap-1.5">
                          <QrCode className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                          Scan &amp; Pay via {formGateway || 'Gpay / PAYTM / PhonePe / BHIM'}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          UPI ID: <span className="font-mono font-bold text-[var(--color-primary)]">{gatewayConfig.upiQr.upiId}</span> • {gatewayConfig.upiQr.payeeName}
                        </div>
                        <a
                          href={`upi://pay?pa=${encodeURIComponent(gatewayConfig.upiQr.upiId)}&pn=${encodeURIComponent(
                            gatewayConfig.upiQr.payeeName
                          )}&am=${(Number(formAmount) || 0) > 0 ? Number(formAmount).toFixed(2) : ''}&cu=INR&tn=${encodeURIComponent(
                            formInvoiceNumber ? `Invoice ${formInvoiceNumber}` : formPaymentCode
                          )}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:underline mt-0.5"
                        >
                          Launch {formGateway || 'UPI'} App Link
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* SECTION C & D: ADDITIONAL DETAILS & LIVE SUMMARY */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-color)]">
                  <div className="space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      Section C — Notes & Attachments
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Payment Notes / Remarks</label>
                      <textarea
                        rows={2}
                        value={formRemarks}
                        onChange={(e) => setFormRemarks(e.target.value)}
                        placeholder="Enter payment remarks or installment notes"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--text-secondary)] mb-1">Internal Finance Remarks</label>
                      <input
                        value={formInternalRemarks}
                        onChange={(e) => setFormInternalRemarks(e.target.value)}
                        placeholder="Enter internal finance notes"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
                      />
                    </div>
                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-color)] cursor-pointer text-[var(--text-secondary)] hover:border-[var(--color-primary)]">
                      <Paperclip className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                      <span className="truncate">{formAttachmentName || 'Attach bank slip / payment proof filename'}</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => setFormAttachmentName(e.target.files?.[0]?.name || '')}
                      />
                    </label>
                  </div>

                  {/* SECTION D: LIVE PAYMENT SUMMARY */}
                  <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4 space-y-2 text-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
                      Section D — Live Payment Summary
                    </div>
                    {selectedInvoiceObj ? (
                      <>
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Invoice Total</span>
                          <span>{formatINR(liveInvoiceTotal)}</span>
                        </div>
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Previous Payments</span>
                          <span>{formatINR(livePaidBefore)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-400 font-semibold">
                          <span>Current Payment</span>
                          <span>+ {formatINR(liveCurrentPayment)}</span>
                        </div>
                        <div className="flex justify-between text-[var(--text-primary)] font-bold border-t border-[var(--border-color)] pt-2">
                          <span>New Total Paid</span>
                          <span>{formatINR(liveNewTotalPaid)}</span>
                        </div>
                        <div className="flex justify-between text-amber-300 font-bold">
                          <span>Remaining Balance</span>
                          <span>{formatINR(liveRemainingBalance)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-[var(--text-secondary)]">
                          <span>Payment Mode</span>
                          <span>Direct Client Receipt</span>
                        </div>
                        <div className="flex justify-between text-base font-bold text-emerald-400 pt-2 border-t border-[var(--border-color)]">
                          <span>Payment Amount</span>
                          <span>{formatINR(liveCurrentPayment)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </form>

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
                    onClick={() => submitPayment('Pending', false)}
                    className="px-4 py-2 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-primary)]/30 text-xs font-semibold text-[var(--color-primary)] cursor-pointer"
                  >
                    Save as Pending
                  </button>
                  <button
                    type="submit"
                    form="payment-form"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {saving
                      ? 'Recording...'
                      : editingPayment
                      ? 'Update Payment'
                      : 'Record Payment & Receipt'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Payment Details Drawer */}
      <PaymentDetailsDrawer
        payment={detailPayment}
        matchedInvoice={invoices.find(
          (i) =>
            (detailPayment?.invoiceId && String(i.id) === String(detailPayment.invoiceId)) ||
            (detailPayment?.invoiceNumber && i.invoiceNumber === detailPayment.invoiceNumber)
        )}
        onClose={() => setDetailPayment(null)}
        onOpenReceipt={(p) => setReceiptModal(p)}
        onOpenRefund={(p) => setRefundTarget(p)}
        onEdit={openEditModal}
      />

      {/* Receipt Preview & Print Modal */}
      <PaymentReceiptModal
        payment={receiptModal}
        onClose={() => setReceiptModal(null)}
        onPrintPDF={handlePrintReceipt}
        onEmailReceipt={handleEmailReceipt}
      />

      {/* Controlled Refund Modal */}
      <PaymentRefundModal
        payment={refundTarget}
        processing={processingRefund}
        onClose={() => setRefundTarget(null)}
        onConfirm={handleConfirmRefund}
      />

      {/* Pay Invoice Bill Modal (UPI QR + Razorpay Checkout) */}
      <PayInvoiceBillModal
        open={isPayBillOpen}
        invoices={invoices}
        gatewayConfig={gatewayConfig}
        currentUserName={currentUserName}
        onClose={() => setIsPayBillOpen(false)}
        onSuccess={async (payment, msg) => {
          setIsPayBillOpen(false);
          await loadAll();
          showToast(msg);
          setReceiptModal(payment);
        }}
      />

      {/* Delete Confirmation Modal */}
      <PaymentDeleteModal
        payment={deleteTarget}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
