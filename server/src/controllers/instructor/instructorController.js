import db from '../../config/db.js';

/**
 * LẤY THỐNG KÊ & KHÓA HỌC CỦA GIẢNG VIÊN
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
      `SELECT e.id, e.progress_percent, e.enrolled_at,
              u.id AS student_id, u.name AS student_name, u.email AS student_email,
              c.title AS course_title
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       JOIN users u ON e.user_id = u.id
       WHERE c.instructor_id = ?
       ORDER BY e.updated_at DESC
       LIMIT 20`,
      [instructorId]
    );

    return res.status(200).json({
      success: true,
      data: {
        courses,
        students,
        stats: {
          totalCourses: courses.length,
          totalStudents: students.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
