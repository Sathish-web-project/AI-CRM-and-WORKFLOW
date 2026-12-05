import React, { useState, useEffect, useMemo } from 'react';
import DatePickerField from '../components/DatePickerField';
import { backdropCloseProps } from '../components/ModalPortal';
import {
    CreditCard,
    Plus,
    Search,
    CheckCircle2,
    Clock,
    XCircle,
    RotateCcw,
    Printer,
    Download,
    X,
    Receipt,
    Edit3,
    Trash2
} from 'lucide-react';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { formatINR, printDocumentHTML, exportToExcelCSV } from '../utils/rbac';

type PaymentTab = 'all' | 'successful' | 'pending' | 'failed' | 'refunded' | 'history';
type PaymentStatus = 'Pending' | 'Successful' | 'Failed' | 'Refunded';
type PaymentMethod = 'UPI' | 'Cash' | 'Bank Transfer' | 'Card';
type PaymentGateway = 'Razorpay' | 'Stripe' | 'Manual';

interface PaymentRecord {
    id: string;
    paymentCode: string;
    receiptNumber: string;
    clientName: string;
    invoiceId?: string;
    invoiceNumber?: string;
    project?: string;
    paymentDate: string;
    amount: number;
    paymentMethod: PaymentMethod;
    transactionId: string;
    paymentGateway: PaymentGateway;
    receivedBy: string;
    status: PaymentStatus;
    remarks: string;
    confirmationSent?: boolean;
    history?: Array<{ id?: string; action: string; details: string; actor?: string; timestamp: string }>;
}

interface InvoiceRef {
    id: string;
    invoiceNumber: string;
    clientName: string;
    projectName: string;
    totalAmount: number;
    paidAmount: number;
    balanceAmount: number;
    status: string;
}

const METHODS: PaymentMethod[] = ['UPI', 'Cash', 'Bank Transfer', 'Card'];
const GATEWAYS: PaymentGateway[] = ['Razorpay', 'Stripe', 'Manual'];
const STATUSES: PaymentStatus[] = ['Pending', 'Successful', 'Failed', 'Refunded'];

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

