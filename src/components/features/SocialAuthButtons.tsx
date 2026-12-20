'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/ToastProvider';

type ProviderId = 'google' | 'facebook' | 'github' | 'discord' | 'lichess';

interface ProviderStatus {
  google: boolean;
  facebook: boolean;
  github: boolean;
  discord: boolean;
  lichess: boolean;
  demo: boolean;
}

const DEFAULT_STATUS: ProviderStatus = {
  google: false,
  facebook: false,
  github: false,
  discord: false,
  lichess: true,
  demo: true,
};

interface ProviderMeta {
  id: ProviderId;
  name: string;
  envHint: string;
  accentClass: string;
}

const PROVIDERS: ProviderMeta[] = [
  {
    id: 'google',
    name: 'Google',
    envHint: 'GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET',
    accentClass: 'hover:border-[#4285F4]/60',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    envHint: 'FACEBOOK_CLIENT_ID & FACEBOOK_CLIENT_SECRET',
    accentClass: 'hover:border-[#1877F2]/60',
  },
  {
    id: 'github',
    name: 'GitHub',
    envHint: 'GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET',
    accentClass: 'hover:border-[var(--cv-border-strong)]',
  },
  {
    id: 'discord',
    name: 'Discord',
    envHint: 'DISCORD_CLIENT_ID & DISCORD_CLIENT_SECRET',
    accentClass: 'hover:border-[#5865F2]/60',
  },
  {
    id: 'lichess',
    name: 'Lichess',
    envHint: 'Chạy sẵn PKCE không cần khóa bí mật',
    accentClass: 'hover:border-[var(--cv-emerald)]/70',
  },
];

function ProviderIcon({ id }: { id: ProviderId }) {
  switch (id) {
    case 'google':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.1A12 12 0 0 0 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.39 14.33A7.2 7.2 0 0 1 5.01 12c0-.81.14-1.6.38-2.33v-3.1H1.4A12 12 0 0 0 0 12c0 1.94.46 3.77 1.4 5.43l3.99-3.1Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.57l3.99 3.1A7.16 7.16 0 0 1 12 4.75Z"
          />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path
            fill="#1877F2"
            d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.79-4.66 4.53-4.66 1.31 0 2.68.23 2.68.23v2.95h-1.51c-1.49 0-1.95.92-1.95 1.87V12h3.32l-.53 3.47h-2.79v8.38A12 12 0 0 0 24 12Z"
          />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-1.94c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <path
            fill="#5865F2"
            d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.3 18.3 0 0 0-5.48 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04A19.7 19.7 0 0 0 3.68 4.37a.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-2a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.9.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.08.08 0 0 1 .08-.01c3.93 1.8 8.18 1.8 12.06 0a.08.08 0 0 1 .08.01c.12.1.24.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.9a.08.08 0 0 0-.04.11c.36.7.77 1.37 1.23 2a.08.08 0 0 0 .08.03 19.8 19.8 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"
          />
        </svg>
      );
    case 'lichess':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
          <path d="M18.9 4.2c-.5-.3-1.2-.1-1.5.4l-1.8 3.2c-1.1-.5-2.3-.8-3.6-.8-4.4 0-8 3.6-8 8 0 2.3 1 4.4 2.5 5.8h11c1.5-1.4 2.5-3.5 2.5-5.8 0-2-.7-3.8-1.9-5.2l1.2-4.1c.1-.6-.1-1.2-.4-1.5ZM12 19c-2.8 0-5-2.2-5-5s2.2-5 5-5c.9 0 1.8.2 2.5.7l-1.9 3.3c-.3.5-.1 1.2.4 1.5.5.3 1.2.1 1.5-.4l1.7-2.9c.5.8.8 1.8.8 2.8 0 2.8-2.2 5-5 5Z" />
        </svg>
      );
  }
}

export function SocialAuthButtons({ mode }: { mode: 'login' | 'register' }) {
  const { pushToast } = useToast();
  const [status, setStatus] = useState<ProviderStatus>(DEFAULT_STATUS);
  const [setupHint, setSetupHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/auth/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ProviderStatus | null) => {
        if (!cancelled && data) setStatus(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const verb = mode === 'register' ? 'Tiếp tục với' : 'Đăng nhập bằng';

  const handleClick = (provider: ProviderMeta) => {
    if (!status[provider.id]) {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://chessverse-app.vercel.app';
      const msg = `${provider.name} OAuth đã tích hợp sẵn — chỉ cần thêm ${provider.envHint} trên Vercel (Callback: ${origin}/api/auth/oauth/${provider.id}/callback). Hiện tại bạn có thể bấm Lichess để đăng nhập ngay 1 chạm!`;
      setSetupHint(msg);
      pushToast(`Cần thêm biến ${provider.envHint} trên Vercel để bật ${provider.name}.`, 'info');
      return;
    }
    window.location.href = `/api/auth/oauth/${provider.id}`;
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {PROVIDERS.map((p) => {
          const ready = status[p.id];
          const isLichess = p.id === 'lichess';
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleClick(p)}
              className={`cv-btn-secondary min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isLichess ? 'col-span-2 border-[var(--cv-emerald)]/45' : ''
              } ${p.accentClass}`}
            >
              <ProviderIcon id={p.id} />
              <span className="truncate">
                {isLichess ? `${verb} Lichess (Tự đồng bộ Elo)` : p.name}
              </span>
              {ready && isLichess && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)]">
                  Sẵn sàng
                </span>
              )}
            </button>
          );
        })}
      </div>

      {setupHint && (
        <div className="rounded-xl p-2.5 text-[11px] leading-relaxed bg-[var(--cv-info-soft)] text-[var(--cv-ink-secondary)] border border-[var(--cv-info)]/30">
          {setupHint}
        </div>
      )}

      <div className="relative flex items-center py-0.5">
        <div className="flex-1 border-t border-[var(--cv-border)]" />
        <span className="px-3 text-[11px] uppercase tracking-wider text-[var(--cv-ink-muted)]">
          hoặc dùng Email
        </span>
        <div className="flex-1 border-t border-[var(--cv-border)]" />
      </div>
    </div>
  );
}
