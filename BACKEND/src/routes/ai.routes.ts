import { Router } from 'express';
import { aiController } from '../controllers/ai.controller';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateJWT);

router.post('/chat', aiController.chat);
router.post('/execute-action', aiController.executeAction);
router.post('/analyze-document', aiController.analyzeDocument);
router.post('/recommend-manager', aiController.recommendManager);

router.get('/chats', aiController.getChats);
router.post('/chats', aiController.saveMessage);

export default router;
