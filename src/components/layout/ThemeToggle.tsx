'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="cv-btn-secondary w-10 h-10 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center cursor-pointer"
      aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
      title={theme === 'dark' ? 'Giao diện Sáng' : 'Giao diện Tối'}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-[var(--cv-gold)]" />
      ) : (
        <Moon className="w-4 h-4 text-[var(--cv-emerald)]" />
      )}
    </button>
  );
}
