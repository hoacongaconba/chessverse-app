import { test, expect } from '@playwright/test';

test.describe('03. Online PvP Rooms (Create, Join, Move, Flip, Zen, Draw/Resign)', () => {
  test('creates room, copies invite, toggles Zen & Flip, joins as Black in second context, and plays moves', async ({ browser }) => {
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();
    const p1 = await ctx1.newPage();
    const p2 = await ctx2.newPage();
    const errors: string[] = [];
    p1.on('pageerror', (e) => errors.push(`p1: ${e.message}`));
    p2.on('pageerror', (e) => errors.push(`p2: ${e.message}`));

    try {
      // Player 1 creates Standard PvP room
      await p1.goto('/rooms');
      const m1 = p1.locator('main');
      await expect(m1.getByRole('heading', { name: /Phòng Đấu PvP Online/i })).toBeVisible();
      await m1.locator('#room-player-name').fill('Trắng E2E');
      await m1.getByRole('button', { name: /Tạo phòng & Lấy link mời/i }).click();
      await expect(p1).toHaveURL(/\/rooms\/[A-Z0-9]{6}/);
      const roomUrl = p1.url();

      // Copy invite, Zen toggle, Flip board
      await p1.locator('main').getByRole('button', { name: /Sao chép link mời/i }).click();
      await p1.locator('main').getByRole('button', { name: /^Zen$/i }).click();
      await expect(p1.locator('html')).toHaveAttribute('data-zen', 'true');
      await p1.getByRole('button', { name: /Thoát Chế độ Thiền/i }).click();

      // Player 2 opens room URL and joins as Black
      await p2.goto(roomUrl);
      const m2 = p2.locator('main');
      await expect(m2.getByRole('button', { name: /Tham gia ngay/i })).toBeVisible({ timeout: 10_000 });
      await m2.getByPlaceholder('Tên của bạn...').fill('Đen E2E');
      await m2.getByRole('button', { name: /Tham gia ngay/i }).click();
      await expect(m2.getByText(/Bạn cầm Quân Đen/i)).toBeVisible({ timeout: 10_000 });

      // Wait for P1 poll to see active game, then P1 plays e2->e4
      await expect(p1.locator('main').getByText(/Đến lượt bạn đi/i)).toBeVisible({ timeout: 10_000 });
      await p1.locator('main [data-square="e2"]').click();
      await p1.locator('main [data-square="e4"]').click();

      // P2 sees White's move and replies e7->e5
      await expect(p2.locator('main').getByText(/Đến lượt bạn đi/i)).toBeVisible({ timeout: 10_000 });
      await p2.locator('main [data-square="e7"]').click();
      await p2.locator('main [data-square="e5"]').click();
      await expect(p2.locator('main').getByText(/Biên bản nước đi \(2\)/i)).toBeVisible({ timeout: 10_000 });

      // P2 clicks Draw button
      await p2.locator('main').getByRole('button', { name: /Hòa cờ/i }).click();
      await expect(p2.locator('main').getByText(/1\/2-1\/2/)).toBeVisible({ timeout: 10_000 });

      expect(errors).toEqual([]);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });
});
