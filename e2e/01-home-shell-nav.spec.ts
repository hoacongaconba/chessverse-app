import { test, expect } from '@playwright/test';

test.describe('01. Home Hub, Shell Navigation, Command Search, AI Coach & 404', () => {
  test('Home hero board move, theme toggle, CommandSearch (Ctrl+K), AI Coach drawer, and 404 buttons', async ({ page }) => {
    const errors: string[] = [];
    const server5xx: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500) server5xx.push(`${res.status()} ${res.url()}`);
    });

    await page.goto('/');
    const main = page.locator('main');
    await expect(main.getByRole('heading', { level: 1 })).toContainText('Cờ Vua');

    // Hero interactive board move e2 -> e4
    await main.locator('[data-square="e2"]').first().click();
    await main.locator('[data-square="e4"]').first().click();

    // Theme toggle dark -> light -> dark
    const toggle = page.getByRole('button', { name: /Chuyển sang giao diện/i });
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Command Search button open, filter for v3.0 pages, close via Escape
    await page.getByRole('button', { name: /Tìm kiếm nhanh/i }).click();
    const dialog = page.getByRole('dialog', { name: /Tìm kiếm nhanh toàn trang/i });
    await expect(dialog).toBeVisible();
    await dialog.locator('input').fill('Sổ Sai Lầm');
    await expect(dialog.getByText(/Sổ Sai Lầm Cá Nhân/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // AI Coach Drawer open, quick prompt, custom prompt, close
    await page.getByRole('button', { name: /Mở Huấn luyện viên AI Cờ Vua/i }).click();
    await page.getByRole('button', { name: /Gợi ý nước đi tốt nhất lúc này/i }).click();
    await expect(page.getByText(/Nước đề xuất:/i)).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /Đóng AI Coach/i }).click();

    // Verify all v3.0 cards are linked from Home
    await expect(main.locator('a[href="/vault"]').first()).toBeVisible();
    await expect(main.locator('a[href="/editor"]').first()).toBeVisible();
    await expect(main.locator('a[href="/arena"]').first()).toBeVisible();

    // 404 Not-Found page renders cleanly with all recovery links
    await page.goto('/duong-dan-khong-ton-tai-404');
    await expect(page.locator('main').getByText(/Không tìm thấy trang/i)).toBeVisible();
    await expect(page.locator('main a[href="/"]')).toBeVisible();
    await expect(page.locator('main a[href="/play"]')).toBeVisible();
    await expect(page.locator('main a[href="/rooms"]')).toBeVisible();
    await expect(page.locator('main a[href="/puzzles"]')).toBeVisible();

    expect(errors).toEqual([]);
    expect(server5xx).toEqual([]);
  });
});
