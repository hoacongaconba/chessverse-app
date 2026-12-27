# Nhật ký Tiến hóa & Ngữ cảnh Dự án ChessVerse (Timeline Log)

> Tệp này ghi lại toàn bộ lịch sử xây dựng, các quyết định kiến trúc, lỗi từng gặp và cách xử lý theo dòng thời gian (mới nhất ở trên cùng). Kết hợp với [`AGENTS.md`](../AGENTS.md) để bất kỳ phiên làm việc mới nào cũng nắm ngay 100% ngữ cảnh dự án.

---

## Trạng thái Hiện tại (Cập nhật: 2026-12-21)

- **Branch `main`:** Đồng bộ 100% với `https://github.com/hoacongaconba/chessverse-app`.
- **Production Live:** `https://chessverse-app.vercel.app` (Vercel Project `trong-hoas-projects/chessverse-app` + Neon PostgreSQL `chessverse-db` vùng Singapore `sin1`).
- **Kiểm chứng gần nhất:**
  - `tsc --noEmit --noUnusedLocals --noUnusedParameters`: **0 lỗi**
  - Vitest: **12/12 files — 40/40 PASS**
  - `next build`: **29/29 routes PASS**, Shared First Load JS **103 kB**
  - Playwright E2E (Desktop + Mobile): **10/10 PASS**
  - `impeccable detect src --json`: **`[]` (0 cảnh báo)**, `impeccable foundations`: **15/20**

---

## Dòng thời gian Thay đổi (Mới nhất → Cũ nhất)

### 2026-12-27 — ChessVerse v3.0 Đợt 1 (Phòng Tập Đại Kiện Tướng) & OAuth UX Clean
- **Ẩn tự động nút OAuth chưa gắn key (`SocialAuthButtons.tsx`):** Chỉ hiển thị các nhà cung cấp đang kích hoạt thật (GitHub + Lichess; Google/Facebook/Discord tự động hiện khi thêm biến trên Vercel).
- **Dual-Schema Prisma `BlunderCard`:** Thêm model `BlunderCard` đồng nhất trên cả `prisma/schema.prisma` (SQLite) & `prisma/schema.postgres.prisma` (PostgreSQL Neon), cùng API `/api/account/blunders` và `/api/account/blunders/[id]` (chống IDOR 404) và tích hợp vào `/api/account/sync`.
- **Premove + Zen Mode (`Z`):** Nâng cấp `ChessBoard.tsx` + `useZenMode.ts` + `PlayClient.tsx` + `RoomPlayClient.tsx` (đặt trước nước khi đối thủ đang nghĩ, tự tung ra khi tới lượt; chế độ Thiền ẩn toàn bộ thanh thừa).
- **Sửa Lại Sai Lầm (`Retry Mistakes`) & Radar Mối Đe Dọa (`Threat Radar`) trên `/analysis`:** Luyện sửa trực tiếp từng nước `?` / `×` / `??`, lưu 1 chạm vào Sổ Sai Lầm; bật/tắt bản đồ kiểm soát ô + cảnh báo quân treo + mũi tên đỏ đe dọa kế tiếp của đối thủ (`threat-radar.ts`).
- **3 trang mới v3.0 Đợt 1:**
  - `/vault` (`VaultClient.tsx`): **Sổ Sai Lầm Cá Nhân** ôn lặp ngắt quãng 6 hộp (`0 → 1 → 3 → 7 → 14 → 30 ngày`), hỗ trợ cả Guest offline và đồng bộ Neon.
  - `/editor` (`EditorClient.tsx`): **Bàn Xếp Quân Tự Do**, kiểm tra luật thời gian thực, 1 chạm gửi sang `/analysis?fen=`, `/play?fen=` hoặc chọn 1 nước đáp án lưu thành thẻ `/vault`.
  - `/arena` (`ArenaClient.tsx`): **Đấu Trường Cờ Mù & Trí Nhớ Thế Cờ** (18 thế cờ 3 cấp độ nhìn 5–12s rồi xếp lại chấm % chính xác + chơi Cờ Mù Unrated với 8 Bot, hỗ trợ Mờ 20% / Mù hoàn toàn, nhập SAN bằng bàn phím & đếm số lần nhìn lén 2s).

