import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import './AiAssistantWidget.css';

const QUICK_PROMPTS = [
  'Hôm nay tôi có lịch học gì?',
  'Gợi ý khóa học cho tôi',
  'Tiến độ học tập của tôi',
  'Tư vấn lộ trình Front-end',
];

const renderFormattedText = (text = '') => {
  // Hỗ trợ in đậm **text** đơn giản và an toàn (không dùng dangerouslySetInnerHTML)
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const AiAssistantWidget = () => {
  const { user, isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Xin chào! Mình là Trợ lý ảo của Edusmart. Mình có thể giúp bạn giải đáp thắc mắc, gợi ý khóa học/lộ trình và nhắc lịch học hôm nay!',
      sources: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [reminders, setReminders] = useState(null);
  const [showQuickSchedule, setShowQuickSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    course_title: '',
    day_of_week: new Date().getDay(),
    start_time: '20:00',
    end_time: '21:30',
  });

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setReminders(null);
      return;
    }
    const fetchReminders = async () => {
      try {
        const res = await api.get('/ai/reminders');
        setReminders(res.data || null);
      } catch {
        // im lặng nếu chưa kết nối
      }
    };
    fetchReminders();
  }, [isAuthenticated]);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const res = await api.post('/ai/chat', {
        message: trimmed,
        history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      });

      const data = res.data || {};
      if (data.reminders) {
        setReminders(data.reminders);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply || 'Mình đã tiếp nhận câu hỏi của bạn.',
          sources: data.sources || [],
          mode: data.mode,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err?.message || 'Xin lỗi, trợ lý AI đang bận. Bạn thử lại sau nhé!',
          sources: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleQuickScheduleSubmit = async (e) => {
    e.preventDefault();
    if (!scheduleForm.course_title.trim()) return;
    try {
      await api.post('/ai/quick-schedule', scheduleForm);
      setShowQuickSchedule(false);
      setScheduleForm((prev) => ({ ...prev, course_title: '' }));
      const remRes = await api.get('/ai/reminders');
      setReminders(remRes.data || null);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Đã đặt lịch nhắc học **${scheduleForm.course_title}** lúc **${scheduleForm.start_time} - ${scheduleForm.end_time}** thành công!`,
          sources: [{ label: 'Đã lưu vào Lịch học của bạn' }],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err?.message || 'Vui lòng đăng nhập để đặt lịch nhắc học.',
          sources: [],
        },
      ]);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: 'assistant',
        content: `Chào ${user?.name || 'bạn'}! Bạn cần mình hỗ trợ hỏi đáp, gợi ý khóa học hay kiểm tra lịch học hôm nay?`,
        sources: [],
      },
    ]);
  };

  const todayCount = reminders?.todayCount || 0;

  return (
    <>
      {open && (
        <div className="ai-panel" role="dialog" aria-label="Trợ lý ảo Edusmart AI">
          <div className="ai-panel__header">
            <div className="ai-panel__title-wrap">
              <div className="ai-panel__avatar">🤖</div>
              <div>
                <h3 className="ai-panel__title">Edusmart AI Tutor</h3>
                <span className="ai-panel__sub">Trợ lý học tập LLM + RAG</span>
              </div>
            </div>
            <div className="ai-panel__header-actions">
              {isAuthenticated && (
                <button
                  type="button"
                  className="ai-icon-btn"
                  onClick={() => setShowQuickSchedule((s) => !s)}
                  title="Đặt lịch nhắc học nhanh"
                >
                  + Lịch
                </button>
              )}
              <button type="button" className="ai-icon-btn" onClick={handleReset} title="Làm mới">
                ↻
              </button>
              <button type="button" className="ai-icon-btn" onClick={() => setOpen(false)} title="Đóng">
                ✕
              </button>
            </div>
          </div>

          {todayCount > 0 && (
            <div className="ai-reminder-banner">
              <span>
                ⏰ Hôm nay ({reminders.todayLabel}) bạn có <strong>{todayCount} buổi học</strong> chưa hoàn thành.
              </span>
              <button
                type="button"
                className="ai-prompt-chip"
                style={{ padding: '2px 8px', fontSize: 11 }}
                onClick={() => sendMessage('Hôm nay tôi có lịch học gì?')}
              >
                Xem ngay
              </button>
            </div>
          )}

          {showQuickSchedule && (
            <form className="ai-quick-schedule" onSubmit={handleQuickScheduleSubmit}>
              <input
                type="text"
                placeholder="Tên khóa học / buổi học..."
                required
                value={scheduleForm.course_title}
                onChange={(e) => setScheduleForm({ ...scheduleForm, course_title: e.target.value })}
              />
              <div className="ai-quick-schedule__row">
                <select
                  value={scheduleForm.day_of_week}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, day_of_week: Number(e.target.value) })}
                >
                  <option value={1}>Thứ 2</option>
                  <option value={2}>Thứ 3</option>
                  <option value={3}>Thứ 4</option>
                  <option value={4}>Thứ 5</option>
                  <option value={5}>Thứ 6</option>
                  <option value={6}>Thứ 7</option>
                  <option value={0}>Chủ nhật</option>
                </select>
                <input
                  type="time"
                  value={scheduleForm.start_time}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, start_time: e.target.value })}
                />
                <button type="submit" className="ai-send-btn" style={{ padding: '6px 10px', fontSize: 12 }}>
                  Lưu
                </button>
              </div>
            </form>
          )}

          <div className="ai-messages">
            {messages.map((m, i) => (
              <div key={i} className={`ai-msg ai-msg--${m.role}`}>
                <div>{renderFormattedText(m.content)}</div>
                {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                  <div className="ai-sources">
                    {m.sources.map((src, sIdx) => (
                      <span key={sIdx} className="ai-source-tag">
                        📌 {src.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && <div className="ai-msg ai-msg--assistant">Đang tra cứu dữ liệu & trả lời...</div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="ai-prompts">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="ai-prompt-chip"
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="ai-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              placeholder="Hỏi AI về khóa học, lộ trình, lịch học..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button type="submit" className="ai-send-btn" disabled={sending || !input.trim()}>
              Gửi
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="ai-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Mở trợ lý ảo AI"
        title="Trợ lý ảo Edusmart AI"
      >
        <span style={{ fontSize: 24 }}>{open ? '✕' : '🤖'}</span>
        {!open && todayCount > 0 && <span className="ai-fab__badge">{todayCount}</span>}
      </button>
    </>
  );
};

export default AiAssistantWidget;
