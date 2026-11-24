import express from 'express';
import authRoutes from './authRoutes.js';
import courseRoutes from './courseRoutes.js';
import roadmapRoutes from './roadmapRoutes.js';
import enrollmentRoutes from './enrollmentRoutes.js';
import orderRoutes from './orderRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import studySessionRoutes from './studySessionRoutes.js';
import studyScheduleRoutes from './studyScheduleRoutes.js';

const router = express.Router();

// Kiểm tra API
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Backend API đang hoạt động bình thường!',
    timestamp: new Date().toISOString(),
  });
});

// Đăng ký các tuyến đường chính và chuyển cho đằng sau giải quyết 
router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/roadmaps', roadmapRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/orders', orderRoutes);
router.use('/notifications', notificationRoutes);
router.use('/study-sessions', studySessionRoutes);
router.use('/study-schedules', studyScheduleRoutes);

export default router;
