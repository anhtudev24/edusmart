import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const VnpayGatewayPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);

  const txnRef = params.get('vnp_TxnRef') || '';
  const amount = Number(params.get('vnp_Amount') || 0) / 100;
  const orderInfo = params.get('vnp_OrderInfo') || 'Thanh toán khóa học Edusmart';

  const [step, setStep] = useState(1); // 1: Nhập thẻ, 2: Nhập mã OTP / Mật khẩu
  const [bankCode, setBankCode] = useState('NCB');
  const [cardNumber, setCardNumber] = useState('9704198526191432198');
  const [cardHolder, setCardHolder] = useState('NGUYEN VAN A');
  const [issueDate, setIssueDate] = useState('07/15');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleNextToOtp = (e) => {
    e.preventDefault();
    setOtp('');
    setOtpError('');
    setStep(2);
  };

  const handlePaySuccess = (e) => {
    e.preventDefault();
    if (otp.trim() !== '123456') {
      setOtpError('Mã OTP không chính xác. Vui lòng thử lại.');
      return;
    }

    const returnParams = new URLSearchParams({
      vnp_TxnRef: txnRef,
      vnp_Amount: String(Math.round(amount * 100)),
      vnp_ResponseCode: '00',
      vnp_TransactionNo: String(Math.floor(10000000 + Math.random() * 89999999)),
      vnp_OrderInfo: orderInfo,
      vnp_BankCode: bankCode,
      demo: '1',
    });
    navigate(`/payment/vnpay-return?${returnParams.toString()}`);
  };

  const handleCancel = () => {
    const returnParams = new URLSearchParams({
      vnp_TxnRef: txnRef,
      vnp_Amount: String(Math.round(amount * 100)),
      vnp_ResponseCode: '24',
      vnp_OrderInfo: orderInfo,
      vnp_BankCode: bankCode,
      demo: '1',
    });
    navigate(`/payment/vnpay-return?${returnParams.toString()}`);
  };

  return (
    <div style={{ maxWidth: 860, margin: '32px auto', padding: '0 16px' }}>
      <div
        style={{
          background: '#fff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          overflow: 'hidden',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
        }}
      >
        {/* Header VNPay */}
        <div
          style={{
            background: '#005baa',
            color: '#fff',
            padding: '16px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                background: '#fff',
                color: '#005baa',
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 6,
                fontSize: 15,
              }}
            >
              VNPAY
            </span>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Cổng thanh toán VNPay (Sandbox Demo)</span>
          </div>
          <div style={{ fontSize: 13 }}>
            Giao dịch hết hạn sau: <strong>{mins}:{secs}</strong>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 24,
            padding: 24,
          }}
        >
          {/* Cột trái: Thông tin đơn hàng */}
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: 20, border: '1px solid #e2e8f0' }}>
            <h3 style={{ marginTop: 0, marginBottom: 16, fontSize: 16, color: '#0f172a' }}>
              Thông tin đơn hàng
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
              <div>
                <div style={{ color: '#64748b', fontSize: 12 }}>Số tiền thanh toán</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#005baa' }}>
                  {amount.toLocaleString('vi-VN')} VND
                </div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: 12 }}>Mã đơn hàng</div>
                <strong>{txnRef || 'N/A'}</strong>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: 12 }}>Nội dung thanh toán</div>
                <div>{orderInfo}</div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: 12 }}>Nhà cung cấp</div>
                <strong>Edusmart E-Learning</strong>
              </div>
            </div>
          </div>

          {/* Cột phải: Bước 1 Nhập thẻ / Bước 2 Nhập OTP */}
          {step === 1 ? (
            <form onSubmit={handleNextToOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#0f172a' }}>
                Bước 1/2: Nhập thông tin thẻ nội địa
              </h3>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Ngân hàng
                </label>
                <select
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                >
                  <option value="NCB">Ngân hàng NCB (Thẻ test mặc định)</option>
                  <option value="VIETCOMBANK">Vietcombank</option>
                  <option value="TECHCOMBANK">Techcombank</option>
                  <option value="BIDV">BIDV</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Số thẻ
                </label>
                <input
                  type="text"
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Tên chủ thẻ
                  </label>
                  <input
                    type="text"
                    required
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                    Ngày phát hành
                  </label>
                  <input
                    type="text"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={handleCancel}
                  style={{
                    flex: 1,
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    color: '#334155',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Hủy giao dịch
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1.4,
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#005baa',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Tiếp tục
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handlePaySuccess} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: '#0f172a' }}>
                Bước 2/2: Xác thực mã OTP / Mật khẩu giao dịch
              </h3>

              <div style={{ fontSize: 13, color: '#475569', background: '#eff6ff', padding: 12, borderRadius: 8 }}>
                Ngân hàng <strong>{bankCode}</strong> yêu cầu nhập mã OTP để xác nhận giao dịch.
                {/* <div style={{ marginTop: 4 }}>
                  Mã OTP test Sandbox: <strong>123456</strong>
                </div> */}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Nhập mã OTP
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    setOtpError('');
                  }}
                  placeholder="Nhập mã OTP"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
                {otpError && (
                  <div style={{ color: '#dc2626', fontSize: 12, marginTop: 6 }}>{otpError}</div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  style={{
                    flex: 1,
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    color: '#334155',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1.4,
                    padding: '11px 16px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#005baa',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Xác nhận thanh toán
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default VnpayGatewayPage;
