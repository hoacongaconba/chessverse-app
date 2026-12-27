'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Swords,
  Puzzle,
  GraduationCap,
  Cpu,
  BookOpen,
  Crown,
  Newspaper,
  Tv,
  User,
  Users,
  Shuffle,
  Trophy,
  Archive,
  PenSquare,
  Brain,
  X,
} from 'lucide-react';
import { BOT_PROFILES } from '@/data/bots';

interface SearchEntry {
  title: string;
  subtitle: string;
  href: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STATIC_ENTRIES: SearchEntry[] = [
  { title: 'Chơi cờ với Stockfish & 2 người', subtitle: 'Đấu 8 Bot từ 450–2850 Elo hoặc Pass & Play', href: '/play', category: 'Chức năng', icon: Swords },
  { title: 'Phòng Đấu PvP Online theo mã mời', subtitle: 'Tạo phòng 6 ký tự, gửi link cho bạn bè, hỗ trợ Cờ 960 & Khán giả', href: '/rooms', category: 'Trực tuyến', icon: Users },
  { title: 'Cờ 960 (Fischer Random Chess)', subtitle: 'Đủ 960 thế cờ chuẩn FIDE Scharnagl (#0–#959) đấu Bot hoặc PvP', href: '/chess960', category: 'Biến thể', icon: Shuffle },
  { title: 'Giải Đấu Swiss chuẩn FIDE', subtitle: 'Tạo giải 4–32 kỳ thủ, ghép cặp tự động, Buchholz & đấu trực tiếp', href: '/tournaments', category: 'Giải đấu', icon: Trophy },
  { title: 'Giải đố chiến thuật & Puzzle Rush', subtitle: 'Daily Puzzle Lichess thật, 24+ bài theo chủ đề, Sinh tồn 3 phút', href: '/puzzles', category: 'Chức năng', icon: Puzzle },
  { title: 'Học cờ tương tác & Luyện tọa độ', subtitle: '5 chuyên đề thực hành trên bàn cờ + Coordinate Trainer', href: '/learn', category: 'Chức năng', icon: GraduationCap },
  { title: 'Bàn cờ phân tích Stockfish & Tablebase', subtitle: 'Eval Bar, Game Review 10 cấp, Radar Mối Đe Dọa, Tablebase ≤ 7 quân', href: '/analysis', category: 'Chức năng', icon: Cpu },
  { title: 'Sổ Sai Lầm Cá Nhân (Spaced Repetition)', subtitle: 'Ôn lặp ngắt quãng kiểu Anki từ chính các nước sai lầm của bạn', href: '/vault', category: 'Phòng tập v3.0', icon: Archive },
  { title: 'Bàn Xếp Quân Tự Do (Board Editor)', subtitle: 'Xếp mọi thế cờ, kiểm tra luật hợp lệ và gửi sang Phân tích / Bot / Sổ', href: '/editor', category: 'Phòng tập v3.0', icon: PenSquare },
  { title: 'Đấu Trường Cờ Mù & Trí Nhớ Thế Cờ', subtitle: 'Ghi nhớ thế cờ 5 giây và đấu Cờ Mù (Blindfold) với 8 Bot Stockfish', href: '/arena', category: 'Phòng tập v3.0', icon: Brain },
  { title: 'Thư viện Khai cuộc (Opening Explorer)', subtitle: 'Cây khai cuộc ECO A00–E99 kèm tỷ lệ Thắng/Hòa/Thua Master', href: '/openings', category: 'Tham khảo', icon: BookOpen },
  { title: 'Kho ván đấu Đại kiện tướng', subtitle: 'Carlsen, Kasparov, Fischer, Tal, Lê Quang Liêm...', href: '/masters', category: 'Tham khảo', icon: Crown },
  { title: 'Tin tức Cờ Vua mới nhất', subtitle: 'Cập nhật tự động từ Chess.com News & Lichess Blog', href: '/news', category: 'Tin tức', icon: Newspaper },
  { title: 'Xem trực tiếp Lichess TV & BXH Thế giới', subtitle: 'Thế cờ đang diễn ra và Top kỳ thủ Bullet/Blitz/Rapid', href: '/watch', category: 'Trực tiếp', icon: Tv },
  { title: 'Hồ sơ, Biểu đồ Elo & Lịch sử ván đấu', subtitle: 'Theo dõi tiến bộ, đồng bộ tài khoản, chọn màu bàn cờ', href: '/account', category: 'Tài khoản', icon: User },
];

export function CommandSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allEntries = useMemo<SearchEntry[]>(() => {
    const botItems: SearchEntry[] = BOT_PROFILES.map((bot) => ({
      title: `Đấu với ${bot.name} (${bot.elo} Elo)`,
      subtitle: `${bot.title} — ${bot.description}`,
      href: `/play?bot=${bot.id}`,
      category: 'Bot AI',
      icon: Swords,
    }));
    return [...STATIC_ENTRIES, ...botItems];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 9);
    return allEntries.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [allEntries, query]);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="cv-btn-secondary h-10 min-h-[44px] px-3 rounded-xl flex items-center gap-2 text-xs text-[var(--cv-ink-muted)] hover:text-[var(--cv-ink)] cursor-pointer"
        aria-label="Tìm kiếm nhanh (Ctrl+K)"
      >
        <Search className="w-4 h-4 shrink-0" />
        <span className="hidden lg:inline">Tìm nhanh...</span>
        <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-[var(--cv-surface)] border border-[var(--cv-border)]">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          style={{ backgroundColor: 'var(--cv-scrim)' }}
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm nhanh toàn trang"
        >
          <div
            className="cv-panel rounded-2xl max-w-xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--cv-border)]">
              <Search className="w-4 h-4 text-[var(--cv-emerald)] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm chế độ chơi, bot Elo, khai cuộc, đại kiện tướng, tin tức..."
                className="flex-1 bg-transparent text-sm text-[var(--cv-ink)] placeholder:text-[var(--cv-ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng hộp tìm kiếm"
                className="p-1.5 rounded-lg hover:bg-[var(--cv-surface-2)] cursor-pointer"
              >
                <X className="w-4 h-4 text-[var(--cv-ink-muted)]" />
              </button>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {results.length === 0 ? (
                <p className="text-sm text-[var(--cv-ink-muted)] text-center py-8">
                  Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;.
                </p>
              ) : (
                results.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href + item.title}
                      type="button"
                      onClick={() => navigate(item.href)}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[var(--cv-surface-2)] flex items-center gap-3 transition-colors cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[var(--cv-ink)] truncate">{item.title}</div>
                        <div className="text-xs text-[var(--cv-ink-muted)] truncate">{item.subtitle}</div>
                      </div>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--cv-surface-2)] text-[var(--cv-ink-muted)] shrink-0">
                        {item.category}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
