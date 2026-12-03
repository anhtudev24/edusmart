import jwt from 'jsonwebtoken';
import db from '../config/db.js';
import { retrieveContext } from '../services/ragService.js';
import { generateAiReply } from '../services/llmService.js';

/**
 * Helper lấy userId từ Bearer token nếu có (cho phép cả khách vãng lai hỏi về khóa học)
 */
const extractUserId = (req) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'datn_super_secret_jwt_key_2026_f8';
    const decoded = jwt.verify(token, secret);
    return decoded?.id || null;
  } catch {
    return null;
  }
};

/**
 * CHAT VỚI TRỢ LÝ ẢO AI (LLM + RAG)
 * POST /api/v1/ai/chat
 */
export const chatWithAi = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập câu hỏi hoặc nội dung cần hỗ trợ',
      });
    }

    const userId = extractUserId(req);

    // 1. Retrieval (RAG): Truy xuất lịch học, tiến độ, khóa học, bài học, lộ trình từ MySQL
    const ragResult = await retrieveContext(userId, message.trim());

    // 2. Generation (LLM): Sinh câu trả lời dựa trên ngữ cảnh đã truy xuất
    const { reply, mode } = await generateAiReply({
      userMessage: message.trim(),
      history,
      ragResult,
    });

    return res.status(200).json({
      success: true,
      data: {
        reply,
        mode,
        sources: ragResult.sources,
        reminders: ragResult.reminders,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * LẤY NHẮC NHỞ LỊCH HỌC & TIẾN ĐỘ CHO WIDGET
 * GET /api/v1/ai/reminders
 */
export const getAiReminders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const ragResult = await retrieveContext(userId, '');

    return res.status(200).json({
      success: true,
      data: ragResult.reminders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * TẠO NHANH LỊCH HỌC TỪ TRỢ LÝ AI
 * POST /api/v1/ai/quick-schedule
 */
export const createQuickSchedule = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      course_title,
      day_of_week = new Date().getDay(),
      start_time = '20:00',
      end_time = '21:30',
      note = 'Đặt lịch qua Trợ lý AI',
    } = req.body;

    if (!course_title || !course_title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên buổi học / khóa học',
      });
    }

    const slug = course_title.trim().toLowerCase().replace(/\s+/g, '-');

    const [result] = await db.query(
      `INSERT INTO study_schedules (user_id, course_id, course_title, course_slug, day_of_week, start_time, end_time, type, note, is_completed)
       VALUES (?, NULL, ?, ?, ?, ?, ?, 'video', ?, 0)`,
      [userId, course_title.trim(), slug, Number(day_of_week), start_time, end_time, note]
    );

    return res.status(201).json({
      success: true,
      message: 'Đã thêm lịch nhắc học thành công!',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
};
