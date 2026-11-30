import { Router } from 'express';
import { crmModulesController } from '../controllers/crmModules.controller';
import { authenticateJWT } from '../middleware/auth.middleware';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

const uploadDir = path.join(process.cwd(), 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

router.use(authenticateJWT);

// Services
router.get('/services', crmModulesController.getServices);
router.post('/services', crmModulesController.createService);
router.post('/services/ai-assist', crmModulesController.aiServiceAssist);
router.put('/services/:id', crmModulesController.updateService);
router.delete('/services/:id', crmModulesController.deleteService);
router.post('/services/:id/image', upload.single('image'), crmModulesController.uploadServiceImage);

// Portfolio
router.get('/portfolio', crmModulesController.getPortfolio);
router.post('/portfolio', crmModulesController.createPortfolio);
router.post('/portfolio/ai-assist', crmModulesController.aiPortfolioAssist);
router.put('/portfolio/:id', crmModulesController.updatePortfolio);
router.delete('/portfolio/:id', crmModulesController.deletePortfolio);
router.post('/portfolio/:id/media', upload.array('files', 10), crmModulesController.uploadPortfolioMedia);

// Clients
router.get('/clients', crmModulesController.getClients);
router.post('/clients', crmModulesController.createClient);
router.post('/clients/ai-insights', crmModulesController.aiClientInsights);
router.put('/clients/:id', crmModulesController.updateClient);
router.delete('/clients/:id', crmModulesController.deleteClient);
router.post('/clients/:id/documents', upload.array('files', 10), crmModulesController.uploadClientDocuments);

// Pipeline Deals
router.get('/deals', crmModulesController.getPipelineDeals);
router.post('/deals', crmModulesController.createPipelineDeal);
router.put('/deals/:id', crmModulesController.updatePipelineDeal);
router.delete('/deals/:id', crmModulesController.deletePipelineDeal);
router.post('/deals/:id/win-automation', crmModulesController.winDealAutomation);

// Notifications & Preferences
router.get('/notifications', crmModulesController.getAllNotifications);
router.post('/notifications', crmModulesController.createNotificationItem);
router.put('/notifications/:id/status', crmModulesController.updateNotificationStatus);
router.delete('/notifications/:id', crmModulesController.deleteNotificationItem);
router.get('/notification-preferences', crmModulesController.getNotificationPreferences);
router.put('/notification-preferences', crmModulesController.saveNotificationPreferences);

export default router;
