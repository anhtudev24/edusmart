import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';

const InstructorCoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Modal tạo/sửa khóa học
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    price: 0,
    duration: '20 giờ',
    thumbnail: '',
    category_id: '',
  });

  // Modal quản lý bài học của khóa học
  const [lessonModal, setLessonModal] = useState({ open: false, course: null, lessons: [], loading: false });
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonForm, setLessonForm] = useState({
    section_name: 'Chương 1: Tổng quan',
    title: '',
    video_url: '',
    content: '',
    order_index: 1,
    is_free_preview: false,
  });

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/instructor/courses');
      setCourses(res.data?.courses || []);
      setCategories(res.data?.categories || []);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Không thể tải danh sách khóa học' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      description: '',
      price: 0,
      duration: '20 giờ',
      thumbnail: '',
      category_id: categories[0]?.id || '',
    });
    setShowCourseModal(true);
  };

  const openEditCourse = (c) => {
    setEditingCourse(c);
    setCourseForm({
      title: c.title || '',
      description: c.description || '',
      price: c.price || 0,
      duration: c.duration || '20 giờ',
      thumbnail: c.thumbnail || '',
      category_id: c.category_id || '',
    });
    setShowCourseModal(true);
  };

  const handleCourseSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        await api.put(`/instructor/courses/${editingCourse.id}`, courseForm);
        setMessage({ type: 'success', text: 'Cập nhật khóa học thành công!' });
      } else {
        await api.post('/instructor/courses', courseForm);
        setMessage({ type: 'success', text: 'Tạo khóa học mới thành công!' });
      }
      setShowCourseModal(false);
      fetchCourses();
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Lưu khóa học thất bại' });
    }
  };

  // Quản lý bài giảng
  const openLessonsModal = async (course) => {
    setLessonModal({ open: true, course, lessons: [], loading: true });
    setEditingLesson(null);
    setLessonForm({
      section_name: 'Chương 1: Tổng quan',
      title: '',
      video_url: '',
      content: '',
      order_index: 1,
      is_free_preview: false,
    });
    try {
      const res = await api.get(`/instructor/courses/${course.id}/lessons`);
      const list = res.data || [];
      setLessonModal({ open: true, course, lessons: list, loading: false });
      setLessonForm((prev) => ({ ...prev, order_index: list.length + 1 }));
    } catch {
      setLessonModal({ open: true, course, lessons: [], loading: false });
    }
  };

  const reloadLessons = async (course) => {
    const res = await api.get(`/instructor/courses/${course.id}/lessons`);
    const list = res.data || [];
    setLessonModal((prev) => ({ ...prev, lessons: list }));
    fetchCourses();
  };

  const handleLessonSubmit = async (e) => {
    e.preventDefault();
    if (!lessonModal.course) return;
    try {
      if (editingLesson) {
        await api.put(`/instructor/lessons/${editingLesson.id}`, lessonForm);
        setMessage({ type: 'success', text: 'Cập nhật bài học thành công!' });
      } else {
        await api.post(`/instructor/courses/${lessonModal.course.id}/lessons`, lessonForm);
        setMessage({ type: 'success', text: 'Đã thêm bài học mới!' });
      }
      setEditingLesson(null);
      setLessonForm({
        section_name: lessonForm.section_name,
        title: '',
        video_url: '',
        content: '',
        order_index: (lessonModal.lessons?.length || 0) + 2,
        is_free_preview: false,
      });
      await reloadLessons(lessonModal.course);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Lưu bài học thất bại' });
    }
  };

  const handleEditLesson = (l) => {
    setEditingLesson(l);
    setLessonForm({
      section_name: l.section_name || 'Chương 1: Tổng quan',
      title: l.title || '',
      video_url: l.video_url || '',
      content: l.content || '',
      order_index: l.order_index || 1,
      is_free_preview: Boolean(l.is_free_preview),
    });
  };

  const handleDeleteLesson = async (l) => {
    if (!window.confirm(`Xóa bài học "${l.title}"?`)) return;
    try {
      await api.delete(`/instructor/lessons/${l.id}`);
      await reloadLessons(lessonModal.course);
    } catch (err) {
      setMessage({ type: 'error', text: err?.message || 'Xóa bài học thất bại' });
    }
  };

  const filtered = courses.filter((c) =>
    c.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Khóa học & Bài giảng</h1>
          <p className="admin-page-desc">Tạo khóa học, cập nhật nội dung và quản lý danh sách bài giảng video</p>
        </div>
        <button type="button" className="admin-btn instructor-btn-primary" onClick={openCreateCourse}>
          + Tạo khóa học mới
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
            placeholder="Tìm khóa học của bạn..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 260 }}
          />
          <span style={{ fontSize: 13, color: '#64748b' }}>Tổng: <strong>{filtered.length}</strong> khóa học</span>
        </div>

        <div className="admin-table-wrap">
          {loading ? (
            <div className="admin-empty">Đang tải danh sách khóa học...</div>
          ) : filtered.length === 0 ? (
            <div className="admin-empty">Bạn chưa có khóa học nào</div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tên khóa học</th>
                  <th>Danh mục</th>
                  <th>Học phí</th>
                  <th>Số bài học</th>
                  <th>Học viên</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.title}</strong>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{c.duration || '—'}</div>
                    </td>
                    <td>{c.category_name || 'Chưa phân loại'}</td>
                    <td>
                      {Number(c.price) > 0 ? (
                        <strong>{Number(c.price).toLocaleString('vi-VN')} đ</strong>
                      ) : (
                        <span className="admin-badge badge-success">Miễn phí</span>
                      )}
                    </td>
                    <td>{c.total_lessons_count || 0} bài</td>
                    <td>{c.active_enrollments || 0} HV</td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--info"
                          onClick={() => openLessonsModal(c)}
                        >
                          Bài giảng ({c.total_lessons_count || 0})
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--secondary"
                          onClick={() => openEditCourse(c)}
                        >
                          Sửa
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

      {/* Modal Tạo / Sửa Khóa học */}
      {showCourseModal && (
        <div className="admin-modal-overlay" onClick={() => setShowCourseModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__header">
              <h3>{editingCourse ? 'Cập nhật khóa học' : 'Tạo khóa học mới'}</h3>
              <button type="button" className="admin-modal__close" onClick={() => setShowCourseModal(false)}>×</button>
            </div>
            <form onSubmit={handleCourseSubmit}>
              <div className="admin-modal__body">
                <div className="admin-form-group">
                  <label>Tên khóa học</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  />
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Danh mục</label>
                    <select
                      className="admin-select"
                      value={courseForm.category_id}
                      onChange={(e) => setCourseForm({ ...courseForm, category_id: e.target.value })}
                    >
                      <option value="">-- Chọn danh mục --</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="admin-form-group">
                    <label>Thời lượng</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={courseForm.duration}
                      onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                    />
                  </div>
                </div>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Học phí (VNĐ)</label>
                    <input
                      type="number"
                      min="0"
                      className="admin-input"
                      value={courseForm.price}
                      onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Link ảnh thumbnail</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={courseForm.thumbnail}
                      onChange={(e) => setCourseForm({ ...courseForm, thumbnail: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <div className="admin-form-group">
                  <label>Mô tả khóa học</label>
                  <textarea
                    rows={3}
                    className="admin-textarea"
                    value={courseForm.description}
                    onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="admin-modal__footer">
                <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setShowCourseModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="admin-btn instructor-btn-primary">
                  {editingCourse ? 'Lưu thay đổi' : 'Tạo khóa học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Quản lý Bài Giảng */}
      {lessonModal.open && (
        <div className="admin-modal-overlay" onClick={() => setLessonModal({ open: false, course: null, lessons: [], loading: false })}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="admin-modal__header">
              <h3>Bài giảng: {lessonModal.course?.title}</h3>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setLessonModal({ open: false, course: null, lessons: [], loading: false })}
              >
                ×
              </button>
            </div>
            <div className="admin-modal__body">
              <div className="lesson-list-box">
                {lessonModal.loading ? (
                  <div className="admin-empty">Đang tải danh sách bài học...</div>
                ) : lessonModal.lessons.length === 0 ? (
                  <div className="admin-empty">Khóa học chưa có bài giảng nào</div>
                ) : (
                  lessonModal.lessons.map((l) => (
                    <div key={l.id} className="lesson-row">
                      <div>
                        <strong>#{l.order_index} — {l.title}</strong>
                        <div className="lesson-row__meta">
                          {l.section_name} {l.is_free_preview ? '• Học thử miễn phí' : ''}
                        </div>
                      </div>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--secondary"
                          onClick={() => handleEditLesson(l)}
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--sm admin-btn--danger"
                          onClick={() => handleDeleteLesson(l)}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleLessonSubmit} style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <strong style={{ fontSize: 14 }}>
                  {editingLesson ? `Đang sửa bài: ${editingLesson.title}` : '+ Thêm bài học mới'}
                </strong>
                <div className="admin-form-row">
                  <div className="admin-form-group">
                    <label>Tên chương</label>
                    <input
                      type="text"
                      className="admin-input"
                      required
                      value={lessonForm.section_name}
                      onChange={(e) => setLessonForm({ ...lessonForm, section_name: e.target.value })}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label>Thứ tự bài</label>
                    <input
                      type="number"
                      min="1"
                      className="admin-input"
                      value={lessonForm.order_index}
                      onChange={(e) => setLessonForm({ ...lessonForm, order_index: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="admin-form-group">
                  <label>Tên bài học</label>
                  <input
                    type="text"
                    className="admin-input"
                    required
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                    placeholder="Ví dụ: Bài 1 - Giới thiệu React Hooks"
                  />
                </div>
                <div className="admin-form-group">
                  <label>Link Video (YouTube / MP4)</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={lessonForm.video_url}
                    onChange={(e) => setLessonForm({ ...lessonForm, video_url: e.target.value })}
                    placeholder="https://www.youtube.com/embed/..."
                  />
                </div>
                <div className="admin-form-group">
                  <label>Nội dung / Ghi chú bài học</label>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    value={lessonForm.content}
                    onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={lessonForm.is_free_preview}
                    onChange={(e) => setLessonForm({ ...lessonForm, is_free_preview: e.target.checked })}
                  />
                  Cho phép học thử miễn phí
                </label>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {editingLesson && (
                    <button
                      type="button"
                      className="admin-btn admin-btn--secondary"
                      onClick={() => {
                        setEditingLesson(null);
                        setLessonForm({
                          section_name: 'Chương 1: Tổng quan',
                          title: '',
                          video_url: '',
                          content: '',
                          order_index: lessonModal.lessons.length + 1,
                          is_free_preview: false,
                        });
                      }}
                    >
                      Hủy sửa
                    </button>
                  )}
                  <button type="submit" className="admin-btn instructor-btn-primary">
                    {editingLesson ? 'Lưu bài học' : 'Thêm bài học'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstructorCoursesPage;
