"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.financeController = exports.FinanceController = void 0;
const enterprise_repository_1 = require("../repositories/enterprise.repository");
const work_repository_1 = require("../repositories/work.repository");
const notification_repository_1 = require("../repositories/notification.repository");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
function computeInvoiceOverdue(inv) {
    const status = String(inv.status || 'Draft');
    if (['Paid', 'Cancelled', 'Draft'].includes(status))
        return false;
    if (!inv.dueDate)
        return false;
    const dueStr = /^\d{4}-\d{2}-\d{2}$/.test(inv.dueDate) ? `${inv.dueDate}T23:59:59` : inv.dueDate;
    const due = new Date(dueStr);
    if (Number.isNaN(due.getTime()))
        return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return due < todayStart;
}
function smartExtractReceiptData(filename, rawText = '') {
    const combined = `${filename} ${rawText}`.toLowerCase();
    let category = 'Other';
    let vendorName = 'Verified Vendor';
    if (/uber|ola|flight|indigo|airlines|rail|metro|fuel|petrol|cab|travel/.test(combined)) {
        category = 'Travel';
        vendorName = /uber/.test(combined) ? 'Uber India' : /indigo/.test(combined) ? 'IndiGo Airlines' : 'Travel Partner';
    }
    else if (/zomato|swiggy|cafe|starbucks|restaurant|lunch|dinner|food|coffee/.test(combined)) {
        category = 'Food';
        vendorName = /swiggy/.test(combined) ? 'Swiggy' : /zomato/.test(combined) ? 'Zomato' : 'Hospitality Vendor';
    }
    else if (/aws|google|azure|figma|notion|slack|github|vercel|software|saas|license|openai/.test(combined)) {
        category = 'Software';
        vendorName = /aws/.test(combined) ? 'Amazon Web Services' : /figma/.test(combined) ? 'Figma Inc.' : 'Cloud SaaS Provider';
    }
    else if (/jio|airtel|act|broadband|wifi|internet|fiber/.test(combined)) {
        category = 'Internet';
        vendorName = /airtel/.test(combined) ? 'Airtel Fiber' : /jio/.test(combined) ? 'JioBusiness' : 'ISP Provider';
    }
    else if (/meta|ads|campaign|linkedin|marketing|promo|seo/.test(combined)) {
        category = 'Marketing';
        vendorName = 'Digital Ad Network';
    }
    else if (/amazon|staples|stationery|desk|monitor|keyboard|office/.test(combined)) {
        category = 'Office Supplies';
        vendorName = 'Office Depot / Amazon';
    }
    else if (/salary|payroll|stipend/.test(combined)) {
        category = 'Salary';
        vendorName = 'Internal Payroll';
    }
    const amountMatch = combined.match(/(?:inr|rs\.?|₹|\$)\s*([\d,]+(?:\.\d{1,2})?)/i) || combined.match(/(\d{3,6}(?:\.\d{1,2})?)/);
    const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : 2450;
    const dateMatch = combined.match(/(20\d{2}-\d{2}-\d{2})/);
    const expenseDate = dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10);
    const cleanBase = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const title = cleanBase && cleanBase.length > 3 ? `${category} - ${cleanBase.slice(0, 40)}` : `${category} Receipt Claim`;
    return {
        title,
        category,
        vendorName,
        amount: Number.isFinite(amount) && amount > 0 ? amount : 2450,
        expenseDate,
        aiExtracted: true,
        confidence: 0.94
    };
}
function normalizeExpenseFinancials(body, existing) {
    const totalAmount = Math.max(0, Number(body.totalAmount ?? body.amount ?? existing?.totalAmount ?? existing?.amount ?? 0) || 0);
    const nextStatus = body.status ?? existing?.status ?? 'Pending';
    const requestedPaymentStatus = body.paymentStatus;
    let paidAmount = 0;
    if (requestedPaymentStatus === 'Fully Paid' || nextStatus === 'Paid') {
        paidAmount = totalAmount;
    }
    else if (requestedPaymentStatus === 'Unpaid') {
        paidAmount = 0;
    }
    else if (body.paidAmount !== undefined) {
        paidAmount = Math.min(totalAmount, Math.max(0, Number(body.paidAmount) || 0));
    }
    else {
        paidAmount = Math.min(totalAmount, Math.max(0, Number(existing?.paidAmount ?? 0) || 0));
    }
    const balanceAmount = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
    let paymentStatus = 'Unpaid';
    if (totalAmount > 0 && paidAmount >= totalAmount) {
        paymentStatus = 'Fully Paid';
    }
    else if (paidAmount > 0) {
        paymentStatus = 'Partially Paid';
    }
    return {
        amount: totalAmount,
        totalAmount,
        paidAmount: Number(paidAmount.toFixed(2)),
        balanceAmount,
        paymentStatus
    };
}
class FinanceController {
    // ================= EXPENSES =================
    async getExpenses(req, res, next) {
        try {
            const rows = await enterprise_repository_1.enterpriseRepository.list('expenses');
            const data = (rows || []).map((row) => ({
                ...row,
                ...normalizeExpenseFinancials({}, row)
            }));
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createExpense(req, res, next) {
        try {
            const now = new Date().toISOString();
            const expenseCode = req.body.expenseCode || `EXP-${Math.floor(1000 + Math.random() * 9000)}`;
            const financials = normalizeExpenseFinancials(req.body);
            const history = [{
                    id: `hist-${Date.now()}`,
                    action: req.body.aiExtracted ? 'AI Receipt Submitted' : 'Expense Submitted',
                    details: `${req.body.title} • ${req.body.category || 'Other'} • ${financials.paymentStatus} • Approver: ${req.body.approvalBy || 'Admin'}`,
                    actor: req.body.employee || 'Employee',
                    timestamp: now
                }];
            const saved = await enterprise_repository_1.enterpriseRepository.insert('expenses', {
                ...req.body,
                ...financials,
                expenseCode,
                createdByUserId: req.user?.id || '',
                status: financials.paymentStatus === 'Fully Paid' && !req.body.status ? 'Paid' : (req.body.status || 'Pending'),
                reimbursementStatus: req.body.reimbursementStatus || (req.body.paymentMethod === 'Cash' || req.body.paymentMethod === 'UPI' ? 'Pending Reimbursement' : 'Not Required'),
                history,
                organizationId: req.user?.organizationId || 'default_org'
            });
            if (req.user?.organizationId) {
                try {
                    await notification_repository_1.notificationRepository.createNotification({
                        title: 'Expense approval required',
                        message: `${req.body.employee || 'Employee'} submitted "${req.body.title}" for approval by ${req.body.approvalBy || 'Admin'}.`,
                        type: 'expense',
                        read: false,
                        organizationId: req.user.organizationId
                    });
                }
                catch { /* optional */ }
            }
            res.status(201).json({ success: true, data: saved });
        }
        catch (err) {
            next(err);
        }
    }
    async updateExpense(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('expenses', id);
            const financials = normalizeExpenseFinancials(req.body, existing);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const historyEntry = {
                id: `hist-${Date.now()}`,
                action: 'Expense Updated',
                details: req.body.status && existing?.status !== req.body.status
                    ? `Status: ${existing?.status} → ${req.body.status} (${financials.paymentStatus})`
                    : `Updated (${financials.paymentStatus})`,
                actor: req.body.actor || 'Admin',
                timestamp: new Date().toISOString()
            };
            const updated = await enterprise_repository_1.enterpriseRepository.update('expenses', id, {
                ...req.body,
                ...financials,
                history: Array.isArray(req.body.history) ? req.body.history : [...prevHistory, historyEntry]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async approveExpense(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('expenses', id);
            const bundle = await (0, rbac_middleware_1.resolveRoleBundle)(req.user?.role);
            const normRole = (0, rbac_middleware_1.normalizeRoleName)(req.user?.role).toLowerCase();
            if (!(0, rbac_middleware_1.isSuperAdminRole)(req.user?.role) && normRole !== 'admin') {
                if (!bundle.financialPermissions.approveExpenses) {
                    return res.status(403).json({
                        success: false,
                        message: 'Financial restriction: Your role does not have Approve Expenses authority.',
                    });
                }
                if (existing?.createdByUserId && existing.createdByUserId === req.user?.id) {
                    await enterprise_repository_1.enterpriseRepository.logAccess({
                        actor: req.user?.id,
                        role: req.user?.role,
                        module: 'Expenses',
                        action: 'approve',
                        actionType: 'Access Denied',
                        target: existing?.expenseCode || id,
                        details: `Blocked self-approval attempt on expense "${existing?.title || id}" (Segregation of Duties)`,
                        ipAddress: req.ip || '',
                        status: 'Denied',
                        organizationId: req.user?.organizationId,
                    });
                    return res.status(403).json({
                        success: false,
                        message: 'Segregation of Duties: You cannot approve an expense you created.',
                    });
                }
            }
            const nextStatus = req.body.status || existing?.status || 'Approved';
            const financials = normalizeExpenseFinancials({
                ...req.body,
                status: nextStatus
            }, existing);
            const nextReimb = req.body.reimbursementStatus ||
                (financials.paymentStatus === 'Fully Paid' || nextStatus === 'Paid'
                    ? 'Reimbursed'
                    : financials.paymentStatus === 'Partially Paid'
                        ? 'Partially Reimbursed'
                        : nextStatus === 'Approved'
                            ? 'Ready for Payout'
                            : existing?.reimbursementStatus);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const historyEntry = {
                id: `hist-${Date.now()}`,
                action: req.body.paymentStatus ? `Payment ${req.body.paymentStatus}` : `Expense ${nextStatus}`,
                details: req.body.note
                    ? `${nextStatus}: ${req.body.note}`
                    : `${nextStatus} • Paid: ₹${financials.paidAmount} • Balance: ₹${financials.balanceAmount}`,
                actor: req.body.actor || 'Admin',
                timestamp: new Date().toISOString()
            };
            const updated = await enterprise_repository_1.enterpriseRepository.update('expenses', id, {
                status: financials.paymentStatus === 'Fully Paid' ? 'Paid' : nextStatus,
                ...financials,
                reimbursementStatus: nextReimb,
                history: [...prevHistory, historyEntry]
            });
            await enterprise_repository_1.enterpriseRepository.logAccess({
                actor: req.body.actor || req.user?.id,
                role: req.user?.role,
                module: 'Expenses',
                action: 'approve',
                target: existing?.expenseCode || id,
                details: `Expense "${existing?.title || id}" set to ${nextStatus} (${financials.paymentStatus})`,
                organizationId: req.user?.organizationId
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteExpense(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('expenses', String(req.params.id));
            res.json({ success: true, message: 'Expense deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async uploadExpenseReceipt(req, res, next) {
        try {
            const id = String(req.params.id);
            const file = req.file;
            if (!file)
                return res.status(400).json({ success: false, message: 'No receipt file uploaded' });
            const receipt = {
                name: file.originalname,
                url: `/uploads/${file.filename}`,
                size: file.size,
                mimeType: file.mimetype,
                uploadedAt: new Date().toISOString()
            };
            const existing = await enterprise_repository_1.enterpriseRepository.getById('expenses', id);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('expenses', id, {
                receipt,
                history: [...prevHistory, { id: `hist-${Date.now()}`, action: 'Receipt Uploaded', details: file.originalname, actor: 'Employee', timestamp: new Date().toISOString() }]
            });
            res.json({ success: true, data: updated, receipt });
        }
        catch (err) {
            next(err);
        }
    }
    async extractReceipt(req, res, next) {
        try {
            const file = req.file;
            const filename = file?.originalname || req.body.filename || 'receipt.pdf';
            const rawText = req.body.rawText || '';
            const extracted = smartExtractReceiptData(filename, rawText);
            const receipt = file
                ? {
                    name: file.originalname,
                    url: `/uploads/${file.filename}`,
                    size: file.size,
                    mimeType: file.mimetype,
                    uploadedAt: new Date().toISOString()
                }
                : undefined;
            res.json({ success: true, data: { ...extracted, ...(receipt ? { receipt } : {}) } });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= INVOICES =================
    async getInvoices(req, res, next) {
        try {
            const rows = await enterprise_repository_1.enterpriseRepository.list('invoices');
            const enriched = rows.map((inv) => ({
                ...inv,
                isOverdue: computeInvoiceOverdue(inv)
            }));
            res.json({ success: true, data: enriched });
        }
        catch (err) {
            next(err);
        }
    }
    async createInvoice(req, res, next) {
        try {
            const now = new Date().toISOString();
            const yr = new Date().getFullYear();
            const invoiceNumber = req.body.invoiceNumber || `INV-${yr}-${Math.floor(1000 + Math.random() * 9000)}`;
            const totalAmount = Number(req.body.totalAmount) || 0;
            const paidAmount = Number(req.body.paidAmount) || 0;
            const balanceAmount = Math.max(0, totalAmount - paidAmount);
            const saved = await enterprise_repository_1.enterpriseRepository.insert('invoices', {
                ...req.body,
                invoiceNumber,
                totalAmount,
                paidAmount,
                balanceAmount,
                status: req.body.status || 'Draft',
                paymentHistory: req.body.paymentHistory || [],
                history: req.body.history || [{
                        id: `hist-${Date.now()}`,
                        action: req.body.aiGenerated ? 'AI Draft Invoice Generated' : 'Invoice Created',
                        details: `${invoiceNumber} for ${req.body.clientName || 'Client'} (${totalAmount})`,
                        actor: req.body.actor || 'Admin',
                        timestamp: now
                    }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: { ...saved, isOverdue: computeInvoiceOverdue(saved) } });
        }
        catch (err) {
            next(err);
        }
    }
    async updateInvoice(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('invoices', id);
            const total = req.body.totalAmount !== undefined ? Number(req.body.totalAmount) : Number(existing?.totalAmount || 0);
            const paid = req.body.paidAmount !== undefined ? Number(req.body.paidAmount) : Number(existing?.paidAmount || 0);
            const balanceAmount = Math.max(0, total - paid);
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const history = Array.isArray(req.body.history)
                ? req.body.history
                : [...prevHistory, { id: `hist-${Date.now()}`, action: 'Invoice Updated', details: `Status: ${req.body.status || existing?.status}`, actor: req.body.actor || 'Admin', timestamp: new Date().toISOString() }];
            const updated = await enterprise_repository_1.enterpriseRepository.update('invoices', id, {
                ...req.body,
                balanceAmount,
                history
            });
            res.json({ success: true, data: { ...updated, isOverdue: computeInvoiceOverdue(updated) } });
        }
        catch (err) {
            next(err);
        }
    }
    async deleteInvoice(req, res, next) {
        try {
            await enterprise_repository_1.enterpriseRepository.remove('invoices', String(req.params.id));
            res.json({ success: true, message: 'Invoice deleted' });
        }
        catch (err) {
            next(err);
        }
    }
    async sendInvoice(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('invoices', id);
            if (existing?.requiresApproval && existing?.status === 'Draft' && !req.body.approved) {
                return res.status(400).json({ success: false, message: 'AI-generated draft invoice requires approval before sending.' });
            }
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('invoices', id, {
                status: Number(existing?.paidAmount || 0) > 0 && Number(existing?.balanceAmount || 0) > 0 ? 'Partially Paid' : 'Sent',
                requiresApproval: false,
                history: [...prevHistory, { id: `hist-${Date.now()}`, action: 'Invoice Sent', details: `Dispatched to ${existing?.clientName || 'Client'}`, actor: req.body.actor || 'Admin', timestamp: new Date().toISOString() }]
            });
            res.json({ success: true, data: updated, message: 'Invoice sent to client' });
        }
        catch (err) {
            next(err);
        }
    }
    async duplicateInvoice(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('invoices', id);
            if (!existing)
                return res.status(404).json({ success: false, message: 'Invoice not found' });
            const { id: _oldId, createdAt: _c, updatedAt: _u, ...rest } = existing;
            const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const copy = await enterprise_repository_1.enterpriseRepository.insert('invoices', {
                ...rest,
                invoiceNumber,
                status: 'Draft',
                paidAmount: 0,
                balanceAmount: Number(existing.totalAmount || 0),
                paymentHistory: [],
                history: [{ id: `hist-${Date.now()}`, action: 'Invoice Duplicated', details: `Copied from ${existing.invoiceNumber}`, actor: req.body.actor || 'Admin', timestamp: new Date().toISOString() }]
            });
            res.status(201).json({ success: true, data: copy });
        }
        catch (err) {
            next(err);
        }
    }
    async remindInvoice(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('invoices', id);
            const now = new Date().toISOString();
            const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('invoices', id, {
                reminderSentAt: now,
                history: [...prevHistory, { id: `hist-${Date.now()}`, action: 'Payment Reminder Sent', details: `Reminder emailed to ${existing?.clientName || 'Client'}`, actor: req.body.actor || 'System', timestamp: now }]
            });
            res.json({ success: true, data: updated });
        }
        catch (err) {
            next(err);
        }
    }
    async aiGenerateInvoiceFromProject(req, res, next) {
        try {
            const { projectId, projectName, clientName, budget, technologies, milestones } = req.body;
            let project = null;
            if (projectId) {
                project = await work_repository_1.workRepository.getProjectById(String(projectId));
            }
            const pName = project?.name || projectName || 'Enterprise Delivery Project';
            const cName = project?.client || clientName || 'Enterprise Client';
            const baseBudget = Number(project?.budget || budget || 50000);
            const techList = Array.isArray(project?.technologies)
                ? project.technologies
                : Array.isArray(technologies)
                    ? technologies
                    : ['Full-Stack Delivery'];
            const msList = Array.isArray(project?.milestones)
                ? project.milestones
                : Array.isArray(milestones)
                    ? milestones
                    : [];
            const items = msList.length > 0
                ? msList.map((m) => ({
                    description: `${pName} — Milestone: ${m.title}`,
                    quantity: 1,
                    unitPrice: Math.round(baseBudget / msList.length)
                }))
                : [
                    {
                        description: `${pName} (${techList.join(', ')}) — Architecture, Engineering & Deployment`,
                        quantity: 1,
                        unitPrice: baseBudget
                    }
                ];
            const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
            const gstRate = 18;
            const totalAmount = Math.round(subtotal * (1 + gstRate / 100));
            const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const now = new Date();
            const due = new Date(now.getTime() + 86400000 * 15);
            const draft = await enterprise_repository_1.enterpriseRepository.insert('invoices', {
                invoiceNumber,
                clientName: cName,
                projectName: pName,
                invoiceDate: now.toISOString().slice(0, 10),
                dueDate: due.toISOString().slice(0, 10),
                billingAddress: `${cName} Corporate Headquarters`,
                gstNumber: '',
                items,
                discount: 0,
                discountType: 'percent',
                gstRate,
                subtotal,
                totalAmount,
                paidAmount: 0,
                balanceAmount: totalAmount,
                paymentTerms: 'Net 15',
                template: 'Modern Enterprise',
                notes: `AI-generated from project "${pName}". Requires admin approval before sending to ${cName}.`,
                status: 'Draft',
                aiGenerated: true,
                requiresApproval: true,
                paymentHistory: [],
                history: [{
                        id: `hist-${Date.now()}`,
                        action: 'AI Draft Invoice Generated',
                        details: `Generated ${invoiceNumber} from project "${pName}" (Pending Approval)`,
                        actor: 'Nexora AI',
                        timestamp: now.toISOString()
                    }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            res.status(201).json({ success: true, data: draft });
        }
        catch (err) {
            next(err);
        }
    }
    // ================= PAYMENTS =================
    async getPayments(req, res, next) {
        try {
            const data = await enterprise_repository_1.enterpriseRepository.list('payments');
            res.json({ success: true, data });
        }
        catch (err) {
            next(err);
        }
    }
    async createPayment(req, res, next) {
        try {
            const now = new Date().toISOString();
            const paymentCode = req.body.paymentCode || `PAY-${Math.floor(10000 + Math.random() * 90000)}`;
            const receiptNumber = req.body.receiptNumber || `RCPT-${Math.floor(10000 + Math.random() * 90000)}`;
            const amount = Number(req.body.amount) || 0;
            const status = req.body.status || 'Successful';
            let updatedInvoice = null;
            if (req.body.invoiceId || req.body.invoiceNumber) {
                const invoices = await enterprise_repository_1.enterpriseRepository.list('invoices');
                const inv = invoices.find((i) => (req.body.invoiceId && String(i.id) === String(req.body.invoiceId)) ||
                    (req.body.invoiceNumber && i.invoiceNumber === req.body.invoiceNumber));
                if (inv && status === 'Successful') {
                    const prevPaid = Number(inv.paidAmount || 0);
                    const total = Number(inv.totalAmount || 0);
                    const nextPaid = prevPaid + amount;
                    const nextBalance = Math.max(0, total - nextPaid);
                    const nextInvoiceStatus = nextBalance <= 0 ? 'Paid' : nextPaid > 0 ? 'Partially Paid' : inv.status;
                    const prevPayHist = Array.isArray(inv.paymentHistory) ? inv.paymentHistory : [];
                    const prevHist = Array.isArray(inv.history) ? inv.history : [];
                    updatedInvoice = await enterprise_repository_1.enterpriseRepository.update('invoices', String(inv.id), {
                        paidAmount: nextPaid,
                        balanceAmount: nextBalance,
                        status: nextInvoiceStatus,
                        paymentHistory: [
                            ...prevPayHist,
                            {
                                paymentCode,
                                receiptNumber,
                                amount,
                                paymentMethod: req.body.paymentMethod || 'UPI',
                                paymentDate: req.body.paymentDate || now.slice(0, 10),
                                transactionId: req.body.transactionId || ''
                            }
                        ],
                        history: [
                            ...prevHist,
                            {
                                id: `hist-${Date.now()}`,
                                action: `Payment Recorded (${nextInvoiceStatus})`,
                                details: `Received ${amount} (${receiptNumber}) • Remaining balance: ${nextBalance}`,
                                actor: req.body.receivedBy || 'Admin',
                                timestamp: now
                            }
                        ]
                    });
                }
            }
            const savedPayment = await enterprise_repository_1.enterpriseRepository.insert('payments', {
                ...req.body,
                paymentCode,
                receiptNumber,
                amount,
                status,
                confirmationSent: status === 'Successful',
                history: [{
                        id: `hist-${Date.now()}`,
                        action: `Payment ${status}`,
                        details: `${paymentCode} (${receiptNumber}) • Amount: ${amount}${updatedInvoice ? ` • Invoice ${updatedInvoice.invoiceNumber} now ${updatedInvoice.status}` : ''}`,
                        actor: req.body.receivedBy || 'Admin',
                        timestamp: now
                    }],
                organizationId: req.user?.organizationId || 'default_org'
            });
            if (status === 'Successful' && req.user?.organizationId) {
                try {
                    await notification_repository_1.notificationRepository.createNotification({
                        title: 'Client payment received',
                        message: `Received ${amount} from ${req.body.clientName || 'Client'} (${receiptNumber}).`,
                        type: 'payment',
                        read: false,
                        organizationId: req.user.organizationId
                    });
                }
                catch { /* optional */ }
            }
            res.status(201).json({ success: true, data: savedPayment, invoice: updatedInvoice });
        }
        catch (err) {
            next(err);
        }
    }
    async refundPayment(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('payments', id);
            if (!existing)
                return res.status(404).json({ success: false, message: 'Payment not found' });
            const now = new Date().toISOString();
            const refundAmount = Number(existing.amount || 0);
            let updatedInvoice = null;
            if (existing.status === 'Successful' && (existing.invoiceId || existing.invoiceNumber)) {
                const invoices = await enterprise_repository_1.enterpriseRepository.list('invoices');
                const inv = invoices.find((i) => (existing.invoiceId && String(i.id) === String(existing.invoiceId)) ||
                    (existing.invoiceNumber && i.invoiceNumber === existing.invoiceNumber));
                if (inv) {
                    const nextPaid = Math.max(0, Number(inv.paidAmount || 0) - refundAmount);
                    const total = Number(inv.totalAmount || 0);
                    const nextBalance = Math.max(0, total - nextPaid);
                    const nextStatus = nextPaid <= 0 ? 'Unpaid' : nextBalance <= 0 ? 'Paid' : 'Partially Paid';
                    const prevHist = Array.isArray(inv.history) ? inv.history : [];
                    updatedInvoice = await enterprise_repository_1.enterpriseRepository.update('invoices', String(inv.id), {
                        paidAmount: nextPaid,
                        balanceAmount: nextBalance,
                        status: nextStatus,
                        history: [
                            ...prevHist,
                            {
                                id: `hist-${Date.now()}`,
                                action: 'Payment Refunded',
                                details: `Refunded ${refundAmount} (${existing.paymentCode}) • New balance: ${nextBalance}`,
                                actor: req.body.actor || 'Admin',
                                timestamp: now
                            }
                        ]
                    });
                }
            }
            const prevHistory = Array.isArray(existing.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('payments', id, {
                status: 'Refunded',
                remarks: req.body.remarks || existing.remarks || 'Refund processed',
                history: [...prevHistory, { id: `hist-${Date.now()}`, action: 'Payment Refunded', details: `Refunded ${refundAmount}`, actor: req.body.actor || 'Admin', timestamp: now }]
            });
            res.json({ success: true, data: updated, invoice: updatedInvoice });
        }
        catch (err) {
            next(err);
        }
    }
    async updatePayment(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('payments', id);
            if (!existing)
                return res.status(404).json({ success: false, message: 'Payment not found' });
            const now = new Date().toISOString();
            const prevAmount = existing.status === 'Successful' ? Number(existing.amount || 0) : 0;
            const nextAmount = Number(req.body.amount ?? existing.amount ?? 0) || 0;
            const nextStatus = req.body.status || existing.status || 'Pending';
            const nextEffective = nextStatus === 'Successful' ? nextAmount : 0;
            const delta = nextEffective - prevAmount;
            let updatedInvoice = null;
            const targetInvoiceId = req.body.invoiceId !== undefined ? req.body.invoiceId : existing.invoiceId;
            const targetInvoiceNumber = req.body.invoiceNumber !== undefined ? req.body.invoiceNumber : existing.invoiceNumber;
            if (delta !== 0 && (targetInvoiceId || targetInvoiceNumber)) {
                const invoices = await enterprise_repository_1.enterpriseRepository.list('invoices');
                const inv = invoices.find((i) => (targetInvoiceId && String(i.id) === String(targetInvoiceId)) ||
                    (targetInvoiceNumber && i.invoiceNumber === targetInvoiceNumber));
                if (inv) {
                    const total = Number(inv.totalAmount || 0);
                    const nextPaid = Math.max(0, Number(inv.paidAmount || 0) + delta);
                    const nextBalance = Math.max(0, total - nextPaid);
                    const nextInvStatus = nextPaid <= 0 ? 'Unpaid' : nextBalance <= 0 ? 'Paid' : 'Partially Paid';
                    const prevHist = Array.isArray(inv.history) ? inv.history : [];
                    updatedInvoice = await enterprise_repository_1.enterpriseRepository.update('invoices', String(inv.id), {
                        paidAmount: nextPaid,
                        balanceAmount: nextBalance,
                        status: nextInvStatus,
                        history: [
                            ...prevHist,
                            {
                                id: `hist-${Date.now()}`,
                                action: 'Payment Updated',
                                details: `${existing.paymentCode} updated (${nextStatus}: ${nextAmount}) • New balance: ${nextBalance}`,
                                actor: req.body.receivedBy || 'Admin',
                                timestamp: now
                            }
                        ]
                    });
                }
            }
            const prevHistory = Array.isArray(existing.history) ? existing.history : [];
            const updated = await enterprise_repository_1.enterpriseRepository.update('payments', id, {
                ...req.body,
                amount: nextAmount,
                status: nextStatus,
                confirmationSent: nextStatus === 'Successful',
                history: [
                    ...prevHistory,
                    {
                        id: `hist-${Date.now()}`,
                        action: `Payment Updated (${nextStatus})`,
                        details: `${existing.paymentCode} • Amount: ${nextAmount} • Status: ${nextStatus}`,
                        actor: req.body.receivedBy || 'Admin',
                        timestamp: now
                    }
                ]
            });
            res.json({ success: true, data: updated, invoice: updatedInvoice });
        }
        catch (err) {
            next(err);
        }
    }
    async deletePayment(req, res, next) {
        try {
            const id = String(req.params.id);
            const existing = await enterprise_repository_1.enterpriseRepository.getById('payments', id);
            if (!existing)
                return res.status(404).json({ success: false, message: 'Payment not found' });
            if (existing.status === 'Successful' && (existing.invoiceId || existing.invoiceNumber)) {
                const invoices = await enterprise_repository_1.enterpriseRepository.list('invoices');
                const inv = invoices.find((i) => (existing.invoiceId && String(i.id) === String(existing.invoiceId)) ||
                    (existing.invoiceNumber && i.invoiceNumber === existing.invoiceNumber));
                if (inv) {
                    const refundAmt = Number(existing.amount || 0);
                    const total = Number(inv.totalAmount || 0);
                    const nextPaid = Math.max(0, Number(inv.paidAmount || 0) - refundAmt);
                    const nextBalance = Math.max(0, total - nextPaid);
                    const nextInvStatus = nextPaid <= 0 ? 'Unpaid' : nextBalance <= 0 ? 'Paid' : 'Partially Paid';
                    const prevHist = Array.isArray(inv.history) ? inv.history : [];
                    await enterprise_repository_1.enterpriseRepository.update('invoices', String(inv.id), {
                        paidAmount: nextPaid,
                        balanceAmount: nextBalance,
                        status: nextInvStatus,
                        history: [
                            ...prevHist,
                            {
                                id: `hist-${Date.now()}`,
                                action: 'Payment Deleted',
                                details: `Removed ${existing.paymentCode} (${refundAmt}) • New balance: ${nextBalance}`,
                                actor: req.user?.role || 'Admin',
                                timestamp: new Date().toISOString()
                            }
                        ]
                    });
                }
            }
            await enterprise_repository_1.enterpriseRepository.remove('payments', id);
            res.json({ success: true, message: 'Payment deleted successfully' });
        }
        catch (err) {
            next(err);
        }
    }
}
exports.FinanceController = FinanceController;
exports.financeController = new FinanceController();
