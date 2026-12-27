import { test, expect } from '@playwright/test';

test.describe('06. Analysis Board, 10-Tier Game Review, Threat Radar, Retry Mistakes, Save to Vault & Tablebase', () => {
  test('exercises every button on /analysis including Full Game Review, Threat Radar, Retry Mistakes, Tablebase, FEN/PGN & Zen', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/analysis');
    const main = page.locator('main');
    await expect(main.getByRole('heading', { name: /Bàn Cờ Phân Tích/i })).toBeVisible();

    // 1. Toggle Threat Radar ON -> verify heatmap & summary box -> OFF
    await main.getByRole('button', { name: /Radar Đe Dọa/i }).click();
    await expect(main.getByText(/Radar Mối Đe Dọa & Kiểm Soát Ô/i)).toBeVisible();
    await main.getByRole('button', { name: /Radar Đe Dọa/i }).click();
    await expect(main.getByText(/Radar Mối Đe Dọa & Kiểm Soát Ô/i)).toBeHidden();

    // 2. Toggle Stockfish OFF -> ON & Zen Mode
    await main.getByRole('button', { name: /Stockfish:/i }).click();
    await expect(main.getByRole('button', { name: /Stockfish: TẮT/i })).toBeVisible();
    await main.getByRole('button', { name: /Stockfish:/i }).click();
    await expect(main.getByRole('button', { name: /Stockfish: BẬT/i })).toBeVisible();

    await main.getByRole('button', { name: /^Zen$/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-zen', 'true');
    await page.getByRole('button', { name: /Thoát Chế độ Thiền/i }).click();

    // 3. Invalid FEN error banner & Tablebase sample button
    await main.locator('#cv-fen-input').fill('invalid-fen-xyz');
    await main.getByRole('button', { name: 'Nạp FEN' }).click();
    await expect(main.getByRole('alert').filter({ hasText: /FEN không hợp lệ/i })).toBeVisible();

    await main.getByRole('button', { name: /Thử Tablebase/i }).click();
    await expect(main.getByText(/Syzygy Endgame Tablebase/i)).toBeVisible();

    // 4. Load short PGN with an obvious blunder (Fool's Mate) & run Full Game Review
    await main.locator('#cv-pgn-input').fill('1. f3 e5 2. g4 Qh4#');
    await main.getByRole('button', { name: /Nạp & Phân tích PGN/i }).click();
    await expect(main.getByText(/Danh sách nước đi \(4\)/i)).toBeVisible();

    await main.getByRole('button', { name: /Đánh giá toàn ván/i }).click();
    await expect(main.getByText(/Trắng:\s*\d+/i)).toBeVisible({ timeout: 25_000 });
    await expect(main.getByText(/Đen:\s*\d+/i)).toBeVisible();

    // Stepper controls (First, Next, Prev, Last, Flip)
    await main.getByRole('button', { name: 'Về nước đầu' }).click();
    await main.getByRole('button', { name: 'Tiến 1 nước' }).click();
    await main.getByRole('button', { name: 'Đến nước cuối' }).click();
    await main.getByRole('button', { name: 'Lùi 1 nước' }).click();
    await main.getByRole('button', { name: 'Xoay bàn cờ' }).click();

    // Retry Mistakes button (if mistakes detected, enter & exit cleanly) & Save all to Vault
    const retryBtn = main.getByRole('button', { name: /Luyện lại sai lầm/i });
    if (await retryBtn.isVisible()) {
      await retryBtn.click();
      await expect(main.getByText(/Luyện lại sai lầm 1\//i)).toBeVisible();
      await main.getByRole('button', { name: /Xem gợi ý mũi tên/i }).click();
      await main.getByRole('button', { name: /Thoát sửa sai/i }).click();
    }

    const saveAllBtn = main.getByRole('button', { name: /Lưu tất cả vào Sổ/i });
    if (await saveAllBtn.isVisible()) {
      await saveAllBtn.click();
      await expect(page.getByText(/Đã lưu .* thẻ vào Sổ Sai Lầm/i).first()).toBeVisible();
    }

    // Reset board button
    await main.getByRole('button', { name: 'Đặt lại bàn cờ' }).click();
    await expect(main.getByText(/Danh sách nước đi \(0\)/i)).toBeVisible();

    expect(errors).toEqual([]);
  });
});
