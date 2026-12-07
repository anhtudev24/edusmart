import React, { useEffect, useState } from 'react';
import api from '../../services/api';

const DAYS = [
  { value: 1, label: 'Thứ 2' },
  { value: 2, label: 'Thứ 3' },
  { value: 3, label: 'Thứ 4' },
  { value: 4, label: 'Thứ 5' },
  { value: 5, label: 'Thứ 6' },
  { value: 6, label: 'Thứ 7' },
  { value: 0, label: 'Chủ nhật' },
];

const getDayLabel = (v) => DAYS.find((d) => d.value === Number(v))?.label || `Thứ ${v}`;

const InstructorSchedulesPage = () => {
  const [schedules, setSchedules] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({
    user_id: '',
    course_id: '',
    course_title: '',
    day_of_week: 1,
    start_time: '19:30',
    end_time: '21:00',
    type: 'live',
    note: '',
  });

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [sRes, stRes] = await Promise.all([
        api.get('/instructor/schedules'),
        api.get('/instructor/students'),
      ]);
      setSchedules(sRes.data || []);

      // Lọc danh sách học viên duy nhất thuộc khóa học giảng viên
      const rawStudents = stRes.data?.students || [];
      const uniqueMap = new Map();
      rawStudents.forEach((st) => {
        if (!uniqueMap.has(st.student_id)) {
          uniqueMap.set(st.student_id, {
            id: st.student_id,
            name: st.student_name,
            email: st.student_email,
          });
        }
      });
      setStudents(Array.from(uniqueMap.values()));
      setCourses(stRes.data?.courses || []);
    } catch {
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreateModal = () => {
    setFormData({
      user_id: students[0]?.id || '',
      course_id: courses[0]?.id || '',
      course_title: courses[0]?.title || '',
      day_of_week: 1,
      start_time: '19:30',
      end_time: '21:00',
      type: 'live',
      note: 'Buổi hướng dẫn trực tuyến cùng giảng viên',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/instructor/schedules', formData);
      setMessage({ type: 'success', text: 'Đã tạo lịch dạy / nhắc học cho học viên!' });
      setShowModal(false);
      fetchAll();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Tạo lịch thất bại' });
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Lịch dạy & Học tập</h1>
          <p className="admin-page-desc">Xem lịch học của học viên trong khóa và đặt lịch hướng dẫn trực tuyến</p>
        </div>
        <button type="button" className="admin-btn instructor-btn-primary" onClick={openCreateModal}>
          + Tạo lịch hướng dẫn
        </button>
      </div>

      {message.text && (
        <div className={`admin-alert admin-alert--${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
        </div>
      )}

      <div className="admin-card">
        <div className="admin-card__header">
          <h3 className="admin-card__title">Lịch học của học viên</h3>
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{schedules.length}</strong> buổi</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải lịch học...</div>
          ) : schedules.length === 0 ? (
            <div className="admin-empty">Chưa có lịch học nào từ học viên của bạn</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Học viên</th>
                  <th>Khóa học / Buổi học</th>
                  <th>Thứ</th>
                  <th>Khung giờ</th>
                  <th>Hình thức</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.student_name}</strong>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{s.student_email}</div>
                    </td>
                    <td>
                      <strong>{s.course_title}</strong>
                      {s.note && <div style={{ fontSize: 12, color: '#64748b' }}>{s.note}</div>}
                    </td>
                    <td>{getDayLabel(s.day_of_week)}</td>
                    <td>{s.start_time} - {s.end_time}</td>
                    <td><span className="admin-badge badge-instructor">{s.type}</span></td>
                    <td>
                      <span className={`admin-badge ${s.is_completed ? 'badge-success' : 'badge-warning'}`}>
                        {s.is_completed ? 'Hoàn thành' : 'Chưa học'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__header">
              <h3>Tạo lịch hướng dẫn học viên</h3>
              <button type="button" className="admin-modal__close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-modal__body">
                <div className="admin-form-group">
                  <label>Học viên</label>
                  <select
                    className="admin-select"
                    required
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                  >
                    <option value="">-- Chọn học viên --</option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>{st.name} ({st.email})</option>
                    ))}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label>Khóa học</label>
                  <select
                    className="admin-select"
                    value={formData.course_id}
                    onChange={(e) => {
                      const found = courses.find((c) => String(c.id) === String(e.target.value));
                      setFormData({
                        ...formData,
                        course_id: e.target.value,
                        course_title: found ? found.title : formData.course_title,
                      });
                    }}
                  >
                    <option value="">-- Chọn khóa học --</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label>Tiêu đề buổi học</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={formData.course_title}
                    onChange={(e) => setFormData({ ...formData, course_title: e.target.value })}
                  />
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Thứ</label>
                    <select
                      className="admin-select"
                      value={formData.day_of_week}
                      onChange={(e) => setFormData({ ...formData, day_of_week: Number(e.target.value) })}
                    >
                      {DAYS.map((d) => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label>Hình thức</label>
                    <select
                      className="admin-select"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    >
                      <option value="live">Học trực tuyến (Live)</option>
                      <option value="practice">Thực hành / Review code</option>
                      <option value="video">Video bài giảng</option>
                    </select>
                  </div>
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Giờ bắt đầu</label>
                    <input
                      type="time"
                      className="admin-input"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Giờ kết thúc</label>
                    <input
                      type="time"
                      className="admin-input"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    />
                  </div>
                </div>
                <div className="admin-form-group">
                  <label>Ghi chú</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-modal__footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setShowModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="admin-btn instructor-btn-primary">
                  Tạo lịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstructorSchedulesPage;
