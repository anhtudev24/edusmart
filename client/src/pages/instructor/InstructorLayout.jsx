import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import '../admin/AdminLayout.css';
import '../admin/AdminPages.css';
import './InstructorPages.css';

const instructorMenus = [
  { to: '/instructor', label: 'Tổng quan giảng dạy', end: true, icon: '📊' },
  { to: '/instructor/courses', label: 'Khóa học & Bài giảng', icon: '📚' },
  { to: '/instructor/students', label: 'Học viên của tôi', icon: '👨‍🎓' },
  { to: '/instructor/schedules', label: 'Lịch dạy & Học tập', icon: '📅' },
];

const InstructorLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell instructor-theme">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <div className="admin-sidebar__logo instructor-logo">GV</div>
          <div>
            <h2 className="admin-sidebar__title">Edusmart</h2>
            <span className="admin-sidebar__subtitle">Kênh Giảng Viên</span>
          </div>
        </div>

        <nav className="admin-sidebar__nav">
          {instructorMenus.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `admin-nav-item ${isActive ? 'admin-nav-item--active instructor-nav-active' : ''}`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__footer">
          {/* <Link to="/" className="admin-sidebar__btn">
            <span>🏠</span>
            <span>Về trang người dùng</span>
          </Link> */}
          <button
            type="button"
            className="admin-sidebar__btn admin-sidebar__btn--danger"
            onClick={handleLogout}
          >
            <span>🚪</span>
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <span className="admin-topbar__badge instructor-badge">GIẢNG VIÊN</span>
          </div>
          <div className="admin-topbar__user">
            <div className="admin-topbar__avatar instructor-avatar">
              {(user?.name || 'G').charAt(0).toUpperCase()}
            </div>
            <span className="admin-topbar__name">{user?.name || 'Giảng viên'}</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default InstructorLayout;
