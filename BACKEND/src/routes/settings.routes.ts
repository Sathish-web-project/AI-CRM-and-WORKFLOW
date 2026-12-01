import { Router } from 'express';
import { settingsController } from '../controllers/settings.controller';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateJWT);

// Company
router.get('/company', settingsController.getCompanySettings.bind(settingsController));
router.put('/company', settingsController.updateCompanySettings.bind(settingsController));

// Users & Roles helper
router.get('/roles', settingsController.getSettingsRoles.bind(settingsController));

// Integrations
router.get('/integrations', settingsController.getIntegrations.bind(settingsController));
router.put('/integrations/:id/connect', settingsController.connectIntegration.bind(settingsController));
router.post('/integrations/:id/disconnect', settingsController.disconnectIntegration.bind(settingsController));
router.post('/integrations/:id/test', settingsController.testIntegration.bind(settingsController));

// Billing
router.get('/billing', settingsController.getBilling.bind(settingsController));
router.put('/billing/info', settingsController.updateBillingInfo.bind(settingsController));
router.put('/billing/plan', settingsController.updateSubscriptionPlan.bind(settingsController));
router.post('/billing/payment-methods', settingsController.addPaymentMethod.bind(settingsController));
router.delete('/billing/payment-methods/:id', settingsController.removePaymentMethod.bind(settingsController));

// Security
router.get('/security', settingsController.getSecuritySettings.bind(settingsController));
router.put('/security', settingsController.updateSecuritySettings.bind(settingsController));
router.delete('/sessions/:id', settingsController.revokeSession.bind(settingsController));

// API Keys & Webhooks
router.get('/api-keys', settingsController.getApiKeys.bind(settingsController));
router.post('/api-keys', settingsController.createApiKey.bind(settingsController));
router.delete('/api-keys/:id', settingsController.revokeApiKey.bind(settingsController));
router.put('/webhooks', settingsController.updateWebhookConfig.bind(settingsController));

export default router;
