'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 z-40 cv-panel rounded-2xl px-4 py-3 flex items-center gap-3 max-w-xs">
      <Download className="w-4 h-4 text-[var(--cv-emerald)] shrink-0" />
      <div className="text-xs flex-1">
        <div className="font-semibold text-[var(--cv-ink)]">Cài App ChessVerse</div>
        <div className="text-[var(--cv-ink-muted)]">Chơi Stockfish &amp; giải đố ngay cả khi offline</div>
      </div>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="cv-btn-primary px-3 py-1.5 rounded-lg text-xs cursor-pointer"
      >
        Cài
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Ẩn gợi ý cài ứng dụng"
        className="p-1 text-[var(--cv-ink-muted)] cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
