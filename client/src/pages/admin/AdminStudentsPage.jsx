import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';

const ROLE_LABELS = {
  student: 'Học viên',
  instructor: 'Giảng viên',
  admin: 'Admin',
};

const AdminStudentsPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('student');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Modal tạo/sửa người dùng
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
  });

  // Modal xem khóa học đã đăng ký của học viên
  const [enrollModal, setEnrollModal] = useState({ open: false, student: null, items: [], loading: false });

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/students', {
        params: { role: roleFilter, search },
      });
      setUsers(res.data || []);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể tải danh sách học viên' });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: roleFilter === 'all' ? 'student' : roleFilter });
    setShowModal(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setFormData({ name: u.name, email: u.email, password: '', role: u.role });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.put(`/admin/students/${editingUser.id}`, formData);
        setMessage({ type: 'success', text: 'Cập nhật tài khoản thành công!' });
      } else {
        await api.post('/admin/students', {
          ...formData,
          password: formData.password || '123456',
        });
        setMessage({ type: 'success', text: 'Thêm tài khoản mới thành công!' });
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Thao tác thất bại' });
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản "${u.name}" (${u.email})?`)) return;
    try {
      await api.delete(`/admin/students/${u.id}`);
      setMessage({ type: 'success', text: 'Đã xóa tài khoản!' });
      fetchUsers();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể xóa tài khoản' });
    }
  };

  const openEnrollmentsModal = async (u) => {
    setEnrollModal({ open: true, student: u, items: [], loading: true });
    try {
      const res = await api.get(`/admin/students/${u.id}/enrollments`);
      setEnrollModal({ open: true, student: u, items: res.data || [], loading: false });
    } catch {
      setEnrollModal({ open: true, student: u, items: [], loading: false });
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Quản lý học viên & người dùng</h1>
          <p className="admin-page-desc">Quản lý danh sách học viên, giảng viên, phân quyền và theo dõi khóa học đăng ký</p>
        </div>
        <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
          Thêm tài khoản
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
              placeholder="Tìm theo tên hoặc email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 260 }}
            />
            <select
              className="admin-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">Tất cả vai trò</option>
              <option value="student">Học viên</option>
              <option value="instructor">Giảng viên</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{users.length}</strong> tài khoản</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải danh sách...</div>
          ) : users.length === 0 ? (
            <div className="admin-empty">Không tìm thấy tài khoản nào phù hợp</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                  <th>Khóa học</th>
                  <th>Lịch học</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`admin-badge badge-${u.role}`}>
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td>{u.enrolled_courses_count || 0} khóa</td>
                    <td>{u.schedules_count || 0} buổi</td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--info"
                          onClick={() => openEnrollmentsModal(u)}
                        >
                          Khóa học
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--secondary"
                          onClick={() => openEditModal(u)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--danger"
                          onClick={() => handleDelete(u)}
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

      {/* Modal Thêm / Sửa Người Dùng */}
      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__header">
              <h3>{editingUser ? 'Cập nhật tài khoản' : 'Thêm tài khoản mới'}</h3>
              <button type="button" className="admin-modal__close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="admin-modal__body">
                <div className="admin-form-group">
                  <label>Họ và tên</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div className="admin-form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    className="admin-input"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Vai trò</label>
                    <select
                      className="admin-select"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    >
                      <option value="student">Học viên</option>
                      <option value="instructor">Giảng viên</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label>{editingUser ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu (mặc định 123456)'}</label>
                    <input
                      type="password"
                      className="admin-input"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder={editingUser ? '••••••' : '123456'}
                    />
                  </div>
                </div>
              </div>
              <div className="admin-modal__footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setShowModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="admin-btn admin-btn--primary">
                  {editingUser ? 'Lưu thay đổi' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Khóa học đã đăng ký */}
      {enrollModal.open && (
        <div className="admin-modal-overlay" onClick={() => setEnrollModal({ open: false, student: null, items: [], loading: false })}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
            <div className="admin-modal__header">
              <h3>Khóa học của {enrollModal.student?.name}</h3>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setEnrollModal({ open: false, student: null, items: [], loading: false })}
              >
                ×
              </button>
            </div>
            <div className="admin-modal__body">
              {enrollModal.loading ? (
                <div className="admin-empty">Đang tải...</div>
              ) : enrollModal.items.length === 0 ? (
                <div className="admin-empty">Học viên này chưa đăng ký khóa học nào</div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Khóa học</th>
                      <th>Tiến độ</th>
                      <th>Chứng chỉ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollModal.items.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.course_title}</strong></td>
                        <td>{item.progress_percent || 0}%</td>
                        <td>{item.certificate_code || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminStudentsPage;
