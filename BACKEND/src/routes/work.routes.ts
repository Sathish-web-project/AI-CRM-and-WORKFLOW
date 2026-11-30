import { Router } from 'express';
import { workController } from '../controllers/work.controller';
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

router.get('/tasks', workController.getTasks);
router.post('/tasks', workController.createTask);
router.put('/tasks/:id', workController.updateTask);
router.delete('/tasks/:id', workController.deleteTask);
router.post('/tasks/:id/comments', workController.addTaskComment);
router.post('/tasks/:id/attachments', upload.array('files', 10), workController.uploadTaskAttachments);

router.get('/meetings', workController.getMeetings);
router.post('/meetings', workController.createMeeting);
router.put('/meetings/:id', workController.updateMeeting);
router.delete('/meetings/:id', workController.deleteMeeting);
router.post('/meetings/:id/reschedule', workController.rescheduleMeeting);
router.post('/meetings/:id/invite', workController.sendMeetingInvitations);
router.post('/meetings/:id/notes', workController.updateMeetingNotes);
router.post('/meetings/:id/convert-task', workController.convertMeetingToTask);

router.get('/projects', workController.getProjects);
router.post('/projects', workController.createProject);
router.put('/projects/:id', workController.updateProject);
router.delete('/projects/:id', workController.deleteProject);
router.post('/projects/:id/discussions', workController.addProjectDiscussion);
router.post('/projects/:id/attachments', upload.array('files', 10), workController.uploadProjectAttachments);
router.put('/projects/:id/phase', workController.updateProjectPhase);

router.get('/automations', workController.getAutomations);
router.post('/automations', workController.createAutomation);

router.get('/notifications', workController.getNotifications);
router.put('/notifications/:id/read', workController.markNotificationRead);

export default router;
