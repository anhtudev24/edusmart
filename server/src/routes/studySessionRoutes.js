import express from 'express';
import { getWeeklyStudyStats, recordStudySession } from '../controllers/studySessionController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/weekly', authenticate, getWeeklyStudyStats);
router.post('/', authenticate, recordStudySession);

export default router;
