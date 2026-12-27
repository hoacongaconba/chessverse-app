import { test, expect } from '@playwright/test';

test.describe('07. v3.0 Phase 1 Training Suite: Board Editor (/editor), Blunder Vault (/vault) & Blindfold/Memory Arena (/arena)', () => {
  test('Board Editor creates custom card -> Blunder Vault reviews, solves & deletes it', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // === 1. Board Editor (/editor) ===
    await page.goto('/editor');
    const em = page.locator('main');
    await expect(em.getByRole('heading', { name: /Bàn Xếp Quân Tự Do/i })).toBeVisible();
    await expect(em.getByText(/Thế cờ hợp lệ 100%/i)).toBeVisible();

    // Clear board -> verify illegal position alert (missing kings)
    await em.getByRole('button', { name: /Xóa sạch bàn/i }).click();
    await expect(em.getByRole('alert')).toBeVisible();
    await expect(em.getByRole('button', { name: /Phân tích Stockfish/i })).toBeDisabled();

    // Load preset "Thế chiếu bí cơ bản", toggle turn & castling, flip, copy FEN
    await em.getByRole('button', { name: /Thế chiếu bí cơ bản/i }).click();
    await expect(em.getByText(/Thế cờ hợp lệ 100%/i)).toBeVisible();
    await em.getByRole('button', { name: /Xoay bàn cờ/i }).click();
    await em.getByRole('button', { name: /Xoay bàn cờ/i }).click();
    await em.getByRole('button', { name: 'Sao chép FEN' }).click();

    // Author a custom flashcard: enter solution mode & play Qd1->d8# (checkmate!)
    await em.getByPlaceholder('Tên thẻ ôn tập...').fill('Chiếu bí E2E');
    await em.getByRole('button', { name: /Chọn 1 nước đáp án & Lưu Sổ/i }).click();
    await em.locator('[data-square="d1"]').click();
    await em.locator('[data-square="d8"]').click();
    await expect(page.getByText(/Đã lưu thẻ ôn tập/i).first()).toBeVisible();

    // === 2. Blunder Vault (/vault) ===
    await page.goto('/vault');
    const vm = page.locator('main');
    await expect(vm.getByRole('heading', { name: /Sổ Sai Lầm Cá Nhân/i })).toBeVisible();
    await expect(vm.getByText(/Chiếu bí E2E/i)).toBeVisible();

    // Hint arrow toggle & solve the card on the board (d1 -> d8#)
    await vm.getByRole('button', { name: /Xem gợi ý mũi tên/i }).click();
    await vm.locator('[data-square="d1"]').click();
    await vm.locator('[data-square="d8"]').click();
    await expect(vm.getByText(/Chính xác! Nước đúng là/i)).toBeVisible();

    // Switch to Library tab, filter by custom, delete card via ConfirmDialog
    await vm.getByRole('button', { name: /Kho thẻ đã lưu/i }).click();
    await vm.getByRole('button', { name: /Thẻ tự tạo/i }).click();
    await expect(vm.getByText(/Chiếu bí E2E/i)).toBeVisible();
    await vm.getByRole('button', { name: 'Xóa thẻ' }).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xóa thẻ' }).click();
    await expect(vm.getByText(/Sổ Sai Lầm đang trống/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Memory Reconstruction & Blindfold Chess (/arena) exercise all controls', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/arena');
    const am = page.locator('main');
    await expect(am.getByRole('heading', { name: /Đấu Trường Cờ Mù & Trí Nhớ/i })).toBeVisible();

    // Memory Reconstruction difficulty & timer buttons
    await am.getByRole('button', { name: /Trung bình/i }).click();
    await am.getByRole('button', { name: /Dễ/i }).click();
    await am.getByRole('button', { name: '5s' }).click();
    await am.getByRole('button', { name: /Bắt đầu ghi nhớ/i }).click();
    await expect(am.getByText(/Ghi nhớ vị trí các quân cờ/i)).toBeVisible();

    // Switch to Blindfold Play tab -> verify piece hiding, SAN keyboard input, invalid SAN error & Peek 2s counter
    await am.getByRole('button', { name: /Chơi Cờ Mù/i }).click();
    await expect(am.getByText(/Thiết lập Cờ Mù/i)).toBeVisible();
    await am.getByRole('button', { name: /Mờ 20%/i }).click();
    await am.getByRole('button', { name: /Mù hoàn toàn/i }).click();
    await am.getByRole('button', { name: /Bắt đầu \(Cầm Trắng\)/i }).click();

    // Board pieces are hidden in Full Blindfold mode
    await expect(am.locator('[data-square="e2"] svg')).toHaveCount(0);

    // Invalid SAN shows clear Vietnamese error
    await am.getByPlaceholder(/Gõ nước đi SAN/i).fill('Zz9');
    await am.getByRole('button', { name: /^Đi$/ }).click();
    await expect(am.getByRole('alert')).toBeVisible();

    // Valid SAN e4 works and Bot responds
    await am.getByPlaceholder(/Gõ nước đi SAN/i).fill('e4');
    await am.getByRole('button', { name: /^Đi$/ }).click();
    await expect(am.getByText(/Biên bản nước đi \(2\)/i)).toBeVisible({ timeout: 12_000 });

    // Peek 2s button increments counter
    await am.getByRole('button', { name: /Nhìn lén 2s/i }).click();
    await expect(am.getByText(/Số lần nhìn lén: 1/i)).toBeVisible();

    expect(errors).toEqual([]);
  });
});
