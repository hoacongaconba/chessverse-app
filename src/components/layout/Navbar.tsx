'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Crown,
  Swords,
  Puzzle,
  GraduationCap,
  Cpu,
  BookOpen,
  Newspaper,
  Tv,
  User,
  Users,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { CommandSearch } from './CommandSearch';

const NAV_LINKS = [
  { href: '/play', label: 'Chơi', icon: Swords },
  { href: '/rooms', label: 'PvP', icon: Users },
  { href: '/chess960', label: 'Cờ 960', icon: Shuffle },
  { href: '/tournaments', label: 'Swiss', icon: Trophy },
  { href: '/puzzles', label: 'Giải đố', icon: Puzzle },
  { href: '/learn', label: 'Học', icon: GraduationCap },
  { href: '/analysis', label: 'Phân tích', icon: Cpu },
  { href: '/openings', label: 'Khai cuộc', icon: BookOpen },
  { href: '/masters', label: 'GM', icon: Crown },
  { href: '/news', label: 'Tin', icon: Newspaper },
  { href: '/watch', label: 'TV', icon: Tv },
];

export function Navbar({ userName }: { userName?: string | null }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 safe-top border-b border-[var(--cv-border)] bg-[var(--cv-surface)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 font-bold text-lg tracking-tight text-[var(--cv-ink)]"
        >
          <span className="w-9 h-9 rounded-xl bg-[var(--cv-emerald)] text-white flex items-center justify-center shadow-sm">
            <Crown className="w-5 h-5" />
          </span>
          <span>ChessVerse</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 overflow-x-auto" aria-label="Điều hướng chính">
          {NAV_LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)] font-semibold'
                    : 'text-[var(--cv-ink-muted)] hover:text-[var(--cv-ink)] hover:bg-[var(--cv-surface-2)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <CommandSearch />
          <ThemeToggle />
          <Link
            href={userName ? '/account' : '/login'}
            className="cv-btn-secondary h-10 min-h-[44px] px-3 rounded-xl flex items-center gap-2 text-sm"
            aria-label={userName ? `Tài khoản ${userName}` : 'Đăng nhập'}
          >
            <User className="w-4 h-4 text-[var(--cv-emerald)]" />
            <span className="hidden sm:inline max-w-[110px] truncate">
              {userName || 'Đăng nhập'}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
