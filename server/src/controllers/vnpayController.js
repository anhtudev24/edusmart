import db from '../config/db.js';
import { createVnpayPaymentUrl, verifyVnpaySignature } from '../services/vnpayService.js';

/**
 * TẠO ĐƠN HÀNG PENDING & LẤY LINK THANH TOÁN VNPAY
 * POST /api/v1/orders/vnpay/create
 */
export const createVnpayOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { course_id } = req.body;

    if (!course_id) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp mã khóa học (course_id)' });
    }

    const [courses] = await db.query('SELECT id, title, price FROM courses WHERE id = ?', [course_id]);
    if (!courses || courses.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khóa học yêu cầu' });
    }

    const course = courses[0];
    const amount = Number(course.price) || 0;
    const orderCode = `DH${Date.now().toString().slice(-8)}`; //sinh mã đơn hàng dựa trên timestamp
    const transactionCode = `VNP-${Math.floor(100000 + Math.random() * 900000)}`;

    // Lưu đơn hàng ở trạng thái pending chờ VNPay xác nhận
    await db.query(
      `INSERT INTO orders (order_code, user_id, course_id, total_amount, transaction_code, payment_gateway, status)
       VALUES (?, ?, ?, ?, ?, 'VNPay', 'pending')`,
      [orderCode, userId, course_id, amount, transactionCode]
    );

    const ipAddr =
      req.headers['x-forwarded-for']?.split(',')[0] ||
      req.socket?.remoteAddress ||
      '127.0.0.1';

    const { paymentUrl, isSandboxDemo } = createVnpayPaymentUrl({ //gọi hàm tạo URL thanh toán VNPay từ service
      orderCode,
      amount,
      orderInfo: `Thanh toan khoa hoc ${course.title}`,
      ipAddr: ipAddr === '::1' ? '127.0.0.1' : ipAddr,
    });

    return res.status(200).json({
      success: true,
      data: {
        paymentUrl,
        orderCode,
        amount,
        isSandboxDemo,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * XỬ LÝ KẾT QUẢ VNPAY RETURN & KÍCH HOẠT KHÓA HỌC
 * GET /api/v1/orders/vnpay/return
 */
export const handleVnpayReturn = async (req, res, next) => {
  try {
    const query = req.query;
    const isValid = verifyVnpaySignature(query);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Chữ ký xác thực VNPay không hợp lệ',
      });
    }

    const orderCode = query.vnp_TxnRef;
    const responseCode = query.vnp_ResponseCode;
    const vnpTransactionNo = query.vnp_TransactionNo || `VNP-${Date.now()}`;

    const [orders] = await db.query(
      `SELECT o.*, c.title AS course_title, c.slug AS course_slug
       FROM orders o
       LEFT JOIN courses c ON o.course_id = c.id
       WHERE o.order_code = ?
       LIMIT 1`,
      [orderCode]
    );

    if (!orders || orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng tương ứng',
      });
    }

    const order = orders[0];

    if (responseCode === '00') {
      if (order.status !== 'completed') {
        await db.query(
          `UPDATE orders SET status = 'completed', transaction_code = ? WHERE id = ?`,
          [vnpTransactionNo, order.id]
        );

        // Kích hoạt khóa học cho học viên nếu chưa ghi danh
        const [existingEnr] = await db.query(
          'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?',
          [order.user_id, order.course_id]
        );
        if (!existingEnr || existingEnr.length === 0) {
          await db.query(
            `INSERT INTO enrollments (user_id, course_id, progress_percent, current_lesson_title)
             VALUES (?, ?, 0.00, 'Bắt đầu bài học đầu tiên')`,
            [order.user_id, order.course_id]
          );
          await db.query('UPDATE courses SET students_count = students_count + 1 WHERE id = ?', [
            order.course_id,
          ]);
        }

        try {
          await db.query(
            `INSERT INTO notifications (user_id, title, message)
             VALUES (?, 'Thanh toán VNPay thành công', ?)`,
            [
              order.user_id,
              `Đơn hàng ${orderCode} (${order.course_title}) đã thanh toán thành công qua VNPay.`,
            ]
          );
        } catch {
          // bỏ qua lỗi thông báo
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Thanh toán VNPay thành công! Khóa học đã được kích hoạt.',
        data: {
          status: 'completed',
          orderCode,
          transactionCode: vnpTransactionNo,
          amount: Number(order.total_amount || 0),
          courseTitle: order.course_title,
          courseSlug: order.course_slug,
          responseCode,
        },
      });
    }

    // Giao dịch bị hủy hoặc thất bại
    await db.query(`UPDATE orders SET status = 'failed' WHERE id = ?`, [order.id]);

    return res.status(200).json({
      success: false,
      message: 'Giao dịch VNPay không thành công hoặc đã bị hủy.',
      data: {
        status: 'failed',
        orderCode,
        courseTitle: order.course_title,
        courseSlug: order.course_slug,
        responseCode,
      },
    });
  } catch (error) {
    next(error);
  }
};
