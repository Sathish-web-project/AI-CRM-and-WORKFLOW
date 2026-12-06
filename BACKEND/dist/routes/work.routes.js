"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const work_controller_1 = require("../controllers/work.controller");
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
router.use(auth_middleware_1.authenticateJWT);
router.get('/tasks', (0, rbac_middleware_1.authorizePermission)('Tasks', 'view'), work_controller_1.workController.getTasks);
router.post('/tasks', (0, rbac_middleware_1.authorizePermission)('Tasks', 'create'), work_controller_1.workController.createTask);
router.put('/tasks/:id', (0, rbac_middleware_1.authorizePermission)('Tasks', 'edit'), work_controller_1.workController.updateTask);
router.delete('/tasks/:id', (0, rbac_middleware_1.authorizePermission)('Tasks', 'delete'), work_controller_1.workController.deleteTask);
router.post('/tasks/:id/comments', (0, rbac_middleware_1.authorizePermission)('Tasks', 'edit'), work_controller_1.workController.addTaskComment);
router.post('/tasks/:id/attachments', (0, rbac_middleware_1.authorizePermission)('Tasks', 'edit'), upload.array('files', 10), work_controller_1.workController.uploadTaskAttachments);
router.get('/meetings', (0, rbac_middleware_1.authorizePermission)('Meetings', 'view'), work_controller_1.workController.getMeetings);
router.post('/meetings', (0, rbac_middleware_1.authorizePermission)('Meetings', 'create'), work_controller_1.workController.createMeeting);
router.put('/meetings/:id', (0, rbac_middleware_1.authorizePermission)('Meetings', 'edit'), work_controller_1.workController.updateMeeting);
router.delete('/meetings/:id', (0, rbac_middleware_1.authorizePermission)('Meetings', 'delete'), work_controller_1.workController.deleteMeeting);
router.post('/meetings/:id/reschedule', (0, rbac_middleware_1.authorizePermission)('Meetings', 'edit'), work_controller_1.workController.rescheduleMeeting);
router.post('/meetings/:id/invite', (0, rbac_middleware_1.authorizePermission)('Meetings', 'edit'), work_controller_1.workController.sendMeetingInvitations);
router.post('/meetings/:id/notes', (0, rbac_middleware_1.authorizePermission)('Meetings', 'edit'), work_controller_1.workController.updateMeetingNotes);
router.post('/meetings/:id/convert-task', (0, rbac_middleware_1.authorizePermission)('Tasks', 'create'), work_controller_1.workController.convertMeetingToTask);
router.get('/projects', (0, rbac_middleware_1.authorizePermission)('Projects', 'view'), work_controller_1.workController.getProjects);
router.post('/projects', (0, rbac_middleware_1.authorizePermission)('Projects', 'create'), work_controller_1.workController.createProject);
router.put('/projects/:id', (0, rbac_middleware_1.authorizePermission)('Projects', 'edit'), work_controller_1.workController.updateProject);
router.delete('/projects/:id', (0, rbac_middleware_1.authorizePermission)('Projects', 'delete'), work_controller_1.workController.deleteProject);
router.post('/projects/:id/discussions', (0, rbac_middleware_1.authorizePermission)('Projects', 'edit'), work_controller_1.workController.addProjectDiscussion);
router.post('/projects/:id/attachments', (0, rbac_middleware_1.authorizeAnyPermission)(['Project Documents', 'Projects'], 'create'), upload.array('files', 10), work_controller_1.workController.uploadProjectAttachments);
router.put('/projects/:id/phase', (0, rbac_middleware_1.authorizeAnyPermission)(['Project Milestones', 'Projects'], 'edit'), work_controller_1.workController.updateProjectPhase);
router.get('/automations', (0, rbac_middleware_1.authorizePermission)('Settings', 'view'), work_controller_1.workController.getAutomations);
router.post('/automations', (0, rbac_middleware_1.authorizePermission)('Settings', 'edit'), work_controller_1.workController.createAutomation);
router.get('/notifications', (0, rbac_middleware_1.authorizePermission)('Notifications', 'view'), work_controller_1.workController.getNotifications);
router.put('/notifications/:id/read', (0, rbac_middleware_1.authorizePermission)('Notifications', 'edit'), work_controller_1.workController.markNotificationRead);
exports.default = router;
