import Link from 'next/link';
import { Crown, Home, Puzzle, Swords, Users } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--cv-border)] bg-[var(--cv-surface)] text-[var(--cv-emerald)] shadow-lg">
        <Crown className="h-8 w-8" />
      </div>
      <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[var(--cv-emerald)]">
        404 • Nước đi ngoài bàn cờ
      </p>
      <h1 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="mb-8 max-w-md text-sm text-[var(--cv-ink-muted)]">
        Đường dẫn có thể đã thay đổi hoặc phòng đấu đã hết hạn. Chọn nhanh một chế độ bên dưới để tiếp tục với ChessVerse.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="cv-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Home className="h-4 w-4" />
          Về Trang chủ
        </Link>
        <Link
          href="/play"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--cv-border)] bg-[var(--cv-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--cv-emerald)]"
        >
          <Swords className="h-4 w-4 text-[var(--cv-emerald)]" />
          Chơi với Bot
        </Link>
        <Link
          href="/rooms"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--cv-border)] bg-[var(--cv-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--cv-emerald)]"
        >
          <Users className="h-4 w-4 text-[var(--cv-emerald)]" />
          Phòng PvP
        </Link>
        <Link
          href="/puzzles"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--cv-border)] bg-[var(--cv-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--cv-emerald)]"
        >
          <Puzzle className="h-4 w-4 text-[var(--cv-emerald)]" />
          Giải đố
        </Link>
      </div>
    </div>
  );
}
