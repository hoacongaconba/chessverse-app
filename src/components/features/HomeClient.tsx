'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Chess, type Square } from 'chess.js';
import {
  Swords,
  Puzzle,
  GraduationCap,
  Cpu,
  BookOpen,
  Crown,
  Newspaper,
  Tv,
  ArrowRight,
  Flame,
  Trophy,
  Sparkles,
  Users,
  Shuffle,
  Archive,
  PenSquare,
  Brain,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { SmartImage } from '@/components/ui/SmartImage';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { BOT_PROFILES } from '@/data/bots';
import { MASTER_GAMES } from '@/data/master-games';
import type { NewsArticle } from '@/lib/server/rss-parser';
import type { TvChannelSnapshot } from '@/data/fallback-feeds';

interface DailyPuzzleResponse {
  live: boolean;
  source: string;
  puzzle: {
    id: string;
    title: string;
    fen: string;
    rating: number;
    themeVi: string;
  };
}

const QUICK_TOOLS = [
  {
    href: '/play',
    title: 'Đấu Stockfish & 2 Người',
    desc: '8 cấp Bot từ 450 đến 2850 Elo chạy ngay trên thiết bị, đồng hồ cờ chuẩn.',
    icon: Swords,
  },
  {
    href: '/puzzles',
    title: 'Giải Đố & Puzzle Rush',
    desc: 'Câu đố hàng ngày từ Lichess thật, 24+ bài chiến thuật và chế độ sinh tồn 3 phút.',
    icon: Puzzle,
  },
  {
    href: '/learn',
    title: 'Học Cờ Tương Tác',
    desc: '5 lộ trình thực hành trực tiếp trên bàn cờ kèm trò chơi luyện đọc tọa độ.',
    icon: GraduationCap,
  },
  {
    href: '/analysis',
    title: 'Phân Tích & Tablebase',
    desc: 'Eval Bar, Top 3 nước Stockfish, phân loại sai lầm, tra cứu tàn cuộc ≤ 7 quân.',
    icon: Cpu,
  },
  {
    href: '/openings',
    title: 'Thư Viện Khai Cuộc',
    desc: 'Cây khai cuộc ECO A00–E99 kèm tỷ lệ Thắng/Hòa/Thua từ các ván đấu Master.',
    icon: BookOpen,
  },
  {
    href: '/masters',
    title: 'Ván Đấu Đại Kiện Tướng',
    desc: 'Carlsen, Kasparov, Fischer, Tal, Lê Quang Liêm — xem lại và phân tích từng nước.',
    icon: Crown,
  },
  {
    href: '/rooms',
    title: 'Phòng Đấu PvP Online',
    desc: 'Tạo phòng mã 6 ký tự, chia sẻ link mời bạn bè đánh trực tuyến kèm đồng hồ cờ.',
    icon: Users,
  },
  {
    href: '/chess960',
    title: 'Cờ 960 (Fischer Random)',
    desc: 'Quay ngẫu nhiên 960 thế cờ chuẩn FIDE Scharnagl (#0–#959) đấu Stockfish hoặc PvP.',
    icon: Shuffle,
  },
  {
    href: '/tournaments',
    title: 'Giải Đấu Swiss FIDE',
    desc: 'Tổ chức giải 4–32 kỳ thủ, ghép cặp tự động, tính Buchholz/SB và đấu trực tiếp.',
    icon: Trophy,
  },
  {
    href: '/vault',
    title: 'Sổ Sai Lầm Cá Nhân (Anki)',
    desc: 'Tự động gom các nước sai lầm thành thẻ ôn lặp ngắt quãng 6 hộp cho riêng bạn.',
    icon: Archive,
  },
  {
    href: '/editor',
    title: 'Bàn Xếp Quân Tự Do',
    desc: 'Tự xếp mọi thế cờ, kiểm tra luật và gửi 1 chạm sang Phân tích hoặc đấu Bot.',
    icon: PenSquare,
  },
  {
    href: '/arena',
    title: 'Đấu Trường Cờ Mù & Trí Nhớ',
    desc: 'Nhìn thế cờ 5 giây rồi xếp lại và thách đấu Cờ Mù (Blindfold) với 8 Bot.',
    icon: Brain,
  },
];

export function HomeClient() {
  const { progress } = useLocalProgress();
  const [heroGame, setHeroGame] = useState(() => new Chess());
  const [heroLastMove, setHeroLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [daily, setDaily] = useState<DailyPuzzleResponse | null>(null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [tvGame, setTvGame] = useState<TvChannelSnapshot | null>(null);

  useEffect(() => {
    void fetch('/api/chess/daily-puzzle')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: DailyPuzzleResponse | null) => d && setDaily(d))
      .catch(() => {});

    void fetch('/api/chess/news')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { articles?: NewsArticle[] } | null) => d?.articles && setNews(d.articles.slice(0, 4)))
      .catch(() => {});

    void fetch('/api/chess/tv')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { channels?: TvChannelSnapshot[] } | null) => d?.channels?.[0] && setTvGame(d.channels[0]))
      .catch(() => {});
  }, []);

  const handleHeroMove = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
    const next = new Chess(heroGame.fen());
    try {
      const moved = next.move({ from, to, promotion: promotion ?? 'q' });
      if (!moved) return false;
    } catch {
      return false;
    }
    setHeroGame(next);
    setHeroLastMove({ from, to });
    return true;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 space-y-12">
      {/* Hero Section: Board leads the viewport */}
      <section className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 items-center">
        <div className="space-y-5">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[var(--cv-ink)]">
            Mọi thứ về Cờ Vua trong một bàn cờ chuẩn giải đấu.
          </h1>
          <p className="text-base sm:text-lg text-[var(--cv-ink-muted)] max-w-xl leading-relaxed">
            Chơi trực tiếp với Stockfish 17 ngay trên trình duyệt, giải đố Lichess mỗi ngày,
            học chiến thuật tương tác, phân tích sâu với Eval Bar &amp; Tablebase, đọc tin tức và hỏi Huấn luyện viên AI tiếng Việt.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/play"
              className="cv-btn-primary px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2 min-h-[46px]"
            >
              <Swords className="w-4 h-4" />
              <span>Chơi ngay với Stockfish</span>
            </Link>
            <Link
              href="/puzzles"
              className="cv-btn-secondary px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2 min-h-[46px]"
            >
              <Puzzle className="w-4 h-4 text-[var(--cv-gold)]" />
              <span>Giải đố hôm nay</span>
            </Link>
            <Link
              href="/analysis"
              className="cv-btn-secondary px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2 min-h-[46px]"
            >
              <Cpu className="w-4 h-4 text-[var(--cv-emerald)]" />
              <span>Bàn cờ phân tích</span>
            </Link>
          </div>

          {/* Personal Quick Status Strip */}
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[var(--cv-ink-muted)]">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Trophy className="w-4 h-4 text-[var(--cv-gold)]" />
              Elo: <strong className="text-[var(--cv-ink)]">{progress.eloRating}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Flame className="w-4 h-4 text-[var(--cv-emerald)]" />
              Đã giải: <strong className="text-[var(--cv-ink)]">{progress.solvedPuzzles.length}</strong> câu đố
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--cv-info)]" />
              Stockfish WASM Offline Sẵn Sàng
            </span>
          </div>
        </div>

        {/* Interactive Hero Sandbox Board */}
        <div className="cv-panel rounded-2xl p-3 sm:p-4 max-w-[460px] w-full mx-auto">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-medium text-[var(--cv-ink-muted)]">
              Thử đi quân trực tiếp ngay tại đây
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setHeroGame(new Chess());
                  setHeroLastMove(null);
                }}
                className="text-xs text-[var(--cv-ink-muted)] hover:text-[var(--cv-ink)] cursor-pointer"
              >
                Đặt lại
              </button>
              <Link
                href={`/analysis?fen=${encodeURIComponent(heroGame.fen())}`}
                className="text-xs font-medium text-[var(--cv-emerald)] hover:underline"
              >
                Phân tích →
              </Link>
            </div>
          </div>
          <ChessBoard
            fen={heroGame.fen()}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            lastMove={heroLastMove}
            onMove={handleHeroMove}
          />
        </div>
      </section>

      {/* Live Highlights: Daily Puzzle + Lichess TV Snapshot */}
      <section className="grid md:grid-cols-2 gap-6">
        <div className="cv-panel rounded-2xl p-5 flex flex-col sm:flex-row gap-5 items-center">
          <div className="w-44 shrink-0">
            <ChessBoard
              fen={daily?.puzzle.fen ?? '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1'}
              interactive={false}
              showCoordinates={false}
              theme={progress.boardTheme}
            />
          </div>
          <div className="flex-1 space-y-2.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-between gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--cv-gold-soft)] text-[var(--cv-gold)]">
                Câu Đố Hôm Nay
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--cv-ink-muted)]">
                Elo {daily?.puzzle.rating ?? 1400}
              </span>
            </div>
            <h2 className="text-lg font-bold text-[var(--cv-ink)]">
              {daily?.puzzle.title ?? 'Đang tải câu đố hàng ngày từ Lichess...'}
            </h2>
            <p className="text-xs text-[var(--cv-ink-muted)]">
              Chủ đề: {daily?.puzzle.themeVi ?? 'Chiến thuật tổng hợp'}
            </p>
            <Link
              href="/puzzles"
              className="cv-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs min-h-[40px]"
            >
              <span>Giải ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="cv-panel rounded-2xl p-5 flex flex-col sm:flex-row gap-5 items-center">
          <div className="w-44 shrink-0">
            <ChessBoard
              fen={tvGame?.fen ?? 'r1bq1rk1/pp2bppp/2n1pn2/3p4/2PP4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 4 8'}
              interactive={false}
              showCoordinates={false}
              theme={progress.boardTheme}
            />
          </div>
          <div className="flex-1 space-y-2.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-between gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] inline-flex items-center gap-1.5">
                <Tv className="w-3.5 h-3.5" />
                Lichess TV Trực Tiếp
              </span>
              <span className="font-mono text-xs tabular-nums text-[var(--cv-ink-muted)]">
                {tvGame?.channelVi ?? 'Đỉnh cao'}
              </span>
            </div>
            <h2 className="text-base font-bold text-[var(--cv-ink)]">
              {tvGame
                ? `${tvGame.white.title ? `${tvGame.white.title} ` : ''}${tvGame.white.name} (${tvGame.white.rating}) vs ${tvGame.black.title ? `${tvGame.black.title} ` : ''}${tvGame.black.name} (${tvGame.black.rating})`
                : 'Đang kết nối ván đấu đỉnh cao...'}
            </h2>
            <p className="text-xs text-[var(--cv-ink-muted)]">
              Xem trực tiếp thế cờ đang diễn ra và mở phân tích Stockfish chỉ bằng 1 chạm.
            </p>
            <Link
              href="/watch"
              className="cv-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs min-h-[40px]"
            >
              <span>Xem trực tiếp &amp; BXH</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Core Ecosystem Navigation */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-[var(--cv-ink)]">Hệ sinh thái Cờ Vua toàn diện</h2>
          <Link href="/masters" className="text-sm font-medium text-[var(--cv-emerald)] hover:underline">
            {MASTER_GAMES.length} ván đấu kinh điển →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_TOOLS.map(({ href, title, desc, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="cv-panel rounded-2xl p-5 hover:border-[var(--cv-emerald)] transition-colors flex flex-col justify-between gap-4 group"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[var(--cv-ink)] group-hover:text-[var(--cv-emerald)] transition-colors">
                    {title}
                  </h3>
                  <p className="text-sm text-[var(--cv-ink-muted)] mt-1 leading-relaxed">{desc}</p>
                </div>
              </div>
              <div className="text-xs font-medium text-[var(--cv-emerald)] inline-flex items-center gap-1">
                <span>Mở ngay</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick Bot Challenge Strip */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-[var(--cv-ink)]">Thử sức với 8 cấp độ AI</h2>
          <Link href="/play" className="text-sm font-medium text-[var(--cv-emerald)] hover:underline">
            Xem tất cả đối thủ →
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {BOT_PROFILES.slice(0, 4).map((bot) => (
            <Link
              key={bot.id}
              href={`/play?bot=${bot.id}`}
              className="cv-panel-subtle rounded-xl p-4 hover:border-[var(--cv-emerald)] transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-[var(--cv-ink)]">{bot.name}</span>
                <span className="font-mono text-xs font-bold tabular-nums text-[var(--cv-gold)]">
                  {bot.elo}
                </span>
              </div>
              <div className="text-xs text-[var(--cv-emerald)]">{bot.title}</div>
              <p className="text-xs text-[var(--cv-ink-muted)] line-clamp-2">{bot.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Chess News */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-[var(--cv-ink)] flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-[var(--cv-emerald)]" />
            Tin tức Cờ Vua mới nhất
          </h2>
          <Link href="/news" className="text-sm font-medium text-[var(--cv-emerald)] hover:underline">
            Đọc tất cả tin tức →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {news.map((article) => (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="cv-panel rounded-2xl overflow-hidden hover:border-[var(--cv-emerald)] transition-colors flex flex-col card-virtual"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--cv-surface-2)]">
                <SmartImage
                  src={article.imageUrl}
                  alt={article.title}
                  fallbackLabel={article.source}
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--cv-ink-muted)]">
                    <span className="font-medium text-[var(--cv-emerald)]">{article.source}</span>
                    <span>{new Date(article.publishedAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--cv-ink)] line-clamp-2">
                    {article.title}
                  </h3>
                </div>
                <p className="text-xs text-[var(--cv-ink-muted)] line-clamp-2">{article.summary}</p>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
