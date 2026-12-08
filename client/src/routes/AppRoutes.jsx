import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';

// Auth Pages
import LoginPage from '../pages/auth/LoginPage';

// User (Student) Pages
import HomePage from '../pages/user/HomePage';
import RoadmapPage from '../pages/user/RoadmapPage';
import MyCoursesPage from '../pages/user/MyCoursesPage';
import ProfilePage from '../pages/user/ProfilePage';
import MyOrdersPage from '../pages/user/MyOrdersPage';
import PaymentHistoryPage from '../pages/user/PaymentHistoryPage';
import ActivitiesPage from '../pages/user/ActivitiesPage';
import ChangePasswordPage from '../pages/user/ChangePasswordPage';
import CourseDetailPage from '../pages/user/CourseDetailPage';
import LearningPage from '../pages/user/LearningPage';
import StudyManagementPage from '../pages/user/StudyManagementPage';
import VnpayGatewayPage from '../pages/user/VnpayGatewayPage';
import VnpayReturnPage from '../pages/user/VnpayReturnPage';

// Admin Pages
import AdminLayout from '../pages/admin/AdminLayout';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminStudentsPage from '../pages/admin/AdminStudentsPage';
import AdminSchedulesPage from '../pages/admin/AdminSchedulesPage';
import AdminCoursesPage from '../pages/admin/AdminCoursesPage';
import AdminOrdersPage from '../pages/admin/AdminOrdersPage';

// Instructor Pages
import InstructorLayout from '../pages/instructor/InstructorLayout';
import InstructorDashboardPage from '../pages/instructor/InstructorDashboardPage';
import InstructorCoursesPage from '../pages/instructor/InstructorCoursesPage';
import InstructorStudentsPage from '../pages/instructor/InstructorStudentsPage';
import InstructorSchedulesPage from '../pages/instructor/InstructorSchedulesPage';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Khu vực người dùng (Học viên) */}
      <Route path="/" element={<HomePage />} />
      <Route path="/lo-trinh" element={<RoadmapPage />} />
      <Route path="/hoc-tap" element={<StudyManagementPage />} />
      <Route path="/quan-ly-hoc-tap" element={<StudyManagementPage />} />
      <Route path="/khoa-hoc-cua-toi" element={<MyCoursesPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<LoginPage />} />

      {/* Landing page chi tiết khóa học */}
      <Route path="/courses/:slug" element={<CourseDetailPage />} />
      <Route path="/khoa-hoc/:slug" element={<CourseDetailPage />} />

      {/* Không gian học tập (Video player + Curriculum) */}
      <Route path="/learning/:slug" element={<LearningPage />} />
      <Route path="/hoc-tap/:slug" element={<LearningPage />} />

      {/* Các chức năng cá nhân */}
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/my-orders" element={<MyOrdersPage />} />
      <Route path="/payment-history" element={<PaymentHistoryPage />} />
      <Route path="/payment/vnpay-checkout" element={<VnpayGatewayPage />} />
      <Route path="/payment/vnpay-return" element={<VnpayReturnPage />} />
      <Route path="/activities" element={<ActivitiesPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/settings" element={<ProfilePage />} />

      {/* Khu vực Quản trị viên (Admin) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="students" element={<AdminStudentsPage />} />
        <Route path="schedules" element={<AdminSchedulesPage />} />
        <Route path="courses" element={<AdminCoursesPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
      </Route>

      {/* Khu vực Giảng viên (Instructor) */}
      <Route
        path="/instructor"
        element={
          <ProtectedRoute allowedRoles={['instructor', 'admin']}>
            <InstructorLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<InstructorDashboardPage />} />
        <Route path="courses" element={<InstructorCoursesPage />} />
        <Route path="students" element={<InstructorStudentsPage />} />
        <Route path="schedules" element={<InstructorSchedulesPage />} />
      </Route>

      <Route path="*" element={<h2 style={{ padding: 32 }}>404 — Trang không tồn tại</h2>} />
    </Routes>
  );
};

export default AppRoutes;