const statusStyle = (status: string) => {
    switch (status) {
        case 'Successful':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Pending':
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
        case 'Refunded':
            return 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35';
        default:
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
};

export default function Payments() {
    const { profile } = useUser();
    const currentUserName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Sathishkumar A';

    const [payments, setPayments] = useState<PaymentRecord[]>([]);
    const [invoices, setInvoices] = useState<InvoiceRef[]>([]);
    const [clients, setClients] = useState<string[]>([]);
    const [projects, setProjects] = useState<string[]>([]);
    const [employeesList, setEmployeesList] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [activeTab, setActiveTab] = useState<PaymentTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [receiptModal, setReceiptModal] = useState<PaymentRecord | null>(null);

    // Record / Edit Payment Modal state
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
    const [formGateway, setFormGateway] = useState<PaymentGateway | ''>('');
    const [formReceivedBy, setFormReceivedBy] = useState('');
    const [formStatus, setFormStatus] = useState<PaymentStatus | ''>('');
    const [formRemarks, setFormRemarks] = useState('');

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4500);
    };

    const loadAll = async () => {
        setLoading(true);
        try {
            const [payRes, invRes, projRes, compRes, empRes] = await Promise.allSettled([
                api.get('/finance/payments'),
                api.get('/finance/invoices'),
                api.get('/work/projects'),
                api.get('/crm/companies'),
                api.get('/admin/employees')
            ]);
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
                const names = (empRes.value.data.data || []).map((e: any) => String(e.fullName || e.name || '').trim()).filter(Boolean);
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

    const tabCounts = useMemo(() => {
        return {
            all: payments.length,
            successful: payments.filter((p) => p.status === 'Successful').length,
            pending: payments.filter((p) => p.status === 'Pending').length,
            failed: payments.filter((p) => p.status === 'Failed').length,
            refunded: payments.filter((p) => p.status === 'Refunded').length
        };
    }, [payments]);

    const filteredPayments = useMemo(() => {
        return payments.filter((p) => {
            if (activeTab === 'successful' && p.status !== 'Successful') return false;
            if (activeTab === 'pending' && p.status !== 'Pending') return false;
            if (activeTab === 'failed' && p.status !== 'Failed') return false;
            if (activeTab === 'refunded' && p.status !== 'Refunded') return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [p.paymentCode, p.receiptNumber, p.clientName, p.invoiceNumber, p.transactionId, p.project]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [payments, activeTab, searchQuery]);

    const openRecordModal = () => {
        setEditingPayment(null);
        setFormPaymentCode(`PAY-${Math.floor(10000 + Math.random() * 90000)}`);
        setFormClient('');
        setFormInvoiceId('');
        setFormInvoiceNumber('');
        setFormProject('');
        setFormDate(toDateInput());
        setFormAmount('');
        setFormMethod('');
        setFormTxId(`TXN-${Date.now().toString().slice(-8)}`);
        setFormGateway('');
        setFormReceivedBy('');
        setFormStatus('');
        setFormRemarks('');
        setIsFormOpen(true);
    };

    const openEditModal = (p: PaymentRecord) => {
        setEditingPayment(p);
        setFormPaymentCode(p.paymentCode);
        setFormClient(p.clientName || '');
        setFormInvoiceId(p.invoiceId ? String(p.invoiceId) : '');
        setFormInvoiceNumber(p.invoiceNumber || '');
        setFormProject(p.project || '');
        setFormDate((p.paymentDate || '').slice(0, 10) || toDateInput());
        setFormAmount(String(p.amount || ''));
        setFormMethod(p.paymentMethod || 'UPI');
        setFormTxId(p.transactionId || '');
        setFormGateway(p.paymentGateway || 'Razorpay');
        setFormReceivedBy(p.receivedBy || currentUserName);
        setFormStatus(p.status || 'Pending');
        setFormRemarks(p.remarks || '');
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formClient.trim() || !formAmount) return;
        setSaving(true);
        try {
            const payload = {
                paymentCode: formPaymentCode,
                clientName: formClient.trim(),
                invoiceId: formInvoiceId || undefined,
                invoiceNumber: formInvoiceNumber || undefined,
                project: formProject,
                paymentDate: formDate,
                amount: Number(formAmount) || 0,
                paymentMethod: (formMethod || 'UPI') as PaymentMethod,
                transactionId: formTxId,
                paymentGateway: (formGateway || 'Razorpay') as PaymentGateway,
                receivedBy: formReceivedBy || currentUserName,
                status: (formStatus || 'Successful') as PaymentStatus,
                remarks: formRemarks
            };

            const res = editingPayment
                ? await api.put(`/finance/payments/${editingPayment.id}`, payload)
                : await api.post('/finance/payments', payload);

            setIsFormOpen(false);
            setEditingPayment(null);
            await loadAll();
            const saved = res.data?.data as PaymentRecord;
            const inv = res.data?.invoice;
            if (!editingPayment && saved) setReceiptModal(saved);
            showToast(
                editingPayment
                    ? `Payment ${saved?.paymentCode || formPaymentCode} updated successfully.`
                    : inv
                        ? `Payment ${saved?.paymentCode} recorded! Invoice ${inv.invoiceNumber} updated to "${inv.status}" (Balance: ${formatINR(inv.balanceAmount)}).`
                        : `Payment ${saved?.paymentCode} recorded & receipt ${saved?.receiptNumber} generated.`
            );
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Could not save payment.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (p: PaymentRecord) => {
        try {
            await api.delete(`/finance/payments/${p.id}`);
            setPayments((prev) => prev.filter((item) => item.id !== p.id));
            if (receiptModal?.id === p.id) setReceiptModal(null);
            await loadAll();
            showToast(`Payment ${p.paymentCode} deleted.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to delete payment.');
        }
    };

    const handleRefund = async (p: PaymentRecord) => {
        try {
            await api.post(`/finance/payments/${p.id}/refund`, { actor: currentUserName, remarks: 'Refund initiated by admin' });
            await loadAll();
            showToast(`Refund processed for ${p.paymentCode} and invoice balance updated.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Refund failed.');
        }
    };

    const handlePrintReceipt = (p: PaymentRecord) => {
        printDocumentHTML(
            p.receiptNumber || p.paymentCode,
            `<div class="header">
                <div><div class="brand">NEXORA BMS — Payment Receipt</div><div>Receipt #: <strong>${p.receiptNumber || p.paymentCode}</strong></div></div>
                <div class="meta">Date: ${p.paymentDate}<br/>Payment ID: ${p.paymentCode}</div>
             </div>
             <table>
               <tbody>
                 <tr><th>Client Name</th><td>${p.clientName}</td></tr>
                 <tr><th>Invoice Number</th><td>${p.invoiceNumber || 'Direct Payment'}</td></tr>
                 <tr><th>Project</th><td>${p.project || '-'}</td></tr>
                 <tr><th>Payment Method / Gateway</th><td>${p.paymentMethod} (${p.paymentGateway})</td></tr>
                 <tr><th>Transaction Reference</th><td>${p.transactionId || '-'}</td></tr>
                 <tr><th>Received By</th><td>${p.receivedBy}</td></tr>
                 <tr><th>Status</th><td><strong>${p.status}</strong></td></tr>
                 <tr><th>Amount Received</th><td style="font-size:16px;font-weight:800;">${formatINR(p.amount)}</td></tr>
               </tbody>
             </table>
             ${p.remarks ? `<p style="font-size:12px;color:#475569;"><strong>Remarks:</strong> ${p.remarks}</p>` : ''}`
        );
    };

    const totalCollected = payments.filter((p) => p.status === 'Successful').reduce((s, p) => s + Number(p.amount || 0), 0);

    const tabs: Array<{ id: PaymentTab; label: string; count?: number }> = [
        { id: 'all', label: 'All Payments', count: tabCounts.all },
        { id: 'successful', label: 'Successful Payments', count: tabCounts.successful },
        { id: 'pending', label: 'Pending Payments', count: tabCounts.pending },
        { id: 'failed', label: 'Failed Payments', count: tabCounts.failed },
        { id: 'refunded', label: 'Refunded Payments', count: tabCounts.refunded },
        { id: 'history', label: 'Payment History' }
    ];

    return (
        <div className="space-y-6 animate-slide-up pb-12">
            {toast && (
                <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--color-primary)]/35 text-[var(--color-primary)] text-xs font-semibold shadow-2xl max-w-md">
                    {toast}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shadow-black/15">
                        <CreditCard className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Payments & Receipts</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Partial & multi-installment invoice tracking, Razorpay/Stripe gateways, receipts & refunds
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() =>
                            exportToExcelCSV(
                                'nexora-payments',
                                ['Payment ID', 'Receipt #', 'Client', 'Invoice #', 'Project', 'Date', 'Amount', 'Method', 'Gateway', 'Transaction ID', 'Status'],
                                filteredPayments.map((p) => [
                                    p.paymentCode,
                                    p.receiptNumber,
                                    p.clientName,
                                    p.invoiceNumber || '-',
                                    p.project || '-',
                                    p.paymentDate,
                                    p.amount,
                                    p.paymentMethod,
                                    p.paymentGateway,
                                    p.transactionId,
                                    p.status
                                ])
                            )
                        }
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export CSV
                    </button>
                    <button
                        onClick={openRecordModal}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold shadow-lg shadow-black/15"
                    >
                        <Plus className="w-4 h-4" /> Record Payment
                    </button>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)]">Collected Revenue</div>
                    <div className="text-2xl font-bold text-[var(--color-primary)] mt-1">{formatINR(totalCollected)}</div>
                </div>
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Successful</span>
                        <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{tabCounts.successful}</div>
                </div>
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Pending</span>
                        <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400 mt-1">{tabCounts.pending}</div>
                </div>
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Refunded / Failed</span>
                        <XCircle className="w-4 h-4 text-rose-400" />
                    </div>
                    <div className="text-2xl font-bold text-rose-400 mt-1">{tabCounts.refunded + tabCounts.failed}</div>
                </div>
            </div>

            {/* 6 Main Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] pb-3">
                {tabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${ active ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                        >
                            <span>{tab.label}</span>
                            {tab.count !== undefined && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px]">{tab.count}</span>
                            )}
                        </button>
                    );
                })}
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search payment ID, receipt #, client, invoice or txn ID..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                />
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">
                    Loading payments...
                </div>
            ) : activeTab === 'history' ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">Transaction Audit History</h3>
                    {payments.flatMap((p) => (p.history || []).map((h, i) => ({ ...h, key: `${p.id}-${i}` }))).length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)] py-6 text-center">No transaction history recorded yet.</p>
                    ) : (
                        payments
                            .flatMap((p) => (p.history || []).map((h, i) => ({ ...h, key: `${p.id}-${i}` })))
                            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                            .map((h) => (
                                <div key={h.key} className="flex justify-between p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs">
                                    <div>
                                        <div className="font-semibold text-[var(--color-primary)]">{h.action}</div>
                                        <div className="text-[var(--text-secondary)] mt-0.5">{h.details}</div>
                                    </div>
                                    <div className="text-right text-[var(--text-tertiary)]">
                                        <div>{h.actor}</div>
                                        <div>{new Date(h.timestamp).toLocaleString()}</div>
                                    </div>
                                </div>
                            ))
                    )}
                </div>
            ) : (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                                    <th className="py-3.5 px-4">Payment / Receipt</th>
                                    <th className="py-3.5 px-4">Client & Invoice</th>
                                    <th className="py-3.5 px-4">Method & Gateway</th>
                                    <th className="py-3.5 px-4">Date & Received By</th>
                                    <th className="py-3.5 px-4">Amount</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)] text-xs">
                                {filteredPayments.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)]">
                                            No payments recorded yet. Click "Record Payment" to log client receipts.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPayments.map((p) => (
                                        <tr key={p.id} className="hover:bg-[var(--bg-elevated)]/40">
                                            <td className="py-3.5 px-4">
                                                <div className="font-mono font-bold text-[var(--color-primary)]">{p.paymentCode}</div>
                                                <div className="text-[11px] text-[var(--text-secondary)]">{p.receiptNumber}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-sm font-semibold text-[var(--text-primary)]">{p.clientName}</div>
                                                <div className="text-[var(--color-primary)]">{p.invoiceNumber || 'Direct Payment'}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-[var(--text-primary)]">{p.paymentMethod} • {p.paymentGateway}</div>
                                                <div className="font-mono text-[11px] text-[var(--text-secondary)]">{p.transactionId}</div>
                                            </td>
                                            <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                                                <div>{p.paymentDate}</div>
                                                <div className="text-[var(--text-secondary)]">By {p.receivedBy}</div>
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-[var(--text-primary)]">{formatINR(p.amount)}</td>
                                            <td className="py-3.5 px-4">
                                                <span className={`px-2 py-0.5 rounded-md font-semibold border ${statusStyle(p.status)}`}>
                                                    {p.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        onClick={() => setReceiptModal(p)}
                                                        className="p-1.5 rounded-lg text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                                                        title="View Receipt"
                                                    >
                                                        <Receipt className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handlePrintReceipt(p)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--hover-bg)]"
                                                        title="Download PDF Receipt"
                                                    >
                                                        <Printer className="w-4 h-4" />
                                                    </button>
                                                    {p.status === 'Successful' && (
                                                        <button
                                                            onClick={() => handleRefund(p)}
                                                            className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/10"
                                                            title="Process Refund"
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => openEditModal(p)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                                                        title="Edit Payment"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(p)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400 hover:bg-rose-500/10"
                                                        title="Delete Payment"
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

            {/* RECORD PAYMENT MODAL */}
            {isFormOpen && (
                <div {...backdropCloseProps(() => { setIsFormOpen(false); setEditingPayment(null); })} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">{editingPayment ? 'Edit Payment' : 'Record Client Payment'}</h2>
                            <button onClick={() => { setIsFormOpen(false); setEditingPayment(null); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment ID</label>
                                    <input readOnly value={formPaymentCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Invoice Number (Auto-updates balance)</label>
                                    <select
                                        value={formInvoiceId}
                                        onChange={(e) => handleInvoiceSelection(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select invoice number</option>
                                        {invoices
                                            .filter((inv) => inv.status !== 'Cancelled')
                                            .map((inv) => (
                                                <option key={inv.id} value={inv.id}>
                                                    {inv.invoiceNumber} — {inv.clientName} (Bal: {formatINR(inv.balanceAmount)})
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Client Name *</label>
                                    <input
                                        list="pay-clients"
                                        required
                                        value={formClient}
                                        onChange={(e) => setFormClient(e.target.value)}
                                        placeholder="Enter client name"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                    <datalist id="pay-clients">
                                        {clients.map((c) => (
                                            <option key={c} value={c} />
                                        ))}
                                    </datalist>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project</label>
                                    <select value={formProject} onChange={(e) => setFormProject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select project</option>
                                        {projects.map((p) => (
                                            <option key={p} value={p}>{p}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Date</label>
                                    <DatePickerField placeholder="Enter payment date" value={formDate} onChange={(val) => setFormDate(val)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Amount (INR) *</label>
                                    <input placeholder="Enter payment amount" type="number" required min="1" step="0.01" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Method</label>
                                    <select value={formMethod} onChange={(e) => setFormMethod(e.target.value as PaymentMethod | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select payment method</option>
                                        {METHODS.map((m) => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Gateway</label>
                                    <select value={formGateway} onChange={(e) => setFormGateway(e.target.value as PaymentGateway | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select payment gateway</option>
                                        {GATEWAYS.map((g) => (
                                            <option key={g} value={g}>{g}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Transaction ID</label>
                                    <input placeholder="Enter transaction ID" value={formTxId} onChange={(e) => setFormTxId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm font-mono text-[var(--text-primary)]" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Received By</label>
                                    <select value={formReceivedBy} onChange={(e) => setFormReceivedBy(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select receiver</option>
                                        {Array.from(new Set([currentUserName, ...employeesList].filter(Boolean))).map((emp) => (
                                            <option key={emp} value={emp}>{emp}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as PaymentStatus | '')} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]">
                                        <option value="">Select payment status</option>
                                        {STATUSES.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Remarks</label>
                                <textarea rows={2} value={formRemarks} onChange={(e) => setFormRemarks(e.target.value)} placeholder="Enter remarks" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]" />
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button type="button" onClick={() => { setIsFormOpen(false); setEditingPayment(null); }} className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]">Cancel</button>
                                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold">
                                    {saving ? 'Processing...' : editingPayment ? 'Update Payment' : 'Record & Generate Receipt'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* RECEIPT VIEWER MODAL */}
            {receiptModal && (
                <div {...backdropCloseProps(() => setReceiptModal(null))} className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <span className="text-xs font-mono text-[var(--color-primary)]">{receiptModal.receiptNumber}</span>
                                <h3 className="text-lg font-bold text-[var(--text-primary)]">Payment Confirmation Receipt</h3>
                            </div>
                            <button onClick={() => setReceiptModal(null)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-4 space-y-2 text-xs">
                            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Payment ID</span><span className="font-mono text-[var(--text-primary)]">{receiptModal.paymentCode}</span></div>
                            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Client</span><span className="text-[var(--text-primary)] font-semibold">{receiptModal.clientName}</span></div>
                            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Invoice #</span><span className="text-[var(--color-primary)]">{receiptModal.invoiceNumber || 'Direct'}</span></div>
                            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Gateway / Method</span><span className="text-[var(--text-primary)]">{receiptModal.paymentGateway} • {receiptModal.paymentMethod}</span></div>
                            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Transaction ID</span><span className="font-mono text-[var(--text-secondary)]">{receiptModal.transactionId}</span></div>
                            <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Amount</span><span className="text-[var(--color-primary)] font-bold text-sm">{formatINR(receiptModal.amount)}</span></div>
                        </div>

                        <div className="flex justify-end gap-2">
                            <button onClick={() => handlePrintReceipt(receiptModal)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-[var(--text-on-primary)] text-xs font-semibold">
                                <Printer className="w-3.5 h-3.5" /> Download PDF Receipt
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
