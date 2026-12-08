import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../services/api';

const VnpayReturnPage = () => {
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/orders/vnpay/return${location.search}`); //nhận query params từ URL
        setResult(res);
      } catch (err) {
        setError(err?.message || 'Xác thực giao dịch VNPay thất bại');
      } finally {
        setLoading(false);
      }
    };

    if (location.search) {
      verifyPayment();
    } else {
      setLoading(false);
      setError('Không tìm thấy thông tin giao dịch VNPay.');
    }
  }, [location.search]);

  const isSuccess = result?.success && result?.data?.status === 'completed';
  const info = result?.data || {};

  return (
    <div style={{ maxWidth: 560, margin: '48px auto', padding: '0 16px' }}>
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          padding: 32,
          textAlign: 'center',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.06)',
        }}
      >
        {loading ? (
          <>
            <h2 style={{ marginBottom: 8 }}>Đang xác thực giao dịch VNPay...</h2>
            <p style={{ color: '#64748b' }}>Vui lòng không đóng trình duyệt trong giây lát.</p>
          </>
        ) : error || !isSuccess ? (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
            <h2 style={{ color: '#dc2626', marginBottom: 8 }}>Thanh toán chưa thành công</h2>
            <p style={{ color: '#64748b', marginBottom: 24 }}>
              {error || result?.message || 'Giao dịch đã bị hủy hoặc xảy ra lỗi.'}
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              {info.courseSlug && (
                <Link
                  to={`/courses/${info.courseSlug}`}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 10,
                    background: '#7c3aed',
                    color: '#fff',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                >
                  Thử thanh toán lại
                </Link>
              )}
              <Link
                to="/"
                style={{
                  padding: '10px 18px',
                  borderRadius: 10,
                  background: '#f1f5f9',
                  color: '#334155',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                Về trang chủ
              </Link>
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <h2 style={{ color: '#16a34a', marginBottom: 8 }}>Thanh toán VNPay thành công!</h2>
            <p style={{ color: '#475569', marginBottom: 20 }}>
              Khóa học <strong>{info.courseTitle}</strong> đã được kích hoạt vào tài khoản của bạn.
            </p>

            <div
              style={{
                background: '#f8fafc',
                borderRadius: 12,
                padding: 16,
                textAlign: 'left',
                fontSize: 14,
                marginBottom: 24,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div>Mã đơn hàng: <strong>{info.orderCode}</strong></div>
              <div>Mã giao dịch VNPay: <strong>{info.transactionCode}</strong></div>
              <div>Số tiền: <strong>{Number(info.amount || 0).toLocaleString('vi-VN')} đ</strong></div>
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link
                to={info.courseSlug ? `/learning/${info.courseSlug}` : '/khoa-hoc-cua-toi'}
                style={{
                  padding: '11px 20px',
                  borderRadius: 10,
                  background: '#7c3aed',
                  color: '#fff',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                Vào học ngay
              </Link>
              <Link
                to="/my-orders"
                style={{
                  padding: '11px 20px',
                  borderRadius: 10,
                  background: '#f1f5f9',
                  color: '#334155',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                Xem đơn hàng
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VnpayReturnPage;
