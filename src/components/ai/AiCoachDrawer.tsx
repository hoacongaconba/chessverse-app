'use client';

import { useState } from 'react';
import { Bot, Send, X, Sparkles } from 'lucide-react';
import { useBoardContext } from '@/hooks/useBoardContext';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  suggestedMoveSan?: string | null;
}

const QUICK_PROMPTS = [
  'Đánh giá thế cờ hiện tại giúp tôi',
  'Gợi ý nước đi tốt nhất lúc này',
  'Giải thích khai cuộc & kế hoạch trung cuộc',
  'Mẹo tăng Elo nhanh cho người mới',
];

export function AiCoachDrawer() {
  const { boardState } = useBoardContext();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: 'assistant',
      text: 'Xin chào! Tôi là ChessVerse AI Coach. Tôi đọc trực tiếp thế cờ trên bàn của bạn và gợi ý nước đi chuẩn xác đã xác thực bằng engine. Bạn cần hỏi gì nào?',
    },
  ]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = { id: Date.now(), role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          fen: boardState.fen,
          movesSan: boardState.movesSan,
          lastEvalCp: boardState.lastEvalCp,
          bestMoveUci: boardState.bestMoveUci,
        }),
      });
      const data = (await res.json()) as {
        replyVi?: string;
        suggestedMoveSan?: string | null;
        error?: string;
      };

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          text: res.ok
            ? data.replyVi || 'Đã hoàn tất phân tích.'
            : data.error || 'Không thể kết nối AI Coach lúc này.',
          suggestedMoveSan: data.suggestedMoveSan,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', text: 'Lỗi mạng — vui lòng thử lại.' },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Mở Huấn luyện viên AI Cờ Vua"
        className="fixed bottom-20 md:bottom-6 right-4 z-40 cv-btn-primary h-12 px-4 rounded-full shadow-lg flex items-center gap-2 cursor-pointer"
      >
        <Sparkles className="w-4 h-4" />
        <span className="text-sm font-semibold">AI Coach</span>
      </button>

      {open && (
        <aside
          aria-label="Huấn luyện viên AI ChessVerse"
          className="fixed bottom-36 md:bottom-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-md cv-panel rounded-2xl overflow-hidden flex flex-col max-h-[70vh]"
        >
          <div className="px-4 py-3 border-b border-[var(--cv-border)] flex items-center justify-between gap-2 bg-[var(--cv-surface-2)]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[var(--cv-emerald)] text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--cv-ink)]">ChessVerse AI Coach</div>
                <div className="text-[11px] text-[var(--cv-ink-muted)] truncate">
                  Đang theo dõi: {boardState.pageLabel}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng AI Coach"
              className="p-2 rounded-lg hover:bg-[var(--cv-surface-3)] cursor-pointer"
            >
              <X className="w-4 h-4 text-[var(--cv-ink-muted)]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-[var(--cv-emerald)] text-white'
                      : 'cv-panel-subtle text-[var(--cv-ink)]'
                  }`}
                >
                  {m.text.replace(/\*\*/g, '')}
                  {m.suggestedMoveSan && (
                    <div className="mt-2 inline-block font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--cv-gold-soft)] text-[var(--cv-gold)]">
                      Nước đề xuất: {m.suggestedMoveSan}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="text-xs text-[var(--cv-ink-muted)] animate-pulse">
                AI Coach đang tính toán thế cờ...
              </div>
            )}
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--cv-surface-2)] hover:bg-[var(--cv-emerald-soft)] hover:text-[var(--cv-emerald)] text-[var(--cv-ink-muted)] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 border-t border-[var(--cv-border)] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về thế cờ, khai cuộc, nước tiếp theo..."
              className="cv-panel-subtle flex-1 h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Gửi câu hỏi"
              className="cv-btn-primary w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-45 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
