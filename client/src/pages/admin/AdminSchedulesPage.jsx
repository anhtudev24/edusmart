import React, { useEffect, useState, useCallback } from 'react';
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

const TYPES = [
  { value: 'video', label: 'Video bài giảng' },
  { value: 'practice', label: 'Thực hành / Lab' },
  { value: 'live', label: 'Học trực tuyến' },
  { value: 'reading', label: 'Đọc tài liệu' },
];

const getDayLabel = (val) => DAYS.find((d) => d.value === Number(val))?.label || `Thứ ${val}`;

const AdminSchedulesPage = () => {
  const [schedules, setSchedules] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dayFilter, setDayFilter] = useState('all');
  const [studentFilter, setStudentFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    user_id: '',
    course_id: '',
    course_title: '',
    day_of_week: 1,
    start_time: '19:30',
    end_time: '21:00',
    type: 'video',
    note: '',
  });

  const fetchMeta = useCallback(async () => {
    try {
      const [uRes, cRes] = await Promise.all([
        api.get('/admin/students', { params: { role: 'student' } }),
        api.get('/admin/courses'),
      ]);
      setStudents(uRes.data || []);
      setCourses(cRes.data || []);
    } catch {
      // im lặng nếu lỗi meta
    }
  }, []);

  const fetchSchedules = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/schedules', {
        params: {
          search,
          dayOfWeek: dayFilter,
          userId: studentFilter,
        },
      });
      setSchedules(res.data || []);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể tải danh sách lịch học' });
    } finally {
      setLoading(false);
    }
  }, [search, dayFilter, studentFilter]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    const t = setTimeout(fetchSchedules, 250);
    return () => clearTimeout(t);
  }, [fetchSchedules]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      user_id: students[0]?.id || '',
      course_id: '',
      course_title: courses[0]?.title || '',
      day_of_week: 1,
      start_time: '19:30',
      end_time: '21:00',
      type: 'video',
      note: '',
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      user_id: item.userId,
      course_id: item.courseId || '',
      course_title: item.courseTitle,
      day_of_week: item.dayOfWeek,
      start_time: item.startTime,
      end_time: item.endTime,
      type: item.type || 'video',
      note: item.note || '',
    });
    setShowModal(true);
  };

  const handleCourseSelect = (courseId) => {
    const found = courses.find((c) => String(c.id) === String(courseId));
    setFormData((prev) => ({
      ...prev,
      course_id: courseId,
      course_title: found ? found.title : prev.course_title,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await api.put(`/admin/schedules/${editingItem.id}`, formData);
        setMessage({ type: 'success', text: 'Cập nhật lịch học thành công!' });
      } else {
        await api.post('/admin/schedules', formData);
        setMessage({ type: 'success', text: 'Thêm lịch học cho học viên thành công!' });
      }
      setShowModal(false);
      fetchSchedules();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Lưu lịch học thất bại' });
    }
  };

  const handleToggleCompleted = async (item) => {
    try {
      await api.put(`/admin/schedules/${item.id}`, { is_completed: !item.isCompleted });
      fetchSchedules();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể cập nhật trạng thái' });
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Xóa lịch học "${item.courseTitle}" của ${item.studentName}?`)) return;
    try {
      await api.delete(`/admin/schedules/${item.id}`);
      setMessage({ type: 'success', text: 'Đã xóa lịch học' });
      fetchSchedules();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Xóa lịch học thất bại' });
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Quản lý lịch học</h1>
          <p className="admin-page-desc">Theo dõi, xếp lịch và điều chỉnh lịch học cho tất cả học viên trong hệ thống</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
          Tạo lịch học
        </button>
      </div>

      {message.text && (
        <div className={`admin-alert admin-alert--${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
        </div>
      )}

      <div className="admin-card">
        <div className="admin-card__header">
          <div className="admin-toolbar">
            <input
              type="text"
              className="admin-input"
              placeholder="Tìm học viên hoặc khóa học..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 220 }}
            />
            <select
              className="admin-select"
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
            >
              <option value="all">Tất cả học viên</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
              ))}
            </select>
            <select
              className="admin-select"
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
            >
              <option value="all">Tất cả các ngày</option>
              {DAYS.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{schedules.length}</strong> buổi học</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải lịch học...</div>
          ) : schedules.length === 0 ? (
            <div className="admin-empty">Chưa có lịch học nào khớp bộ lọc</div>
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
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.studentName}</strong>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{s.studentEmail}</div>
                    </td>
                    <td>
                      <div><strong>{s.courseTitle}</strong></div>
                      {s.note && <div style={{ fontSize: 12, color: '#64748b' }}>{s.note}</div>}
                    </td>
                    <td>{getDayLabel(s.dayOfWeek)}</td>
                    <td>{s.startTime} - {s.endTime}</td>
                    <td>
                      <span className="admin-badge badge-student">
                        {TYPES.find((t) => t.value === s.type)?.label || s.type}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-badge ${s.isCompleted ? 'badge-success' : 'badge-warning'}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => handleToggleCompleted(s)}
                        title="Nhấn để đổi trạng thái"
                      >
                        {s.isCompleted ? 'Hoàn thành' : 'Chưa học'}
                      </button>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--secondary"
                          onClick={() => openEditModal(s)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--danger"
                          onClick={() => handleDelete(s)}
                        >
                          Xóa
                        </button>
                      </div>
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
              <h3>{editingItem ? 'Cập nhật lịch học' : 'Tạo lịch học cho học viên'}</h3>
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

                {courses.length > 0 && (
                  <div className="admin-form-group">
                    <label>Chọn nhanh từ danh sách khóa học (tuỳ chọn)</label>
                    <select
                      className="admin-select"
                      value={formData.course_id}
                      onChange={(e) => handleCourseSelect(e.target.value)}
                    >
                      <option value="">-- Nhập tên thủ công hoặc chọn khóa học --</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="admin-form-group">
                  <label>Tên khóa học / Buổi học</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={formData.course_title}
                    onChange={(e) => setFormData({ ...formData, course_title: e.target.value })}
                    placeholder="Ví dụ: ReactJS nâng cao - Buổi 3"
                  />
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Ngày học</label>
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
                      {TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Giờ bắt đầu</label>
                    <input
                      type="time"
                      className="admin-input"
                      required
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Giờ kết thúc</label>
                    <input
                      type="time"
                      className="admin-input"
                      required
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
                    placeholder="Nội dung cần chuẩn bị..."
                  />
                </div>
              </div>
              <div className="admin-modal__footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setShowModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn--primary">
                  {editingItem ? 'Lưu thay đổi' : 'Tạo lịch học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSchedulesPage;
