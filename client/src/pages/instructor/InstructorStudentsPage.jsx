import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';

const InstructorStudentsPage = () => {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseFilter, setCourseFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/instructor/students', {
        params: { courseId: courseFilter, search },
      });
      setStudents(res.data?.students || []);
      setCourses(res.data?.courses || []);
    } catch {
      setStudents([]);
    } finally {
      setLoading(false);
    }
  }, [courseFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchStudents, 250);
    return () => clearTimeout(t);
  }, [fetchStudents]);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Học viên của tôi</h1>
          <p className="admin-page-desc">Theo dõi tiến độ học tập và chứng chỉ của học viên trong các khóa bạn giảng dạy</p>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__header">
          <div className="admin-toolbar">
            <input
              type="text"
              className="admin-input"
              placeholder="Tìm tên học viên, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 240 }}
            />
            <select
              className="admin-select"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
            >
              <option value="all">Tất cả khóa học của tôi</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{students.length}</strong> lượt học</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải danh sách học viên...</div>
          ) : students.length === 0 ? (
            <div className="admin-empty">Chưa có học viên nào khớp bộ lọc</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Học viên</th>
                  <th>Khóa học</th>
                  <th>Bài đang học</th>
                  <th>Tiến độ</th>
                  <th>Chứng chỉ</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const pct = Number(s.progress_percent || 0);
                  return (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.student_name}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{s.student_email}</div>
                      </td>
                      <td>{s.course_title}</td>
                      <td>{s.current_lesson_title || 'Mới bắt đầu'}</td>
                      <td>
                        <div className="instructor-progress-track">
                          <div className="instructor-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <strong>{pct}%</strong>
                      </td>
                      <td>
                        {s.certificate_code ? (
                          <span className="admin-badge badge-success">{s.certificate_code}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default InstructorStudentsPage;
