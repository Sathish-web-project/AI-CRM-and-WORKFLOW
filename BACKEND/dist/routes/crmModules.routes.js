"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const crmModules_controller_1 = require("../controllers/crmModules.controller");
const portfolio_controller_1 = require("../controllers/portfolio.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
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
const portfolioUpload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (ALLOWED_PORTFOLIO_MIME.has(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new Error(`Unsupported file type (${file.mimetype}). Allowed: PNG, JPG, WEBP, GIF, SVG, MP4, WEBM, PDF.`));
        }
    },
});
// ================= PUBLIC PORTFOLIO WEBSITE API (NO AUTH, SANITIZED) =================
router.get('/public/portfolio', portfolio_controller_1.portfolioController.getPublicPortfolio);
router.get('/public/portfolio/:idOrSlug', portfolio_controller_1.portfolioController.getPublicPortfolioDetail);
router.post('/public/portfolio/:id/track', portfolio_controller_1.portfolioController.trackPublicEvent);
router.post('/public/portfolio/:id/enquiry', portfolio_controller_1.portfolioController.submitPublicEnquiry);
router.use(auth_middleware_1.authenticateJWT);
// Services
router.get('/services', crmModules_controller_1.crmModulesController.getServices);
router.post('/services', crmModules_controller_1.crmModulesController.createService);
router.post('/services/ai-assist', crmModules_controller_1.crmModulesController.aiServiceAssist);
router.put('/services/:id', crmModules_controller_1.crmModulesController.updateService);
router.delete('/services/:id', crmModules_controller_1.crmModulesController.deleteService);
router.post('/services/:id/image', upload.single('image'), crmModules_controller_1.crmModulesController.uploadServiceImage);
// Service Categories, Packages, Proposals & Activities
router.get('/service-categories', crmModules_controller_1.crmModulesController.getServiceCategories);
router.post('/service-categories', crmModules_controller_1.crmModulesController.createServiceCategory);
router.put('/service-categories/:id', crmModules_controller_1.crmModulesController.updateServiceCategory);
router.delete('/service-categories/:id', crmModules_controller_1.crmModulesController.deleteServiceCategory);
router.get('/service-packages', crmModules_controller_1.crmModulesController.getServicePackages);
router.post('/service-packages', crmModules_controller_1.crmModulesController.createServicePackage);
router.put('/service-packages/:id', crmModules_controller_1.crmModulesController.updateServicePackage);
router.delete('/service-packages/:id', crmModules_controller_1.crmModulesController.deleteServicePackage);
router.get('/service-proposals', crmModules_controller_1.crmModulesController.getServiceProposals);
router.post('/service-proposals', crmModules_controller_1.crmModulesController.createServiceProposal);
router.put('/service-proposals/:id', crmModules_controller_1.crmModulesController.updateServiceProposal);
router.delete('/service-proposals/:id', crmModules_controller_1.crmModulesController.deleteServiceProposal);
router.post('/service-proposals/:id/send-email', crmModules_controller_1.crmModulesController.sendServiceProposalEmail);
router.post('/service-proposals/:id/convert', crmModules_controller_1.crmModulesController.convertProposalToWorkflow);
router.get('/service-activities', crmModules_controller_1.crmModulesController.getServiceActivities);
// Portfolio (Advanced Portfolio Management System)
router.get('/portfolio', portfolio_controller_1.portfolioController.getPortfolio);
router.post('/portfolio', portfolio_controller_1.portfolioController.createPortfolio);
router.get('/portfolio/importable-projects', portfolio_controller_1.portfolioController.getImportableProjects);
router.post('/portfolio/import-project', portfolio_controller_1.portfolioController.importCompletedProject);
router.post('/portfolio/featured/reorder', portfolio_controller_1.portfolioController.reorderFeaturedPortfolio);
router.post('/portfolio/ai-assist', portfolio_controller_1.portfolioController.aiPortfolioAssist);
router.get('/portfolio/ai-conversations', portfolio_controller_1.portfolioController.getAiConversations);
router.post('/portfolio/ai-conversations', portfolio_controller_1.portfolioController.saveAiConversation);
router.get('/portfolio-analytics', portfolio_controller_1.portfolioController.getAnalytics);
router.get('/portfolio-activities', portfolio_controller_1.portfolioController.getActivities);
router.get('/portfolio-notifications', portfolio_controller_1.portfolioController.getNotifications);
router.put('/portfolio-notifications/:id', portfolio_controller_1.portfolioController.updateNotification);
router.get('/portfolio-settings', portfolio_controller_1.portfolioController.getSettings);
router.put('/portfolio-settings', portfolio_controller_1.portfolioController.updateSettings);
router.get('/portfolio-media', portfolio_controller_1.portfolioController.getAllMedia);
router.get('/portfolio-categories', portfolio_controller_1.portfolioController.getCategories);
router.post('/portfolio-categories', portfolio_controller_1.portfolioController.createCategory);
router.post('/portfolio-categories/reorder', portfolio_controller_1.portfolioController.reorderCategories);
router.put('/portfolio-categories/:id', portfolio_controller_1.portfolioController.updateCategory);
router.delete('/portfolio-categories/:id', portfolio_controller_1.portfolioController.deleteCategory);
router.get('/portfolio-case-studies', portfolio_controller_1.portfolioController.getCaseStudies);
router.post('/portfolio-case-studies', portfolio_controller_1.portfolioController.createCaseStudy);
router.put('/portfolio-case-studies/:id', portfolio_controller_1.portfolioController.updateCaseStudy);
router.delete('/portfolio-case-studies/:id', portfolio_controller_1.portfolioController.deleteCaseStudy);
router.put('/portfolio/:id', portfolio_controller_1.portfolioController.updatePortfolio);
router.delete('/portfolio/:id', portfolio_controller_1.portfolioController.deletePortfolio);
router.post('/portfolio/:id/duplicate', portfolio_controller_1.portfolioController.duplicatePortfolio);
router.post('/portfolio/:id/workflow', portfolio_controller_1.portfolioController.transitionWorkflow);
router.post('/portfolio/:id/track-preview', portfolio_controller_1.portfolioController.trackInternalPreview);
router.post('/portfolio/:id/media', portfolioUpload.array('files', 12), portfolio_controller_1.portfolioController.uploadPortfolioMedia);
router.put('/portfolio/:id/media', portfolio_controller_1.portfolioController.updatePortfolioMedia);
router.post('/portfolio/:id/prep-task', portfolio_controller_1.portfolioController.createPrepTask);
router.post('/portfolio/:id/share', portfolio_controller_1.portfolioController.shareWithSalesEntity);
// Clients
router.get('/clients', crmModules_controller_1.crmModulesController.getClients);
router.post('/clients', crmModules_controller_1.crmModulesController.createClient);
router.post('/clients/ai-insights', crmModules_controller_1.crmModulesController.aiClientInsights);
router.put('/clients/:id', crmModules_controller_1.crmModulesController.updateClient);
router.delete('/clients/:id', crmModules_controller_1.crmModulesController.deleteClient);
router.post('/clients/:id/documents', upload.array('files', 10), crmModules_controller_1.crmModulesController.uploadClientDocuments);
// Pipeline Deals
router.get('/deals', crmModules_controller_1.crmModulesController.getPipelineDeals);
router.post('/deals', crmModules_controller_1.crmModulesController.createPipelineDeal);
router.put('/deals/:id', crmModules_controller_1.crmModulesController.updatePipelineDeal);
router.delete('/deals/:id', crmModules_controller_1.crmModulesController.deletePipelineDeal);
router.post('/deals/:id/win-automation', crmModules_controller_1.crmModulesController.winDealAutomation);
// Notifications & Preferences
router.get('/notifications', crmModules_controller_1.crmModulesController.getAllNotifications);
router.post('/notifications', crmModules_controller_1.crmModulesController.createNotificationItem);
router.put('/notifications/:id/status', crmModules_controller_1.crmModulesController.updateNotificationStatus);
router.delete('/notifications/:id', crmModules_controller_1.crmModulesController.deleteNotificationItem);
router.get('/notification-preferences', crmModules_controller_1.crmModulesController.getNotificationPreferences);
router.put('/notification-preferences', crmModules_controller_1.crmModulesController.saveNotificationPreferences);
exports.default = router;
