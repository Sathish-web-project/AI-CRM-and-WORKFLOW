import { Router } from 'express';
import { crmModulesController } from '../controllers/crmModules.controller';
import { portfolioController } from '../controllers/portfolio.controller';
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

const ALLOWED_PORTFOLIO_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
  'application/pdf',
]);

const portfolioUpload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_PORTFOLIO_MIME.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type (${file.mimetype}). Allowed: PNG, JPG, WEBP, GIF, SVG, MP4, WEBM, PDF.`));
    }
  },
});

// ================= PUBLIC PORTFOLIO WEBSITE API (NO AUTH, SANITIZED) =================
router.get('/public/portfolio', portfolioController.getPublicPortfolio);
router.get('/public/portfolio/:idOrSlug', portfolioController.getPublicPortfolioDetail);
router.post('/public/portfolio/:id/track', portfolioController.trackPublicEvent);
router.post('/public/portfolio/:id/enquiry', portfolioController.submitPublicEnquiry);

router.use(authenticateJWT);

// Services
router.get('/services', crmModulesController.getServices);
router.post('/services', crmModulesController.createService);
router.post('/services/ai-assist', crmModulesController.aiServiceAssist);
router.put('/services/:id', crmModulesController.updateService);
router.delete('/services/:id', crmModulesController.deleteService);
router.post('/services/:id/image', upload.single('image'), crmModulesController.uploadServiceImage);

// Service Categories, Packages, Proposals & Activities
router.get('/service-categories', crmModulesController.getServiceCategories);
router.post('/service-categories', crmModulesController.createServiceCategory);
router.put('/service-categories/:id', crmModulesController.updateServiceCategory);
router.delete('/service-categories/:id', crmModulesController.deleteServiceCategory);

router.get('/service-packages', crmModulesController.getServicePackages);
router.post('/service-packages', crmModulesController.createServicePackage);
router.put('/service-packages/:id', crmModulesController.updateServicePackage);
router.delete('/service-packages/:id', crmModulesController.deleteServicePackage);

router.get('/service-proposals', crmModulesController.getServiceProposals);
router.post('/service-proposals', crmModulesController.createServiceProposal);
router.put('/service-proposals/:id', crmModulesController.updateServiceProposal);
router.delete('/service-proposals/:id', crmModulesController.deleteServiceProposal);
router.post('/service-proposals/:id/send-email', crmModulesController.sendServiceProposalEmail);
router.post('/service-proposals/:id/convert', crmModulesController.convertProposalToWorkflow);

router.get('/service-activities', crmModulesController.getServiceActivities);

// Portfolio (Advanced Portfolio Management System)
router.get('/portfolio', portfolioController.getPortfolio);
router.post('/portfolio', portfolioController.createPortfolio);
router.get('/portfolio/importable-projects', portfolioController.getImportableProjects);
router.post('/portfolio/import-project', portfolioController.importCompletedProject);
router.post('/portfolio/featured/reorder', portfolioController.reorderFeaturedPortfolio);
router.post('/portfolio/ai-assist', portfolioController.aiPortfolioAssist);
router.get('/portfolio/ai-conversations', portfolioController.getAiConversations);
router.post('/portfolio/ai-conversations', portfolioController.saveAiConversation);
router.get('/portfolio-analytics', portfolioController.getAnalytics);
router.get('/portfolio-activities', portfolioController.getActivities);
router.get('/portfolio-notifications', portfolioController.getNotifications);
router.put('/portfolio-notifications/:id', portfolioController.updateNotification);
router.get('/portfolio-settings', portfolioController.getSettings);
router.put('/portfolio-settings', portfolioController.updateSettings);
router.get('/portfolio-media', portfolioController.getAllMedia);
router.get('/portfolio-categories', portfolioController.getCategories);
router.post('/portfolio-categories', portfolioController.createCategory);
router.post('/portfolio-categories/reorder', portfolioController.reorderCategories);
router.put('/portfolio-categories/:id', portfolioController.updateCategory);
router.delete('/portfolio-categories/:id', portfolioController.deleteCategory);
router.get('/portfolio-case-studies', portfolioController.getCaseStudies);
router.post('/portfolio-case-studies', portfolioController.createCaseStudy);
router.put('/portfolio-case-studies/:id', portfolioController.updateCaseStudy);
router.delete('/portfolio-case-studies/:id', portfolioController.deleteCaseStudy);
router.put('/portfolio/:id', portfolioController.updatePortfolio);
router.delete('/portfolio/:id', portfolioController.deletePortfolio);
router.post('/portfolio/:id/duplicate', portfolioController.duplicatePortfolio);
router.post('/portfolio/:id/workflow', portfolioController.transitionWorkflow);
router.post('/portfolio/:id/track-preview', portfolioController.trackInternalPreview);
router.post('/portfolio/:id/media', portfolioUpload.array('files', 12), portfolioController.uploadPortfolioMedia);
router.put('/portfolio/:id/media', portfolioController.updatePortfolioMedia);
router.post('/portfolio/:id/prep-task', portfolioController.createPrepTask);
router.post('/portfolio/:id/share', portfolioController.shareWithSalesEntity);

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
