import crypto from 'crypto';

/**
 * Sắp xếp và encode tham số theo đúng chuẩn tài liệu VNPay
 */
const sortObject = (obj) => {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
      sorted[key] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
    }
  }
  return sorted;
};

const formatDateVnp = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
};

export const isVnpayConfigured = () => {
  return Boolean(process.env.VNP_TMN_CODE?.trim() && process.env.VNP_HASH_SECRET?.trim());
};

/**
 * Tạo URL thanh toán VNPay chuẩn HMAC-SHA512
 */
export const createVnpayPaymentUrl = ({
  orderCode,
  amount,
  orderInfo,
  ipAddr = '127.0.0.1',
}) => {
  const returnUrl =
    process.env.VNP_RETURN_URL || 'http://localhost:5173/payment/vnpay-return';

  // Nếu chưa cấu hình Sandbox Key trong .env -> chuyển sang trang Cổng thanh toán VNPay mô phỏng
  if (!isVnpayConfigured()) {
    const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
    const demoParams = new URLSearchParams({
      vnp_TxnRef: orderCode,
      vnp_Amount: String(Math.round(amount * 100)),
      vnp_OrderInfo: orderInfo,
      demo: '1',
    });
    return {
      paymentUrl: `${clientOrigin}/payment/vnpay-checkout?${demoParams.toString()}`,
      isSandboxDemo: true,
    };
  }

  const tmnCode = process.env.VNP_TMN_CODE.trim();
  const secretKey = process.env.VNP_HASH_SECRET.trim();
  const vnpUrl =
    process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';

  const vnpParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: orderCode,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(amount * 100), // VNPay nhân 100
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: formatDateVnp(new Date()),
  };

  const sortedParams = sortObject(vnpParams);
  const signData = Object.entries(sortedParams)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  const finalUrl = `${vnpUrl}?${signData}&vnp_SecureHash=${signed}`;
  return {
    paymentUrl: finalUrl,
    isSandboxDemo: false,
  };
};

/**
 * Xác thực chữ ký VNPay trả về (Return URL / IPN)
 */
export const verifyVnpaySignature = (query) => {
  // Cho phép luồng demo khi chưa gắn Sandbox Key
  if (query.demo === '1' && !isVnpayConfigured()) {
    return true;
  }

  const secretKey = process.env.VNP_HASH_SECRET?.trim();
  if (!secretKey) return false;

  const vnpParams = { ...query };
  const secureHash = vnpParams.vnp_SecureHash;
  delete vnpParams.vnp_SecureHash;
  delete vnpParams.vnp_SecureHashType;

  const sortedParams = sortObject(vnpParams);
  const signData = Object.entries(sortedParams)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  return secureHash === signed;
};
