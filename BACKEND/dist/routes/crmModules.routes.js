"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const crmModules_controller_1 = require("../controllers/crmModules.controller");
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
router.use(auth_middleware_1.authenticateJWT);
// Services
router.get('/services', crmModules_controller_1.crmModulesController.getServices);
router.post('/services', crmModules_controller_1.crmModulesController.createService);
router.post('/services/ai-assist', crmModules_controller_1.crmModulesController.aiServiceAssist);
router.put('/services/:id', crmModules_controller_1.crmModulesController.updateService);
router.delete('/services/:id', crmModules_controller_1.crmModulesController.deleteService);
router.post('/services/:id/image', upload.single('image'), crmModules_controller_1.crmModulesController.uploadServiceImage);
// Portfolio
router.get('/portfolio', crmModules_controller_1.crmModulesController.getPortfolio);
router.post('/portfolio', crmModules_controller_1.crmModulesController.createPortfolio);
router.post('/portfolio/ai-assist', crmModules_controller_1.crmModulesController.aiPortfolioAssist);
router.put('/portfolio/:id', crmModules_controller_1.crmModulesController.updatePortfolio);
router.delete('/portfolio/:id', crmModules_controller_1.crmModulesController.deletePortfolio);
router.post('/portfolio/:id/media', upload.array('files', 10), crmModules_controller_1.crmModulesController.uploadPortfolioMedia);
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