### 2026-12-21 — Đăng ký / Đăng nhập Mạng xã hội OAuth 2.0 + PKCE (Google, Facebook, GitHub, Discord, Lichess)
- Xây dựng lõi OAuth 2.0 + PKCE S256 thuần Node `crypto` (`src/lib/server/oauth.ts`, không cài thêm thư viện ngoài) với cookie CSRF `cv_oauth_state` ký HMAC-SHA256 `HttpOnly` + `timingSafeEqual`.
- Bổ sung 2 route động: `/api/auth/oauth/[provider]` và `/api/auth/oauth/[provider]/callback`, nâng cấp `/api/auth/providers`.
- **Lichess OAuth 2.0 + PKCE** chạy trực tiếp ngay lập tức **không cần đăng ký key/secret** và tự nhập Elo thật từ tài khoản Lichess; **Google, Facebook, GitHub, Discord** tự động kích hoạt ngay khi thêm `*_CLIENT_ID` & `*_CLIENT_SECRET` trên Vercel.
- Thêm `SocialAuthButtons.tsx` vào cả `/login` và `/register` kèm kiểm thử tự động trong `tests/auth-account.test.ts`.

### 2026-12-21 — Hệ thống 10 cấp phân loại nước đi & Game Review (`bb9e6a8`)
- **Yêu cầu:** Bổ sung đầy đủ các loại nước đi như Thiên tài (`!!`), Tuyệt vời (`!`), Sai lầm (`?`), Bỏ lỡ (`×`), Ngớ ngẩn (`??`), Sách khai cuộc (`B`)... trên trang phân tích.
- **Đã triển khai:**
  - Nâng cấp `src/lib/chess/classifier.ts` lên **10 cấp chuẩn Chess.com** (`brilliant`, `great`, `best`, `excellent`, `good`, `book`, `inaccuracy`, `mistake`, `miss`, `blunder`), phát hiện thí quân thực sự bằng `chess.js`, tính **Accuracy %** theo xác suất thắng và sinh nhận xét Tiếng Việt.
  - Bổ sung huy hiệu tròn màu trực tiếp trên ô đích của bàn cờ (`moveBadge` trong `ChessBoard.tsx`) và pill màu trong `MoveList.tsx`.
  - Nâng cấp `AnalysisClient.tsx`: **Đánh giá toàn ván (Full Game Review)** chạy Stockfish MultiPV 2 có thanh tiến độ, tự chấm điểm ngay khi đi từng nước, biểu đồ ưu thế SVG có thể bấm nhảy ply, bảng thống kê 10 loại nước (Trắng/Đen), nút **"→ Thử đi nước tốt nhất"** (dùng `playMoveAtPly` tránh stale closure), và nút 1 chạm **"Ván mẫu Thiên tài !!"** (Paul Morphy Opera Game 1858 với `16. Qb8+!!`).
  - Thêm unit test kiểm chứng toàn bộ 10 loại nước đi + Accuracy trong `tests/chess-core.test.ts` (40/40 PASS).

### 2026-12-21 — Truy quét code rác & Kiểm toán theo chuẩn GitHub (`9cf6dc4`)
- **Công cụ/Skill đã dùng:** `DietrichGebert/ponytail`, `vercel-labs/agent-skills` (`react-best-practices`), `pbakaus/impeccable` (`foundations`, `audit`, `detect`), `knip`, `tsc --noUnusedLocals --noUnusedParameters`, `npm audit`.
- **Các lỗi thực tế đã phát hiện & sửa sạch:**
  - Xóa hàm chết `evaluatePositionStatic` (`src/lib/engine/minimax.ts`) và thu gọn export nội bộ (`SESSION_COOKIE_NAME`, `LessonStep`, `winLossToAccuracy`, `isTacticalSacrifice`).
  - Sửa lỗi re-render toàn app & rò rỉ timer trong `ToastProvider.tsx` (`useMemo` Context + `useRef<Map>` dọn `setTimeout`).
  - Loại bỏ N+1 sequential `await` trong `src/app/api/account/sync/route.ts` bằng `Promise.all` + batch `findMany`.
  - Sửa lỗi **SWR cache poisoning** trong `src/app/api/chess/tv/route.ts` và `src/app/api/chess/openings/route.ts` (ném lỗi ra ngoài `getOrFetch`, trả `Cache-Control: no-store` cho fallback).
  - Sửa token CSS sai tên `--cv-accent` → `--cv-emerald` trong `src/app/not-found.tsx`.
  - Sửa `@media (prefers-reduced-motion: reduce)` trong `src/app/globals.css` (bỏ kiểu xóa cứng `0.01ms !important`).
  - Thêm `openGraph`/`twitter` metadata trong `src/app/layout.tsx`, thêm `.github/dependabot.yml` và chạy `npm audit fix` an toàn (vá Next.js lên `15.5.31`).

