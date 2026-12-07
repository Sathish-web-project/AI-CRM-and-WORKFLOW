"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const finance_controller_1 = require("../controllers/finance.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path_1.default.extname(file.originalname));
    }
});
const upload = (0, multer_1.default)({ storage });
// Public webhook route (verified via x-razorpay-signature HMAC-SHA256)
router.post('/payments/razorpay/webhook', finance_controller_1.financeController.handleRazorpayWebhook);
router.use(auth_middleware_1.authenticateJWT);
// Expenses
router.get('/expenses', (0, rbac_middleware_1.authorizePermission)('Expenses', 'view'), finance_controller_1.financeController.getExpenses);
router.post('/expenses', (0, rbac_middleware_1.authorizePermission)('Expenses', 'create'), finance_controller_1.financeController.createExpense);
router.post('/expenses/extract-receipt', (0, rbac_middleware_1.authorizePermission)('Expenses', 'create'), upload.single('receipt'), finance_controller_1.financeController.extractReceipt);
router.put('/expenses/:id', (0, rbac_middleware_1.authorizePermission)('Expenses', 'edit'), finance_controller_1.financeController.updateExpense);
router.post('/expenses/:id/approve', (0, rbac_middleware_1.authorizePermission)('Expenses', 'approve'), finance_controller_1.financeController.approveExpense);
router.post('/expenses/:id/receipt', (0, rbac_middleware_1.authorizePermission)('Expenses', 'edit'), upload.single('receipt'), finance_controller_1.financeController.uploadExpenseReceipt);
router.delete('/expenses/:id', (0, rbac_middleware_1.authorizePermission)('Expenses', 'delete'), finance_controller_1.financeController.deleteExpense);
// Invoices
router.get('/invoices', (0, rbac_middleware_1.authorizePermission)('Invoice', 'view'), finance_controller_1.financeController.getInvoices);
router.post('/invoices', (0, rbac_middleware_1.authorizePermission)('Invoice', 'create'), finance_controller_1.financeController.createInvoice);
router.post('/invoices/ai-from-project', (0, rbac_middleware_1.authorizePermission)('Invoice', 'create'), finance_controller_1.financeController.aiGenerateInvoiceFromProject);
router.put('/invoices/:id', (0, rbac_middleware_1.authorizePermission)('Invoice', 'edit'), finance_controller_1.financeController.updateInvoice);
router.post('/invoices/:id/send', (0, rbac_middleware_1.authorizePermission)('Invoice', 'edit'), finance_controller_1.financeController.sendInvoice);
router.post('/invoices/:id/duplicate', (0, rbac_middleware_1.authorizePermission)('Invoice', 'create'), finance_controller_1.financeController.duplicateInvoice);
router.post('/invoices/:id/remind', (0, rbac_middleware_1.authorizePermission)('Invoice', 'edit'), finance_controller_1.financeController.remindInvoice);
router.post('/invoices/:id/cancel', (0, rbac_middleware_1.authorizePermission)('Invoice', 'edit'), finance_controller_1.financeController.cancelInvoice);
router.delete('/invoices/:id', (0, rbac_middleware_1.authorizePermission)('Invoice', 'delete'), finance_controller_1.financeController.deleteInvoice);
// Payments
router.get('/payments/gateway-config', (0, rbac_middleware_1.authorizePermission)('Payment', 'view'), finance_controller_1.financeController.getPaymentGatewayConfig);
router.post('/payments/razorpay/order', (0, rbac_middleware_1.authorizePermission)('Payment', 'create'), finance_controller_1.financeController.createRazorpayOrder);
router.post('/payments/razorpay/verify', (0, rbac_middleware_1.authorizePermission)('Payment', 'create'), finance_controller_1.financeController.verifyRazorpayPayment);
router.get('/payments', (0, rbac_middleware_1.authorizePermission)('Payment', 'view'), finance_controller_1.financeController.getPayments);
router.post('/payments', (0, rbac_middleware_1.authorizePermission)('Payment', 'create'), finance_controller_1.financeController.createPayment);
router.put('/payments/:id', (0, rbac_middleware_1.authorizePermission)('Payment', 'edit'), finance_controller_1.financeController.updatePayment);
router.delete('/payments/:id', (0, rbac_middleware_1.authorizePermission)('Payment', 'delete'), finance_controller_1.financeController.deletePayment);
router.post('/payments/:id/refund', (0, rbac_middleware_1.authorizePermission)('Payment', 'approve'), finance_controller_1.financeController.refundPayment);
exports.default = router;
