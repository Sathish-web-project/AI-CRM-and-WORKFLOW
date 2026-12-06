"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const crmModules_controller_1 = require("../controllers/crmModules.controller");
const portfolio_controller_1 = require("../controllers/portfolio.controller");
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
router.get('/services', (0, rbac_middleware_1.authorizePermission)('Services', 'view'), crmModules_controller_1.crmModulesController.getServices);
router.post('/services', (0, rbac_middleware_1.authorizePermission)('Services', 'create'), crmModules_controller_1.crmModulesController.createService);
router.post('/services/ai-assist', (0, rbac_middleware_1.authorizePermission)('Services', 'create'), crmModules_controller_1.crmModulesController.aiServiceAssist);
router.put('/services/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'edit'), crmModules_controller_1.crmModulesController.updateService);
router.delete('/services/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'delete'), crmModules_controller_1.crmModulesController.deleteService);
router.post('/services/:id/image', (0, rbac_middleware_1.authorizePermission)('Services', 'edit'), upload.single('image'), crmModules_controller_1.crmModulesController.uploadServiceImage);
// Service Categories, Packages, Proposals & Activities
router.get('/service-categories', (0, rbac_middleware_1.authorizePermission)('Services', 'view'), crmModules_controller_1.crmModulesController.getServiceCategories);
router.post('/service-categories', (0, rbac_middleware_1.authorizePermission)('Services', 'manage'), crmModules_controller_1.crmModulesController.createServiceCategory);
router.put('/service-categories/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'manage'), crmModules_controller_1.crmModulesController.updateServiceCategory);
router.delete('/service-categories/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'manage'), crmModules_controller_1.crmModulesController.deleteServiceCategory);
router.get('/service-packages', (0, rbac_middleware_1.authorizePermission)('Services', 'view'), crmModules_controller_1.crmModulesController.getServicePackages);
router.post('/service-packages', (0, rbac_middleware_1.authorizePermission)('Services', 'create'), crmModules_controller_1.crmModulesController.createServicePackage);
router.put('/service-packages/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'edit'), crmModules_controller_1.crmModulesController.updateServicePackage);
router.delete('/service-packages/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'delete'), crmModules_controller_1.crmModulesController.deleteServicePackage);
router.get('/service-proposals', (0, rbac_middleware_1.authorizePermission)('Services', 'view'), crmModules_controller_1.crmModulesController.getServiceProposals);
router.post('/service-proposals', (0, rbac_middleware_1.authorizePermission)('Services', 'create'), crmModules_controller_1.crmModulesController.createServiceProposal);
router.put('/service-proposals/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'edit'), crmModules_controller_1.crmModulesController.updateServiceProposal);
router.delete('/service-proposals/:id', (0, rbac_middleware_1.authorizePermission)('Services', 'delete'), crmModules_controller_1.crmModulesController.deleteServiceProposal);
router.post('/service-proposals/:id/send-email', (0, rbac_middleware_1.authorizePermission)('Services', 'edit'), crmModules_controller_1.crmModulesController.sendServiceProposalEmail);
router.post('/service-proposals/:id/convert', (0, rbac_middleware_1.authorizePermission)('Services', 'approve'), crmModules_controller_1.crmModulesController.convertProposalToWorkflow);
router.get('/service-activities', (0, rbac_middleware_1.authorizePermission)('Services', 'view'), crmModules_controller_1.crmModulesController.getServiceActivities);
// Portfolio (Advanced Portfolio Management System)
router.get('/portfolio', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getPortfolio);
router.post('/portfolio', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'create'), portfolio_controller_1.portfolioController.createPortfolio);
router.get('/portfolio/importable-projects', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getImportableProjects);
router.post('/portfolio/import-project', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'create'), portfolio_controller_1.portfolioController.importCompletedProject);
router.post('/portfolio/featured/reorder', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolio_controller_1.portfolioController.reorderFeaturedPortfolio);
router.post('/portfolio/ai-assist', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'create'), portfolio_controller_1.portfolioController.aiPortfolioAssist);
router.get('/portfolio/ai-conversations', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getAiConversations);
router.post('/portfolio/ai-conversations', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'create'), portfolio_controller_1.portfolioController.saveAiConversation);
router.get('/portfolio-analytics', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getAnalytics);
router.get('/portfolio-activities', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getActivities);
router.get('/portfolio-notifications', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getNotifications);
router.put('/portfolio-notifications/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolio_controller_1.portfolioController.updateNotification);
router.get('/portfolio-settings', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getSettings);
router.put('/portfolio-settings', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'manage'), portfolio_controller_1.portfolioController.updateSettings);
router.get('/portfolio-media', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getAllMedia);
router.get('/portfolio-categories', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getCategories);
router.post('/portfolio-categories', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'manage'), portfolio_controller_1.portfolioController.createCategory);
router.post('/portfolio-categories/reorder', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'manage'), portfolio_controller_1.portfolioController.reorderCategories);
router.put('/portfolio-categories/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'manage'), portfolio_controller_1.portfolioController.updateCategory);
router.delete('/portfolio-categories/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'manage'), portfolio_controller_1.portfolioController.deleteCategory);
router.get('/portfolio-case-studies', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.getCaseStudies);
router.post('/portfolio-case-studies', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'create'), portfolio_controller_1.portfolioController.createCaseStudy);
router.put('/portfolio-case-studies/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolio_controller_1.portfolioController.updateCaseStudy);
router.delete('/portfolio-case-studies/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'delete'), portfolio_controller_1.portfolioController.deleteCaseStudy);
router.put('/portfolio/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolio_controller_1.portfolioController.updatePortfolio);
router.delete('/portfolio/:id', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'delete'), portfolio_controller_1.portfolioController.deletePortfolio);
router.post('/portfolio/:id/duplicate', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'create'), portfolio_controller_1.portfolioController.duplicatePortfolio);
router.post('/portfolio/:id/workflow', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'approve'), portfolio_controller_1.portfolioController.transitionWorkflow);
router.post('/portfolio/:id/track-preview', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.trackInternalPreview);
router.post('/portfolio/:id/media', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolioUpload.array('files', 12), portfolio_controller_1.portfolioController.uploadPortfolioMedia);
router.put('/portfolio/:id/media', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolio_controller_1.portfolioController.updatePortfolioMedia);
router.post('/portfolio/:id/prep-task', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'edit'), portfolio_controller_1.portfolioController.createPrepTask);
router.post('/portfolio/:id/share', (0, rbac_middleware_1.authorizePermission)('Portfolio', 'view'), portfolio_controller_1.portfolioController.shareWithSalesEntity);
// Clients
router.get('/clients', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'view'), crmModules_controller_1.crmModulesController.getClients);
router.post('/clients', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'create'), crmModules_controller_1.crmModulesController.createClient);
router.post('/clients/ai-insights', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'view'), crmModules_controller_1.crmModulesController.aiClientInsights);
router.put('/clients/:id', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'edit'), crmModules_controller_1.crmModulesController.updateClient);
router.delete('/clients/:id', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'delete'), crmModules_controller_1.crmModulesController.deleteClient);
router.post('/clients/:id/documents', (0, rbac_middleware_1.authorizeAnyPermission)(['Client Management', 'Contacts'], 'edit'), upload.array('files', 10), crmModules_controller_1.crmModulesController.uploadClientDocuments);
// Pipeline Deals
router.get('/deals', (0, rbac_middleware_1.authorizeAnyPermission)(['Leads', 'Client Management'], 'view'), crmModules_controller_1.crmModulesController.getPipelineDeals);
router.post('/deals', (0, rbac_middleware_1.authorizeAnyPermission)(['Leads', 'Client Management'], 'create'), crmModules_controller_1.crmModulesController.createPipelineDeal);
router.put('/deals/:id', (0, rbac_middleware_1.authorizeAnyPermission)(['Leads', 'Client Management'], 'edit'), crmModules_controller_1.crmModulesController.updatePipelineDeal);
router.delete('/deals/:id', (0, rbac_middleware_1.authorizeAnyPermission)(['Leads', 'Client Management'], 'delete'), crmModules_controller_1.crmModulesController.deletePipelineDeal);
router.post('/deals/:id/win-automation', (0, rbac_middleware_1.authorizeAnyPermission)(['Leads', 'Client Management'], 'approve'), crmModules_controller_1.crmModulesController.winDealAutomation);
// Notifications & Preferences
router.get('/notifications', (0, rbac_middleware_1.authorizePermission)('Notifications', 'view'), crmModules_controller_1.crmModulesController.getAllNotifications);
router.post('/notifications', (0, rbac_middleware_1.authorizePermission)('Notifications', 'create'), crmModules_controller_1.crmModulesController.createNotificationItem);
router.put('/notifications/bulk-status', (0, rbac_middleware_1.authorizePermission)('Notifications', 'edit'), crmModules_controller_1.crmModulesController.bulkUpdateNotificationStatus);
router.post('/notifications/bulk-delete', (0, rbac_middleware_1.authorizePermission)('Notifications', 'delete'), crmModules_controller_1.crmModulesController.bulkDeleteNotifications);
router.put('/notifications/:id/status', (0, rbac_middleware_1.authorizePermission)('Notifications', 'edit'), crmModules_controller_1.crmModulesController.updateNotificationStatus);
router.delete('/notifications/:id', (0, rbac_middleware_1.authorizePermission)('Notifications', 'delete'), crmModules_controller_1.crmModulesController.deleteNotificationItem);
router.get('/notification-preferences', (0, rbac_middleware_1.authorizePermission)('Notifications', 'view'), crmModules_controller_1.crmModulesController.getNotificationPreferences);
router.put('/notification-preferences', (0, rbac_middleware_1.authorizePermission)('Notifications', 'manage'), crmModules_controller_1.crmModulesController.saveNotificationPreferences);
exports.default = router;
