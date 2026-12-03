import jwt from 'jsonwebtoken';

/**
 * Middleware xác thực JWT token
 * Kiểm tra header Authorization: Bearer <token>
 */
export const authenticate = (req, res, next) => {
  // 1. Kiểm tra xem người dùng có gửi kèm Token trong Header không
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Vui lòng đăng nhập để thực hiện chức năng này',
    });
  }

  //Tách lấy token
  const token = authHeader.split(' ')[1];

  try {
    const secret = process.env.JWT_SECRET || 'datn_super_secret_jwt_key_2026_f8';
    // kiểm tra có verify không, nếu có thì giải mã
    const decoded = jwt.verify(token, secret);
    //gán thông tin user vừa giải mã vào request
    req.user = decoded; 
    //Ok thì mới chạy hàm tiếp theo ở Routes
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
    });
  }
};

/**
 * Middleware phân quyền theo vai trò (Role-Based Access Control)
 * @param  {...string} allowedRoles - Danh sách role được phép truy cập (vd: 'admin', 'instructor')
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Vui lòng đăng nhập để thực hiện chức năng này',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền truy cập chức năng này',
      });
    }

    next();
  };
};

 