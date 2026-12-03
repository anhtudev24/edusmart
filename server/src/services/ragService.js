import db from '../config/db.js';

const DAY_NAMES = {
  0: 'Chủ nhật',
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
};

/**
 * Chuẩn hóa chuỗi tiếng Việt để tìm kiếm từ khóa RAG chính xác hơn
 */
const normalizeText = (str = '') =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

/**
 * Tính điểm tương đồng từ khóa giữa câu hỏi và tài liệu (Lightweight Lexical Retrieval)
 */
const scoreRelevance = (query, text) => {
  const normQuery = normalizeText(query);
  const normText = normalizeText(text);
  const tokens = normQuery.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return 0;

  let score = 0;
  for (const token of tokens) {
    if (normText.includes(token)) {
      score += 1;
    }
  }
  return score;
};

/**
 * Truy xuất toàn bộ ngữ cảnh cá nhân + tri thức hệ thống (RAG Retrieval)
 */
export const retrieveContext = async (userId, query = '') => {
  const todayDow = new Date().getDay();
  const tomorrowDow = (todayDow + 1) % 7;

  // 1. Lấy thông tin sinh viên, khóa học đã đăng ký và lịch học
  let userInfo = null;
  let enrollments = [];
  let schedules = [];

  if (userId) {
    const [[u]] = await db.query('SELECT id, name, email, role FROM users WHERE id = ?', [userId]);
    userInfo = u || null;

    const [enrRows] = await db.query(
      `SELECT c.id, c.title, c.slug, e.progress_percent, e.current_lesson_title, e.certificate_code
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       WHERE e.user_id = ?
       ORDER BY e.updated_at DESC`,
      [userId]
    );
    enrollments = enrRows;

    const [schRows] = await db.query(
      `SELECT id, course_title, course_slug, day_of_week, start_time, end_time, type, note, is_completed
       FROM study_schedules
       WHERE user_id = ?
       ORDER BY CASE WHEN day_of_week = 0 THEN 7 ELSE day_of_week END ASC, start_time ASC`,
      [userId]
    );
    schedules = schRows;
  }

  const todaySchedules = schedules.filter((s) => Number(s.day_of_week) === todayDow);
  const tomorrowSchedules = schedules.filter((s) => Number(s.day_of_week) === tomorrowDow);

  // 2. Lấy kho tri thức Khóa học, Bài học, Lộ trình
  const [allCourses] = await db.query(
    `SELECT c.id, c.title, c.slug, c.description, c.price, c.duration, cat.name AS category_name
     FROM courses c
     LEFT JOIN categories cat ON c.category_id = cat.id`
  );

  const [roadmapRows] = await db.query(
    `SELECT id, title, slug, description, steps_json, skills_json
     FROM roadmaps`
  );

  const allRoadmaps = roadmapRows.map((item) => {
    let rawSteps = [];
    try {
      rawSteps = typeof item.steps_json === 'string' ? JSON.parse(item.steps_json) : (item.steps_json || []);
    } catch {
      rawSteps = [];
    }
    return {
      id: item.id,
      title: item.title,
      slug: item.slug,
      tag_badge: (item.title || '').replace('Lộ trình ', '').replace('Lộ trình học ', ''),
      description: item.description || '',
      courses_count: rawSteps.length * 2 || 8,
      hours_count: `${rawSteps.length * 30 || 120}+`,
    };
  });

  const [allLessons] = await db.query(
    `SELECT l.id, l.title, l.section_name, c.title AS course_title, c.slug AS course_slug
     FROM lessons l
     JOIN courses c ON l.course_id = c.id
     LIMIT 120`
  );

  // 3. Xếp hạng Top-K tài liệu liên quan nhất đến câu hỏi (RAG Ranking)
  const rankedCourses = allCourses
    .map((c) => ({
      ...c,
      score: scoreRelevance(query, `${c.title} ${c.description || ''} ${c.category_name || ''}`),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const rankedRoadmaps = allRoadmaps
    .map((r) => ({
      ...r,
      score: scoreRelevance(query, `${r.title} ${r.tag_badge} ${r.description || ''}`),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const rankedLessons = allLessons
    .map((l) => ({
      ...l,
      score: scoreRelevance(query, `${l.title} ${l.section_name} ${l.course_title}`),
    }))
    .filter((l) => l.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  // 4. Tạo văn bản ngữ cảnh (Context Prompt) và danh sách nguồn trích dẫn (Sources)
  const sources = [];
  if (todaySchedules.length > 0) {
    sources.push({ type: 'schedule', label: `Lịch học hôm nay (${todaySchedules.length} buổi)` });
  }
  if (enrollments.length > 0) {
    sources.push({ type: 'enrollment', label: `${enrollments.length} khóa học đang theo dõi` });
  }
  rankedCourses
    .filter((c) => c.score > 0)
    .slice(0, 2)
    .forEach((c) => sources.push({ type: 'course', label: `Khóa học: ${c.title}`, slug: c.slug }));
  rankedRoadmaps
    .filter((r) => r.score > 0)
    .slice(0, 1)
    .forEach((r) => sources.push({ type: 'roadmap', label: `Lộ trình: ${r.title}` }));

  const contextLines = [
    `Thời gian hiện tại: ${DAY_NAMES[todayDow]}, ${new Date().toLocaleDateString('vi-VN')}.`,
    userInfo ? `Sinh viên: ${userInfo.name} (${userInfo.email}).` : 'Sinh viên: Khách.',
    '',
    '--- LỊCH HỌC CỦA SINH VIÊN ---',
    todaySchedules.length > 0
      ? `Hôm nay (${DAY_NAMES[todayDow]}):\n` +
        todaySchedules
          .map(
            (s) =>
              `- ${s.start_time}-${s.end_time}: ${s.course_title} (${s.type}) [${s.is_completed ? 'Đã xong' : 'Chưa học'}]${s.note ? ` - Ghi chú: ${s.note}` : ''}`
          )
          .join('\n')
      : `Hôm nay (${DAY_NAMES[todayDow]}): Không có lịch học nào.`,
    tomorrowSchedules.length > 0
      ? `Ngày mai (${DAY_NAMES[tomorrowDow]}):\n` +
        tomorrowSchedules.map((s) => `- ${s.start_time}-${s.end_time}: ${s.course_title}`).join('\n')
      : '',
    schedules.length > 0
      ? `Tổng lịch trong tuần: ${schedules.length} buổi (${schedules.map((s) => `${DAY_NAMES[s.day_of_week]} ${s.start_time}: ${s.course_title}`).join('; ')}).`
      : 'Chưa có lịch học nào trong tuần.',
    '',
    '--- TIẾN ĐỘ KHÓA HỌC CỦA SINH VIÊN ---',
    enrollments.length > 0
      ? enrollments
          .map(
            (e) =>
              `- ${e.title}: ${e.progress_percent}% (Bài hiện tại: ${e.current_lesson_title || 'Mới bắt đầu'})`
          )
          .join('\n')
      : 'Sinh viên chưa đăng ký khóa học nào.',
    '',
    '--- KHÓA HỌC LIÊN QUAN TRONG HỆ THỐNG ---',
    rankedCourses
      .map(
        (c) =>
          `- ${c.title} | Danh mục: ${c.category_name || 'Lập trình'} | Thời lượng: ${c.duration || 'N/A'} | Giá: ${Number(c.price) > 0 ? Number(c.price).toLocaleString('vi-VN') + 'đ' : 'Miễn phí'} | Mô tả: ${c.description || ''}`
      )
      .join('\n'),
    '',
    '--- LỘ TRÌNH HỌC TẬP ---',
    rankedRoadmaps
      .map((r) => `- ${r.title} (${r.tag_badge}): ${r.description} (${r.courses_count} khóa, ${r.hours_count})`)
      .join('\n'),
  ];

  if (rankedLessons.length > 0) {
    contextLines.push(
      '',
      '--- BÀI HỌC LIÊN QUAN ---',
      rankedLessons.map((l) => `- [${l.course_title}] ${l.section_name}: ${l.title}`).join('\n')
    );
  }

  return {
    contextText: contextLines.filter(Boolean).join('\n'),
    sources,
    reminders: {
      todayLabel: DAY_NAMES[todayDow],
      todayCount: todaySchedules.filter((s) => !s.is_completed).length,
      todaySchedules,
      tomorrowSchedules,
      inProgressCourses: enrollments.filter((e) => Number(e.progress_percent) < 100),
    },
    meta: {
      rankedCourses,
      rankedRoadmaps,
      rankedLessons,
      enrollments,
      schedules,
      userInfo,
    },
  };
};
