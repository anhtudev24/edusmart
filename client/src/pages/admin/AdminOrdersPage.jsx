import React, { useEffect, useState } from 'react';
import api from '../../services/api';

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/orders');
      setOrders(res.data || []);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể tải danh sách đơn hàng' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await api.put(`/admin/orders/${orderId}/status`, { status: nextStatus });
      setMessage({ type: 'success', text: 'Đã cập nhật trạng thái đơn hàng' });
      fetchOrders();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Cập nhật thất bại' });
    }
  };

  const filtered = orders.filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter));

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Đơn hàng & Doanh thu</h1>
          <p className="admin-page-desc">Theo dõi giao dịch thanh toán và cập nhật trạng thái kích hoạt khóa học</p>
        </div>
      </div>

      {message.text && (
        <div className={`admin-alert admin-alert--${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
        </div>
      )}

      <div className="admin-card">
        <div className="admin-card__header">
          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="completed">Thành công</option>
            <option value="pending">Chờ xử lý</option>
            <option value="failed">Thất bại</option>
          </select>
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{filtered.length}</strong> đơn hàng</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải đơn hàng...</div>
          ) : filtered.length === 0 ? (
            <div className="admin-empty">Chưa có đơn hàng nào</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Học viên</th>
                  <th>Khóa học</th>
                  <th>Số tiền</th>
                  <th>Cổng TT</th>
                  <th>Ngày tạo</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.order_code}</strong></td>
                    <td>
                      <div><strong>{o.student_name || 'N/A'}</strong></div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{o.student_email}</div>
                    </td>
                    <td>{o.course_title || 'N/A'}</td>
                    <td><strong>{Number(o.total_amount || 0).toLocaleString('vi-VN')} đ</strong></td>
                    <td>{o.payment_gateway || 'VNPay'}</td>
                    <td>{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                    <td>
                      <select
                        className="admin-select"
                        style={{ padding: '5px 8px', fontSize: 13 }}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value)}
                      >
                        <option value="completed">Thành công</option>
                        <option value="pending">Chờ xử lý</option>
                        <option value="failed">Thất bại</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOrdersPage;
