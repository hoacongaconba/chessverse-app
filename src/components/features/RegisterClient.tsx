'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, UserPlus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/ToastProvider';
import { SocialAuthButtons } from './SocialAuthButtons';

export function RegisterClient() {
  const router = useRouter();
  const { register } = useAuth();
  const { pushToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const checks = useMemo(
    () => [
      { label: 'Ít nhất 8 ký tự', ok: password.length >= 8 },
      { label: 'Có chữ in hoa (A–Z)', ok: /[A-Z]/.test(password) },
      { label: 'Có chữ số (0–9)', ok: /[0-9]/.test(password) },
      { label: 'Có ký tự đặc biệt (khuyên dùng)', ok: /[^A-Za-z0-9]/.test(password) },
    ],
    [password],
  );

  const strength = checks.filter((c) => c.ok).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await register(name, email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Đăng ký thất bại.');
      return;
    }
    pushToast('Tạo tài khoản ChessVerse thành công!', 'success');
    router.push('/account');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <form onSubmit={handleSubmit} className="cv-panel rounded-2xl p-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--cv-ink)]">Tạo tài khoản mới</h1>
          <p className="text-xs text-[var(--cv-ink-muted)] mt-1">
            Miễn phí 100% — lưu Elo, lịch sử ván cờ và đồng bộ tiến độ học tập.
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-xl p-3 text-xs bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]">
            {error}
          </div>
        )}

        <SocialAuthButtons mode="register" />

        <div className="space-y-1.5">
          <label htmlFor="reg-name" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
            Tên hiển thị
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nguyễn Minh Khôi"
            className="cv-panel-subtle w-full h-11 px-3.5 rounded-xl text-sm text-[var(--cv-ink)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="reg-email" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="cv-panel-subtle w-full h-11 px-3.5 rounded-xl text-sm text-[var(--cv-ink)]"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="reg-password" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
            Mật khẩu
          </label>
          <input
            id="reg-password"
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="cv-panel-subtle w-full h-11 px-3.5 rounded-xl text-sm text-[var(--cv-ink)]"
          />
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((level) => (
              <div
                key={level}
                className={`h-1.5 rounded-full transition-colors ${
                  strength >= level ? 'bg-[var(--cv-emerald)]' : 'bg-[var(--cv-surface-3)]'
                }`}
              />
            ))}
          </div>
          <ul className="space-y-1 text-[11px] text-[var(--cv-ink-muted)]">
            {checks.map((c) => (
              <li key={c.label} className={`flex items-center gap-1.5 ${c.ok ? 'text-[var(--cv-emerald)]' : ''}`}>
                <Check className="w-3 h-3" />
                <span>{c.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="cv-btn-primary w-full min-h-[46px] rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <UserPlus className="w-4 h-4" />
          <span>{loading ? 'Đang tạo tài khoản...' : 'Đăng ký ngay'}</span>
        </button>

        <p className="text-xs text-center text-[var(--cv-ink-muted)]">
          Đã có tài khoản?{' '}
          <Link href="/login" className="text-[var(--cv-emerald)] font-semibold hover:underline">
            Đăng nhập
          </Link>
        </p>
      </form>
    </div>
  );
}
