'use client';

import { useEffect } from 'react';
import { ThemeProvider } from '@/hooks/useTheme';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { BoardContextProvider } from '@/hooks/useBoardContext';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { Navbar } from '@/components/layout/Navbar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { AiCoachDrawer } from '@/components/ai/AiCoachDrawer';
import { PwaInstallBanner } from '@/components/layout/PwaInstallBanner';

function ShellInner({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Navbar userName={user?.name} />
      <main className="flex-1 pb-24 md:pb-12">{children}</main>
      <footer className="hidden md:block border-t border-[var(--cv-border)] py-5 text-center text-xs text-[var(--cv-ink-muted)]">
        ChessVerse v3.0 • Nền tảng Cờ Vua All-in-One (Stockfish 17 WASM • Game Review • Blunder Vault • Threat Radar • PWA &amp; Capacitor)
      </footer>
      <div data-zen-hide="true">
        <MobileBottomNav />
        <AiCoachDrawer />
        <PwaInstallBanner />
      </div>
      <button
        type="button"
        onClick={() => document.documentElement.removeAttribute('data-zen')}
        className="cv-zen-exit fixed top-3 right-3 z-50 cv-btn-secondary px-3 py-1.5 rounded-xl text-xs font-semibold items-center gap-1.5 shadow-lg cursor-pointer"
        aria-label="Thoát Chế độ Thiền (Zen)"
      >
        Thoát Zen (Z)
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BoardContextProvider>
          <ToastProvider>
            <ShellInner>{children}</ShellInner>
          </ToastProvider>
        </BoardContextProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
