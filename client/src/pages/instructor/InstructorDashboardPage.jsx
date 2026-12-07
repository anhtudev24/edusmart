import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const InstructorDashboardPage = () => {
  const [data, setData] = useState({ courses: [], students: [], stats: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get('/instructor/dashboard');
        setData(res.data || { courses: [], students: [], stats: {} });
      } catch (err) {
        setError(err?.message || 'Không thể tải dữ liệu giảng viên');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <div className="admin-empty">Đang tải dữ liệu giảng viên...</div>;
  if (error) return <div className="admin-alert admin-alert--error">{error}</div>;

  const courses = data.courses || [];
  const students = data.students || [];
  const stats = data.stats || {};
  const maxEnroll = Math.max(...courses.map((c) => Number(c.active_enrollments || 0)), 1);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Tổng quan giảng dạy</h1>
          <p className="admin-page-desc">Theo dõi các khóa học phụ trách, bài giảng và tiến độ học viên</p>
        </div>
        <div className="admin-toolbar">
          <Link to="/instructor/courses" className="admin-btn instructor-btn-primary">
            + Quản lý khóa học & bài giảng
          </Link>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Khóa học phụ trách</div>
            <div className="admin-stat-card__value">{stats.totalCourses || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-purple">📚</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Tổng bài giảng</div>
            <div className="admin-stat-card__value">{stats.totalLessons || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-orange">🎬</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Lượt học viên đăng ký</div>
            <div className="admin-stat-card__value">{stats.totalStudents || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-blue">👨‍🎓</div>
        </div>

        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Tiến độ trung bình</div>
            <div className="admin-stat-card__value">{stats.avgProgress || 0}%</div>
          </div>
          <div className="admin-stat-card__icon icon-green">📈</div>
        </div>
      </div>

      {courses.length > 0 && (
        <div className="admin-card">
          <div className="admin-card__header">
            <h3 className="admin-card__title">Học viên đăng ký theo khóa học</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>Các khóa học bạn giảng dạy</span>
          </div>
          <div className="admin-chart-body">
            <div className="bar-chart">
              {courses.slice(0, 8).map((c) => {
                const val = Number(c.active_enrollments || 0);
                const pct = val > 0 ? Math.max(12, Math.round((val / maxEnroll) * 100)) : 5;
                return (
                  <div key={c.id} className="bar-chart__col" title={`${c.title}: ${val} học viên`}>
                    <span className="bar-chart__value">{val} HV</span>
                    <div
                      className="bar-chart__bar instructor-bar"
                      style={{ height: `${pct}%`, opacity: val > 0 ? 1 : 0.3 }}
                    />
                    <span className="bar-chart__label" style={{ maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="admin-grid-2">
        <div className="admin-card">
          <div className="admin-card__header">
            <h3 className="admin-card__title">Khóa học của tôi</h3>
            <Link to="/instructor/courses" className="admin-btn admin-btn--sm admin-btn--secondary">
              Chi tiết
            </Link>
          </div>
          <div className="admin-table-wrap">
            {courses.length === 0 ? (
              <div className="admin-empty">Bạn chưa có khóa học nào</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Khóa học</th>
                    <th>Bài học</th>
                    <th>Học viên</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.slice(0, 5).map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.title}</strong></td>
                      <td>{c.total_lessons_count || 0} bài</td>
                      <td>{c.active_enrollments || 0} HV</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="admin-card">
          <div className="admin-card__header">
            <h3 className="admin-card__title">Học viên mới tham gia</h3>
            <Link to="/instructor/students" className="admin-btn admin-btn--sm admin-btn--secondary">
              Xem tất cả
            </Link>
          </div>
          <div className="admin-table-wrap">
            {students.length === 0 ? (
              <div className="admin-empty">Chưa có học viên nào đăng ký</div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Học viên</th>
                    <th>Khóa học</th>
                    <th>Tiến độ</th>
                  </tr>
                </thead>
                <tbody>
                  {students.slice(0, 5).map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.student_name}</strong></td>
                      <td>{s.course_title}</td>
                      <td><strong>{s.progress_percent || 0}%</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstructorDashboardPage;
