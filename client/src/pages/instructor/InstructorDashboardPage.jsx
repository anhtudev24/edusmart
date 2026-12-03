import React, { useEffect, useState } from 'react';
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

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Tổng quan giảng dạy</h1>
          <p className="admin-page-desc">Theo dõi các khóa học bạn phụ trách và tiến độ học viên</p>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Khóa học phụ trách</div>
            <div className="admin-stat-card__value">{data.stats?.totalCourses || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-purple">📚</div>
        </div>
        <div className="admin-stat-card">
          <div>
            <div className="admin-stat-card__label">Lượt học viên đăng ký</div>
            <div className="admin-stat-card__value">{data.stats?.totalStudents || 0}</div>
          </div>
          <div className="admin-stat-card__icon icon-blue">👨‍🎓</div>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h3 className="admin-card__title">Khóa học của tôi</h3>
        </div>
        <div className="admin-table-wrap">
          {data.courses.length === 0 ? (
            <div className="admin-empty">Bạn chưa được phân công khóa học nào</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tên khóa học</th>
                  <th>Thời lượng</th>
                  <th>Số bài học</th>
                  <th>Học viên đăng ký</th>
                </tr>
              </thead>
              <tbody>
                {data.courses.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.title}</strong></td>
                    <td>{c.duration || '—'}</td>
                    <td>{c.total_lessons_count || 0} bài</td>
                    <td>{c.active_enrollments || 0} học viên</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <h3 className="admin-card__title">Học viên đang theo học</h3>
        </div>
        <div className="admin-table-wrap">
          {data.students.length === 0 ? (
            <div className="admin-empty">Chưa có học viên nào đăng ký</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Học viên</th>
                  <th>Email</th>
                  <th>Khóa học</th>
                  <th>Tiến độ</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.student_name}</strong></td>
                    <td>{s.student_email}</td>
                    <td>{s.course_title}</td>
                    <td>{s.progress_percent || 0}%</td>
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

export default InstructorDashboardPage;