### 2026-12-20 — Deploy Production lên Vercel + Neon PostgreSQL (`b40ed72`)
- Cài `Vercel CLI 69.6.0`, đăng nhập tài khoản `hoacongaconba` (`trong-hoas-projects`).
- Liên kết project `chessverse-app` và nối GitHub Auto-Deploy (`hoacongaconba/chessverse-app`, nhánh `main`).
- Tạo database **Neon PostgreSQL (`chessverse-db`, Singapore `sin1`, Free `free_v3`)** trực tiếp qua Vercel Marketplace; thêm `SESSION_SECRET` 64 ký tự hex dạng Secret.
- Deploy thành công ngay lần đầu lên **`https://chessverse-app.vercel.app`** (`prisma db push` tạo đủ 9 bảng trên Neon).
- Xác minh live: 12/12 trang UI `200 OK`, `/api/health` (`database: connected`), `/api/rooms`, `/api/tournaments`, `POST /api/auth/demo`, `/api/chess/daily-puzzle`, `/api/chess/news`, và Stockfish WASM `7.28 MB` (`application/wasm`) đều `200 OK`.

### 2026-12-16 — Hoàn thiện UX Polish & Bộ Đặc tả v2.0 (`fa0dd5f`, `50cdf75`, `354de13`)
- Thêm `src/app/icon.svg` (favicon vector), `src/app/loading.tsx` (skeleton chống nháy trắng), `src/app/not-found.tsx` (trang 404 ChessVerse), `src/components/layout/ScrollToTop.tsx`.
- Hoàn thiện bộ tài liệu đặc tả & cây thư mục 1-file-mỗi-dòng: `docs/superpowers/specs/2026-12-15-chessverse-design.md`, `docs/ARCHITECTURE_AND_DESIGN_SPEC.md`, `docs/PROJECT_STRUCTURE.md`, `docs/deployment.md`, `docs/git-workflow.md`.

### 2026-12-15 — Mở rộng Giai đoạn 2: PvP Online, Cờ 960, Giải Swiss & Vercel Zero-Config (`2c1088b`, `49ff36c`)
- Thêm **Phòng PvP Online** (`/rooms`, `/rooms/[code]`, optimistic locking bằng `version`, hỗ trợ Cờ tiêu chuẩn & Cờ 960, đồng hồ trực tiếp, Spectator).
- Thêm **Cờ 960 / Fischer Random** (`/chess960`, bộ sinh chuẩn FIDE Scharnagl đầy đủ `#0–#959`).
- Thêm **Giải đấu Swiss FIDE** (`/tournaments`, tránh tái đấu, cân bằng màu, luân phiên Bye, tính Buchholz & Sonneborn-Berger, bàn đấu inline).
- Thêm `vercel.json` cấu hình sẵn `npm run vercel-build`.
- *Bài học rút ra:* Không export helper `serializePublicRoom` trong `src/app/api/rooms/route.ts` (Next.js 15 chặn non-handler exports) → tách ra `src/lib/server/rooms.ts`.

### 2026-12-07 — Xây dựng Giai đoạn 1 & Whole-Branch Code Review (`864a526` → `1d17911`)
- Xây dựng nền tảng lõi ChessVerse gồm 10 trụ cột: Trang chủ Hub, Chơi 8 Bot Stockfish 17 Lite WASM + 2P, Giải đố (Lichess Daily + 24 bài + Puzzle Rush 3p), Học cờ (5 chuyên đề/10 bài + Luyện tọa độ 30s), Phân tích MultiPV + Tablebase, Khai cuộc ECO A00–E99, 10 ván GM (gồm Lê Quang Liêm vs Carlsen 2022), Tin tức RSS, Lichess TV & BXH Thế giới, AI Coach tiếng Việt grounded `chess.js`, Auth OWASP (scrypt + HttpOnly JWT + Demo 1 chạm), PWA + Capacitor 7, Playwright E2E + GitHub Actions CI.
- **Các lỗi trọng yếu đã từng sửa & khóa bằng `tests/review-fixes.test.ts`:**
  1. Bọc `try/catch` mọi lời gọi `chess.move()` do `chess.js` v1 ném exception khi nước đi sai luật.
  2. Memoize callback trong `useBoardContext.tsx` và `useChessEngine.ts` để chặn vòng lặp re-render vô hạn và reset trạng thái Bot đang nghĩ.
  3. Tách drag-and-drop (`>6px` + `setPointerCapture`) khỏi click-to-move trong `ChessBoard.tsx`.
  4. Xử lý FEN trống trong `parseBoardPosition()` cho Luyện tọa độ 30s.
  5. Chặn fallback `SESSION_SECRET` hardcoded trên production; chặn đồng bộ khách vào tài khoản Demo (`403`); hàng đợi `stop`/`bestmove` cho Stockfish; nâng contrast `.cv-btn-primary` đạt WCAG AA; SW chỉ fallback `offline.html` cho `request.mode === 'navigate'`.
