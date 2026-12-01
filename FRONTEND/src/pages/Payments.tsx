import React, { useState, useEffect, useMemo } from 'react';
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
            return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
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
    const [formMethod, setFormMethod] = useState<PaymentMethod>('UPI');
    const [formTxId, setFormTxId] = useState('');
    const [formGateway, setFormGateway] = useState<PaymentGateway>('Razorpay');
    const [formReceivedBy, setFormReceivedBy] = useState(currentUserName);
    const [formStatus, setFormStatus] = useState<PaymentStatus>('Successful');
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
        setFormMethod('UPI');
        setFormTxId(`TXN-${Date.now().toString().slice(-8)}`);
        setFormGateway('Razorpay');
        setFormReceivedBy(currentUserName);
        setFormStatus('Successful');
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
                paymentMethod: formMethod,
                transactionId: formTxId,
                paymentGateway: formGateway,
                receivedBy: formReceivedBy,
                status: formStatus,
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
                <div><div class="brand">NEXORA CRM — Payment Receipt</div><div>Receipt #: <strong>${p.receiptNumber || p.paymentCode}</strong></div></div>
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
                <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-indigo-950/95 border border-indigo-500/40 text-indigo-100 text-xs font-semibold shadow-2xl max-w-md">
                    {toast}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                        <CreditCard className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Payments & Receipts</h1>
                        <p className="text-sm text-slate-400">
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
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#11161F] border border-white/10 text-xs font-semibold text-slate-200"
                    >
                        <Download className="w-3.5 h-3.5 text-indigo-400" /> Export CSV
                    </button>
                    <button
                        onClick={openRecordModal}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25"
                    >
                        <Plus className="w-4 h-4" /> Record Payment
                    </button>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4">
                    <div className="text-xs text-slate-400">Collected Revenue</div>
                    <div className="text-2xl font-bold text-indigo-400 mt-1">{formatINR(totalCollected)}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4">
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Successful</span>
                        <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                    </div>
                    <div className="text-2xl font-bold text-white mt-1">{tabCounts.successful}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4">
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Pending</span>
                        <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400 mt-1">{tabCounts.pending}</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-4">
                    <div className="text-xs text-slate-400 flex items-center justify-between">
                        <span>Refunded / Failed</span>
                        <XCircle className="w-4 h-4 text-rose-400" />
                    </div>
                    <div className="text-2xl font-bold text-rose-400 mt-1">{tabCounts.refunded + tabCounts.failed}</div>
                </div>
            </div>

            {/* 6 Main Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
                {tabs.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                                active
                                    ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/40'
                                    : 'bg-[#0D1117] text-slate-400 border-white/5 hover:text-white'
                            }`}
                        >
                            <span>{tab.label}</span>
                            {tab.count !== undefined && (
                                <span className="px-1.5 py-0.5 rounded bg-white/5 text-[11px]">{tab.count}</span>
                            )}
                        </button>
                    );
                })}
            </div>

            <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search payment ID, receipt #, client, invoice or txn ID..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
            </div>

            {loading ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-12 text-center text-slate-400">
                    Loading payments...
                </div>
            ) : activeTab === 'history' ? (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-white">Transaction Audit History</h3>
                    {payments.flatMap((p) => (p.history || []).map((h, i) => ({ ...h, key: `${p.id}-${i}` }))).length === 0 ? (
                        <p className="text-xs text-slate-400 py-6 text-center">No transaction history recorded yet.</p>
                    ) : (
                        payments
                            .flatMap((p) => (p.history || []).map((h, i) => ({ ...h, key: `${p.id}-${i}` })))
                            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                            .map((h) => (
                                <div key={h.key} className="flex justify-between p-3.5 rounded-xl bg-[#0D1117] border border-white/10 text-xs">
                                    <div>
                                        <div className="font-semibold text-indigo-300">{h.action}</div>
                                        <div className="text-slate-300 mt-0.5">{h.details}</div>
                                    </div>
                                    <div className="text-right text-slate-500">
                                        <div>{h.actor}</div>
                                        <div>{new Date(h.timestamp).toLocaleString()}</div>
                                    </div>
                                </div>
                            ))
                    )}
                </div>
            ) : (
                <div className="rounded-2xl border border-white/10 bg-[#11161F] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400 bg-[#0D1117]">
                                    <th className="py-3.5 px-4">Payment / Receipt</th>
                                    <th className="py-3.5 px-4">Client & Invoice</th>
                                    <th className="py-3.5 px-4">Method & Gateway</th>
                                    <th className="py-3.5 px-4">Date & Received By</th>
                                    <th className="py-3.5 px-4">Amount</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-xs">
                                {filteredPayments.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400">
                                            No payments recorded yet. Click "Record Payment" to log client receipts.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPayments.map((p) => (
                                        <tr key={p.id} className="hover:bg-white/[0.02]">
                                            <td className="py-3.5 px-4">
                                                <div className="font-mono font-bold text-indigo-300">{p.paymentCode}</div>
                                                <div className="text-[11px] text-slate-400">{p.receiptNumber}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-sm font-semibold text-white">{p.clientName}</div>
                                                <div className="text-indigo-300">{p.invoiceNumber || 'Direct Payment'}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-white">{p.paymentMethod} • {p.paymentGateway}</div>
                                                <div className="font-mono text-[11px] text-slate-400">{p.transactionId}</div>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-300">
                                                <div>{p.paymentDate}</div>
                                                <div className="text-slate-400">By {p.receivedBy}</div>
                                            </td>
                                            <td className="py-3.5 px-4 font-bold text-white">{formatINR(p.amount)}</td>
                                            <td className="py-3.5 px-4">
                                                <span className={`px-2 py-0.5 rounded-md font-semibold border ${statusStyle(p.status)}`}>
                                                    {p.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        onClick={() => setReceiptModal(p)}
                                                        className="p-1.5 rounded-lg text-indigo-400 hover:bg-indigo-500/10"
                                                        title="View Receipt"
                                                    >
                                                        <Receipt className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handlePrintReceipt(p)}
                                                        className="p-1.5 rounded-lg text-slate-300 hover:bg-white/5"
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
                                                        className="p-1.5 rounded-lg text-slate-300 hover:text-indigo-300 hover:bg-indigo-500/10"
                                                        title="Edit Payment"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(p)}
                                                        className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-500/10"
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
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#11161F] border border-white/10 shadow-2xl">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                            <h2 className="text-lg font-bold text-white">{editingPayment ? 'Edit Payment' : 'Record Client Payment'}</h2>
                            <button onClick={() => { setIsFormOpen(false); setEditingPayment(null); }} className="text-slate-400 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Payment ID</label>
                                    <input readOnly value={formPaymentCode} className="w-full px-3 py-2 rounded-xl bg-[#07090D] border border-white/10 text-sm font-mono text-indigo-300" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Invoice Number (Auto-updates balance)</label>
                                    <select
                                        value={formInvoiceId}
                                        onChange={(e) => handleInvoiceSelection(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white"
                                    >
                                        <option value="">Select invoice (optional)...</option>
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
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Client Name *</label>
                                    <input
                                        list="pay-clients"
                                        required
                                        value={formClient}
                                        onChange={(e) => setFormClient(e.target.value)}
                                        placeholder="Select or enter client..."
                                        className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white"
                                    />
                                    <datalist id="pay-clients">
                                        {clients.map((c) => (
                                            <option key={c} value={c} />
                                        ))}
                                    </datalist>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Project</label>
                                    <select value={formProject} onChange={(e) => setFormProject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        <option value="">Select project...</option>
                                        {projects.map((p) => (
                                            <option key={p} value={p}>{p}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Date</label>
                                    <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Amount (INR) *</label>
                                    <input type="number" required min="1" step="0.01" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Method</label>
                                    <select value={formMethod} onChange={(e) => setFormMethod(e.target.value as PaymentMethod)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {METHODS.map((m) => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Gateway</label>
                                    <select value={formGateway} onChange={(e) => setFormGateway(e.target.value as PaymentGateway)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {GATEWAYS.map((g) => (
                                            <option key={g} value={g}>{g}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Transaction ID</label>
                                    <input value={formTxId} onChange={(e) => setFormTxId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm font-mono text-white" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Received By</label>
                                    <select value={formReceivedBy} onChange={(e) => setFormReceivedBy(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {Array.from(new Set([currentUserName, ...employeesList].filter(Boolean))).map((emp) => (
                                            <option key={emp} value={emp}>{emp}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Status</label>
                                    <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as PaymentStatus)} className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white">
                                        {STATUSES.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-300 mb-1">Remarks</label>
                                <textarea rows={2} value={formRemarks} onChange={(e) => setFormRemarks(e.target.value)} placeholder="Settlement reference, bank details..." className="w-full px-3 py-2 rounded-xl bg-[#0D1117] border border-white/10 text-sm text-white" />
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                                <button type="button" onClick={() => { setIsFormOpen(false); setEditingPayment(null); }} className="px-4 py-2 rounded-xl bg-white/5 text-sm text-slate-300">Cancel</button>
                                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-sm font-semibold text-white">
                                    {saving ? 'Processing...' : editingPayment ? 'Update Payment' : 'Record & Generate Receipt'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* RECEIPT VIEWER MODAL */}
            {receiptModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-[#11161F] border border-white/10 p-6 space-y-4">
                        <div className="flex items-start justify-between">
                            <div>
                                <span className="text-xs font-mono text-indigo-400">{receiptModal.receiptNumber}</span>
                                <h3 className="text-lg font-bold text-white">Payment Confirmation Receipt</h3>
                            </div>
                            <button onClick={() => setReceiptModal(null)} className="text-slate-400 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="rounded-xl bg-[#0D1117] border border-white/10 p-4 space-y-2 text-xs">
                            <div className="flex justify-between"><span className="text-slate-400">Payment ID</span><span className="font-mono text-white">{receiptModal.paymentCode}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Client</span><span className="text-white font-semibold">{receiptModal.clientName}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Invoice #</span><span className="text-indigo-300">{receiptModal.invoiceNumber || 'Direct'}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Gateway / Method</span><span className="text-white">{receiptModal.paymentGateway} • {receiptModal.paymentMethod}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Transaction ID</span><span className="font-mono text-slate-300">{receiptModal.transactionId}</span></div>
                            <div className="flex justify-between"><span className="text-slate-400">Amount</span><span className="text-indigo-400 font-bold text-sm">{formatINR(receiptModal.amount)}</span></div>
                        </div>

                        <div className="flex justify-end gap-2">
                            <button onClick={() => handlePrintReceipt(receiptModal)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
                                <Printer className="w-3.5 h-3.5" /> Download PDF Receipt
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
