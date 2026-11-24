import db from '../config/db.js';

/**
 * LẤY DANH SÁCH LỊCH HỌC CÁ NHÂN CỦA HỌC VIÊN TỪ MYSQL
 * GET /api/v1/study-schedules
 */
export const getStudySchedules = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(
      `SELECT id, user_id, course_id, course_title, course_slug, 
              day_of_week, start_time, end_time, type, note, is_completed, created_at
       FROM study_schedules
       WHERE user_id = ?
       ORDER BY CASE WHEN day_of_week = 0 THEN 7 ELSE day_of_week END ASC, start_time ASC`,
      [userId]
    );

    const formatted = rows.map((r) => ({
      id: r.id,
      courseId: r.course_id,
      courseTitle: r.course_title,
      courseSlug: r.course_slug,
      dayOfWeek: Number(r.day_of_week),
      startTime: r.start_time,
      endTime: r.end_time,
      type: r.type || 'video',
      note: r.note || '',
      isCompleted: Boolean(r.is_completed),
      createdAt: r.created_at,
    }));

    return res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * THÊM MỚI LỊCH HỌC CÁ NHÂN VÀO MYSQL
 * POST /api/v1/study-schedules
 */
export const createStudySchedule = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      course_title,
      course_slug,
      course_id,
      day_of_week = 1,
      start_time = '19:30',
      end_time = '21:00',
      type = 'video',
      note = '',
    } = req.body;

    if (!course_title) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp tên khóa học cho lịch học',
      });
    }

    const slug = course_slug || course_title.toLowerCase().replace(/\s+/g, '-');

    const [result] = await db.query(
      `INSERT INTO study_schedules (user_id, course_id, course_title, course_slug, day_of_week, start_time, end_time, type, note, is_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        userId,
        course_id || null,
        course_title.trim(),
        slug.trim(),
        Number(day_of_week),
        start_time.trim(),
        end_time.trim(),
        type.trim(),
        note.trim(),
      ]
    );

    const newSchedule = {
      id: result.insertId,
      courseTitle: course_title.trim(),
      courseSlug: slug.trim(),
      dayOfWeek: Number(day_of_week),
      startTime: start_time.trim(),
      endTime: end_time.trim(),
      type: type.trim(),
      note: note.trim(),
      isCompleted: false,
    };

    return res.status(201).json({
      success: true,
      message: 'Thiết lập lịch học thành công!',
      data: newSchedule,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * ĐỔI TRẠNG THÁI HOÀN THÀNH LỊCH HỌC
 * PUT /api/v1/study-schedules/:id/toggle
 */
export const toggleStudySchedule = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const [existing] = await db.query(
      `SELECT id, is_completed FROM study_schedules WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy lịch học cần cập nhật',
      });
    }

    const nextStatus = !existing[0].is_completed;

    await db.query(
      `UPDATE study_schedules SET is_completed = ? WHERE id = ? AND user_id = ?`,
      [nextStatus ? 1 : 0, id, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Cập nhật trạng thái lịch học thành công!',
      data: {
        id: Number(id),
        isCompleted: nextStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * XÓA LỊCH HỌC CÁ NHÂN KHỎI MYSQL
 * DELETE /api/v1/study-schedules/:id
 */
export const deleteStudySchedule = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const [result] = await db.query(
      `DELETE FROM study_schedules WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy lịch học cần xóa hoặc không có quyền',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã xóa lịch học thành công!',
    });
  } catch (error) {
    next(error);
  }
};
