import db from '../../config/db.js';

/**
 * LẤY DANH SÁCH KHÓA HỌC CHO ADMIN
 * GET /api/v1/admin/courses
 */
export const getAdminCourses = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.title, c.slug, c.description, c.price, c.duration, c.thumbnail,
              c.students_count, c.category_id, c.instructor_id,
              cat.name AS category_name,
              u.name AS instructor_name,
              (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons_count
       FROM courses c
       LEFT JOIN categories cat ON c.category_id = cat.id
       LEFT JOIN users u ON c.instructor_id = u.id
       ORDER BY c.id DESC`
    );

    return res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    next(error);
  }
};

/**
 * LẤY DANH MỤC & GIẢNG VIÊN PHỤC VỤ FORM KHÓA HỌC
 * GET /api/v1/admin/course-meta
 */
export const getCourseMeta = async (req, res, next) => {
  try {
    const [categories] = await db.query('SELECT id, name, slug FROM categories ORDER BY id ASC');
    const [instructors] = await db.query(
      "SELECT id, name, email FROM users WHERE role IN ('instructor', 'admin') ORDER BY id ASC"
    );

    return res.status(200).json({
      success: true,
      data: { categories, instructors },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * TẠO KHÓA HỌC MỚI
 * POST /api/v1/admin/courses
 */
export const createAdminCourse = async (req, res, next) => {
  try {
    const { title, slug, description = '', price = 0, duration = '20 giờ', thumbnail = '', category_id, instructor_id } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tên khóa học' });
    }

    const finalSlug = (slug || title)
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
        instructor_id || req.user.id,
        title.trim(),
        `${finalSlug}-${Date.now().toString().slice(-4)}`,
        description.trim(),
        Number(price) || 0,
        duration.trim(),
        thumbnail.trim(),
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Tạo khóa học mới thành công',
      data: { id: result.insertId },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * CẬP NHẬT KHÓA HỌC
 * PUT /api/v1/admin/courses/:id
 */
export const updateAdminCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, price, duration, thumbnail, category_id, instructor_id } = req.body;

    const [rows] = await db.query('SELECT * FROM courses WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học' });
    }
    const cur = rows[0];

    await db.query(
      `UPDATE courses
       SET title = ?, description = ?, price = ?, duration = ?, thumbnail = ?, category_id = ?, instructor_id = ?
       WHERE id = ?`,
      [
        title?.trim() || cur.title,
        description !== undefined ? description.trim() : cur.description,
        price !== undefined ? Number(price) : cur.price,
        duration?.trim() || cur.duration,
        thumbnail !== undefined ? thumbnail.trim() : cur.thumbnail,
        category_id !== undefined ? (category_id || null) : cur.category_id,
        instructor_id !== undefined ? (instructor_id || cur.instructor_id) : cur.instructor_id,
        id,
      ]
    );

    return res.status(200).json({ success: true, message: 'Cập nhật khóa học thành công' });
  } catch (error) {
    next(error);
  }
};

/**
 * XÓA KHÓA HỌC
 * DELETE /api/v1/admin/courses/:id
 */
export const deleteAdminCourse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [result] = await db.query('DELETE FROM courses WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học' });
    }
    return res.status(200).json({ success: true, message: 'Đã xóa khóa học' });
  } catch (error) {
    next(error);
  }
};

/**
 * LẤY TẤT CẢ ĐƠN HÀNG HỆ THỐNG
 * GET /api/v1/admin/orders
 */
export const getAdminOrders = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT o.id, o.order_code, o.total_amount, o.transaction_code, o.payment_gateway, o.status, o.created_at,
              u.name AS student_name, u.email AS student_email,
              c.title AS course_title
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       LEFT JOIN courses c ON o.course_id = c.id
       ORDER BY o.created_at DESC`
    );

    return res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    next(error);
  }
};

/**
 * CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG
 * PUT /api/v1/admin/orders/:id/status
 */
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ['pending', 'completed', 'failed'];
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ' });
    }

    const [result] = await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    }

    return res.status(200).json({ success: true, message: 'Cập nhật trạng thái đơn hàng thành công' });
  } catch (error) {
    next(error);
  }
};
