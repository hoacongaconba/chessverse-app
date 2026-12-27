import { test, expect } from '@playwright/test';

test.describe('02. Play vs Stockfish Bots, 2P Local, Premove, Zen Mode & All Controls', () => {
  test('exercises every control button on /play and custom ?fen= position', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/play');
    const main = page.locator('main');
    await expect(main.getByRole('heading', { name: /Chơi Cờ Vua/i })).toBeVisible();

    // Sound toggle & Board theme select
    const soundBtn = main.getByRole('button', { name: /âm thanh cờ/i });
    await soundBtn.click();
    await soundBtn.click();
    await main.getByLabel('Chọn màu bàn cờ').selectOption('walnut');
    await main.getByLabel('Chọn màu bàn cờ').selectOption('emerald');

    // Zen Mode toggle button + Exit Zen button
    await main.getByRole('button', { name: /Chế độ Thiền/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-zen', 'true');
    await page.getByRole('button', { name: /Thoát Chế độ Thiền/i }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-zen', 'true');

    // Make move e2->e4 and verify Bot responds
    await main.locator('[data-square="e2"]').click();
    await main.locator('[data-square="e4"]').click();
    await expect(main.getByText('Biên bản nước đi (2)')).toBeVisible({ timeout: 12_000 });

    // Hint button, Flip button, Copy PGN button, Undo button
    await main.getByRole('button', { name: /Gợi ý/i }).click();
    await main.getByRole('button', { name: /Xoay/i }).click();
    await main.getByRole('button', { name: /Xoay/i }).click();
    await main.getByRole('button', { name: /PGN/i }).click();
    await main.getByRole('button', { name: /Đi lại/i }).click();
    await expect(main.getByText('Biên bản nước đi (0)')).toBeVisible();

    // Play a move again, then test Resign -> ConfirmDialog Cancel & Confirm
    await main.locator('[data-square="d2"]').click();
    await main.locator('[data-square="d4"]').click();
    await expect(main.getByText('Biên bản nước đi (2)')).toBeVisible({ timeout: 12_000 });

    await main.getByRole('button', { name: /Đầu hàng/i }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await dlg.getByRole('button', { name: /Hủy/i }).click();
    await expect(dlg).toBeHidden();

    await main.getByRole('button', { name: /Đầu hàng/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Đầu hàng/i }).click();
    await expect(main.getByText(/Đầu hàng/i).first()).toBeVisible();

    // Switch to 2P Local mode and play White + Black moves
    await main.getByRole('button', { name: /2 Người/i }).click();
    await main.getByRole('button', { name: /Bắt đầu ván mới/i }).click();
    await main.locator('[data-square="e2"]').click();
    await main.locator('[data-square="e4"]').click();
    await main.locator('[data-square="e7"]').click();
    await main.locator('[data-square="e5"]').click();
    await expect(main.getByText('Biên bản nước đi (2)')).toBeVisible();

    // Custom ?fen= from Board Editor loads cleanly
    await page.goto('/play?fen=4k3%2F8%2F4K3%2F4P3%2F8%2F8%2F8%2F8%20w%20-%20-%200%201');
    await expect(page.locator('main [data-square="e5"] svg')).toHaveCount(1);

    expect(errors).toEqual([]);
  });
});
