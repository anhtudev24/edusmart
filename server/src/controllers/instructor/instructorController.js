import db from '../../config/db.js';

/**
 * TỔNG QUAN GIẢNG VIÊN
 * GET /api/v1/instructor/dashboard
 */
export const getInstructorDashboard = async (req, res, next) => {
  try {
    const instructorId = req.user.id;

    const [courses] = await db.query(
      `SELECT c.id, c.title, c.slug, c.price, c.duration, c.students_count, c.thumbnail,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS active_enrollments
       FROM courses c
       WHERE c.instructor_id = ?
       ORDER BY c.id DESC`,
      [instructorId]
    );

    const [students] = await db.query(
      `SELECT e.id, e.progress_percent, e.current_lesson_title, e.enrolled_at,
              u.id AS student_id, u.name AS student_name, u.email AS student_email,
              c.id AS course_id, c.title AS course_title
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       JOIN users u ON e.user_id = u.id
       WHERE c.instructor_id = ?
       ORDER BY e.updated_at DESC
       LIMIT 10`,
      [instructorId]
    );

    const totalLessons = courses.reduce((sum, c) => sum + Number(c.total_lessons_count || 0), 0);
    const totalEnrollments = courses.reduce((sum, c) => sum + Number(c.active_enrollments || 0), 0);
    const avgProgress =
      students.length > 0
        ? Math.round(students.reduce((sum, s) => sum + Number(s.progress_percent || 0), 0) / students.length)
        : 0;

    return res.status(200).json({
      success: true,
      data: {
        courses,
        students,
        stats: {
          totalCourses: courses.length,
          totalStudents: totalEnrollments,
          totalLessons,
          avgProgress,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DANH SÁCH KHÓA HỌC & DANH MỤC CỦA GIẢNG VIÊN
 * GET /api/v1/instructor/courses
 */
export const getInstructorCourses = async (req, res, next) => {
  try {
    const instructorId = req.user.id;
    const [courses] = await db.query(
      `SELECT c.id, c.title, c.slug, c.description, c.price, c.duration, c.thumbnail, c.category_id,
              cat.name AS category_name,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons_count,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS active_enrollments
       FROM courses c
       LEFT JOIN categories cat ON c.category_id = cat.id
       WHERE c.instructor_id = ?
       ORDER BY c.id DESC`,
      [instructorId]
    );

    const [categories] = await db.query('SELECT id, name, slug FROM categories ORDER BY id ASC');

    return res.status(200).json({
      success: true,
      data: { courses, categories },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * TẠO KHÓA HỌC MỚI BỞI GIẢNG VIÊN
 * POST /api/v1/instructor/courses
 */
export const createInstructorCourse = async (req, res, next) => {
  try {
    const instructorId = req.user.id;
    const { title, description = '', price = 0, duration = '20 giờ', thumbnail = '', category_id } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên khóa học' });
    }

    const baseSlug = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const [result] = await db.query(
      `INSERT INTO courses (category_id, instructor_id, title, slug, description, price, duration, thumbnail)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        category_id || null,
        instructorId,
        title.trim(),
        `${baseSlug}-${Date.now().toString().slice(-4)}`,
        description.trim(),
        Number(price) || 0,
        duration.trim(),
        thumbnail.trim(),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Tạo khóa học thành công',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * CẬP NHẬT KHÓA HỌC CỦA GIẢNG VIÊN
 * PUT /api/v1/instructor/courses/:id
 */
export const updateInstructorCourse = async (req, res, next) => {
  try {
    const instructorId = req.user.id;
    const { id } = req.params;
    const { title, description, price, duration, thumbnail, category_id } = req.body;

    const [rows] = await db.query(
      'SELECT * FROM courses WHERE id = ? AND (instructor_id = ? OR ? = "admin")',
      [id, instructorId, req.user.role]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học thuộc quyền phụ trách' });
    }
    const cur = rows[0];

    await db.query(
      `UPDATE courses
       SET title = ?, description = ?, price = ?, duration = ?, thumbnail = ?, category_id = ?
       WHERE id = ?`,
      [
        title?.trim() || cur.title,
        description !== undefined ? description.trim() : cur.description,
        price !== undefined ? Number(price) : cur.price,
        duration?.trim() || cur.duration,
        thumbnail !== undefined ? thumbnail.trim() : cur.thumbnail,
        category_id !== undefined ? (category_id || null) : cur.category_id,
        id,
      ]
    );

    return res.status(200).json({ success: true, message: 'Cập nhật khóa học thành công' });
  } catch (error) {
    next(error);
  }
};

/**
 * LẤY DANH SÁCH BÀI HỌC CỦA 1 KHÓA HỌC
 * GET /api/v1/instructor/courses/:courseId/lessons
 */
export const getCourseLessons = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const [lessons] = await db.query(
      `SELECT id, course_id, section_name, title, video_url, content, is_free_preview, order_index
       FROM lessons
       WHERE course_id = ?
       ORDER BY order_index ASC, id ASC`,
      [courseId]
    );

    return res.status(200).json({ success: true, data: lessons });
  } catch (error) {
    next(error);
  }
};

/**
 * THÊM BÀI HỌC VÀO KHÓA HỌC
 * POST /api/v1/instructor/courses/:courseId/lessons
 */
export const createLesson = async (req, res, next) => {
  try {
    const instructorId = req.user.id;
    const { courseId } = req.params;
    const {
      section_name = 'Chương 1: Tổng quan',
      title,
      video_url = '',
      content = '',
      is_free_preview = false,
      order_index = 1,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên bài học' });
    }

    const [courses] = await db.query(
      'SELECT id FROM courses WHERE id = ? AND (instructor_id = ? OR ? = "admin")',
      [courseId, instructorId, req.user.role]
    );
    if (courses.length === 0) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền thêm bài học vào khóa học này' });
    }

    const [result] = await db.query(
      `INSERT INTO lessons (course_id, section_name, title, video_url, content, is_free_preview, order_index)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        section_name.trim(),
        title.trim(),
        video_url.trim(),
        content.trim(),
        is_free_preview ? 1 : 0,
        Number(order_index) || 1,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Đã thêm bài học mới',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * CẬP NHẬT BÀI HỌC
 * PUT /api/v1/instructor/lessons/:lessonId
 */
export const updateLesson = async (req, res, next) => {
  try {
    const { lessonId } = req.params;
    const { section_name, title, video_url, content, is_free_preview, order_index } = req.body;

    const [rows] = await db.query(
      `SELECT l.*, c.instructor_id
       FROM lessons l
       JOIN courses c ON l.course_id = c.id
       WHERE l.id = ?`,
      [lessonId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài học' });
    }
    const cur = rows[0];
    if (Number(cur.instructor_id) !== Number(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa bài học này' });
    }

    await db.query(
      `UPDATE lessons
       SET section_name = ?, title = ?, video_url = ?, content = ?, is_free_preview = ?, order_index = ?
       WHERE id = ?`,
      [
        section_name?.trim() || cur.section_name,
        title?.trim() || cur.title,
        video_url !== undefined ? video_url.trim() : cur.video_url,
        content !== undefined ? content.trim() : cur.content,
        is_free_preview !== undefined ? (is_free_preview ? 1 : 0) : cur.is_free_preview,
        order_index !== undefined ? Number(order_index) : cur.order_index,
        lessonId,
      ]
    );

    return res.status(200).json({ success: true, message: 'Cập nhật bài học thành công' });
  } catch (error) {
    next(error);
  }
};

/**
 * XÓA BÀI HỌC
 * DELETE /api/v1/instructor/lessons/:lessonId
 */
export const deleteLesson = async (req, res, next) => {
  try {
    const { lessonId } = req.params;
    const [rows] = await db.query(
      `SELECT l.id, c.instructor_id
       FROM lessons l
       JOIN courses c ON l.course_id = c.id
       WHERE l.id = ?`,
      [lessonId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bài học' });
    }
    if (Number(rows[0].instructor_id) !== Number(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa bài học này' });
    }

    await db.query('DELETE FROM lessons WHERE id = ?', [lessonId]);
    return res.status(200).json({ success: true, message: 'Đã xóa bài học' });
  } catch (error) {
    next(error);
  }
};

/**
 * DANH SÁCH HỌC VIÊN ĐANG HỌC CÁC KHÓA CỦA GIẢNG VIÊN
 * GET /api/v1/instructor/students
 */
export const getInstructorStudents = async (req, res, next) => {
  try {
    const instructorId = req.user.id;
    const { courseId, search } = req.query;

    let sql = `
      SELECT e.id, e.progress_percent, e.current_lesson_title, e.certificate_code, e.enrolled_at,
             u.id AS student_id, u.name AS student_name, u.email AS student_email,
             c.id AS course_id, c.title AS course_title
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN users u ON e.user_id = u.id
      WHERE c.instructor_id = ?
    `;
    const params = [instructorId];

    if (courseId && courseId !== 'all') {
      sql += ' AND c.id = ?';
      params.push(Number(courseId));
    }

    if (search && search.trim()) {
      sql += ' AND (u.name LIKE ? OR u.email LIKE ? OR c.title LIKE ?)';
      const kw = `%${search.trim()}%`;
      params.push(kw, kw, kw);
    }

    sql += ' ORDER BY e.updated_at DESC';

    const [students] = await db.query(sql, params);
    const [courses] = await db.query(
      'SELECT id, title FROM courses WHERE instructor_id = ? ORDER BY id DESC',
      [instructorId]
    );

    return res.status(200).json({
      success: true,
      data: { students, courses },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * LỊCH HỌC CỦA HỌC VIÊN THUỘC KHÓA HỌC GIẢNG VIÊN PHỤ TRÁCH
 * GET /api/v1/instructor/schedules
 */
export const getInstructorSchedules = async (req, res, next) => {
  try {
    const instructorId = req.user.id;
    const [schedules] = await db.query(
      `SELECT DISTINCT s.id, s.user_id, s.course_id, s.course_title, s.day_of_week,
              s.start_time, s.end_time, s.type, s.note, s.is_completed,
              u.name AS student_name, u.email AS student_email
       FROM study_schedules s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN courses c ON s.course_id = c.id
       WHERE c.instructor_id = ?
          OR s.user_id IN (
            SELECT e.user_id FROM enrollments e
            JOIN courses c2 ON e.course_id = c2.id
            WHERE c2.instructor_id = ?
          )
       ORDER BY CASE WHEN s.day_of_week = 0 THEN 7 ELSE s.day_of_week END ASC, s.start_time ASC`,
      [instructorId, instructorId]
    );

    return res.status(200).json({ success: true, data: schedules });
  } catch (error) {
    next(error);
  }
};

/**
 * GIẢNG VIÊN TẠO LỊCH HƯỚNG DẪN / LỊCH HỌC CHO HỌC VIÊN
 * POST /api/v1/instructor/schedules
 */
export const createInstructorSchedule = async (req, res, next) => {
  try {
    const {
      user_id,
      course_id,
      course_title,
      day_of_week = 1,
      start_time = '19:30',
      end_time = '21:00',
      type = 'live',
      note = '',
    } = req.body;

    if (!user_id || !course_title) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn học viên và nhập tên buổi học',
      });
    }

    const slug = course_title.trim().toLowerCase().replace(/\s+/g, '-');
    const [result] = await db.query(
      `INSERT INTO study_schedules (user_id, course_id, course_title, course_slug, day_of_week, start_time, end_time, type, note, is_completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        Number(user_id),
        course_id || null,
        course_title.trim(),
        slug,
        Number(day_of_week),
        start_time.trim(),
        end_time.trim(),
        type.trim(),
        note.trim(),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Đã tạo lịch dạy / nhắc học cho học viên',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
};
