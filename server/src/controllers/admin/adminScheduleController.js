import db from '../../config/db.js';

/**
 * LẤY TOÀN BỘ LỊCH HỌC TRONG HỆ THỐNG (KEM THÔNG TIN HỌC VIÊN)
 * GET /api/v1/admin/schedules
 */
export const getAllSchedules = async (req, res, next) => {
  try {
    const { userId, dayOfWeek, search } = req.query;

    let sql = `
      SELECT s.id, s.user_id, s.course_id, s.course_title, s.course_slug,
             s.day_of_week, s.start_time, s.end_time, s.type, s.note, s.is_completed, s.created_at,
             u.name AS student_name, u.email AS student_email
      FROM study_schedules s
      LEFT JOIN users u ON s.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (userId && userId !== 'all') {
      sql += ' AND s.user_id = ?';
      params.push(Number(userId));
    }

    if (dayOfWeek !== undefined && dayOfWeek !== '' && dayOfWeek !== 'all') {
      sql += ' AND s.day_of_week = ?';
      params.push(Number(dayOfWeek));
    }

    if (search && search.trim()) {
      sql += ' AND (s.course_title LIKE ? OR u.name LIKE ? OR u.email LIKE ?)';
      const kw = `%${search.trim()}%`;
      params.push(kw, kw, kw);
    }

    sql += ' ORDER BY CASE WHEN s.day_of_week = 0 THEN 7 ELSE s.day_of_week END ASC, s.start_time ASC';

    const [rows] = await db.query(sql, params);

    const formatted = rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      studentName: r.student_name || 'Học viên',
      studentEmail: r.student_email || '',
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
 * TẠO LỊCH HỌC CHO HỌC VIÊN
 * POST /api/v1/admin/schedules
 */
export const createScheduleByAdmin = async (req, res, next) => {
  try {
    const {
      user_id,
      course_id,
      course_title,
      course_slug,
      day_of_week = 1,
      start_time = '19:30',
      end_time = '21:00',
      type = 'video',
      note = '',
    } = req.body;

    if (!user_id || !course_title) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn học viên và nhập tên khóa học / buổi học',
      });
    }

    const slug = course_slug || course_title.toLowerCase().replace(/\s+/g, '-');

    const [result] = await db.query(
      `INSERT INTO study_schedules 
       (user_id, course_id, course_title, course_slug, day_of_week, start_time, end_time, type, note, is_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        Number(user_id),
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

    return res.status(201).json({
      success: true,
      message: 'Đã thêm lịch học cho học viên',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * CẬP NHẬT LỊCH HỌC
 * PUT /api/v1/admin/schedules/:id
 */
export const updateScheduleByAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      user_id,
      course_title,
      day_of_week,
      start_time,
      end_time,
      type,
      note,
      is_completed,
    } = req.body;

    const [rows] = await db.query('SELECT * FROM study_schedules WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch học' });
    }
    const cur = rows[0];

    await db.query(
      `UPDATE study_schedules
       SET user_id = ?, course_title = ?, day_of_week = ?, start_time = ?, end_time = ?,
           type = ?, note = ?, is_completed = ?
       WHERE id = ?`,
      [
        user_id ? Number(user_id) : cur.user_id,
        course_title?.trim() || cur.course_title,
        day_of_week !== undefined ? Number(day_of_week) : cur.day_of_week,
        start_time?.trim() || cur.start_time,
        end_time?.trim() || cur.end_time,
        type?.trim() || cur.type,
        note !== undefined ? note.trim() : cur.note,
        is_completed !== undefined ? (is_completed ? 1 : 0) : cur.is_completed,
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Cập nhật lịch học thành công',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * XÓA LỊCH HỌC
 * DELETE /api/v1/admin/schedules/:id
 */
export const deleteScheduleByAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [result] = await db.query('DELETE FROM study_schedules WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch học' });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã xóa lịch học',
    });
  } catch (error) {
    next(error);
  }
};
