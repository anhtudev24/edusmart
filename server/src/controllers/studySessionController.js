import db from '../config/db.js';

/**
 * LẤY THỐNG KÊ GIỜ HỌC TRONG TUẦN HIỆN TẠI TỪ DATABASE
 * GET /api/v1/study-sessions/weekly
 */
export const getWeeklyStudyStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Xác định Thứ 2 và Chủ nhật của tuần hiện tại
    const now = new Date();
    const currentDay = now.getDay(); // 0: CN, 1: T2, ..., 6: T7
    const diffToMonday = (currentDay + 6) % 7; // T2: 0, T3: 1, ..., CN: 6

    const monday = new Date(now);
    monday.setDate(now.getDate() - diffToMonday);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const formatYMD = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const mondayStr = formatYMD(monday);
    const sundayStr = formatYMD(sunday);

    // Truy vấn dữ liệu phiên học trong tuần hiện tại
    const [rows] = await db.query(
      `SELECT DATE_FORMAT(session_date, '%Y-%m-%d') as session_date, 
              SUM(duration_minutes) as total_minutes, 
              COUNT(*) as session_count
       FROM study_sessions
       WHERE user_id = ? AND session_date >= ? AND session_date <= ?
       GROUP BY session_date`,
      [userId, mondayStr, sundayStr]
    );

    const statsMap = {};
    rows.forEach((r) => {
      statsMap[r.session_date] = {
        minutes: Number(r.total_minutes) || 0,
        sessions: Number(r.session_count) || 0,
      };
    });

    const dayNames = [
      { day: 'Thứ 2', date: 'T2' },
      { day: 'Thứ 3', date: 'T3' },
      { day: 'Thứ 4', date: 'T4' },
      { day: 'Thứ 5', date: 'T5' },
      { day: 'Thứ 6', date: 'T6' },
      { day: 'Thứ 7', date: 'T7' },
      { day: 'Chủ nhật', date: 'CN' },
    ];

    const weeklyStats = dayNames.map((d, index) => {
      const targetDate = new Date(monday);
      targetDate.setDate(monday.getDate() + index);
      const ymd = formatYMD(targetDate);
      const data = statsMap[ymd] || { minutes: 0, sessions: 0 };
      const hours = Number((data.minutes / 60).toFixed(1));

      return {
        day: d.day,
        date: d.date,
        fullDate: ymd,
        hours: hours,
        minutes: data.minutes,
        sessions: data.sessions,
      };
    });

    // Tính streak học tập liên tục từ database
    const [allDatesRows] = await db.query(
      `SELECT DISTINCT DATE_FORMAT(session_date, '%Y-%m-%d') as s_date
       FROM study_sessions
       WHERE user_id = ?
       ORDER BY s_date DESC`,
      [userId]
    );

    let streak = 0;
    if (allDatesRows.length > 0) {
      const datesSet = new Set(allDatesRows.map((r) => r.s_date));
      const checkDate = new Date(now);
      
      // Nếu hôm nay chưa học, kiểm tra bắt đầu từ hôm qua
      const todayStr = formatYMD(checkDate);
      if (!datesSet.has(todayStr)) {
        checkDate.setDate(checkDate.getDate() - 1);
      }

      while (datesSet.has(formatYMD(checkDate))) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    }

    const totalMinutes = weeklyStats.reduce((sum, item) => sum + item.minutes, 0);
    const totalHours = Number((totalMinutes / 60).toFixed(1));

    return res.status(200).json({
      success: true,
      data: {
        weeklyStats,
        totalMinutes,
        totalHours,
        streak: streak || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * LƯU PHIÊN HỌC (POMODORO HOẶC HOÀN THÀNH BÀI HỌC) VÀO DATABASE
 * POST /api/v1/study-sessions
 */
export const recordStudySession = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { duration_minutes = 25, session_date } = req.body;

    const targetDate = session_date || new Date().toISOString().split('T')[0];

    const [result] = await db.query(
      `INSERT INTO study_sessions (user_id, duration_minutes, session_date)
       VALUES (?, ?, ?)`,
      [userId, Number(duration_minutes) || 25, targetDate]
    );

    return res.status(201).json({
      success: true,
      message: 'Lưu phiên học tập thành công!',
      data: {
        id: result.insertId,
        userId,
        durationMinutes: duration_minutes,
        sessionDate: targetDate,
      },
    });
  } catch (error) {
    next(error);
  }
};
