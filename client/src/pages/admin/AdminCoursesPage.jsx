import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';

const AdminCoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: 0,
    duration: '20 giờ',
    thumbnail: '',
    category_id: '',
    instructor_id: '',
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [cRes, mRes] = await Promise.all([
        api.get('/admin/courses'),
        api.get('/admin/course-meta'),
      ]);
      setCourses(cRes.data || []);
      setCategories(mRes.data?.categories || []);
      setInstructors(mRes.data?.instructors || []);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể tải danh sách khóa học' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setFormData({
      title: '',
      description: '',
      price: 0,
      duration: '20 giờ',
      thumbnail: '',
      category_id: categories[0]?.id || '',
      instructor_id: instructors[0]?.id || '',
    });
    setShowModal(true);
  };

  const openEditModal = (c) => {
    setEditingCourse(c);
    setFormData({
      title: c.title || '',
      description: c.description || '',
      price: c.price || 0,
      duration: c.duration || '20 giờ',
      thumbnail: c.thumbnail || '',
      category_id: c.category_id || '',
      instructor_id: c.instructor_id || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        await api.put(`/admin/courses/${editingCourse.id}`, formData);
        setMessage({ type: 'success', text: 'Cập nhật khóa học thành công!' });
      } else {
        await api.post('/admin/courses', formData);
        setMessage({ type: 'success', text: 'Tạo khóa học mới thành công!' });
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Lưu khóa học thất bại' });
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Bạn có chắc muốn xóa khóa học "${c.title}"?`)) return;
    try {
      await api.delete(`/admin/courses/${c.id}`);
      setMessage({ type: 'success', text: 'Đã xóa khóa học' });
      fetchData();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Xóa khóa học thất bại' });
    }
  };

  const filtered = courses.filter((c) =>
    c.title?.toLowerCase().includes(search.toLowerCase()) ||
    c.instructor_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Quản lý khóa học</h1>
          <p className="admin-page-desc">Thêm, chỉnh sửa, phân công giảng viên và quản lý học phí khóa học</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
          Thêm khóa học
        </button>
      </div>

      {message.text && (
        <div className={`admin-alert admin-alert--${message.type === 'error' ? 'error' : 'success'}`}>
          {message.text}
        </div>
      )}

      <div className="admin-card">
        <div className="admin-card__header">
          <input
            type="text"
            className="admin-input"
            placeholder="Tìm theo tên khóa học hoặc giảng viên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 280 }}
          />
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{filtered.length}</strong> khóa học</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải danh sách khóa học...</div>
          ) : filtered.length === 0 ? (
            <div className="admin-empty">Không có khóa học nào</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên khóa học</th>
                  <th>Danh mục</th>
                  <th>Giảng viên</th>
                  <th>Giá bán</th>
                  <th>Bài học</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>#{c.id}</td>
                    <td><strong>{c.title}</strong></td>
                    <td>{c.category_name || 'Chưa phân loại'}</td>
                    <td>{c.instructor_name || 'Chưa gán'}</td>
                    <td>
                      {Number(c.price) > 0 ? (
                        <strong>{Number(c.price).toLocaleString('vi-VN')} đ</strong>
                      ) : (
                        <span className="admin-badge badge-success">Miễn phí</span>
                      )}
                    </td>
                    <td>{c.total_lessons_count || 0} bài</td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--secondary"
                          onClick={() => openEditModal(c)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--danger"
                          onClick={() => handleDelete(c)}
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
              <h3>{editingCourse ? 'Cập nhật khóa học' : 'Thêm khóa học mới'}</h3>
              <button type="button" className="admin-modal__close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-modal__body">
                <div className="admin-form-group">
                  <label>Tên khóa học</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Danh mục</label>
                    <select
                      className="admin-select"
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    >
                      <option value="">-- Chọn danh mục --</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label>Giảng viên phụ trách</label>
                    <select
                      className="admin-select"
                      value={formData.instructor_id}
                      onChange={(e) => setFormData({ ...formData, instructor_id: e.target.value })}
                    >
                      <option value="">-- Chọn giảng viên --</option>
                      {instructors.map((ins) => (
                        <option key={ins.id} value={ins.id}>{ins.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Giá bán (VNĐ)</label>
                    <input
                      type="number"
                      min="0"
                      className="admin-input"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Thời lượng</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={formData.duration}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    />
                  </div>
                </div>
                <div className="admin-form-group">
                  <label>Link ảnh thumbnail</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={formData.thumbnail}
                    onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div className="admin-form-group">
                  <label>Mô tả ngắn</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-modal__footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setShowModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn--primary">
                  {editingCourse ? 'Lưu thay đổi' : 'Tạo khóa học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCoursesPage;
