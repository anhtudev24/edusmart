import bcrypt from 'bcryptjs';
import db from '../../config/db.js';

/**
 * LẤY DANH SÁCH NGƯỜI DÙNG / HỌC VIÊN
 * GET /api/v1/admin/students
 */
export const getAllUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;

    let sql = `
      SELECT 
        u.id, u.name, u.email, u.role, u.avatar, u.created_at,
        (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = u.id) AS enrolled_courses_count,
        (SELECT COUNT(*) FROM study_schedules s WHERE s.user_id = u.id) AS schedules_count
      FROM users u
      WHERE 1=1
    `;
    const params = [];

    if (role && role !== 'all') {
      sql += ' AND u.role = ?';
      params.push(role);
    }

    if (search && search.trim()) {
      sql += ' AND (u.name LIKE ? OR u.email LIKE ?)';
      const keyword = `%${search.trim()}%`;
      params.push(keyword, keyword);
    }

    sql += ' ORDER BY u.id DESC';

    const [rows] = await db.query(sql, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * TẠO TÀI KHOẢN HỌC VIÊN / GIẢNG VIÊN / ADMIN
 * POST /api/v1/admin/students
 */
export const createUser = async (req, res, next) => {
  try {
    const { name, email, password = '123456', role = 'student' } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên và email',
      });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [trimmedEmail]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email này đã tồn tại trong hệ thống',
      });
    }

    const validRoles = ['student', 'instructor', 'admin'];
    const assignedRole = validRoles.includes(role) ? role : 'student';

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const [result] = await db.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name.trim(), trimmedEmail, passwordHash, assignedRole]
    );

    return res.status(201).json({
      success: true,
      message: 'Tạo tài khoản thành công',
      data: {
        id: result.insertId,
        name: name.trim(),
        email: trimmedEmail,
        role: assignedRole,
        enrolled_courses_count: 0,
        schedules_count: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * CẬP NHẬT THÔNG TIN / PHÂN QUYỀN NGƯỜI DÙNG
 * PUT /api/v1/admin/students/:id
 */
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, password } = req.body;

    const [rows] = await db.query('SELECT id, name, email, role FROM users WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    const current = rows[0];
    const nextName = name?.trim() || current.name;
    const nextEmail = email?.trim().toLowerCase() || current.email;
    const validRoles = ['student', 'instructor', 'admin'];
    const nextRole = validRoles.includes(role) ? role : current.role;

    if (nextEmail !== current.email) {
      const [dup] = await db.query('SELECT id FROM users WHERE email = ? AND id != ?', [nextEmail, id]);
      if (dup.length > 0) {
        return res.status(400).json({ success: false, message: 'Email đã được tài khoản khác sử dụng' });
      }
    }

    if (password && password.trim().length >= 6) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password.trim(), salt);
      await db.query(
        'UPDATE users SET name = ?, email = ?, role = ?, password = ? WHERE id = ?',
        [nextName, nextEmail, nextRole, passwordHash, id]
      );
    } else {
      await db.query(
        'UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?',
        [nextName, nextEmail, nextRole, id]
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật người dùng thành công',
      data: { id: Number(id), name: nextName, email: nextEmail, role: nextRole },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * XÓA NGƯỜI DÙNG
 * DELETE /api/v1/admin/students/:id
 */
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tự xóa tài khoản Admin đang đăng nhập',
      });
    }

    const [result] = await db.query('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã xóa tài khoản người dùng',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * XEM DANH SÁCH KHÓA HỌC ĐÃ ĐĂNG KÝ CỦA 1 HỌC VIÊN
 * GET /api/v1/admin/students/:id/enrollments
 */
export const getStudentEnrollments = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query(
      `SELECT e.id, e.progress_percent, e.current_lesson_title, e.certificate_code, e.enrolled_at,
              c.id AS course_id, c.title AS course_title, c.slug AS course_slug
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       WHERE e.user_id = ?
       ORDER BY e.updated_at DESC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};
