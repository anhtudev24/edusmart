import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const WEEK_DAYS = [
  { day: 1, label: 'T2' },
  { day: 2, label: 'T3' },
  { day: 3, label: 'T4' },
  { day: 4, label: 'T5' },
  { day: 5, label: 'T6' },
  { day: 6, label: 'T7' },
  { day: 0, label: 'CN' },
];

const formatShortMoney = (val) => {
  if (!val) return '0đ';
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}tr`;
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return `${val}đ`;
};

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/stats');
        setStats(res.data);
      } catch (err) {
        setError(err?.message || 'Không thể tải dữ liệu thống kê');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return <div className="admin-empty">Đang tải dữ liệu tổng quan...</div>;
  }

  if (error) {
    return <div className="admin-alert admin-alert--error">{error}</div>;
  }

  const counts = stats?.counts || {};
  const recentOrders = stats?.recentOrders || [];
  const recentUsers = stats?.recentUsers || [];
  const revenueByMonth = stats?.charts?.revenueByMonth || [];
  const schedulesByDay = stats?.charts?.schedulesByDay || [];

  const maxRevenue = Math.max(...revenueByMonth.map((m) => m.revenue), 1);

  const scheduleWeekData = WEEK_DAYS.map((d) => {
    const found = schedulesByDay.find((s) => s.dayOfWeek === d.day);
    return {
      label: d.label,
      total: found ? found.total : 0,
      completed: found ? found.completed : 0,
    };
  });
  const maxSchedule = Math.max(...scheduleWeekData.map((d) => d.total), 1);

  // Donut chart cơ cấu người dùng
  const roleSegments = [
    { label: 'Học viên', value: counts.students || 0, color: '#3b82f6' },
    { label: 'Giảng viên', value: counts.instructors || 0, color: '#9333ea' },
    { label: 'Admin', value: counts.admins || 0, color: '#f97316' },
  ];
  const totalUsers = roleSegments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Tổng quan hệ thống</h1>
          <p className="admin-page-desc">Theo dõi nhanh số liệu học viên, lịch học, khóa học và doanh thu</p>
        </div>
        <div className="admin-toolbar">
          <Link to="/admin/students" className="admin-btn admin-btn--secondary">
            + Quản lý học viên
          </Link>
          <Link to="/admin/schedules" className="admin-btn admin-btn--primary">
            + Quản lý lịch học
          </Link>
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Học viên</div>
            <div className="admin-stat-card__value">{counts.students || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-blue">👨‍🎓</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Giảng viên</div>
            <div className="admin-stat-card__value">{counts.instructors || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-purple">👩‍🏫</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Khóa học</div>
            <div className="admin-stat-card__value">{counts.courses || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-orange">📚</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Lịch học đã tạo</div>
            <div className="admin-stat-card__value">{counts.schedules || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-teal">📅</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Tổng doanh thu</div>
            <div className="admin-stat-card__value">
              {Number(counts.revenue || 0).toLocaleString('vi-VN')} đ
            </div>
          </div>
          <div className="admin-stat-card__icon icon-green">💰</div>
        </div>
      </div>

      {/* 3 Biểu đồ trực quan */}
      <div className="admin-charts-grid">
        {/* Biểu đồ 1: Doanh thu theo tháng */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card__header">
            <h3 className="admin-card__title">Doanh thu theo tháng</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>6 tháng gần nhất</span>
          </div>
          <div className="admin-chart-body">
            {revenueByMonth.length === 0 ? (
              <div className="admin-empty">Chưa có dữ liệu doanh thu</div>
            ) : (
              <div className="bar-chart">
                {revenueByMonth.map((m) => {
                  const pct = Math.max(8, Math.round((m.revenue / maxRevenue) * 100));
                  return (
                    <div key={m.label} className="bar-chart__col" title={`${m.label}: ${m.revenue.toLocaleString('vi-VN')} đ (${m.ordersCount} đơn)`}>
                      <span className="bar-chart__value">{formatShortMoney(m.revenue)}</span>
                      <div className="bar-chart__bar" style={{ height: `${pct}%` }} />
                      <span className="bar-chart__label">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Biểu đồ 2: Phân bố lịch học trong tuần */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card__header">
            <h3 className="admin-card__title">Lịch học theo thứ</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>Số buổi học</span>
          </div>
          <div className="admin-chart-body">
            <div className="bar-chart">
              {scheduleWeekData.map((d) => {
                const pct = d.total > 0 ? Math.max(10, Math.round((d.total / maxSchedule) * 100)) : 4;
                return (
                  <div key={d.label} className="bar-chart__col" title={`${d.label}: ${d.total} buổi (${d.completed} hoàn thành)`}>
                    <span className="bar-chart__value">{d.total}</span>
                    <div
                      className="bar-chart__bar bar-chart__bar--teal"
                      style={{ height: `${pct}%`, opacity: d.total > 0 ? 1 : 0.25 }}
                    />
                    <span className="bar-chart__label">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Biểu đồ 3: Cơ cấu tài khoản */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card__header">
            <h3 className="admin-card__title">Cơ cấu người dùng</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>Theo vai trò</span>
          </div>
          <div className="admin-chart-body">
            <div className="donut-wrap">
              <div className="donut-svg-box">
                <svg width="156" height="156" viewBox="0 0 156 156">
                  <circle cx="78" cy="78" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="18" />
                  {roleSegments.map((seg) => {
                    const segLength = (seg.value / totalUsers) * circumference;
                    const dashArray = `${segLength} ${circumference - segLength}`;
                    const dashOffset = -accumulatedOffset;
                    accumulatedOffset += segLength;
                    return (
                      <circle
                        key={seg.label}
                        cx="78"
                        cy="78"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="18"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 78 78)"
                      />
                    );
                  })}
                </svg>
                <div className="donut-center">
                  <span className="donut-center__num">{roleSegments.reduce((s, x) => s + x.value, 0)}</span>
                  <span className="donut-center__sub">Tài khoản</span>
                </div>
              </div>

              <div className="donut-legend">
                {roleSegments.map((seg) => (
                  <div key={seg.label} className="donut-legend__item">
                    <div className="donut-legend__left">
                      <span className="donut-legend__dot" style={{ background: seg.color }} />
                      <span>{seg.label}</span>
                    </div>
                    <strong>{seg.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bảng dữ liệu gần đây */}
      <div className="admin-grid-2">
        <div className="admin-card">
          <div className="admin-card__header">
            <h3 className="admin-card__title">Người dùng mới nhất</h3>
            <Link to="/admin/students" className="admin-btn admin-btn--sm admin-btn--secondary">
              Xem tất cả
            </Link>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                </tr>
              </thead>
              <tbody>
                {recentUsers.length === 0 ? (
                  <tr><td colSpan={3} className="admin-empty">Chưa có dữ liệu</td></tr>
                ) : (
                  recentUsers.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`admin-badge badge-${u.role}`}>
                          {u.role === 'admin' ? 'Admin' : u.role === 'instructor' ? 'Giảng viên' : 'Học viên'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card__header">
            <h3 className="admin-card__title">Đơn hàng gần đây</h3>
            <Link to="/admin/orders" className="admin-btn admin-btn--sm admin-btn--secondary">
              Xem tất cả
            </Link>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Học viên</th>
                  <th>Số tiền</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 ? (
                  <tr><td colSpan={4} className="admin-empty">Chưa có đơn hàng</td></tr>
                ) : (
                  recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td><strong>{o.order_code}</strong></td>
                      <td>{o.student_name || 'N/A'}</td>
                      <td>{Number(o.total_amount || 0).toLocaleString('vi-VN')} đ</td>
                      <td>
                        <span className={`admin-badge ${o.status === 'completed' ? 'badge-success' : o.status === 'pending' ? 'badge-warning' : 'badge-danger'}`}>
                          {o.status === 'completed' ? 'Thành công' : o.status === 'pending' ? 'Chờ xử lý' : 'Thất bại'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
