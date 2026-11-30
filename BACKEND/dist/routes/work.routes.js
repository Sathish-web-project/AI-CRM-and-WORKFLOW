"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const work_controller_1 = require("../controllers/work.controller");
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
router.get('/tasks', work_controller_1.workController.getTasks);
router.post('/tasks', work_controller_1.workController.createTask);
router.put('/tasks/:id', work_controller_1.workController.updateTask);
router.delete('/tasks/:id', work_controller_1.workController.deleteTask);
router.post('/tasks/:id/comments', work_controller_1.workController.addTaskComment);
router.post('/tasks/:id/attachments', upload.array('files', 10), work_controller_1.workController.uploadTaskAttachments);
router.get('/meetings', work_controller_1.workController.getMeetings);
router.post('/meetings', work_controller_1.workController.createMeeting);
router.put('/meetings/:id', work_controller_1.workController.updateMeeting);
router.delete('/meetings/:id', work_controller_1.workController.deleteMeeting);
router.post('/meetings/:id/reschedule', work_controller_1.workController.rescheduleMeeting);
router.post('/meetings/:id/invite', work_controller_1.workController.sendMeetingInvitations);
router.post('/meetings/:id/notes', work_controller_1.workController.updateMeetingNotes);
router.post('/meetings/:id/convert-task', work_controller_1.workController.convertMeetingToTask);
router.get('/projects', work_controller_1.workController.getProjects);
router.post('/projects', work_controller_1.workController.createProject);
router.put('/projects/:id', work_controller_1.workController.updateProject);
router.delete('/projects/:id', work_controller_1.workController.deleteProject);
router.post('/projects/:id/discussions', work_controller_1.workController.addProjectDiscussion);
router.post('/projects/:id/attachments', upload.array('files', 10), work_controller_1.workController.uploadProjectAttachments);
router.put('/projects/:id/phase', work_controller_1.workController.updateProjectPhase);
router.get('/automations', work_controller_1.workController.getAutomations);
router.post('/automations', work_controller_1.workController.createAutomation);
router.get('/notifications', work_controller_1.workController.getNotifications);
router.put('/notifications/:id/read', work_controller_1.workController.markNotificationRead);
exports.default = router;
