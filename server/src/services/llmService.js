/**
 * Service gọi LLM (Google Gemini / OpenAI) kết hợp ngữ cảnh RAG
 * Có chế độ Smart Local RAG Fallback khi chưa cấu hình API key
 */

const buildSystemPrompt = (contextText) => `Bạn là Edusmart AI — Trợ lý ảo học tập thông minh dành cho sinh viên trên nền tảng E-Learning Edusmart.
Nhiệm vụ của bạn:
1. Hỏi đáp kiến thức lập trình, giải đáp thắc mắc về khóa học, bài học, lộ trình.
2. Gợi ý khóa học, lộ trình học tập phù hợp với tiến độ hiện tại của sinh viên.
3. Nhắc lịch học / lịch hẹn sắp tới của sinh viên một cách chủ động, thân thiện.

Quy tắc bắt buộc:
- CHỈ sử dụng thông tin khóa học, lộ trình, lịch học và tiến độ có trong phần NGỮ CẢNH HỆ THỐNG (RAG CONTEXT) bên dưới khi nói về dữ liệu của Edusmart hoặc của sinh viên. Không tự bịa ra khóa học hay lịch học không tồn tại.
- Trả lời bằng tiếng Việt tự nhiên, ngắn gọn, rõ ràng, có gạch đầu dòng dễ đọc.

=== NGỮ CẢNH HỆ THỐNG (RAG CONTEXT) ===
${contextText}
========================================`;

const callGemini = async (apiKey, systemPrompt, history, userMessage) => {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 700,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!reply) throw new Error('Gemini không trả về nội dung');
  return reply.trim();
};

const callOpenAI = async (apiKey, systemPrompt, history, userMessage) => {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      max_tokens: 700,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error('OpenAI không trả về nội dung');
  return reply.trim();
};

/**
 * Fallback thông minh dựa trên dữ liệu RAG khi chưa cấu hình API key LLM
 */
const buildLocalRagReply = (userMessage, ragResult) => {
  const q = userMessage.toLowerCase();
  const { reminders, meta } = ragResult;
  const studentName = meta.userInfo?.name || 'bạn';

  if (q.includes('lịch') || q.includes('hôm nay') || q.includes('hẹn') || q.includes('mai')) {
    const lines = [`Chào ${studentName}, đây là thông tin lịch học của bạn:`];
    if (reminders.todaySchedules.length > 0) {
      lines.push(`\n**Lịch học hôm nay (${reminders.todayLabel}):**`);
      reminders.todaySchedules.forEach((s) => {
        lines.push(`• ${s.start_time} – ${s.end_time}: **${s.course_title}** (${s.is_completed ? 'Đã hoàn thành' : 'Chưa học'})`);
      });
    } else {
      lines.push(`\n• Hôm nay (${reminders.todayLabel}) bạn chưa có buổi học nào được xếp lịch.`);
    }

    if (reminders.tomorrowSchedules.length > 0) {
      lines.push(`\n**Lịch học ngày mai:**`);
      reminders.tomorrowSchedules.forEach((s) => {
        lines.push(`• ${s.start_time} – ${s.end_time}: **${s.course_title}**`);
      });
    }
    lines.push('\nBạn có thể vào mục **Góc học tập** để thêm hoặc điều chỉnh lịch học bất cứ lúc nào!');
    return lines.join('\n');
  }

  if (q.includes('tiến độ') || q.includes('đang học') || q.includes('của tôi')) {
    if (meta.enrollments.length === 0) {
      return `Chào ${studentName}, hiện tại bạn chưa đăng ký khóa học nào. Bạn có muốn mình gợi ý một khóa học phù hợp để bắt đầu không?`;
    }
    const lines = [`Tiến độ học tập hiện tại của ${studentName}:`];
    meta.enrollments.forEach((e) => {
      lines.push(`• **${e.title}**: ${e.progress_percent}% (Đang dừng ở: *${e.current_lesson_title || 'Bài đầu tiên'}*)`);
    });
    return lines.join('\n');
  }

  if (q.includes('lộ trình') || q.includes('front') || q.includes('back') || q.includes('fullstack') || q.includes('devops')) {
    const roadmaps = meta.rankedRoadmaps || [];
    if (roadmaps.length > 0) {
      const lines = [`Dựa trên hệ thống Edusmart, đây là các lộ trình phù hợp cho ${studentName}:`];
      roadmaps.forEach((r) => {
        lines.push(`• **${r.title}** (${r.tag_badge}): ${r.description} — gồm ${r.courses_count} khóa học (${r.hours_count}).`);
      });
      return lines.join('\n');
    }
  }

  const topCourses = meta.rankedCourses || [];
  const lines = [
    `Chào ${studentName}! Mình đã tra cứu dữ liệu từ hệ thống Edusmart cho câu hỏi của bạn:`,
  ];
  if (topCourses.length > 0) {
    lines.push('\n**Khóa học liên quan gợi ý:**');
    topCourses.slice(0, 3).forEach((c) => {
      const priceText = Number(c.price) > 0 ? `${Number(c.price).toLocaleString('vi-VN')}đ` : 'Miễn phí';
      lines.push(`• **${c.title}** (${priceText}) — ${c.description || 'Khóa học thực chiến'}`);
    });
  }
  if (reminders.todayCount > 0) {
    lines.push(`\n⏰ *Nhắc nhỏ:* Hôm nay bạn còn **${reminders.todayCount} buổi học** chưa hoàn thành đó nhé!`);
  }
  return lines.join('\n');
};

export const generateAiReply = async ({ userMessage, history = [], ragResult }) => {
  const systemPrompt = buildSystemPrompt(ragResult.contextText);
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openAiKey = process.env.OPENAI_API_KEY?.trim();

  if (geminiKey) {
    try {
      const reply = await callGemini(geminiKey, systemPrompt, history, userMessage);
      return { reply, mode: 'gemini-rag' };
    } catch (err) {
      console.warn('⚠️ Gemini fallback to local RAG:', err.message);
    }
  }

  if (openAiKey) {
    try {
      const reply = await callOpenAI(openAiKey, systemPrompt, history, userMessage);
      return { reply, mode: 'openai-rag' };
    } catch (err) {
      console.warn('⚠️ OpenAI fallback to local RAG:', err.message);
    }
  }

  return {
    reply: buildLocalRagReply(userMessage, ragResult),
    mode: 'rag-local',
  };
};
