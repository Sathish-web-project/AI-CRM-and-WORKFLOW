"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const settings_controller_1 = require("../controllers/settings.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateJWT);
// Company (read allowed for authenticated branding display; updates require Settings edit)
router.get('/company', settings_controller_1.settingsController.getCompanySettings.bind(settings_controller_1.settingsController));
router.put('/company', (0, rbac_middleware_1.authorizePermission)('Settings', 'edit'), settings_controller_1.settingsController.updateCompanySettings.bind(settings_controller_1.settingsController));
router.post('/company/branches', (0, rbac_middleware_1.authorizePermission)('Settings', 'edit'), settings_controller_1.settingsController.saveCompanyBranch.bind(settings_controller_1.settingsController));
router.put('/company/branches/:id', (0, rbac_middleware_1.authorizePermission)('Settings', 'edit'), settings_controller_1.settingsController.saveCompanyBranch.bind(settings_controller_1.settingsController));
router.delete('/company/branches/:id', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.deleteCompanyBranch.bind(settings_controller_1.settingsController));
// Users & Roles + Client Portal helpers
router.get('/roles', (0, rbac_middleware_1.authorizeAnyPermission)(['Roles & Permission', 'Settings'], 'view'), settings_controller_1.settingsController.getSettingsRoles.bind(settings_controller_1.settingsController));
router.get('/client-portal', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), settings_controller_1.settingsController.getClientPortalSettings.bind(settings_controller_1.settingsController));
router.put('/client-portal', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateClientPortalSettings.bind(settings_controller_1.settingsController));
// Integrations
router.get('/integrations', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), settings_controller_1.settingsController.getIntegrations.bind(settings_controller_1.settingsController));
router.put('/integrations/:id/connect', (0, rbac_middleware_1.authorizePermission)('Settings', 'edit'), settings_controller_1.settingsController.connectIntegration.bind(settings_controller_1.settingsController));
router.post('/integrations/:id/disconnect', (0, rbac_middleware_1.authorizePermission)('Settings', 'edit'), settings_controller_1.settingsController.disconnectIntegration.bind(settings_controller_1.settingsController));
router.post('/integrations/:id/test', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), settings_controller_1.settingsController.testIntegration.bind(settings_controller_1.settingsController));
// Billing
router.get('/billing', (0, rbac_middleware_1.authorizeAnyPermission)(['Settings', 'Invoice', 'Payment'], 'view'), settings_controller_1.settingsController.getBilling.bind(settings_controller_1.settingsController));
router.get('/billing/dashboard', (0, rbac_middleware_1.authorizeAnyPermission)(['Settings', 'Invoice', 'Payment'], 'view'), settings_controller_1.settingsController.getBillingDashboard.bind(settings_controller_1.settingsController));
router.put('/billing/info', (0, rbac_middleware_1.authorizeAnyPermission)(['Settings', 'Invoice'], 'edit'), settings_controller_1.settingsController.updateBillingInfo.bind(settings_controller_1.settingsController));
router.put('/billing/plan', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateSubscriptionPlan.bind(settings_controller_1.settingsController));
router.post('/billing/plan/upgrade-order', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.createSubscriptionUpgradeOrder.bind(settings_controller_1.settingsController));
router.post('/billing/plan/verify-upgrade', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.verifySubscriptionUpgradePayment.bind(settings_controller_1.settingsController));
router.post('/billing/subscription-status', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateSubscriptionStatus.bind(settings_controller_1.settingsController));
router.put('/billing/razorpay', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateRazorpayGatewayConfig.bind(settings_controller_1.settingsController));
router.put('/billing/upi', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateUpiAppsConfig.bind(settings_controller_1.settingsController));
router.post('/billing/payment-methods', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.addPaymentMethod.bind(settings_controller_1.settingsController));
router.put('/billing/payment-methods/:id/toggle', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.togglePaymentMethod.bind(settings_controller_1.settingsController));
router.put('/billing/payment-methods/:id/default', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.setDefaultPaymentMethod.bind(settings_controller_1.settingsController));
router.delete('/billing/payment-methods/:id', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.removePaymentMethod.bind(settings_controller_1.settingsController));
router.post('/billing/clients/adjustments', (0, rbac_middleware_1.authorizeAnyPermission)(['Settings', 'Invoice', 'Payment'], 'create'), settings_controller_1.settingsController.addClientAdjustment.bind(settings_controller_1.settingsController));
router.put('/billing/reminders', (0, rbac_middleware_1.authorizeAnyPermission)(['Settings', 'Invoice'], 'edit'), settings_controller_1.settingsController.updateBillingReminders.bind(settings_controller_1.settingsController));
router.post('/billing/reminders/run', (0, rbac_middleware_1.authorizeAnyPermission)(['Settings', 'Invoice', 'Payment'], 'edit'), settings_controller_1.settingsController.runBillingReminders.bind(settings_controller_1.settingsController));
// Security
router.get('/security', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), settings_controller_1.settingsController.getSecuritySettings.bind(settings_controller_1.settingsController));
router.put('/security', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateSecuritySettings.bind(settings_controller_1.settingsController));
router.post('/security/recovery-codes', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), settings_controller_1.settingsController.generateRecoveryCodes.bind(settings_controller_1.settingsController));
router.delete('/sessions/:id', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.revokeSession.bind(settings_controller_1.settingsController));
// API Keys & Webhooks
router.get('/api-keys', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), settings_controller_1.settingsController.getApiKeys.bind(settings_controller_1.settingsController));
router.post('/api-keys', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.createApiKey.bind(settings_controller_1.settingsController));
router.post('/api-keys/:id/regenerate', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.regenerateApiKey.bind(settings_controller_1.settingsController));
router.delete('/api-keys/:id', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.revokeApiKey.bind(settings_controller_1.settingsController));
router.put('/webhooks', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.updateWebhookConfig.bind(settings_controller_1.settingsController));
router.post('/webhooks/test', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.testWebhookDelivery.bind(settings_controller_1.settingsController));
router.post('/webhooks/retry/:deliveryId', (0, rbac_middleware_1.authorizePermission)('Settings', 'manage'), settings_controller_1.settingsController.retryWebhookDelivery.bind(settings_controller_1.settingsController));
exports.default = router;
