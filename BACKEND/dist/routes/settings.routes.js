"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const settings_controller_1 = require("../controllers/settings.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateJWT);
// Company
router.get('/company', settings_controller_1.settingsController.getCompanySettings.bind(settings_controller_1.settingsController));
router.put('/company', settings_controller_1.settingsController.updateCompanySettings.bind(settings_controller_1.settingsController));
// Users & Roles helper
router.get('/roles', settings_controller_1.settingsController.getSettingsRoles.bind(settings_controller_1.settingsController));
// Integrations
router.get('/integrations', settings_controller_1.settingsController.getIntegrations.bind(settings_controller_1.settingsController));
router.put('/integrations/:id/connect', settings_controller_1.settingsController.connectIntegration.bind(settings_controller_1.settingsController));
router.post('/integrations/:id/disconnect', settings_controller_1.settingsController.disconnectIntegration.bind(settings_controller_1.settingsController));
router.post('/integrations/:id/test', settings_controller_1.settingsController.testIntegration.bind(settings_controller_1.settingsController));
// Billing
router.get('/billing', settings_controller_1.settingsController.getBilling.bind(settings_controller_1.settingsController));
router.put('/billing/info', settings_controller_1.settingsController.updateBillingInfo.bind(settings_controller_1.settingsController));
router.put('/billing/plan', settings_controller_1.settingsController.updateSubscriptionPlan.bind(settings_controller_1.settingsController));
router.post('/billing/payment-methods', settings_controller_1.settingsController.addPaymentMethod.bind(settings_controller_1.settingsController));
router.delete('/billing/payment-methods/:id', settings_controller_1.settingsController.removePaymentMethod.bind(settings_controller_1.settingsController));
// Security
router.get('/security', settings_controller_1.settingsController.getSecuritySettings.bind(settings_controller_1.settingsController));
router.put('/security', settings_controller_1.settingsController.updateSecuritySettings.bind(settings_controller_1.settingsController));
router.delete('/sessions/:id', settings_controller_1.settingsController.revokeSession.bind(settings_controller_1.settingsController));
// API Keys & Webhooks
router.get('/api-keys', settings_controller_1.settingsController.getApiKeys.bind(settings_controller_1.settingsController));
router.post('/api-keys', settings_controller_1.settingsController.createApiKey.bind(settings_controller_1.settingsController));
router.delete('/api-keys/:id', settings_controller_1.settingsController.revokeApiKey.bind(settings_controller_1.settingsController));
router.put('/webhooks', settings_controller_1.settingsController.updateWebhookConfig.bind(settings_controller_1.settingsController));
exports.default = router;
