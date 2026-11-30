import { Router } from 'express';
import { workController } from '../controllers/work.controller';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.get('/tasks', workController.getTasks);
router.post('/tasks', workController.createTask);

router.get('/meetings', workController.getMeetings);
router.post('/meetings', workController.createMeeting);

router.get('/projects', workController.getProjects);
router.post('/projects', workController.createProject);
router.put('/projects/:id/phase', workController.updateProjectPhase);

router.get('/automations', workController.getAutomations);
router.post('/automations', workController.createAutomation);

router.get('/notifications', workController.getNotifications);
router.put('/notifications/:id/read', workController.markNotificationRead);

export default router;
