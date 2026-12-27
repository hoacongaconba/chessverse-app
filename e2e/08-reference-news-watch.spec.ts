import { test, expect } from '@playwright/test';

test.describe('08. Reference & Live Feeds: Openings (/openings), Masters (/masters), News (/news), Watch (/watch)', () => {
  test('exercises all interactive filters, steppers, and tabs across /openings, /masters, /news, /watch', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Openings
    await page.goto('/openings');
    const om = page.locator('main');
    await expect(om.getByRole('heading', { name: /Thư Viện Khai Cuộc/i })).toBeVisible();
    await om.locator('[data-square="e2"]').click();
    await om.locator('[data-square="e4"]').click();

    // Masters
    await page.goto('/masters');
    const mm = page.locator('main');
    await expect(mm.getByRole('heading', { name: /Kho Ván Đấu Đại Kiện Tướng/i })).toBeVisible();
    await expect(mm.getByText(/Lê Quang Liêm/i).first()).toBeVisible();
    await mm.getByRole('button', { name: 'Nước sau' }).click();
    await mm.getByRole('button', { name: 'Nước trước' }).click();
    await mm.getByRole('button', { name: 'Tự chạy nước đi' }).click();
    await mm.getByRole('button', { name: 'Tạm dừng tự chạy' }).click();
    await mm.getByRole('button', { name: 'Về đầu ván' }).click();

    // News
    await page.goto('/news');
    const nm = page.locator('main');
    await expect(nm.getByRole('heading', { name: /Tin Tức Cờ Vua/i })).toBeVisible();
    const newsSearch = nm.locator('input[type="search"], input[type="text"]').first();
    if (await newsSearch.isVisible()) {
      await newsSearch.fill('Carlsen');
      await newsSearch.fill('');
    }

    // Watch (Lichess TV & Leaderboards)
    await page.goto('/watch');
    const wm = page.locator('main');
    await expect(wm.getByRole('heading', { name: /Trực Tiếp Lichess TV/i })).toBeVisible();
    await wm.getByRole('button', { name: /Cập nhật thế cờ TV/i }).click();
    await wm.getByRole('button', { name: 'Rapid', exact: true }).click();
    await wm.getByRole('button', { name: 'Bullet', exact: true }).click();

    expect(errors).toEqual([]);
  });
});
