import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import './StudyManagement.css';

const StudyManagementPage = () => {
  const { user, isAuthenticated } = useAuth();

  // Khóa học & tiến độ thực từ database
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recentActivities, setRecentActivities] = useState([]);

  // ========== 1. ĐỒNG HỒ TẬP TRUNG (POMODORO TIMER) ==========
  const [timerMode, setTimerMode] = useState('focus'); // 'focus' (25m), 'shortBreak' (5m), 'longBreak' (15m)
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const timerRef = useRef(null);

  // ========== 2. DỮ LIỆU THỜI GIAN HỌC TRONG TUẦN ==========
  const defaultWeek = [
    { day: 'Thứ 2', date: 'T2', hours: 0, minutes: 0, sessions: 0 },
    { day: 'Thứ 3', date: 'T3', hours: 0, minutes: 0, sessions: 0 },
    { day: 'Thứ 4', date: 'T4', hours: 0, minutes: 0, sessions: 0 },
    { day: 'Thứ 5', date: 'T5', hours: 0, minutes: 0, sessions: 0 },
    { day: 'Thứ 6', date: 'T6', hours: 0, minutes: 0, sessions: 0 },
    { day: 'Thứ 7', date: 'T7', hours: 0, minutes: 0, sessions: 0 },
    { day: 'Chủ nhật', date: 'CN', hours: 0, minutes: 0, sessions: 0 },
  ];
  const [weeklyStats, setWeeklyStats] = useState(defaultWeek);
  const [streakCount, setStreakCount] = useState(1);

  // ========== 3. LỊCH HỌC TẬP CÁ NHÂN (PERSONAL STUDY SCHEDULE - TỪ MYSQL) ==========
  const [schedules, setSchedules] = useState([]);
  const [scheduleFilter, setScheduleFilter] = useState('all'); // 'all' | 'today' | 0..6
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    courseTitle: '',
    courseSlug: '',
    dayOfWeek: 1,
    startTime: '19:30',
    endTime: '21:00',
    type: 'video',
    note: '',
  });

  const DAY_LABELS = {
    0: 'Chủ nhật',
    1: 'Thứ 2',
    2: 'Thứ 3',
    3: 'Thứ 4',
    4: 'Thứ 5',
    5: 'Thứ 6',
    6: 'Thứ 7',
  };

  const TYPE_CONFIG = {
    video: { label: 'Xem bài giảng', badgeClass: 'type-video', icon: '🎬' },
    practice: { label: 'Thực hành code', badgeClass: 'type-practice', icon: '💻' },
    quiz: { label: 'Làm bài tập', badgeClass: 'type-quiz', icon: '📝' },
    review: { label: 'Ôn tập kiến thức', badgeClass: 'type-review', icon: '📚' },
  };

  // Toggle hoàn thành buổi học trong MySQL
  const handleToggleSchedule = async (id) => {
    // Cập nhật UI lạc quan
    setSchedules((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isCompleted: !item.isCompleted } : item
      )
    );

    if (isAuthenticated) {
      try {
        await api.put(`/study-schedules/${id}/toggle`);
      } catch (err) {
        console.error('Lỗi khi cập nhật trạng thái lịch học vào MySQL:', err);
        // Rollback lại trạng thái nếu gọi API thất bại
        setSchedules((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, isCompleted: !item.isCompleted } : item
          )
        );
      }
    }
  };

  // Xóa lịch học khỏi MySQL
  const handleDeleteSchedule = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa ca học này khỏi hệ thống không?')) {
      const backup = [...schedules];
      setSchedules((prev) => prev.filter((item) => item.id !== id));

      if (isAuthenticated) {
        try {
          await api.delete(`/study-schedules/${id}`);
        } catch (err) {
          console.error('Lỗi khi xóa lịch học khỏi MySQL:', err);
          alert('Không thể xóa lịch học, vui lòng thử lại sau.');
          setSchedules(backup);
        }
      }
    }
  };

  // Mở modal thêm lịch học
  const handleOpenAddModal = () => {
    const firstCourse = enrollments[0];
    const today = new Date().getDay();
    setScheduleForm({
      courseTitle: firstCourse?.title || 'Lập trình ReactJS từ Cơ bản đến Nâng cao',
      courseSlug: firstCourse?.slug || 'reactjs-co-ban-nang-cao',
      dayOfWeek: today === 0 ? 0 : today,
      startTime: '19:30',
      endTime: '21:00',
      type: 'video',
      note: '',
    });
    setIsScheduleModalOpen(true);
  };

  // Lưu lịch học mới trực tiếp vào MySQL Database
  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!scheduleForm.courseTitle.trim()) {
      alert('Vui lòng chọn hoặc nhập tên khóa học');
      return;
    }

    const payload = {
      course_title: scheduleForm.courseTitle.trim(),
      course_slug: scheduleForm.courseSlug.trim(),
      day_of_week: Number(scheduleForm.dayOfWeek),
      start_time: scheduleForm.startTime.trim(),
      end_time: scheduleForm.endTime.trim(),
      type: scheduleForm.type.trim(),
      note: scheduleForm.note.trim() || 'Buổi học theo kế hoạch',
    };

    try {
      if (isAuthenticated) {
        const res = await api.post('/study-schedules', payload);
        const created = res?.data || res;
        if (created?.id) {
          setSchedules((prev) => [...prev, created]);
        }
      } else {
        const localItem = {
          id: `sch_${Date.now()}`,
          courseTitle: payload.course_title,
          courseSlug: payload.course_slug,
          dayOfWeek: payload.day_of_week,
          startTime: payload.start_time,
          endTime: payload.end_time,
          type: payload.type,
          note: payload.note,
          isCompleted: false,
        };
        setSchedules((prev) => [...prev, localItem]);
      }
      setIsScheduleModalOpen(false);
    } catch (err) {
      console.error('Lỗi khi lưu lịch học vào MySQL:', err);
      alert('Không thể lưu lịch học vào cơ sở dữ liệu. Vui lòng thử lại!');
    }
  };

  const todayDayOfWeek = new Date().getDay(); // 0 is Sunday, 1 is Monday...

  const filteredSchedules = schedules
    .filter((item) => {
      if (scheduleFilter === 'all') return true;
      if (scheduleFilter === 'today') return item.dayOfWeek === todayDayOfWeek;
      return item.dayOfWeek === Number(scheduleFilter);
    })
    .sort((a, b) => {
      if (a.dayOfWeek !== b.dayOfWeek) {
        const dayA = a.dayOfWeek === 0 ? 7 : a.dayOfWeek;
        const dayB = b.dayOfWeek === 0 ? 7 : b.dayOfWeek;
        return dayA - dayB;
      }
      return a.startTime.localeCompare(b.startTime);
    });

  const todaySchedulesCount = schedules.filter((s) => s.dayOfWeek === todayDayOfWeek).length;

  // Mục tiêu học tập hàng tuần (Ví dụ: 25 giờ/tuần)
  const weeklyGoalHours = 25;

  // Lấy dữ liệu thực từ MySQL (enrollments, notifications/activities)
  useEffect(() => {
    let isMounted = true;
    const fetchStudyData = async () => {
      setLoading(true);
      try {
        if (isAuthenticated) {
          // Lấy enrollments
          const res = await api.get('/enrollments');
          const data = res?.data || res || [];
          if (isMounted) {
            setEnrollments(Array.isArray(data) ? data : []);
          }

          // Lấy dữ liệu giờ học thật trong tuần từ MySQL
          try {
            const statsRes = await api.get('/study-sessions/weekly');
            const resBody = statsRes?.data || statsRes;
            const statsList = resBody?.weeklyStats;
            if (Array.isArray(statsList) && statsList.length === 7 && isMounted) {
              setWeeklyStats(statsList);
            }
            if (resBody?.streak && isMounted) {
              setStreakCount(resBody.streak);
            }
          } catch (e) {
            console.warn('Chưa lấy được dữ liệu study-sessions từ server:', e);
          }

          // Lấy thông báo gần nhất làm activities
          try {
            const notifRes = await api.get('/notifications');
            const notifs = notifRes?.data || notifRes || [];
            if (isMounted) {
              setRecentActivities(Array.isArray(notifs) ? notifs.slice(0, 5) : []);
            }
          } catch {
            // fallback
          }

          // Lấy lịch học cá nhân thật 100% từ MySQL
          try {
            const schedRes = await api.get('/study-schedules');
            const schedList = schedRes?.data || schedRes || [];
            if (Array.isArray(schedList) && isMounted) {
              setSchedules(schedList);
            }
          } catch (e) {
            console.warn('Chưa lấy được lịch học cá nhân từ server:', e);
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải dữ liệu học tập:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchStudyData();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  // Pomodoro Countdown Logic
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsTimerRunning(false);
            handleSessionCompleted();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, timerMode]);

  // Khi 1 phiên tập trung hoàn thành
  const handleSessionCompleted = async () => {
    if (timerMode === 'focus') {
      const newSessions = completedSessions + 1;
      setCompletedSessions(newSessions);

      // Cập nhật state hiển thị ngay trên UI
      const todayIndex = (new Date().getDay() + 6) % 7; // Thứ 2 = 0, CN = 6
      setWeeklyStats((prev) => {
        const next = [...prev];
        const current = next[todayIndex] || { day: 'Hôm nay', date: 'HN', minutes: 0, hours: 0, sessions: 0 };
        const newMinutes = current.minutes + 25;
        const newHours = Number((newMinutes / 60).toFixed(1));
        next[todayIndex] = {
          ...current,
          minutes: newMinutes,
          hours: newHours,
          sessions: current.sessions + 1,
        };
        return next;
      });

      // Lưu phiên học thật vào MySQL Database qua API
      if (isAuthenticated) {
        try {
          await api.post('/study-sessions', {
            duration_minutes: 25,
            session_date: new Date().toISOString().split('T')[0],
          });
        } catch (e) {
          console.warn('Lỗi lưu phiên học vào database:', e);
        }
      }

      // Âm báo nhẹ hoặc alert
      if (window.Notification && Notification.permission === 'granted') {
        new Notification('Edusmart Focus', { body: 'Tuyệt vời! Bạn vừa hoàn thành 1 phiên tập trung 25 phút.' });
      }
    }
  };

  const setMode = (mode) => {
    setIsTimerRunning(false);
    setTimerMode(mode);
    if (mode === 'focus') setTimeLeft(25 * 60);
    if (mode === 'shortBreak') setTimeLeft(5 * 60);
    if (mode === 'longBreak') setTimeLeft(15 * 60);
  };

  const resetTimer = () => {
    setIsTimerRunning(false);
    if (timerMode === 'focus') setTimeLeft(25 * 60);
    if (timerMode === 'shortBreak') setTimeLeft(5 * 60);
    if (timerMode === 'longBreak') setTimeLeft(15 * 60);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Tính tổng giờ học trong tuần
  const totalWeeklyMinutes = weeklyStats.reduce((sum, item) => sum + item.minutes, 0);
  const totalWeeklyHours = (totalWeeklyMinutes / 60).toFixed(1);
  const weeklyGoalPct = Math.min(100, Math.round((Number(totalWeeklyHours) / weeklyGoalHours) * 100));

  // Ngày có giờ học cao nhất để scale biểu đồ
  const maxHours = Math.max(...weeklyStats.map((item) => item.hours), 6);

  // Thống kê tiến độ khóa học từ Database
  const totalEnrolled = enrollments.length;
  const completedCourses = enrollments.filter((e) => Number(e.progress) >= 100).length;
  const inProgressCourses = totalEnrolled - completedCourses;
  const averageProgress = totalEnrolled > 0
    ? Math.round(enrollments.reduce((acc, cur) => acc + (Number(cur.progress) || 0), 0) / totalEnrolled)
    : 0;

  // Tính chuỗi ngày học tập (Streak từ database)
  const currentStreak = streakCount || 1;

  return (
    <div className="study-dashboard">
      {/* 1. HERO HEADER: CHÀO MỪNG & TỔNG QUAN HỌC TẬP */}
      <section className="study-hero">
        <div className="study-hero__content">
          <div className="study-hero__badge">
            <span className="pulse-dot" />
            <span>Quản Lý Học Tập Cá Nhân</span>
          </div>
          <h1 className="study-hero__title">
            Chào mừng trở lại, <span>{user?.name || 'Học viên'}</span>!
          </h1>
          <p className="study-hero__desc">
            Theo dõi tiến trình bài giảng, phân tích thời gian học tập trong tuần và rèn luyện thói quen học tập với Pomodoro.
          </p>

          <div className="study-hero__stats-row">
            <div className="hero-stat-pill">
              <span className="stat-label">Tổng giờ học tuần này</span>
              <strong className="stat-value">{totalWeeklyHours} giờ</strong>
            </div>
            <div className="hero-stat-pill">
              <span className="stat-label">Tiến độ trung bình</span>
              <strong className="stat-value">{averageProgress}%</strong>
            </div>
            <div className="hero-stat-pill">
              <span className="stat-label">Chuỗi ngày học</span>
              <strong className="stat-value">🔥 {currentStreak} ngày liên tục</strong>
            </div>
          </div>
        </div>

        <div className="study-hero__trophy">
          <div className="trophy-circle">
            <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="#ffffff" strokeWidth="2">
              <circle cx="12" cy="8" r="7" />
              <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
            </svg>
          </div>
          <div className="trophy-meta">
            <span>Mục tiêu tuần</span>
            <strong>{weeklyGoalPct}% hoàn thành</strong>
          </div>
        </div>
      </section>

      {/* 2. GRID BỐ CỤC CHÍNH (2 CỘT: CỘT LỚN BIỂU ĐỒ & TIẾN ĐỘ, CỘT NHỎ ĐỒNG HỒ & THỐNG KÊ) */}
      <div className="study-layout">
        {/* ================= CỘT TRÁI: BIỂU ĐỒ & TIẾN ĐỘ KHÓA HỌC ================= */}
        <div className="study-main-col">
          {/* A. BIỂU ĐỒ THỜI GIAN HỌC CÁC NGÀY TRONG TUẦN */}
          <div className="study-card chart-card">
            <div className="study-card__header">
              <div>
                <h2 className="study-card__title">Biểu đồ thời gian học các ngày trong tuần</h2>
                <p className="study-card__subtitle">
                  Tổng kết thời lượng học thực tế từ Thứ 2 đến Chủ nhật (Đạt <strong>{totalWeeklyHours}h</strong> / mục tiêu {weeklyGoalHours}h)
                </p>
              </div>
              <div className="chart-legend">
                <span className="legend-indicator" />
                <span className="legend-text">Thời lượng (giờ)</span>
              </div>
            </div>

            {/* Custom Modern Bar Chart */}
            <div className="weekly-barchart">
              <div className="barchart-grid-lines">
                <div className="grid-line"><span>6h</span></div>
                <div className="grid-line"><span>4h</span></div>
                <div className="grid-line"><span>2h</span></div>
                <div className="grid-line"><span>0h</span></div>
              </div>

              <div className="barchart-bars-container">
                {weeklyStats.map((item, index) => {
                  const heightPercent = Math.min(100, Math.round((item.hours / maxHours) * 100));
                  const isToday = index === (new Date().getDay() + 6) % 7;

                  return (
                    <div key={item.day} className={`barchart-col ${isToday ? 'barchart-col--today' : ''}`}>
                      <div className="barchart-bar-wrapper">
                        <div
                          className="barchart-bar-fill"
                          style={{ height: `${heightPercent}%` }}
                        >
                          <span className="barchart-tooltip">{item.hours}h</span>
                        </div>
                      </div>
                      <span className="barchart-day-label">{item.date}</span>
                      <span className="barchart-hour-text">{item.hours}h</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mục tiêu tuần Progress bar */}
            <div className="weekly-goal-track-wrap">
              <div className="goal-info-row">
                <span>Tiến độ đạt mục tiêu tuần ({totalWeeklyHours}/{weeklyGoalHours} giờ)</span>
                <strong>{weeklyGoalPct}%</strong>
              </div>
              <div className="goal-progress-bar">
                <div className="goal-progress-fill" style={{ width: `${weeklyGoalPct}%` }} />
              </div>
            </div>
          </div>

          {/* B. LỊCH HỌC TẬP CÁ NHÂN TRONG TUẦN */}
          <div className="study-card schedule-card">
            <div className="study-card__header schedule-card__header">
              <div>
                <div className="schedule-title-row">
                  <h2 className="study-card__title">Lịch học tập cá nhân trong tuần</h2>
                  {todaySchedulesCount > 0 && (
                    <span className="badge-today-count">
                      <span className="pulse-dot" />
                      Hôm nay có {todaySchedulesCount} ca học
                    </span>
                  )}
                </div>
                <p className="study-card__subtitle">
                  Thiết lập thời khóa biểu tự học, theo dõi ca học hôm nay và vào phòng học nhanh chỉ với 1 click.
                </p>
              </div>

              <button
                type="button"
                className="btn-add-schedule"
                onClick={handleOpenAddModal}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Thêm lịch học</span>
              </button>
            </div>

            {/* Filter Pills */}
            <div className="schedule-filters-bar">
              <button
                type="button"
                className={`filter-pill ${scheduleFilter === 'all' ? 'active' : ''}`}
                onClick={() => setScheduleFilter('all')}
              >
                Tất cả tuần ({schedules.length})
              </button>
              <button
                type="button"
                className={`filter-pill filter-pill--today ${scheduleFilter === 'today' ? 'active' : ''}`}
                onClick={() => setScheduleFilter('today')}
              >
                🔥 Hôm nay ({todaySchedulesCount})
              </button>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const count = schedules.filter((s) => s.dayOfWeek === d).length;
                const isCurrentDay = todayDayOfWeek === d;
                return (
                  <button
                    key={d}
                    type="button"
                    className={`filter-pill ${scheduleFilter === d ? 'active' : ''} ${isCurrentDay ? 'is-today' : ''}`}
                    onClick={() => setScheduleFilter(d)}
                  >
                    {DAY_LABELS[d]} {count > 0 ? `(${count})` : ''}
                  </button>
                );
              })}
            </div>

            {/* Schedule List */}
            {filteredSchedules.length === 0 ? (
              <div className="schedule-empty-box">
                <div className="schedule-empty-icon">📅</div>
                <h4>Không có ca học nào {scheduleFilter === 'today' ? 'trong ngày hôm nay' : 'phù hợp với bộ lọc'}</h4>
                <p>Hãy lên lịch học đều đặn mỗi tuần để duy trì thói quen học tập thực chiến.</p>
                <button
                  type="button"
                  className="btn-add-schedule-empty"
                  onClick={handleOpenAddModal}
                >
                  + Thiết lập lịch học mới
                </button>
              </div>
            ) : (
              <div className="schedule-grid">
                {filteredSchedules.map((item) => {
                  const isToday = item.dayOfWeek === todayDayOfWeek;
                  const typeInfo = TYPE_CONFIG[item.type] || TYPE_CONFIG.video;

                  return (
                    <div
                      key={item.id}
                      className={`schedule-card-item ${isToday ? 'is-today' : ''} ${item.isCompleted ? 'is-completed' : ''}`}
                    >
                      {/* Cột trái: Giờ & Thứ */}
                      <div className="schedule-item__left">
                        <span className="schedule-day-name">{DAY_LABELS[item.dayOfWeek]}</span>
                        <div className="schedule-time-range">
                          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                          </svg>
                          <span>{item.startTime} - {item.endTime}</span>
                        </div>
                        {isToday && (
                          <span className="today-chip">
                            <span className="pulse-dot" />
                            Hôm nay
                          </span>
                        )}
                      </div>

                      {/* Cột giữa: Thông tin khóa học & Ghi chú */}
                      <div className="schedule-item__body">
                        <div className="schedule-body__top">
                          <span className={`schedule-type-badge ${typeInfo.badgeClass}`}>
                            {typeInfo.icon} {typeInfo.label}
                          </span>
                          {item.isCompleted && (
                            <span className="completed-badge">
                              ✓ Đã học xong
                            </span>
                          )}
                        </div>

                        <h3 className="schedule-course-title">
                          <Link to={`/learning/${item.courseSlug}`}>
                            {item.courseTitle}
                          </Link>
                        </h3>

                        {item.note && (
                          <p className="schedule-note-text">
                            <strong>Mục tiêu:</strong> {item.note}
                          </p>
                        )}
                      </div>

                      {/* Cột phải: Thao tác Vào học / Hoàn thành / Xóa */}
                      <div className="schedule-item__actions">
                        <button
                          type="button"
                          className={`btn-check-complete ${item.isCompleted ? 'checked' : ''}`}
                          onClick={() => handleToggleSchedule(item.id)}
                          title={item.isCompleted ? 'Đánh dấu chưa học' : 'Đánh dấu đã hoàn thành'}
                        >
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>{item.isCompleted ? 'Đã xong' : 'Xong'}</span>
                        </button>

                        <Link
                          to={`/learning/${item.courseSlug}`}
                          className="btn-quick-learning"
                        >
                          <span>Vào học</span>
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </Link>

                        <button
                          type="button"
                          className="btn-delete-schedule"
                          onClick={() => handleDeleteSchedule(item.id)}
                          title="Xóa lịch học này"
                        >
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* C. VIEW TIẾN ĐỘ CÁC KHÓA HỌC ĐANG HỌC TỪ DATABASE */}
          <div className="study-card courses-progress-card">
            <div className="study-card__header">
              <div>
                <h2 className="study-card__title">Tiến độ các khóa học đang theo dõi</h2>
                <p className="study-card__subtitle">
                  Dữ liệu trực tiếp từ tài khoản của bạn ({inProgressCourses} khóa đang học, {completedCourses} khóa đã hoàn thành)
                </p>
              </div>
              <Link to="/khoa-hoc-cua-toi" className="btn-view-all-link">
                Xem tất cả khóa học ›
              </Link>
            </div>

            {loading ? (
              <div className="study-loading-state">
                <div className="spinner" />
                <p>Đang đồng bộ dữ liệu khóa học...</p>
              </div>
            ) : enrollments.length === 0 ? (
              <div className="study-empty-courses">
                <p>Bạn chưa ghi danh khóa học nào.</p>
                <Link to="/" className="btn-explore-now">Khám phá khóa học ngay</Link>
              </div>
            ) : (
              <div className="study-courses-list">
                {enrollments.map((course) => {
                  const progressVal = Number(course.progress) || 0;
                  const isDone = progressVal >= 100;

                  return (
                    <div key={course.id} className="study-course-row">
                      <div className="course-row__media">
                        <img
                          src={course.thumbnail || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=300&q=80'}
                          alt={course.title}
                        />
                      </div>

                      <div className="course-row__info">
                        <div className="course-row__title-wrap">
                          <h3 className="course-row__title">
                            <Link to={`/learning/${course.slug}`}>{course.title}</Link>
                          </h3>
                          <span className={`status-pill ${isDone ? 'done' : 'studying'}`}>
                            {isDone ? 'Đã hoàn thành' : `${progressVal}%`}
                          </span>
                        </div>

                        <p className="course-row__current-lesson">
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                          <span>{course.currentLesson || 'Bài giảng tiếp theo'}</span>
                        </p>

                        <div className="course-row__progress-track">
                          <div
                            className={`course-row__progress-thumb ${isDone ? 'thumb-done' : ''}`}
                            style={{ width: `${progressVal}%` }}
                          />
                        </div>
                      </div>

                      <div className="course-row__action">
                        <Link
                          to={`/learning/${course.slug}`}
                          className={`btn-action-study ${isDone ? 'btn-review' : 'btn-continue'}`}
                        >
                          {isDone ? 'Ôn tập' : 'Vào học'}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ================= CỘT PHẢI: ĐỒNG HỒ TẬP TRUNG & WIDGET TIỆN ÍCH ================= */}
        <aside className="study-side-col">
          {/* A. ĐỒNG HỒ TẬP TRUNG (POMODORO FOCUS TIMER) */}
          <div className="study-card focus-timer-card">
            <div className="study-card__header">
              <div>
                <h2 className="study-card__title">Đồng hồ tập trung</h2>
                <p className="study-card__subtitle">Phương pháp Pomodoro (25 phút học / 5 phút nghỉ)</p>
              </div>
              <span className="timer-badge">🍅 {completedSessions} phiên</span>
            </div>

            {/* Mode Switcher */}
            <div className="timer-mode-switcher">
              <button
                type="button"
                className={`timer-tab-btn ${timerMode === 'focus' ? 'active' : ''}`}
                onClick={() => setMode('focus')}
              >
                Tập trung
              </button>
              <button
                type="button"
                className={`timer-tab-btn ${timerMode === 'shortBreak' ? 'active' : ''}`}
                onClick={() => setMode('shortBreak')}
              >
                Nghỉ ngắn
              </button>
              <button
                type="button"
                className={`timer-tab-btn ${timerMode === 'longBreak' ? 'active' : ''}`}
                onClick={() => setMode('longBreak')}
              >
                Nghỉ dài
              </button>
            </div>

            {/* Clock Face Display */}
            <div className="timer-clock-display">
              <div className={`timer-ring ${isTimerRunning ? 'running' : ''}`}>
                <span className="timer-digits">{formatTime(timeLeft)}</span>
                <span className="timer-status-hint">
                  {isTimerRunning
                    ? (timerMode === 'focus' ? 'Đang trong phiên tập trung...' : 'Đang trong giờ nghỉ ngơi...')
                    : 'Sẵn sàng bắt đầu'}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="timer-controls">
              <button
                type="button"
                className={`btn-timer-primary ${isTimerRunning ? 'pause' : 'start'}`}
                onClick={() => setIsTimerRunning(!isTimerRunning)}
              >
                {isTimerRunning ? (
                  <>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>Bắt đầu phiên học</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn-timer-reset"
                onClick={resetTimer}
                title="Đặt lại đồng hồ"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
            </div>

            <p className="timer-tip">
              💡 <em>Mỗi phiên tập trung 25 phút giúp tăng 200% khả năng ghi nhớ lý thuyết và code thực hành.</em>
            </p>
          </div>

          {/* B. THỐNG KÊ CHI TIẾT & CHỨNG CHỈ */}
          <div className="study-card stats-summary-card">
            <h3 className="study-card__title">Tổng kết học tập cá nhân</h3>
            <div className="quick-metrics-grid">
              <div className="metric-box">
                <span className="metric-box__num">{totalEnrolled}</span>
                <span className="metric-box__lbl">Khóa học ghi danh</span>
              </div>
              <div className="metric-box">
                <span className="metric-box__num">{completedCourses}</span>
                <span className="metric-box__lbl">Khóa tốt nghiệp</span>
              </div>
              <div className="metric-box">
                <span className="metric-box__num">{completedSessions}</span>
                <span className="metric-box__lbl">Phiên Pomodoro</span>
              </div>
              <div className="metric-box">
                <span className="metric-box__num">{totalWeeklyHours}h</span>
                <span className="metric-box__lbl">Tích lũy tuần</span>
              </div>
            </div>
          </div>

          {/* C. LỊCH SỬ HOẠT ĐỘNG GẦN ĐÂY TỪ NOTIFICATIONS */}
          <div className="study-card activities-feed-card">
            <h3 className="study-card__title">Hoạt động học tập gần đây</h3>
            <div className="study-activities-timeline">
              {recentActivities.length > 0 ? (
                recentActivities.map((act) => (
                  <div key={act.id} className="timeline-item">
                    <div className="timeline-dot" />
                    <div className="timeline-info">
                      <strong className="timeline-title">{act.title}</strong>
                      <p className="timeline-desc">{act.message}</p>
                      <span className="timeline-time">
                        {new Date(act.created_at).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="timeline-empty">
                  <span>Chưa có hoạt động nào được ghi nhận.</span>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* 3. MODAL THIẾT LẬP LỊCH HỌC CÁ NHÂN */}
      {isScheduleModalOpen && (
        <div className="schedule-modal-backdrop" onClick={() => setIsScheduleModalOpen(false)}>
          <div className="schedule-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="schedule-modal-header">
              <div>
                <h3 className="schedule-modal-title">Thiết lập lịch học cá nhân</h3>
                <p className="schedule-modal-desc">Lên thời khóa biểu tự học đều đặn để đạt mục tiêu của bạn.</p>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setIsScheduleModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="schedule-modal-form">
              {/* Chọn khóa học */}
              <div className="schedule-form-group">
                <label className="schedule-form-label">Khóa học cần lên lịch *</label>
                {enrollments.length > 0 ? (
                  <select
                    className="schedule-form-select"
                    value={scheduleForm.courseSlug}
                    onChange={(e) => {
                      const selected = enrollments.find((en) => en.slug === e.target.value);
                      setScheduleForm({
                        ...scheduleForm,
                        courseSlug: e.target.value,
                        courseTitle: selected?.title || scheduleForm.courseTitle,
                      });
                    }}
                    required
                  >
                    {enrollments.map((en) => (
                      <option key={en.id} value={en.slug}>
                        {en.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="schedule-form-input"
                    placeholder="Nhập tên khóa học (ví dụ: Lập trình ReactJS)"
                    value={scheduleForm.courseTitle}
                    onChange={(e) =>
                      setScheduleForm({
                        ...scheduleForm,
                        courseTitle: e.target.value,
                        courseSlug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                      })
                    }
                    required
                  />
                )}
              </div>

              {/* Hàng: Thứ trong tuần & Hình thức học */}
              <div className="schedule-form-row">
                <div className="schedule-form-group">
                  <label className="schedule-form-label">Thứ trong tuần *</label>
                  <select
                    className="schedule-form-select"
                    value={scheduleForm.dayOfWeek}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, dayOfWeek: Number(e.target.value) })
                    }
                  >
                    <option value={1}>Thứ 2</option>
                    <option value={2}>Thứ 3</option>
                    <option value={3}>Thứ 4</option>
                    <option value={4}>Thứ 5</option>
                    <option value={5}>Thứ 6</option>
                    <option value={6}>Thứ 7</option>
                    <option value={0}>Chủ nhật</option>
                  </select>
                </div>

                <div className="schedule-form-group">
                  <label className="schedule-form-label">Hình thức học *</label>
                  <select
                    className="schedule-form-select"
                    value={scheduleForm.type}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, type: e.target.value })
                    }
                  >
                    <option value="video">🎬 Xem bài giảng video</option>
                    <option value="practice">💻 Thực hành code / Project</option>
                    <option value="quiz">📝 Làm bài tập / Trắc nghiệm</option>
                    <option value="review">📚 Ôn tập kiến thức</option>
                  </select>
                </div>
              </div>

              {/* Hàng: Khung giờ bắt đầu & kết thúc */}
              <div className="schedule-form-row">
                <div className="schedule-form-group">
                  <label className="schedule-form-label">Giờ bắt đầu *</label>
                  <input
                    type="time"
                    className="schedule-form-input"
                    value={scheduleForm.startTime}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, startTime: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="schedule-form-group">
                  <label className="schedule-form-label">Giờ kết thúc *</label>
                  <input
                    type="time"
                    className="schedule-form-input"
                    value={scheduleForm.endTime}
                    onChange={(e) =>
                      setScheduleForm({ ...scheduleForm, endTime: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              {/* Ghi chú mục tiêu */}
              <div className="schedule-form-group">
                <label className="schedule-form-label">Mục tiêu cụ thể buổi học</label>
                <input
                  type="text"
                  className="schedule-form-input"
                  placeholder="Ví dụ: Hoàn thành bài 2.2, giải quyết bug state..."
                  value={scheduleForm.note}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, note: e.target.value })
                  }
                />
              </div>

              {/* Nút hành động */}
              <div className="schedule-modal-actions">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setIsScheduleModalOpen(false)}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="btn-modal-submit">
                  Lưu lịch học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudyManagementPage;
