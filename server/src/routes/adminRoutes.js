import express from 'express';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import { getAdminStats } from '../controllers/admin/adminDashboardController.js';
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser,
  getStudentEnrollments,
} from '../controllers/admin/adminStudentController.js';
import {
  getAllSchedules,
  createScheduleByAdmin,
  updateScheduleByAdmin,
  deleteScheduleByAdmin,
} from '../controllers/admin/adminScheduleController.js';
import {
  getAdminCourses,
  getCourseMeta,
  createAdminCourse,
  updateAdminCourse,
  deleteAdminCourse,
  getAdminOrders,
  updateOrderStatus,
} from '../controllers/admin/adminCourseController.js';

const router = express.Router();

// Tất cả route /api/v1/admin/* đều yêu cầu đăng nhập + role admin
router.use(authenticate, authorize('admin'));

// Dashboard thống kê
router.get('/stats', getAdminStats);

// Quản lý học viên / người dùng
router.get('/students', getAllUsers);
router.post('/students', createUser);
router.put('/students/:id', updateUser);
router.delete('/students/:id', deleteUser);
router.get('/students/:id/enrollments', getStudentEnrollments);

// Quản lý lịch học toàn hệ thống
router.get('/schedules', getAllSchedules);
router.post('/schedules', createScheduleByAdmin);
router.put('/schedules/:id', updateScheduleByAdmin);
router.delete('/schedules/:id', deleteScheduleByAdmin);

// Quản lý khóa học
router.get('/courses', getAdminCourses);
router.get('/course-meta', getCourseMeta);
router.post('/courses', createAdminCourse);
router.put('/courses/:id', updateAdminCourse);
router.delete('/courses/:id', deleteAdminCourse);

// Quản lý đơn hàng
router.get('/orders', getAdminOrders);
router.put('/orders/:id/status', updateOrderStatus);

export default router;
