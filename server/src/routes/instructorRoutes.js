import express from 'express';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';
import {
  getInstructorDashboard,
  getInstructorCourses,
  createInstructorCourse,
  updateInstructorCourse,
  getCourseLessons,
  createLesson,
  updateLesson,
  deleteLesson,
  getInstructorStudents,
  getInstructorSchedules,
  createInstructorSchedule,
} from '../controllers/instructor/instructorController.js';

const router = express.Router();

// Yêu cầu đăng nhập + role instructor hoặc admin
router.use(authenticate, authorize('instructor', 'admin'));

router.get('/dashboard', getInstructorDashboard);

// Khóa học & bài học
router.get('/courses', getInstructorCourses);
router.post('/courses', createInstructorCourse);
router.put('/courses/:id', updateInstructorCourse);
router.get('/courses/:courseId/lessons', getCourseLessons);
router.post('/courses/:courseId/lessons', createLesson);
router.put('/lessons/:lessonId', updateLesson);
router.delete('/lessons/:lessonId', deleteLesson);

// Học viên & lịch dạy
router.get('/students', getInstructorStudents);
router.get('/schedules', getInstructorSchedules);
router.post('/schedules', createInstructorSchedule);

export default router;
