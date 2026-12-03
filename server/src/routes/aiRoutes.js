import express from 'express';
import { authenticate } from '../middlewares/authMiddleware.js';
import { chatWithAi, getAiReminders, createQuickSchedule } from '../controllers/aiController.js';

const router = express.Router();

// Chat AI hỗ trợ cả sinh viên đã đăng nhập (có cá nhân hóa) và khách
router.post('/chat', chatWithAi);

// Nhắc lịch và đặt lịch nhanh yêu cầu đăng nhập
router.get('/reminders', authenticate, getAiReminders);
router.post('/quick-schedule', authenticate, createQuickSchedule);

export default router;
