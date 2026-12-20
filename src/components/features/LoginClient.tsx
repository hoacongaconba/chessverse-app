'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Crown, Eye, EyeOff, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { SocialAuthButtons } from './SocialAuthButtons';

const OAUTH_ERROR_LABELS: Record<string, string> = {
  cancelled: 'Bạn đã hủy quá trình xác thực mạng xã hội.',
  invalid_state: 'Phiên xác thực OAuth đã hết hạn, vui lòng thử lại.',
  not_configured: 'Nhà cung cấp OAuth này chưa được cấu hình Client ID/Secret trên máy chủ.',
  exchange_failed: 'Không thể kết nối xác thực lúc này, vui lòng thử lại sau.',
  invalid_provider: 'Nhà cung cấp đăng nhập không hợp lệ.',
};

export function LoginClient() {
  const router = useRouter();
  const { login, loginDemo } = useAuth();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauth_error');
    if (oauthErr) {
      setError(OAUTH_ERROR_LABELS[oauthErr] ?? 'Đăng nhập mạng xã hội thất bại.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Đăng nhập thất bại.');
      return;
    }
    pushToast('Đăng nhập thành công!', 'success');
    router.push('/account');
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    const res = await loginDemo();
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Không thể đăng nhập Demo.');
      return;
    }
    pushToast('Đã vào tài khoản Kỳ Thủ Demo!', 'success');
    router.push('/account');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 grid md:grid-cols-2 gap-6 items-stretch">
      <div className="cv-panel rounded-2xl p-6 flex flex-col justify-between gap-6">
        <div className="space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--cv-emerald)] text-white flex items-center justify-center">
            <Crown className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--cv-ink)]">Đăng nhập ChessVerse</h1>
          <p className="text-sm text-[var(--cv-ink-muted)] leading-relaxed">
            Lưu trữ lịch sử ván đấu, theo dõi biểu đồ Elo, đồng bộ bài giải đố &amp; tiến độ học cờ trên cả Web và App.
          </p>
        </div>

        <div className="cv-panel-subtle rounded-xl p-4 space-y-2.5">
          <div className="text-xs font-semibold text-[var(--cv-gold)]">Trải nghiệm ngay trong 1 giây</div>
          <p className="text-xs text-[var(--cv-ink-muted)]">
            Dùng thử đầy đủ tài khoản có sẵn lịch sử ván đấu, điểm Elo &amp; thống kê mà không cần điền biểu mẫu.
          </p>
          <button
            type="button"
            onClick={handleDemo}
            disabled={loading}
            className="cv-btn-primary w-full min-h-[44px] rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Đăng nhập Demo 1 chạm</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="cv-panel rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-[var(--cv-ink)]">Tài khoản của bạn</h2>

        {error && (
          <div role="alert" className="rounded-xl p-3 text-xs bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]">
            {error}
          </div>
        )}

        <SocialAuthButtons mode="login" />

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="cv-panel-subtle w-full h-11 px-3.5 rounded-xl text-sm text-[var(--cv-ink)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
            Mật khẩu
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="cv-panel-subtle w-full h-11 pl-3.5 pr-11 rounded-xl text-sm text-[var(--cv-ink)]"
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[var(--cv-ink-muted)] cursor-pointer"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="cv-btn-primary w-full min-h-[46px] rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <LogIn className="w-4 h-4" />
          <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
        </button>

        <p className="text-xs text-center text-[var(--cv-ink-muted)]">
          Chưa có tài khoản?{' '}
          <Link href="/register" className="text-[var(--cv-emerald)] font-semibold hover:underline">
            Đăng ký miễn phí
          </Link>
        </p>
      </form>
    </div>
  );
}
