import { test, expect } from '@playwright/test';

test.describe('04. Chess960 (#0–#959) & FIDE Swiss Tournament Manager', () => {
  test('exercises all buttons on /chess960 and /tournaments', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // Chess960
    await page.goto('/chess960');
    const c960 = page.locator('main');
    await expect(c960.getByRole('heading', { name: /Cờ 960/i })).toBeVisible();
    await c960.getByRole('button', { name: '#518 (Chuẩn)' }).click();
    await expect(c960.getByText(/Thế cờ SP-#518/i)).toBeVisible();
    await c960.getByRole('button', { name: /Quay thế cờ ngẫu nhiên/i }).click();
    await c960.getByRole('button', { name: 'Xoay bàn cờ' }).click();
    await c960.getByRole('button', { name: 'Chơi lại thế cờ này' }).click();
    await c960.getByRole('button', { name: '#518 (Chuẩn)' }).click();
    await c960.locator('[data-square="e2"]').click();
    await c960.locator('[data-square="e4"]').click();
    await expect(c960.getByText(/Biên bản \(2\)/i)).toBeVisible({ timeout: 12_000 });

    // Swiss Tournaments
    await page.goto('/tournaments');
    const swiss = page.locator('main');
    await expect(swiss.getByRole('heading', { name: /Quản Lý & Thi Đấu Giải Swiss/i })).toBeVisible();
    await swiss.getByRole('button', { name: /Khởi tạo Giải Đấu Swiss/i }).click();
    await expect(swiss.getByText(/Lịch thi đấu Vòng 1/i)).toBeVisible({ timeout: 10_000 });

    // Record/Simulate results on Round 1 matches
    const simBtn = swiss.getByRole('button', { name: /Mô phỏng/i }).first();
    if (await simBtn.isVisible()) {
      await simBtn.click();
    }
    const winBtns = swiss.getByRole('button', { name: '1-0' });
    const count = await winBtns.count();
    for (let i = 0; i < count; i++) {
      const btn = swiss.getByRole('button', { name: '1-0' }).first();
      if (await btn.isVisible()) {
        await btn.click();
        await page.waitForTimeout(250);
      }
    }
    await expect(swiss.getByText(/Lịch thi đấu Vòng 2/i)).toBeVisible({ timeout: 10_000 });

    expect(errors).toEqual([]);
  });
});
