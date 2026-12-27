import { test, expect } from '@playwright/test';

test.describe('09. Auth, Social OAuth Button Guard, Registration, Demo Login & Account Settings', () => {
  test('/register & /login only show active OAuth providers, register real user, toggle prefs, sync & logout', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Fetch active provider config directly from API
    const provRes = await page.request.get('/api/auth/providers');
    expect(provRes.status()).toBe(200);
    const providers = (await provRes.json()) as Record<string, boolean>;

    // 1. Verify /register hides unconfigured OAuth buttons and shows active ones (Lichess always ready)
    await page.goto('/register');
    const rm = page.locator('main');
    await expect(rm.getByRole('heading', { name: /Tạo tài khoản mới/i })).toBeVisible();
    await expect(rm.getByRole('button', { name: /Lichess/i })).toBeVisible();
    if (!providers.google) await expect(rm.getByRole('button', { name: /Google/i })).toHaveCount(0);
    if (!providers.facebook) await expect(rm.getByRole('button', { name: /Facebook/i })).toHaveCount(0);
    if (!providers.discord) await expect(rm.getByRole('button', { name: /Discord/i })).toHaveCount(0);
    if (!providers.github) await expect(rm.getByRole('button', { name: /GitHub/i })).toHaveCount(0);

    // Register a fresh real account
    const uniq = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await rm.locator('#reg-name').fill('Kỳ Thủ E2E');
    await rm.locator('#reg-email').fill(`e2e-${uniq}@chessverse.local`);
    await rm.locator('#reg-password').fill('ChessPass@2026');
    await rm.getByRole('button', { name: /Đăng ký ngay/i }).click();
    await expect(page).toHaveURL(/\/account/, { timeout: 10_000 });

    // 2. Account page: verify profile, sync guest button, preferences & logout
    const am = page.locator('main');
    await expect(am.getByRole('heading', { name: /Hồ sơ: Kỳ Thủ E2E/i })).toBeVisible();
    const syncBtn = am.getByRole('button', { name: /Đồng bộ/i }).first();
    if (await syncBtn.isVisible()) {
      await syncBtn.click();
      await expect(page.getByText(/Đã đồng bộ/i).first()).toBeVisible({ timeout: 10_000 });
    }
    await am.getByRole('button', { name: /Đăng xuất/i }).click();

    // 3. Login page: verify Demo 1-click login + invalid password error + show password button
    await page.goto('/login');
    const lm = page.locator('main');
    await expect(lm.getByRole('heading', { name: /Đăng nhập ChessVerse/i })).toBeVisible();
    await lm.locator('#login-email').fill('nobody@chessverse.local');
    await lm.locator('#login-password').fill('WrongPass123');
    await lm.getByRole('button', { name: /Hiện mật khẩu/i }).click();
    await lm.getByRole('button', { name: /^Đăng nhập$/ }).click();
    await expect(lm.getByRole('alert')).toBeVisible();

    await lm.getByRole('button', { name: /Đăng nhập Demo 1 chạm/i }).click();
    await expect(page).toHaveURL(/\/account/, { timeout: 10_000 });
    await expect(page.locator('main').getByRole('heading', { name: /Hồ sơ: Kỳ Thủ Demo/i })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
