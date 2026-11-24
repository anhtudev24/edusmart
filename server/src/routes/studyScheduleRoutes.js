import express from 'express';
import {
  getStudySchedules,
  createStudySchedule,
  toggleStudySchedule,
  deleteStudySchedule,
} from '../controllers/studyScheduleController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, getStudySchedules);
router.post('/', authenticate, createStudySchedule);
router.put('/:id/toggle', authenticate, toggleStudySchedule);
router.delete('/:id', authenticate, deleteStudySchedule);

export default router;
