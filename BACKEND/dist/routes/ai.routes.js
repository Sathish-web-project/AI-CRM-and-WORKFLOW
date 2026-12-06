"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const ai_controller_1 = require("../controllers/ai.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const rbac_middleware_1 = require("../middleware/rbac.middleware");
const router = (0, express_1.Router)();
const uploadDir = path_1.default.join(process.cwd(), 'public', 'uploads');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => cb(null, `ai-${Date.now()}-${Math.round(Math.random() * 1e9)}${path_1.default.extname(file.originalname)}`)
});
const upload = (0, multer_1.default)({ storage, limits: { fileSize: 10 * 1024 * 1024 } });
router.use(auth_middleware_1.authenticateJWT);
router.post('/chat', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'view'), ai_controller_1.aiController.chat);
router.post('/execute-action', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'manage'), ai_controller_1.aiController.executeAction);
router.post('/analyze-document', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'create'), upload.single('file'), ai_controller_1.aiController.analyzeDocument);
router.post('/recommend-manager', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'view'), ai_controller_1.aiController.recommendManager);
router.get('/conversations', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'view'), ai_controller_1.aiController.getConversations);
router.post('/conversations', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'create'), ai_controller_1.aiController.createConversation);
router.put('/conversations/:id', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'create'), ai_controller_1.aiController.updateConversation);
router.delete('/conversations/:id', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'manage'), ai_controller_1.aiController.deleteConversation);
router.delete('/conversations/:id/messages', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'manage'), ai_controller_1.aiController.clearConversationMessages);
router.get('/chats', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'view'), ai_controller_1.aiController.getChats);
router.post('/chats', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'create'), ai_controller_1.aiController.saveMessage);
router.put('/chats/:id', (0, rbac_middleware_1.authorizePermission)('AI Assistant', 'view'), ai_controller_1.aiController.updateMessage);
exports.default = router;
