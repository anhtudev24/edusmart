import React from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import './AdminLayout.css';
import './AdminPages.css';

const adminMenus = [
  { to: '/admin', label: 'Tổng quan', end: true, icon: '📊' },
  { to: '/admin/students', label: 'Quản lý học viên', icon: '👨‍🎓' },
  { to: '/admin/schedules', label: 'Quản lý lịch học', icon: '📅' },
  { to: '/admin/courses', label: 'Quản lý khóa học', icon: '📚' },
  { to: '/admin/orders', label: 'Đơn hàng & Doanh thu', icon: '💳' },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <div className="admin-sidebar__logo">ES</div>
          <div>
            <h2 className="admin-sidebar__title">Edusmart</h2>
            <span className="admin-sidebar__subtitle">Admin Portal</span>
          </div>
        </div>

        <nav className="admin-sidebar__nav">
          {adminMenus.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `admin-nav-item ${isActive ? 'admin-nav-item--active' : ''}`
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
            <span className="admin-topbar__badge">QUẢN TRỊ VIÊN</span>
          </div>
          <div className="admin-topbar__user">
            <div className="admin-topbar__avatar">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <span className="admin-topbar__name">{user?.name || 'Admin'}</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
