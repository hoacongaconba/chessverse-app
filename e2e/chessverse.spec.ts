import { test, expect } from '@playwright/test';

test.describe('ChessVerse End-to-End Verification', () => {
  test('Home hub renders live board, theme toggle works, and zero uncaught page errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Cờ Vua');
    await expect(page.locator('[data-square="e2"]').first()).toBeVisible();

    const toggle = page.getByRole('button', { name: /Chuyển sang giao diện/i });
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('Play vs Stockfish Bot: makes legal click move e2->e4 and receives bot reply', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/play');
    await expect(page.getByRole('heading', { name: /Chơi Cờ Vua/i })).toBeVisible();

    await page.locator('[data-square="e2"]').click();
    await page.locator('[data-square="e4"]').click();

    await expect(page.getByText('Biên bản nước đi (2)')).toBeVisible({ timeout: 12_000 });
    expect(errors).toEqual([]);
  });

  test('Puzzles, Learn (incl. empty Coordinate Trainer), Analysis (invalid FEN), Openings, Masters, News, Watch', async ({ page }) => {
    // Puzzles
    await page.goto('/puzzles');
    await expect(page.getByRole('heading', { name: /Giải Đố Chiến Thuật/i })).toBeVisible();
    await page.getByRole('button', { name: /Puzzle Rush 3 Phút/i }).click();
    await expect(page.getByText(/Sinh tồn 3 phút/i)).toBeVisible();

    // Learn + complete interactive Castling lesson + verify empty Coordinate Trainer
    await page.goto('/learn');
    const learnMain = page.locator('main');
    await expect(learnMain.getByRole('heading', { name: /Học Cờ Tương Tác/i })).toBeVisible();
    await learnMain.locator('[data-square="e1"]').click();
    await learnMain.locator('[data-square="g1"]').click();
    await expect(page.getByText(/Hoàn thành bài học/i).first()).toBeVisible();

    await learnMain.getByRole('button', { name: /Luyện đọc tọa độ/i }).click();
    await expect(learnMain.locator('[data-square="e1"] svg')).toHaveCount(0);

    // Analysis + invalid FEN safety check + Threat Radar toggle
    await page.goto('/analysis');
    await expect(page.getByRole('heading', { name: /Bàn Cờ Phân Tích/i })).toBeVisible();
    await page.getByRole('button', { name: /Radar Đe Dọa/i }).click();
    await expect(page.getByText(/Radar Mối Đe Dọa & Kiểm Soát Ô/i)).toBeVisible();
    await page.locator('#cv-fen-input').fill('invalid-fen-123');
    await page.getByRole('button', { name: 'Nạp FEN' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /FEN không hợp lệ/i })).toBeVisible();

    // Openings, Masters, News, Watch
    await page.goto('/openings');
    await expect(page.getByRole('heading', { name: /Thư Viện Khai Cuộc/i })).toBeVisible();

    await page.goto('/masters');
    await expect(page.getByRole('heading', { name: /Kho Ván Đấu Đại Kiện Tướng/i })).toBeVisible();
    await expect(page.getByText(/Lê Quang Liêm/i).first()).toBeVisible();

    await page.goto('/news');
    await expect(page.getByRole('heading', { name: /Tin Tức Cờ Vua/i })).toBeVisible();

    await page.goto('/watch');
    await expect(page.getByRole('heading', { name: /Trực Tiếp Lichess TV/i })).toBeVisible();
  });

  test('AI Coach drawer responds in Vietnamese & 1-click Demo Login works', async ({ page }) => {
    await page.goto('/play');
    await page.getByRole('button', { name: /Mở Huấn luyện viên AI Cờ Vua/i }).click();
    await page.getByRole('button', { name: /Gợi ý nước đi tốt nhất lúc này/i }).click();
    await expect(page.getByText(/Nước đề xuất:/i)).toBeVisible({ timeout: 10_000 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Đăng nhập Demo 1 chạm/i }).click();
    await expect(page).toHaveURL(/\/account/);
    await expect(page.getByRole('heading', { name: /Hồ sơ: Kỳ Thủ Demo/i })).toBeVisible();
  });

  test('Online PvP Rooms, Chess960 (#0..#959), and Swiss Tournament creation work end-to-end', async ({ page }) => {
    // Chess960
    await page.goto('/chess960');
    await expect(page.getByRole('heading', { name: /Cờ 960/i })).toBeVisible();
    await page.getByRole('button', { name: '#518 (Chuẩn)' }).click();
    await expect(page.getByText(/Thế cờ SP-#518/i)).toBeVisible();

    // Online PvP Room creation
    await page.goto('/rooms');
    const roomsMain = page.locator('main');
    await expect(roomsMain.getByRole('heading', { name: /Phòng Đấu PvP Online/i })).toBeVisible();
    await roomsMain.locator('#room-player-name').fill('Kỳ thủ E2E');
    await roomsMain.getByRole('button', { name: /Tạo phòng & Lấy link mời/i }).click();
    await expect(page).toHaveURL(/\/rooms\/[A-Z0-9]{6}/);
    await expect(page.locator('main').getByRole('button', { name: /Sao chép link mời/i })).toBeVisible();

    // Swiss Tournament creation & Round 1 pairing
    await page.goto('/tournaments');
    await expect(page.getByRole('heading', { name: /Quản Lý & Thi Đấu Giải Swiss/i })).toBeVisible();
    await page.getByRole('button', { name: /Khởi tạo Giải Đấu Swiss/i }).click();
    await expect(page.getByText(/Lịch thi đấu Vòng 1/i)).toBeVisible({ timeout: 10_000 });
  });

  test('v3.0 Phase 1 pages (/vault, /editor, /arena) render cleanly with zero uncaught errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/editor');
    const editorMain = page.locator('main');
    await expect(editorMain.getByRole('heading', { name: /Bàn Xếp Quân Tự Do/i })).toBeVisible();
    await expect(editorMain.getByText(/Thế cờ hợp lệ 100%/i)).toBeVisible();

    await page.goto('/vault');
    await expect(page.locator('main').getByRole('heading', { name: /Sổ Sai Lầm Cá Nhân/i })).toBeVisible();

    await page.goto('/arena');
    const arenaMain = page.locator('main');
    await expect(arenaMain.getByRole('heading', { name: /Đấu Trường Cờ Mù & Trí Nhớ/i })).toBeVisible();
    await arenaMain.getByRole('button', { name: /Chơi Cờ Mù/i }).click();
    await expect(arenaMain.getByText(/Thiết lập Cờ Mù/i)).toBeVisible();

    expect(errors).toEqual([]);
  });
});
