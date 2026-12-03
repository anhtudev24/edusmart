import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
        Đang kiểm tra quyền truy cập...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <h2 style={{ color: '#dc2626', marginBottom: 8 }}>403 — Không có quyền truy cập</h2>
        <p style={{ color: '#64748b', marginBottom: 20 }}>
          Tài khoản của bạn ({user?.role}) không được phép truy cập khu vực này.
        </p>
        <a
          href="/"
          style={{
            display: 'inline-block',
            padding: '10px 18px',
            background: '#f97316',
            color: '#fff',
            borderRadius: 8,
            textDecoration: 'none',
            fontWeight: 600,
          }}
        >
          Quay về trang chủ
        </a>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
