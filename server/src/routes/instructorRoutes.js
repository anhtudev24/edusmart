import express from 'express';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { getInstructorDashboard } from '../controllers/instructor/instructorController.js';

const router = express.Router();

// Yêu cầu đăng nhập + role instructor hoặc admin
router.use(authenticate, authorize('instructor', 'admin'));

router.get('/dashboard', getInstructorDashboard);

export default router;
