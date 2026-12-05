import React, { useState, useEffect, useMemo } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import {
    Receipt,
    Plus,
    Search,
    CheckCircle2,
    XCircle,
    Clock,
    DollarSign,
    Download,
    Printer,
    Trash2,
    Edit3,
    X,
    FileText,
    BarChart3,
    Check,
    Wallet
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from 'recharts';
import api from '../utils/api';
import { useUser } from '../UserContext';
import { exportToExcelCSV, printDocumentHTML, formatINR, resolveMediaUrl } from '../utils/rbac';

type ExpenseTab = 'all' | 'my' | 'pending' | 'approved' | 'rejected' | 'partially_paid' | 'fully_paid' | 'reimbursement';
type ExpenseView = 'list' | 'analytics';
type ExpenseCategory =
    | 'Travel'
    | 'Food'
    | 'Office Supplies'
    | 'Salary'
    | 'Software'
    | 'Marketing'
    | 'Internet'
    | 'Other';
type ExpenseStatus = 'Pending' | 'Approved' | 'Rejected' | 'Paid';
type ExpensePaymentStatus = 'Unpaid' | 'Partially Paid' | 'Fully Paid';
type PaymentMethod = 'Cash' | 'Bank Transfer' | 'UPI' | 'Card';

interface ExpenseItem {
    id: string;
    expenseCode: string;
    title: string;
    category: ExpenseCategory;
    employee: string;
    department: string;
    project: string;
    expenseDate: string;
    amount: number;
    totalAmount?: number;
    paidAmount?: number;
    balanceAmount?: number;
    paymentStatus?: ExpensePaymentStatus;
    paymentMethod: PaymentMethod;
    vendorName: string;
    receipt?: { name: string; url: string; size?: number };
    description: string;
    approvalBy: string;
    status: ExpenseStatus;
    reimbursementStatus?: string;
    aiExtracted?: boolean;
    history?: Array<{ id?: string; action: string; details: string; actor?: string; timestamp: string }>;
}

const CATEGORIES: ExpenseCategory[] = [
    'Travel',
    'Food',
    'Office Supplies',
    'Salary',
    'Software',
    'Marketing',
    'Internet',
    'Other'
];
const DEPARTMENTS = ['Development', 'Design', 'Sales', 'Marketing', 'Finance', 'HR', 'Management', 'Operations'];
const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Bank Transfer', 'UPI', 'Card'];
const EXPENSE_STATUSES: ExpenseStatus[] = ['Pending', 'Approved', 'Rejected', 'Paid'];
const PAYMENT_STATUSES: ExpensePaymentStatus[] = ['Unpaid', 'Partially Paid', 'Fully Paid'];
const CHART_COLORS = ['var(--color-primary)', 'var(--color-secondary)', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#64748b', '#ef4444'];

const getExpenseAmounts = (exp: Partial<ExpenseItem>) => {
    const total = Math.max(0, Number(exp.totalAmount ?? exp.amount ?? 0) || 0);
    let paid = 0;
    if (exp.paymentStatus === 'Fully Paid' || exp.status === 'Paid') {
        paid = total;
    } else if (exp.paidAmount !== undefined) {
        paid = Math.min(total, Math.max(0, Number(exp.paidAmount) || 0));
    }
    const balance = Math.max(0, Number((total - paid).toFixed(2)));
    const paymentStatus: ExpensePaymentStatus =
        total > 0 && paid >= total ? 'Fully Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid';
    return { total, paid, balance, paymentStatus };
};

const paymentBadgeStyle = (status: ExpensePaymentStatus) => {
    switch (status) {
        case 'Fully Paid':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Partially Paid':
            return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
        default:
            return 'bg-slate-500/15 text-[var(--text-secondary)] border-slate-500/30';
    }
};

const toDateInput = (d = new Date()) => d.toISOString().slice(0, 10);

const statusStyle = (status: string) => {
    switch (status) {
        case 'Paid':
            return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
        case 'Approved':
            return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
        case 'Rejected':
            return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        default:
            return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    }
};

export default function Expenses() {
    const { profile } = useUser();
    const currentUserName = useMemo(() => {
        const full = `${profile.firstName || ''} ${profile.lastName || ''}`.trim();
        return full || profile.email || 'Sathishkumar A';
    }, [profile]);

    const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
    const [projects, setProjects] = useState<string[]>([]);
    const [employees, setEmployees] = useState<string[]>([currentUserName]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Tabs & Filters
    const [activeTab, setActiveTab] = useState<ExpenseTab>('all');
    const [viewMode, setViewMode] = useState<ExpenseView>('list');
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [projectFilter, setProjectFilter] = useState('All');
    const [employeeFilter, setEmployeeFilter] = useState('All');
    const [reportPeriod, setReportPeriod] = useState<'monthly' | 'yearly'>('monthly');

    // Add / Edit Modal
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
    const [formCode, setFormCode] = useState('');
    const [formTitle, setFormTitle] = useState('');
    const [formCategory, setFormCategory] = useState<ExpenseCategory | ''>('');
    const [formEmployee, setFormEmployee] = useState('');
    const [formDepartment, setFormDepartment] = useState('');
    const [formProject, setFormProject] = useState('');
    const [formDate, setFormDate] = useState(toDateInput());
    const [formAmount, setFormAmount] = useState('');
    const [formPaidAmount, setFormPaidAmount] = useState('0');
    const [formPaymentStatus, setFormPaymentStatus] = useState<ExpensePaymentStatus | ''>('');
    const [formPaymentMethod, setFormPaymentMethod] = useState<PaymentMethod | ''>('');
    const [partialPayTarget, setPartialPayTarget] = useState<ExpenseItem | null>(null);
    const [partialPayInput, setPartialPayInput] = useState('');
    const [formVendor, setFormVendor] = useState('');
    const [formDescription, setFormDescription] = useState('');
    const [formApprovalBy, setFormApprovalBy] = useState('');
    const [formStatus, setFormStatus] = useState<ExpenseStatus | ''>('');
    const [formReceipt, setFormReceipt] = useState<{ name: string; url: string; size?: number } | undefined>(undefined);
    const [aiExtracted, setAiExtracted] = useState(false);

    // Toast
    const [toast, setToast] = useState<string | null>(null);
    const showToast = (msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 4000);
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const [expRes, projRes, empRes] = await Promise.allSettled([
                api.get('/finance/expenses'),
                api.get('/work/projects'),
                api.get('/admin/employees')
            ]);
            if (expRes.status === 'fulfilled' && expRes.value.data?.success) {
                setExpenses(expRes.value.data.data || []);
            }
            if (projRes.status === 'fulfilled' && projRes.value.data?.success) {
                setProjects((projRes.value.data.data || []).map((p: any) => p.name).filter(Boolean));
            }
            if (empRes.status === 'fulfilled' && empRes.value.data?.success) {
                const names = (empRes.value.data.data || []).map((e: any) => String(e.fullName || e.name || '').trim()).filter(Boolean);
                setEmployees(Array.from(new Set([currentUserName, ...names].filter(Boolean))));
            }
        } catch (err) {
            console.error('Failed to load expenses', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        if (sessionStorage.getItem('bms_quick_action') === 'expenses') {
            sessionStorage.removeItem('bms_quick_action');
            openCreateModal();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const tabCounts = useMemo(() => {
        const me = currentUserName.toLowerCase();
        return {
            all: expenses.length,
            my: expenses.filter((e) => (e.employee || '').toLowerCase().includes(me.split(' ')[0])).length,
            pending: expenses.filter((e) => e.status === 'Pending').length,
            approved: expenses.filter((e) => e.status === 'Approved').length,
            rejected: expenses.filter((e) => e.status === 'Rejected').length,
            partially_paid: expenses.filter((e) => getExpenseAmounts(e).paymentStatus === 'Partially Paid').length,
            fully_paid: expenses.filter((e) => getExpenseAmounts(e).paymentStatus === 'Fully Paid').length,
            reimbursement: expenses.filter(
                (e) =>
                    e.reimbursementStatus === 'Pending Reimbursement' ||
                    e.reimbursementStatus === 'Ready for Payout' ||
                    e.reimbursementStatus === 'Partially Reimbursed' ||
                    e.paymentMethod === 'Cash' ||
                    e.paymentMethod === 'UPI'
            ).length
        };
    }, [expenses, currentUserName]);

    const filteredExpenses = useMemo(() => {
        const meFirst = currentUserName.toLowerCase().split(' ')[0];
        return expenses.filter((e) => {
            const amounts = getExpenseAmounts(e);
            if (activeTab === 'my' && !(e.employee || '').toLowerCase().includes(meFirst)) return false;
            if (activeTab === 'pending' && e.status !== 'Pending') return false;
            if (activeTab === 'approved' && e.status !== 'Approved') return false;
            if (activeTab === 'rejected' && e.status !== 'Rejected') return false;
            if (activeTab === 'partially_paid' && amounts.paymentStatus !== 'Partially Paid') return false;
            if (activeTab === 'fully_paid' && amounts.paymentStatus !== 'Fully Paid') return false;
            if (
                activeTab === 'reimbursement' &&
                e.reimbursementStatus !== 'Pending Reimbursement' &&
                e.reimbursementStatus !== 'Ready for Payout' &&
                e.reimbursementStatus !== 'Partially Reimbursed' &&
                e.paymentMethod !== 'Cash' &&
                e.paymentMethod !== 'UPI'
            ) {
                return false;
            }

            if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
            if (projectFilter !== 'All' && e.project !== projectFilter) return false;
            if (employeeFilter !== 'All' && e.employee !== employeeFilter) return false;

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const hay = [e.expenseCode, e.title, e.vendorName, e.employee, e.project, e.category]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [expenses, activeTab, categoryFilter, projectFilter, employeeFilter, searchQuery, currentUserName]);

    // Analytics Data
    const categoryAnalytics = useMemo(() => {
        const map = new Map<string, number>();
        for (const e of filteredExpenses) {
            map.set(e.category || 'Other', (map.get(e.category || 'Other') || 0) + (Number(e.amount) || 0));
        }
        return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
    }, [filteredExpenses]);

    const periodAnalytics = useMemo(() => {
        const map = new Map<string, number>();
        for (const e of filteredExpenses) {
            const d = e.expenseDate || toDateInput();
            const key = reportPeriod === 'monthly' ? d.slice(0, 7) : d.slice(0, 4);
            map.set(key, (map.get(key) || 0) + (Number(e.amount) || 0));
        }
        return Array.from(map.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([period, total]) => ({ period, total }));
    }, [filteredExpenses, reportPeriod]);

    const openCreateModal = () => {
        setEditingExpense(null);
        setFormCode(`EXP-${Math.floor(1000 + Math.random() * 9000)}`);
        setFormTitle('');
        setFormCategory('');
        setFormEmployee('');
        setFormDepartment('');
        setFormProject('');
        setFormDate(toDateInput());
        setFormAmount('');
        setFormPaidAmount('0');
        setFormPaymentStatus('');
        setFormPaymentMethod('');
        setFormVendor('');
        setFormDescription('');
        setFormApprovalBy('');
        setFormStatus('');
        setFormReceipt(undefined);
        setAiExtracted(false);
        setIsFormOpen(true);
    };

    const openEditModal = (exp: ExpenseItem) => {
        setEditingExpense(exp);
        setFormCode(exp.expenseCode);
        setFormTitle(exp.title);
        setFormCategory(exp.category);
        setFormEmployee(exp.employee);
        setFormDepartment(exp.department);
        setFormProject(exp.project);
        const { total, paid, paymentStatus } = getExpenseAmounts(exp);
        setFormDate((exp.expenseDate || '').slice(0, 10) || toDateInput());
        setFormAmount(String(total || ''));
        setFormPaidAmount(String(paid));
        setFormPaymentStatus(paymentStatus);
        setFormPaymentMethod(exp.paymentMethod);
        setFormVendor(exp.vendorName);
        setFormDescription(exp.description);
        setFormApprovalBy(exp.approvalBy || 'Sathishkumar A');
        setFormStatus(exp.status);
        setFormReceipt(exp.receipt);
        setAiExtracted(Boolean(exp.aiExtracted));
        setIsFormOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formTitle.trim() || !formAmount) return;
        setSaving(true);
        try {
            const totalNum = Math.max(0, Number(formAmount) || 0);
            const effectivePaymentStatus = formPaymentStatus || 'Unpaid';
            const paidNum =
                effectivePaymentStatus === 'Fully Paid'
                    ? totalNum
                    : effectivePaymentStatus === 'Unpaid'
                        ? 0
                        : Math.min(totalNum, Math.max(0, Number(formPaidAmount) || 0));
            const balanceNum = Math.max(0, Number((totalNum - paidNum).toFixed(2)));
            const resolvedPaymentStatus: ExpensePaymentStatus =
                totalNum > 0 && paidNum >= totalNum ? 'Fully Paid' : paidNum > 0 ? 'Partially Paid' : 'Unpaid';
            const resolvedStatus: ExpenseStatus =
                resolvedPaymentStatus === 'Fully Paid' ? 'Paid' : ((formStatus || 'Pending') as ExpenseStatus);

            const payload = {
                expenseCode: formCode,
                title: formTitle.trim(),
                category: (formCategory || 'Travel') as ExpenseCategory,
                employee: formEmployee || currentUserName,
                department: formDepartment || 'Development',
                project: formProject,
                expenseDate: formDate,
                amount: totalNum,
                totalAmount: totalNum,
                paidAmount: paidNum,
                balanceAmount: balanceNum,
                paymentStatus: resolvedPaymentStatus,
                paymentMethod: (formPaymentMethod || 'UPI') as PaymentMethod,
                vendorName: formVendor.trim() || 'Vendor',
                receipt: formReceipt,
                description: formDescription.trim(),
                approvalBy: formApprovalBy || 'Sathishkumar A',
                status: resolvedStatus,
                aiExtracted
            };

            if (editingExpense) {
                await api.put(`/finance/expenses/${editingExpense.id}`, payload);
            } else {
                await api.post('/finance/expenses', payload);
            }

            setIsFormOpen(false);
            await loadData();
            showToast(editingExpense ? 'Expense updated.' : `Expense submitted for approval to ${formApprovalBy}.`);
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Failed to save expense.');
        } finally {
            setSaving(false);
        }
    };

    const handleApproveAction = async (exp: ExpenseItem, status: ExpenseStatus, extra?: { paidAmount?: number; paymentStatus?: ExpensePaymentStatus }) => {
        try {
            await api.post(`/finance/expenses/${exp.id}/approve`, {
                status,
                actor: currentUserName,
                ...(extra || {})
            });
            await loadData();
            showToast(
                extra?.paymentStatus
                    ? `Expense "${exp.title}" marked as ${extra.paymentStatus}.`
                    : `Expense "${exp.title}" marked as ${status}.`
            );
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Permission denied or action failed.');
        }
    };

    const handleRecordPartialPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!partialPayTarget) return;
        const { total } = getExpenseAmounts(partialPayTarget);
        const paid = Math.min(total, Math.max(0, Number(partialPayInput) || 0));
        const paymentStatus: ExpensePaymentStatus =
            total > 0 && paid >= total ? 'Fully Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid';
        const nextStatus: ExpenseStatus = paymentStatus === 'Fully Paid' ? 'Paid' : partialPayTarget.status;
        await handleApproveAction(partialPayTarget, nextStatus, { paidAmount: paid, paymentStatus });
        setPartialPayTarget(null);
        setPartialPayInput('');
    };

    const handleDelete = async (exp: ExpenseItem) => {
        try {
            await api.delete(`/finance/expenses/${exp.id}`);
            setExpenses((prev) => prev.filter((item) => item.id !== exp.id));
            showToast('Expense deleted.');
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'Delete failed.');
        }
    };

    const handleExportCSV = () => {
        exportToExcelCSV(
            `nexora-expenses-${activeTab}`,
            ['Expense ID', 'Title', 'Category', 'Employee', 'Department', 'Project', 'Date', 'Total Amount (INR)', 'Paid Amount (INR)', 'Balance Amount (INR)', 'Payment Status', 'Method', 'Vendor', 'Approval By', 'Status'],
            filteredExpenses.map((e) => {
                const { total, paid, balance, paymentStatus } = getExpenseAmounts(e);
                return [
                    e.expenseCode,
                    e.title,
                    e.category,
                    e.employee,
                    e.department,
                    e.project || '-',
                    e.expenseDate,
                    total,
                    paid,
                    balance,
                    paymentStatus,
                    e.paymentMethod,
                    e.vendorName,
                    e.approvalBy,
                    e.status
                ];
            })
        );
    };

    const handleExportPDF = () => {
        const total = filteredExpenses.reduce((acc, e) => acc + getExpenseAmounts(e).total, 0);
        const totalPaid = filteredExpenses.reduce((acc, e) => acc + getExpenseAmounts(e).paid, 0);
        const totalBalance = filteredExpenses.reduce((acc, e) => acc + getExpenseAmounts(e).balance, 0);
        const rows = filteredExpenses
            .map((e) => {
                const amt = getExpenseAmounts(e);
                return `<tr><td>${e.expenseCode}</td><td>${e.title}</td><td>${e.category}</td><td>${e.employee}</td><td>${e.expenseDate}</td><td>${formatINR(amt.total)}</td><td>${formatINR(amt.paid)}</td><td>${formatINR(amt.balance)}</td><td>${amt.paymentStatus}</td><td>${e.status}</td></tr>`;
            })
            .join('');
        printDocumentHTML(
            'Expense Report',
            `<div class="header"><div><div class="brand">NEXORA BMS — Expense Report</div><div>Category Filter: ${activeTab.toUpperCase()}</div></div><div class="meta">Generated: ${new Date().toLocaleString()}<br/>Total: <strong>${formatINR(total)}</strong> • Paid: <strong>${formatINR(totalPaid)}</strong> • Balance: <strong>${formatINR(totalBalance)}</strong></div></div>
             <table><thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Employee</th><th>Date</th><th>Total Amount</th><th>Paid</th><th>Balance Amount</th><th>Payment</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`
        );
    };

    const totalAmountSum = filteredExpenses.reduce((acc, e) => acc + getExpenseAmounts(e).total, 0);
    const totalPaidSum = filteredExpenses.reduce((acc, e) => acc + getExpenseAmounts(e).paid, 0);
    const totalBalanceSum = filteredExpenses.reduce((acc, e) => acc + getExpenseAmounts(e).balance, 0);

    const tabsList: Array<{ id: ExpenseTab; label: string; count: number }> = [
        { id: 'all', label: 'All Expenses', count: tabCounts.all },
        { id: 'my', label: 'My Expenses', count: tabCounts.my },
        { id: 'pending', label: 'Pending Approval', count: tabCounts.pending },
        { id: 'approved', label: 'Approved Expenses', count: tabCounts.approved },
        { id: 'rejected', label: 'Rejected Expenses', count: tabCounts.rejected },
        { id: 'partially_paid', label: 'Partially Paid', count: tabCounts.partially_paid },
        { id: 'fully_paid', label: 'Fully Paid', count: tabCounts.fully_paid },
        { id: 'reimbursement', label: 'Reimbursement', count: tabCounts.reimbursement }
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
                        <Receipt className="w-5 h-5 text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Expenses & Reimbursements</h1>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Expense tracking, multi-stage approvals, project cost tracking & PDF/Excel exports
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-color)] rounded-xl p-1">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${ viewMode === 'list' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                        >
                            Records
                        </button>
                        <button
                            onClick={() => setViewMode('analytics')}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${ viewMode === 'analytics' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]' }`}
                        >
                            <BarChart3 className="w-3.5 h-3.5" /> Reports & Analytics
                        </button>
                    </div>

                    <button
                        onClick={handleExportCSV}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-color)]"
                    >
                        <Download className="w-3.5 h-3.5 text-emerald-400" /> Excel/CSV
                    </button>
                    <button
                        onClick={handleExportPDF}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-color)]"
                    >
                        <Printer className="w-3.5 h-3.5 text-[var(--color-primary)]" /> Export PDF
                    </button>
                    <button
                        onClick={openCreateModal}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold shadow-lg shadow-black/15"
                    >
                        <Plus className="w-4 h-4" /> Add Expense
                    </button>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Total Amount</span>
                        <DollarSign className="w-4 h-4 text-[var(--color-primary)]" />
                    </div>
                    <div className="text-2xl font-bold text-[var(--text-primary)] mt-1">{formatINR(totalAmountSum)}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-1">{filteredExpenses.length} expense record(s)</div>
                </div>
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Paid / Partially Paid</span>
                        <Wallet className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold text-emerald-400 mt-1">{formatINR(totalPaidSum)}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                        Fully Paid: {tabCounts.fully_paid} • Partial: {tabCounts.partially_paid}
                    </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Balance Amount</span>
                        <Clock className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400 mt-1">{formatINR(totalBalanceSum)}</div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-1">Remaining payable balance</div>
                </div>
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                    <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between">
                        <span>Approvals Queue</span>
                        <CheckCircle2 className="w-4 h-4 text-sky-400" />
                    </div>
                    <div className="text-2xl font-bold text-sky-400 mt-1">{tabCounts.approved}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                        Approved • Pending: {tabCounts.pending}
                    </div>
                </div>
            </div>

            {/* 7 Main Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] pb-3">
                {tabsList.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${ active ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/35' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]' }`}
                        >
                            <span>{tab.label}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[11px]">{tab.count}</span>
                        </button>
                    );
                })}
            </div>

            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by ID, title, vendor, employee or project..."
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
                    />
                </div>
                <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                    <option value="All">Category: All</option>
                    {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
                <select
                    value={employeeFilter}
                    onChange={(e) => setEmployeeFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                    <option value="All">Employee: All</option>
                    {employees.map((emp) => (
                        <option key={emp} value={emp}>
                            {emp}
                        </option>
                    ))}
                </select>
                <select
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
                >
                    <option value="All">Project: All</option>
                    {projects.map((p) => (
                        <option key={p} value={p}>
                            {p}
                        </option>
                    ))}
                </select>
            </div>

            {loading ? (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-12 text-center text-[var(--text-secondary)]">
                    Loading expenses...
                </div>
            ) : viewMode === 'analytics' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                                {reportPeriod === 'monthly' ? 'Monthly Expense Trend' : 'Yearly Expense Summary'}
                            </h3>
                            <div className="flex bg-[var(--bg-elevated)] rounded-lg p-0.5 border border-[var(--border-color)]">
                                <button
                                    onClick={() => setReportPeriod('monthly')}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${ reportPeriod === 'monthly' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]' }`}
                                >
                                    Monthly
                                </button>
                                <button
                                    onClick={() => setReportPeriod('yearly')}
                                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${ reportPeriod === 'yearly' ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)]' : 'text-[var(--text-secondary)]' }`}
                                >
                                    Yearly
                                </button>
                            </div>
                        </div>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={periodAnalytics}>
                                    <XAxis dataKey="period" stroke="#94a3b8" fontSize={11} />
                                    <YAxis stroke="#94a3b8" fontSize={11} />
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: 12 }} />
                                    <Bar dataKey="total" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="crm-card p-5 space-y-4">
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Category-wise Expense Breakdown</h3>
                        <div className="h-64 flex items-center">
                            <ResponsiveContainer width="60%" height="100%">
                                <PieChart>
                                    <Pie data={categoryAnalytics} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>
                                        {categoryAnalytics.map((_, idx) => (
                                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--border-color)', color: 'var(--text-primary)', borderRadius: 12 }} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex-1 space-y-1.5 text-xs">
                                {categoryAnalytics.map((c, idx) => (
                                    <div key={c.name} className="flex items-center justify-between text-[var(--text-secondary)]">
                                        <span className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                                            {c.name}
                                        </span>
                                        <span className="font-semibold text-[var(--text-primary)]">{formatINR(c.value)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--border-color)] text-[11px] uppercase text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
                                    <th className="py-3.5 px-4">ID & Title</th>
                                    <th className="py-3.5 px-4">Category</th>
                                    <th className="py-3.5 px-4">Employee / Dept</th>
                                    <th className="py-3.5 px-4">Project & Vendor</th>
                                    <th className="py-3.5 px-4">Date & Method</th>
                                    <th className="py-3.5 px-4">Total / Paid / Balance</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4 text-right">Workflow Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-color)] text-xs">
                                {filteredExpenses.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-[var(--text-secondary)]">
                                            No expense claims found for this tab/filter.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredExpenses.map((exp) => {
                                        const { total, paid, balance, paymentStatus } = getExpenseAmounts(exp);
                                        return (
                                        <tr key={exp.id} className="hover:bg-[var(--bg-elevated)]/40">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-[var(--color-primary)]">{exp.expenseCode}</span>
                                                    {exp.aiExtracted && (
                                                        <span className="px-1.5 py-0.5 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-[10px] font-semibold">
                                                            AI Receipt
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">{exp.title}</div>
                                            </td>
                                            <td className="py-3.5 px-4 text-[var(--text-primary)]">{exp.category}</td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-[var(--text-primary)] font-medium">{exp.employee}</div>
                                                <div className="text-[var(--text-secondary)]">{exp.department}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="text-[var(--text-primary)]">{exp.vendorName}</div>
                                                <div className="text-[var(--color-primary)]">{exp.project || 'General'}</div>
                                            </td>
                                            <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                                                <div>{exp.expenseDate}</div>
                                                <div className="text-[var(--text-secondary)]">{exp.paymentMethod}</div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="font-bold text-[var(--text-primary)]">{formatINR(total)}</div>
                                                <div className="text-[11px] text-emerald-400 mt-0.5">
                                                    Paid: {formatINR(paid)}
                                                </div>
                                                <div className="text-[11px] text-amber-300">
                                                    Balance: {formatINR(balance)}
                                                </div>
                                                <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${paymentBadgeStyle(paymentStatus)}`}>
                                                    {paymentStatus}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`px-2 py-0.5 rounded-md font-semibold border ${statusStyle(exp.status)}`}>
                                                    {exp.status}
                                                </span>
                                                <div className="text-[10px] text-[var(--text-secondary)] mt-1">
                                                    Approver: {exp.approvalBy}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="inline-flex items-center gap-1 flex-wrap justify-end">
                                                    {exp.receipt?.url && (
                                                        <a
                                                            href={resolveMediaUrl(exp.receipt.url)}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                                            title="View Receipt"
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                        </a>
                                                    )}
                                                    {exp.status === 'Pending' && (
                                                        <>
                                                            <button
                                                                onClick={() => handleApproveAction(exp, 'Approved')}
                                                                className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10"
                                                                title="Approve"
                                                            >
                                                                <Check className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleApproveAction(exp, 'Rejected')}
                                                                className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                                                                title="Reject"
                                                            >
                                                                <XCircle className="w-4 h-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                    {exp.status !== 'Rejected' && paymentStatus === 'Partially Paid' && (
                                                        <button
                                                            onClick={() => {
                                                                setPartialPayTarget(exp);
                                                                setPartialPayInput(String(paid || ''));
                                                            }}
                                                            className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30 hover:bg-amber-500/30"
                                                            title="Update payment or pay remaining balance"
                                                        >
                                                            Partially Paid
                                                        </button>
                                                    )}
                                                    {exp.status !== 'Rejected' && paymentStatus === 'Fully Paid' && (
                                                        <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                                                            Fully Paid
                                                        </span>
                                                    )}
                                                    {exp.status !== 'Rejected' && paymentStatus === 'Unpaid' && (
                                                        <button
                                                            onClick={() => {
                                                                setPartialPayTarget(exp);
                                                                setPartialPayInput('');
                                                            }}
                                                            className="px-2.5 py-1 rounded bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold border border-[var(--color-primary)]/35 hover:bg-[var(--color-primary-soft)]"
                                                        >
                                                            Record Payment
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => openEditModal(exp)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(exp)}
                                                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-rose-400"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ADD / EDIT EXPENSE MODAL */}
            {isFormOpen && (
                <ModalPortal>
                    <div {...backdropCloseProps(() => setIsFormOpen(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
                        <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
                            <h2 className="text-lg font-bold text-[var(--text-primary)]">
                                {editingExpense ? 'Edit Expense' : 'Add Expense'}
                            </h2>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {formReceipt && (
                                <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg">
                                    Attached Receipt: {formReceipt.name}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Expense ID</label>
                                    <input readOnly value={formCode} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-mono text-[var(--color-primary)]" />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Expense Title *</label>
                                    <input
                                        required
                                        value={formTitle}
                                        onChange={(e) => setFormTitle(e.target.value)}
                                        placeholder="Enter expense title"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Expense Category</label>
                                    <select
                                        value={formCategory}
                                        onChange={(e) => setFormCategory(e.target.value as ExpenseCategory | '')}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select expense category</option>
                                        {CATEGORIES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Employee</label>
                                    <select
                                        value={formEmployee}
                                        onChange={(e) => setFormEmployee(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select employee</option>
                                        {employees.map((emp) => (
                                            <option key={emp} value={emp}>
                                                {emp}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Department</label>
                                    <select
                                        value={formDepartment}
                                        onChange={(e) => setFormDepartment(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select department</option>
                                        {DEPARTMENTS.map((d) => (
                                            <option key={d} value={d}>
                                                {d}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Project</label>
                                    <select
                                        value={formProject}
                                        onChange={(e) => setFormProject(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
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
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Expense Date</label>
                                    <DatePickerField placeholder="Enter expense date"
                                        value={formDate}
                                        onChange={(val) => setFormDate(val)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Total Amount (INR) *</label>
                                    <input placeholder="Enter total amount"
                                        type="number"
                                        required
                                        min="1"
                                        step="0.01"
                                        value={formAmount}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setFormAmount(val);
                                            const totalNum = Math.max(0, Number(val) || 0);
                                            if (formPaymentStatus === 'Fully Paid') {
                                                setFormPaidAmount(String(totalNum));
                                            }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                            </div>

                            {/* Payment Tracking: Payment Status, Partially Paid Amount, Balance Amount */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] p-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Status</label>
                                    <select
                                        value={formPaymentStatus}
                                        onChange={(e) => {
                                            const next = e.target.value as ExpensePaymentStatus | '';
                                            setFormPaymentStatus(next);
                                            const totalNum = Math.max(0, Number(formAmount) || 0);
                                            if (next === 'Fully Paid') {
                                                setFormPaidAmount(String(totalNum));
                                                setFormStatus('Paid');
                                            } else if (next === 'Unpaid' || !next) {
                                                setFormPaidAmount('0');
                                                if (formStatus === 'Paid') setFormStatus('Approved');
                                            } else {
                                                if (formStatus === 'Paid') setFormStatus('Approved');
                                            }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select payment status</option>
                                        {PAYMENT_STATUSES.map((ps) => (
                                            <option key={ps} value={ps}>
                                                {ps}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        {formPaymentStatus === 'Partially Paid' ? 'Partially Paid Amount (INR)' : 'Paid Amount (INR)'}
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        max={Number(formAmount) || undefined}
                                        step="0.01"
                                        disabled={!formPaymentStatus || formPaymentStatus === 'Fully Paid' || formPaymentStatus === 'Unpaid'}
                                        value={formPaymentStatus === 'Fully Paid' ? (formAmount || '0') : !formPaymentStatus || formPaymentStatus === 'Unpaid' ? '0' : formPaidAmount}
                                        onChange={(e) => {
                                            const totalNum = Math.max(0, Number(formAmount) || 0);
                                            const paidVal = Math.min(totalNum || Infinity, Math.max(0, Number(e.target.value) || 0));
                                            setFormPaidAmount(e.target.value);
                                            if (totalNum > 0 && paidVal >= totalNum) {
                                                setFormPaymentStatus('Fully Paid');
                                                setFormStatus('Paid');
                                            } else if (paidVal > 0) {
                                                setFormPaymentStatus('Partially Paid');
                                            }
                                        }}
                                        placeholder="Enter amount"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-emerald-300 disabled:opacity-60"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Balance Amount (INR)</label>
                                    <div className="w-full px-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-color)] text-sm font-bold text-amber-300">
                                        {formatINR(
                                            Math.max(
                                                0,
                                                (Number(formAmount) || 0) -
                                                    (formPaymentStatus === 'Fully Paid'
                                                        ? Number(formAmount) || 0
                                                        : formPaymentStatus === 'Unpaid'
                                                            ? 0
                                                            : Math.min(Number(formAmount) || 0, Number(formPaidAmount) || 0))
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Payment Method</label>
                                    <select
                                        value={formPaymentMethod}
                                        onChange={(e) => setFormPaymentMethod(e.target.value as PaymentMethod | '')}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select payment method</option>
                                        {PAYMENT_METHODS.map((m) => (
                                            <option key={m} value={m}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Vendor Name</label>
                                    <input
                                        value={formVendor}
                                        onChange={(e) => setFormVendor(e.target.value)}
                                        placeholder="Enter vendor name"
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Approval By</label>
                                    <select
                                        value={formApprovalBy}
                                        onChange={(e) => setFormApprovalBy(e.target.value)}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select approver</option>
                                        {employees.map((emp) => (
                                            <option key={emp} value={emp}>
                                                {emp}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Status</label>
                                    <select
                                        value={formStatus}
                                        onChange={(e) => {
                                            const nextStatus = e.target.value as ExpenseStatus | '';
                                            setFormStatus(nextStatus);
                                            if (nextStatus === 'Paid') {
                                                setFormPaymentStatus('Fully Paid');
                                                setFormPaidAmount(formAmount || '0');
                                            }
                                        }}
                                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                    >
                                        <option value="">Select status</option>
                                        {EXPENSE_STATUSES.map((s) => (
                                            <option key={s} value={s}>
                                                {s}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description</label>
                                <textarea
                                    rows={3}
                                    value={formDescription}
                                    onChange={(e) => setFormDescription(e.target.value)}
                                    placeholder="Enter description"
                                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-[var(--text-primary)]"
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-color)]">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-sm text-[var(--text-secondary)]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--text-on-primary)] text-sm font-semibold"
                                >
                                    {saving ? 'Saving...' : editingExpense ? 'Update Expense' : 'Submit Expense'}
                                </button>
                            </div>
                        </form>
                        </div>
                    </div>
                </ModalPortal>
            )}

            {/* PARTIALLY PAID QUICK MODAL */}
            {partialPayTarget && (() => {
                const { total } = getExpenseAmounts(partialPayTarget);
                const enteredPaid = Math.min(total, Math.max(0, Number(partialPayInput) || 0));
                const nextBalance = Math.max(0, Number((total - enteredPaid).toFixed(2)));
                return (
                    <ModalPortal>
                        <div {...backdropCloseProps(() => setPartialPayTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
                            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Record Expense Payment</h3>
                                    <button
                                        type="button"
                                        onClick={() => setPartialPayTarget(null)}
                                        className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                                <div className="text-xs text-[var(--text-secondary)]">
                                    {partialPayTarget.expenseCode} • <span className="text-[var(--text-primary)] font-semibold">{partialPayTarget.title}</span>
                                </div>
                                <form onSubmit={handleRecordPartialPayment} className="space-y-4">
                                    <div className="grid grid-cols-2 gap-3 text-xs">
                                        <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                                            <div className="text-[var(--text-secondary)]">Total Amount</div>
                                            <div className="text-sm font-bold text-[var(--text-primary)] mt-0.5">{formatINR(total)}</div>
                                        </div>
                                        <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] p-3">
                                            <div className="text-[var(--text-secondary)]">Balance Amount</div>
                                            <div className="text-sm font-bold text-amber-300 mt-0.5">{formatINR(nextBalance)}</div>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between mb-1">
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)]">Paid Amount (INR) *</label>
                                            <button
                                                type="button"
                                                onClick={() => setPartialPayInput(String(total))}
                                                className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 bg-transparent border-none cursor-pointer p-0"
                                            >
                                                Fill Full Amount ({formatINR(total)})
                                            </button>
                                        </div>
                                        <input
                                            type="number"
                                            required
                                            min="0"
                                            max={total}
                                            step="0.01"
                                            value={partialPayInput}
                                            onChange={(e) => setPartialPayInput(e.target.value)}
                                            placeholder="Enter partial or full amount..."
                                            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-sm text-emerald-300"
                                        />
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setPartialPayTarget(null)}
                                            className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] border-none cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className={`px-4 py-2 rounded-xl text-xs font-bold border-none cursor-pointer ${ enteredPaid >= total && total > 0 ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950' }`}
                                        >
                                            {enteredPaid >= total && total > 0 ? 'Save as Fully Paid' : 'Save as Partially Paid'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </ModalPortal>
                );
            })()}
        </div>
    );
}
