'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Swords, Puzzle, GraduationCap, Cpu } from 'lucide-react';

const MOBILE_TABS = [
  { href: '/', label: 'Trang chủ', icon: Home },
  { href: '/play', label: 'Chơi', icon: Swords },
  { href: '/puzzles', label: 'Giải đố', icon: Puzzle },
  { href: '/learn', label: 'Học cờ', icon: GraduationCap },
  { href: '/analysis', label: 'Phân tích', icon: Cpu },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 safe-bottom border-t border-[var(--cv-border)] bg-[var(--cv-surface)]/95 backdrop-blur-md"
      aria-label="Điều hướng di động"
    >
      <div className="grid grid-cols-5 h-16">
        {MOBILE_TABS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium min-h-[48px] ${
                active ? 'text-[var(--cv-emerald)] font-semibold' : 'text-[var(--cv-ink-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
