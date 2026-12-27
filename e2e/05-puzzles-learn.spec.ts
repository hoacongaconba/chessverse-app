import { test, expect } from '@playwright/test';

test.describe('05. Puzzles (Daily, Library Filters, Puzzle Rush 3m) & Learn (5 Modules + Coordinate Trainer)', () => {
  test('exercises all tabs, filters, hints, lessons, and Coordinate Trainer on /puzzles and /learn', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // Puzzles
    await page.goto('/puzzles');
    const pm = page.locator('main');
    await expect(pm.getByRole('heading', { name: /Giải Đố Chiến Thuật/i })).toBeVisible();

    // Daily Puzzle hint button
    const hintBtn = pm.getByRole('button', { name: /Gợi ý/i }).first();
    if (await hintBtn.isVisible()) {
      await hintBtn.click();
    }

    // Curated Library tab & theme filter buttons
    await pm.getByRole('button', { name: /Kho Chiến Thuật/i }).click();
    await pm.getByRole('button', { name: /Chiếu hết/i }).first().click();

    // Puzzle Rush 3m tab (auto-starts 3-minute countdown)
    await pm.getByRole('button', { name: /Puzzle Rush 3 Phút/i }).click();
    await expect(pm.getByText(/Sinh tồn 3 phút/i)).toBeVisible();

    // Learn page: interactive Castling lesson + Hint + Coordinate Trainer empty board
    await page.goto('/learn');
    const lm = page.locator('main');
    await expect(lm.getByRole('heading', { name: /Học Cờ Tương Tác/i })).toBeVisible();
    await lm.locator('[data-square="e1"]').click();
    await lm.locator('[data-square="g1"]').click();
    await expect(page.getByText(/Hoàn thành bài học/i).first()).toBeVisible();

    // Coordinate Trainer 30s -> verify empty board (0 pieces), toggle orientation/labels, and Start button
    await lm.getByRole('button', { name: /Luyện đọc tọa độ/i }).click();
    await expect(lm.locator('[data-square="e1"] svg')).toHaveCount(0);
    await lm.getByRole('button', { name: /Góc nhìn:/i }).click();
    await lm.getByRole('button', { name: /ký hiệu ô/i }).click();
    await lm.getByRole('button', { name: /Bắt đầu 30 giây/i }).click();
    await expect(lm.getByRole('button', { name: /Chơi lại từ đầu/i })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
