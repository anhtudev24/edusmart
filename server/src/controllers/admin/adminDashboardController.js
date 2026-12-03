import db from '../../config/db.js';

/**
 * THỐNG KÊ TỔNG QUAN HỆ THỐNG CHO ADMIN
 * GET /api/v1/admin/stats
 */
export const getAdminStats = async (req, res, next) => {
  try {
    const [[studentCount]] = await db.query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'student'"
    );
    const [[instructorCount]] = await db.query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'instructor'"
    );
    const [[adminCount]] = await db.query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'admin'"
    );
    const [[courseCount]] = await db.query('SELECT COUNT(*) AS total FROM courses');
    const [[orderStats]] = await db.query(
      `SELECT 
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) AS total_revenue
       FROM orders`
    );
    const [[scheduleCount]] = await db.query('SELECT COUNT(*) AS total FROM study_schedules');
    const [[enrollmentCount]] = await db.query('SELECT COUNT(*) AS total FROM enrollments');

    const [recentOrders] = await db.query(
      `SELECT o.id, o.order_code, o.total_amount, o.status, o.payment_gateway, o.created_at,
              u.name AS student_name, u.email AS student_email,
              c.title AS course_title
       FROM orders o
       LEFT JOIN users u ON o.user_id = u.id
       LEFT JOIN courses c ON o.course_id = c.id
       ORDER BY o.created_at DESC
       LIMIT 5`
    );

    const [recentUsers] = await db.query(
      `SELECT id, name, email, role, avatar, created_at
       FROM users
       ORDER BY id DESC
       LIMIT 5`
    );

    // Dữ liệu biểu đồ 1: Doanh thu & đơn hàng theo tháng (6 tháng gần nhất có dữ liệu hoặc 6 tháng qua)
    const [revenueRows] = await db.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym,
              DATE_FORMAT(created_at, '%m/%Y') AS label,
              COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) AS revenue,
              COUNT(*) AS orders_count
       FROM orders
       GROUP BY ym, label
       ORDER BY ym DESC
       LIMIT 6`
    );

    // Dữ liệu biểu đồ 2: Phân bố lịch học theo thứ trong tuần
    const [scheduleRows] = await db.query(
      `SELECT day_of_week,
              COUNT(*) AS total,
              SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) AS completed
       FROM study_schedules
       GROUP BY day_of_week`
    );

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          students: Number(studentCount?.total || 0),
          instructors: Number(instructorCount?.total || 0),
          admins: Number(adminCount?.total || 0),
          courses: Number(courseCount?.total || 0),
          orders: Number(orderStats?.total_orders || 0),
          revenue: Number(orderStats?.total_revenue || 0),
          schedules: Number(scheduleCount?.total || 0),
          enrollments: Number(enrollmentCount?.total || 0),
        },
        charts: {
          revenueByMonth: revenueRows.reverse().map((r) => ({
            label: r.label,
            revenue: Number(r.revenue || 0),
            ordersCount: Number(r.orders_count || 0),
          })),
          schedulesByDay: scheduleRows.map((r) => ({
            dayOfWeek: Number(r.day_of_week),
            total: Number(r.total || 0),
            completed: Number(r.completed || 0),
          })),
        },
        recentOrders,
        recentUsers,
      },
    });
  } catch (error) {
    next(error);
  }
};
