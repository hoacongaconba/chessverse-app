# ChessVerse — Bản Đặc tả Thiết kế Hoàn chỉnh & Cây File Dự án (v2.0)

**Ngày:** 2026-12-15  
**Thư mục dự án:** `D:\Projects\chessverse-app`  
**Repo GitHub:** `https://github.com/hoacongaconba/chessverse-app` (Public, tài khoản cá nhân để Vercel Hobby tự động auto-deploy + GitHub Actions CI xanh 100%)  
**Design System:** Grandmaster Emerald & Obsidian Gold (Dark Mode `#070B0A` + Tournament Emerald `#047857` / `#10B981` & Grandmaster Gold `#EAB308`, kèm Light Mode `#F6F7F4` đạt chuẩn WCAG AA ≥ 4.5:1)

---

## 1. Mục tiêu & Lý do (Intent & Why)

Xây dựng nền tảng **Web & App Cờ Vua Toàn Diện ("ChessVerse")** nơi người chơi ở mọi trình độ có thể làm mọi thứ liên quan đến cờ vua trong cùng một ứng dụng nhanh, nhẹ RAM và chạy mượt trên Desktop Web, Mobile Web/PWA (cài như App & chơi được offline) và Capacitor Android/iOS — kết tinh toàn bộ tiêu chuẩn kỹ thuật, bảo mật OWASP, hiệu năng và UX từ hội thoại `e37044fd`.

Mọi dữ liệu hiển thị đều là **100% dữ liệu thật, hợp pháp, hoạt động trọn vẹn ngay lập tức**: không mock/nút chết, không thẻ mồi, không yêu cầu thẻ tín dụng hay API key bắt buộc, không dùng thư viện đồ họa/chart nặng.

---

## 2. Phạm vi: Goals, Non-Goals & Anti-Goals

### Goals (10 Trụ cột Chức năng Hoàn chỉnh)
1. **Trang chủ & Hub (`/`)**: Bàn cờ tương tác thử nước đi ngay tại Hero, thẻ Daily Puzzle Lichess thật, thẻ Lichess TV trực tiếp, 8 Bot AI & Tin tức cờ vua mới nhất.
2. **Chơi Cờ (`/play`)**:
   - **8 Bot Stockfish 17 Lite Single-Thread WASM** chạy trực tiếp trong Web Worker (450–2850 Elo: *Minh An 450*, *Hoàng Nam 900*, *Linh Chi 1300*, *Mikhail Bot 1600*, *Quốc Khánh 1850*, *Elena IM 2150*, *Magnus AI 2450*, *Stockfish 17 2850*), kèm engine alpha-beta TypeScript dự phòng.
   - **Chơi 2 người cùng máy (Pass & Play)**, đồng hồ Bullet/Blitz/Rapid/Classical/Không giới hạn (`tabular-nums`), gợi ý mũi tên, đi lại, xác nhận đầu hàng (`ConfirmDialog`), xuất PGN & 1-click **"Phân tích ván này"**.
3. **Phòng Đấu PvP Online (`/rooms` & `/rooms/[code]`)**: Tạo phòng mã 6 ký tự (Cờ Tiêu chuẩn hoặc Cờ 960), chia sẻ link mời 1 chạm, đồng bộ nước đi & đồng hồ bằng khóa phiên bản (`optimistic locking`) + polling nhẹ 1.5s tương thích 100% Vercel Serverless, kiểm tra lượt đi server-side (`403`), hỗ trợ chế độ Khán giả.
4. **Cờ 960 / Fischer Random (`/chess960`)**: Bộ sinh chuẩn **FIDE Scharnagl đủ 960 thế cờ (`#0–#959`)** (`#518 = RNBQKBNR`), chơi với 8 Bot Stockfish, 2 người cùng máy hoặc mở phòng PvP 960.
5. **Giải Đấu Swiss chuẩn FIDE (`/tournaments`)**: Tổ chức giải 4–32 kỳ thủ (2–9 vòng, người thật & Bot AI), ghép cặp Swiss tránh tái đấu, cân bằng màu Trắng/Đen, xoay vòng Bye khi lẻ người, bảng xếp hạng tính đủ **Điểm + Buchholz + Sonneborn-Berger**, nút **Tự đấu các bàn Bot** và đấu trực tiếp từng ván ngay trên bàn cờ trong trang.
6. **Giải Đố & Puzzle Rush (`/puzzles`)**: Câu đố hàng ngày từ **Lichess Public API** (`/api/chess/daily-puzzle`), kho **24 bài chiến thuật** 6 chủ đề (mọi nước đi đều đã kiểm chứng bằng `chess.js`) có lọc + 4 kiểu sắp xếp, và chế độ **Puzzle Rush 3 phút sinh tồn** (3 lượt sai).
7. **Học Cờ Tương Tác & Luyện Tọa Độ (`/learn`)**: **5 chuyên đề / 10 bài học thực hành trực tiếp trên bàn cờ** + trò chơi **Coordinate Trainer 30 giây** trên bàn cờ trống 64 ô.
8. **Phân Tích & Tham Khảo (`/analysis`, `/openings`, `/masters`)**:
   - Bàn cờ phân tích **Stockfish MultiPV Top 3**, **Eval Bar**, mũi tên nước hay nhất, nhập/xuất FEN & PGN an toàn, tự động tra **Syzygy Endgame Tablebase** khi còn `≤ 7` quân.
   - **Thư viện Khai cuộc ECO A00–E99** (26 biến thể + số liệu Thắng/Hòa/Thua Master chạy 0 API key, tự mở rộng live khi có `LICHESS_API_TOKEN`).
   - **Kho 10 ván đấu Đại kiện tướng kinh điển** (Morphy, Fischer, Kasparov, Carlsen, Tal, Karpov, Polgár, Anand, Nakamura và **Lê Quang Liêm thắng Magnus Carlsen 2022**) có tự phát từng nước & 1-click sang `/analysis`.
9. **Tin Tức & Trực Tiếp (`/news`, `/watch`)**: Gom RSS chính chủ **Chess.com News & Lichess Blog** (lọc XSS, tìm kiếm/lọc/sắp xếp, `SmartImage` chống lỗi ảnh), **Lichess TV live FEN snapshot** & **BXH Top Thế giới** theo Bullet/Blitz/Rapid/Classical.
10. **AI Chess Coach, Tài Khoản, PWA & Capacitor**:
    - **AI Coach tiếng Việt (`AiCoachDrawer` + `/api/ai/coach`)** đọc trực tiếp FEN/PGN đang mở, chỉ đề xuất nước đi hợp lệ 100% xác thực qua `chess.js` (0 API key, tự nâng cấp khi có `GEMINI_API_KEY`).
    - **Tài khoản & Hồ sơ (`/account`, `/login`, `/register`, `Ctrl+K`)**: băm `scrypt`, cookie `HttpOnly`, **Demo 1 chạm**, biểu đồ Elo **SVG thuần**, đồng bộ dữ liệu khách ↔ tài khoản có chặn Demo `403`, **PWA offline** (`sw.js`) & **Capacitor 7** (`capacitor.config.ts`).

### Non-Goals
- Máy chủ WebSocket matchmaking riêng biệt tốn phí hạ tầng (PvP Online theo phòng đã giải quyết mượt bằng Prisma + Optimistic Locking + Polling trên Vercel Serverless).
- Cào khóa học thương mại có bản quyền hoặc cài thư viện chart/chessboard nặng gây xung đột React 19.

### Anti-Goals (Coi như thất bại dù code chạy)
- Thẻ tin tức trống ảnh, ảnh 120×90 xám hoặc nút/tab "sắp ra mắt".
- Bật header `COOP/COEP` cho Stockfish multi-thread làm vỡ ảnh ngoài tên miền và lỗi Capacitor WebView.
- Rò rỉ Web Worker, vòng lặp re-render React từ Context/Hook không memoize, hoặc cache lỗi upstream vào SWR cache dài hạn.
- Export hàm helper trong `src/app/api/**/route.ts`, lộ `whiteToken`/`blackToken` ra API công khai, hoặc fallback `SESSION_SECRET` hardcoded ở `production`.

---

## 3. Phương án Kiến trúc Đã Chọn

- **Đã chốt (Phương án A):** 1 codebase thống nhất **Next.js 15 Full-Stack (App Router, React 19, TypeScript strict, Tailwind CSS v4) + PWA Offline + Capacitor 7 (`server.url`) + Prisma Dual-Schema (SQLite local/CI + Neon PostgreSQL prod)**.
- **Đã loại:** Monorepo tách riêng React Native/Expo (tốn ~2× công sức UI & cầu nối Stockfish native phức tạp trên Windows) và tách đôi 2 repo FE/BE Fastify (thừa độ phức tạp deploy khi chưa cần WebSocket server riêng).

---

## 4. 8 Quyết định Kiến trúc Đã Chốt Qua Builder Check & Final Code Review

> [!IMPORTANT]
> Toàn bộ 5 điểm phát hiện từ **Builder Check** và các phát hiện trọng yếu từ **Final Whole-Branch Code Review** đều đã được chốt kiến trúc, xử lý bằng TDD và xác minh bằng 39 Vitest + 10 Playwright E2E:

1. **Stockfish 17 Lite Single-Thread WASM + Fallback Engine *(Architect Call)*:** Copy tài sản single-thread vào `public/engine/` qua `scripts/copy-stockfish.mjs` — không cần `COOP/COEP` (không vỡ ảnh ngoài & chạy mượt trên Capacitor), dùng rào cản `stop → isready → readyok → go` tránh race condition `bestmove`, và fallback tức thì sang `minimax.ts` nếu Worker lỗi.
2. **Thư viện Khai cuộc Zero-Key Mặc định *(Builder Check #2)*:** Do `explorer.lichess.ovh` yêu cầu Bearer token nếu gọi ẩn danh, ứng dụng tích hợp sẵn cây khai cuộc ECO A00–E99 + số liệu Master thật ngay trong app (0 API key, không 401), đồng thời tự bổ sung dữ liệu live khi có `LICHESS_API_TOKEN`.
3. **Prisma Dual-Schema & Zero-Config Vercel Deploy *(Builder Check #3)*:** Duy trì đồng thời `prisma/schema.prisma` (SQLite cho Local & GitHub Actions CI) và `prisma/schema.postgres.prisma` (PostgreSQL cho Neon) kèm `vercel.json` tự gọi `npm run vercel-build`.
4. **Lichess TV Live FEN Snapshot *(Builder Check #4)*:** `/api/chess/tv` ghép `/api/tv/channels` với `/game/export/{gameId}` qua SWR 15s, không dính timeout stream serverless.
5. **Tách biệt Lưu trữ Khách / Tài khoản & Bảo vệ Demo *(Builder Check #5)*:** Khách/Offline lưu `localStorage`, tài khoản thật lưu DB, nút đồng bộ `POST /api/account/sync` khử trùng theo `clientRefId` và chặn cứng `demo@chessverse.local` bằng `403`.
6. **Không Cache Lỗi Fallback vào SWR *(Review Fix)*:** Khi API ngoài (Lichess/RSS/Tablebase) lỗi mạng/429, route trả dữ liệu dự phòng kèm `Cache-Control: no-store` để bấm Làm mới khôi phục tức thì.
7. **Bảo mật Secret Production & Ẩn Token Phòng PvP *(Review Fix)*:** `auth.ts` ném lỗi cứng nếu thiếu `SESSION_SECRET >= 32` ký tự ở `production`; `serializePublicRoom()` tách riêng sang `src/lib/server/rooms.ts` và loại bỏ hoàn toàn `whiteToken`/`blackToken`.
8. **Tách Click vs Drag (>6px) + Bàn Trống Coordinate Trainer + WCAG AA 5.48:1 *(Review Fix)*:** `ChessBoard.tsx` dùng ngưỡng kéo `6px` + `setPointerCapture` tránh tự hủy chọn khi click, hỗ trợ bàn trống `8/8/8/8/8/8/8/8` cho Coordinate Trainer, đặt `ToastProvider` ở góc trên phải (`top-20 right-4`) không đè nút AI Coach, và chuẩn hóa `.cv-btn-primary` đạt tương phản `5.48:1`.

---

## 5. Mô hình Cơ sở Dữ liệu (Prisma Dual-Schema — 9 Bảng)

Đồng bộ 100% giữa `prisma/schema.prisma` (SQLite) và `prisma/schema.postgres.prisma` (PostgreSQL/Neon):
- **`User`**: `id`, `email @unique`, `name`, `passwordHash`, `role`, `eloRating`, `puzzleRating`, `streakDays`, `lastActiveAt`, `createdAt`, `updatedAt`.
- **`GameRecord`**: `id`, `userId`, `clientRefId?`, `mode`, `opponentName`, `opponentElo`, `playerColor`, `result`, `outcome`, `timeControl`, `openingName`, `movesCount`, `pgn`, `finalFen`, `accuracy?`, `eloAfter`, `createdAt` — `@@unique([userId, clientRefId])`.
- **`PuzzleProgress`**: `id`, `userId`, `puzzleId`, `solved`, `attempts`, `rating`, `theme`, `updatedAt` — `@@unique([userId, puzzleId])`.
- **`LessonProgress`**: `id`, `userId`, `lessonId`, `completed`, `stepsDone`, `totalSteps`, `updatedAt` — `@@unique([userId, lessonId])`.
- **`UserPreference`**: `id`, `userId @unique`, `themeMode`, `boardTheme`, `soundEnabled`, `showCoordinates`, `puzzleRushBest`, `coordBest`.
- **`OnlineRoom`**: `id`, `code @unique`, `variant`, `chess960Id?`, `startFen`, `fen`, `pgn`, `timeControl`, `initialMs`, `incMs`, `whiteName`, `blackName?`, `whiteToken`, `blackToken?`, `whiteMs`, `blackMs`, `lastMoveAt?`, `status`, `result`, `reasonVi`, `version`, `createdAt`, `updatedAt`.
- **`Tournament`**: `id`, `name`, `variant`, `timeControl`, `totalRounds`, `currentRound`, `status`, `createdAt`, `updatedAt`.
- **`TournamentPlayer`**: `id`, `tournamentId`, `name`, `elo`, `isBot`, `botId?`, `score`, `buchholz`, `sb`, `hadBye`, `colorsHistory`.
- **`TournamentMatch`**: `id`, `tournamentId`, `round`, `boardNumber`, `whitePlayerId`, `blackPlayerId?`, `result`, `pgn`, `isBye`.

---

## 6. Danh sách 26 API Endpoints

- **Hệ thống:** `GET /api/health`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/providers`
- **Account:** `GET /api/account/stats`, `POST/DELETE /api/account/games`, `POST /api/account/puzzles`, `POST /api/account/lessons`, `PATCH /api/account/preferences`, `POST /api/account/sync` (chặn Demo 403)
- **Live Chess Proxy:** `GET /api/chess/daily-puzzle`, `GET /api/chess/openings`, `GET /api/chess/tablebase`, `GET /api/chess/tv`, `GET /api/chess/leaderboard`, `GET /api/chess/news`
- **PvP Online:** `GET/POST /api/rooms`, `GET/POST /api/rooms/[code]`, `POST /api/rooms/[code]/move`
- **Giải Swiss:** `GET/POST /api/tournaments`, `GET/DELETE /api/tournaments/[id]`, `POST /api/tournaments/[id]/match`
- **AI Coach:** `POST /api/ai/coach` (rate limit 25/phút, grounded `chess.js` + engine + optional `GEMINI_API_KEY`)

---

## 7. Cấu trúc Thư mục & Cây File Hoàn chỉnh (`D:\Projects\chessverse-app\`)

```text
D:\Projects\chessverse-app\
├── .github/
│   └── workflows/
│       └── ci.yml                                             # CI xanh 100% trên SQLite (prisma generate/push, tsc, vitest, next build)
├── docs/
│   ├── ARCHITECTURE_AND_DESIGN_SPEC.md                        # Kiến trúc hệ thống, sơ đồ Mermaid, 10 trụ cột & bảng 26 API
│   ├── PROJECT_STRUCTURE.md                                   # Cây thư mục đầy đủ & quy ước tổ chức mã nguồn
│   ├── deployment.md                                          # Hướng dẫn deploy Vercel + Neon + build Capacitor Android/iOS
│   ├── git-workflow.md                                        # Quy ước Conventional Commits & quy trình kiểm chứng trước push
│   └── superpowers/
│       ├── specs/
│       │   ├── 2026-12-07-chessverse-design.md                # Bản thiết kế giai đoạn 1 (có Builder Check)
│       │   └── 2026-12-15-chessverse-design.md                # Bản thiết kế hoàn chỉnh v2.0 (gồm PvP, Cờ 960, Swiss)
│       └── plans/
│           └── 2026-12-07-chessverse-implementation-plan.md   # Kế hoạch triển khai chi tiết 10 task TDD
├── prisma/
│   ├── schema.prisma                                          # SQLite (9 models) cho Local Dev & GitHub Actions CI
│   ├── schema.postgres.prisma                                 # PostgreSQL (binaryTargets rhel-openssl-3.0.x) cho Vercel + Neon
│   └── seed.ts                                                # Seed tài khoản demo@chessverse.local + 2 ván đấu mẫu
├── public/
│   ├── icons/
│   │   ├── icon-192.svg                                       # Icon app PWA vector sắc nét 192x192
│   │   └── icon-512.svg                                       # Icon app PWA độ phân giải cao 512x512
│   ├── engine/                                                # (Tự sinh lúc postinstall/build) Stockfish 17 Lite Single-Thread JS + WASM
│   ├── manifest.webmanifest                                   # Cấu hình PWA cài ra màn hình chính (standalone, shortcuts)
│   ├── offline.html                                           # Trang dự phòng khi mất mạng (chỉ dùng cho request.mode === 'navigate')
│   └── sw.js                                                  # Service Worker (cache-first Stockfish WASM, network-first navigation, bỏ qua /api/)
├── scripts/
│   └── copy-stockfish.mjs                                     # Tự động copy tài sản Stockfish 17 Lite Single-Thread vào public/engine/
├── src/
│   ├── app/
│   │   ├── globals.css                                        # Design tokens (--cv-*), Dark/Light mode, contrast WCAG AA, safe-area
│   │   ├── icon.svg                                           # Favicon Vua cờ vua vector sắc nét
│   │   ├── layout.tsx                                         # RootLayout: Be Vietnam Pro + JetBrains Mono, PWA metadata, AppShell
│   │   ├── loading.tsx                                        # Skeleton tải trang (không bao giờ để màn hình trống)
│   │   ├── not-found.tsx                                      # Trang 404 chuẩn ChessVerse với nút quay về nhanh
│   │   ├── page.tsx                                           # Trang chủ All-in-One Chess Hub (/)
│   │   ├── play/
│   │   │   └── page.tsx                                       # Chơi với 8 Bot Stockfish (450-2850 Elo) & 2 người cùng máy (/play)
│   │   ├── rooms/
│   │   │   ├── page.tsx                                       # Sảnh tạo & vào Phòng PvP Online (/rooms)
│   │   │   └── [code]/
│   │   │       └── page.tsx                                   # Bàn đấu PvP trực tuyến theo mã 6 ký tự + Spectator (/rooms/[code])
│   │   ├── chess960/
│   │   │   └── page.tsx                                       # Cờ 960 Fischer Random (#0-#959) (/chess960)
│   │   ├── tournaments/
│   │   │   └── page.tsx                                       # Quản lý & thi đấu Giải Swiss FIDE (Buchholz/SB) (/tournaments)
│   │   ├── puzzles/
│   │   │   └── page.tsx                                       # Lichess Daily Puzzle, 24 câu đố chiến thuật & Puzzle Rush 3p (/puzzles)
│   │   ├── learn/
│   │   │   └── page.tsx                                       # 5 chuyên đề học cờ tương tác & Luyện tọa độ 30s (/learn)
│   │   ├── analysis/
│   │   │   └── page.tsx                                       # Phân tích Stockfish MultiPV Top 3, Eval Bar, PGN/FEN & Tablebase (/analysis)
│   │   ├── openings/
│   │   │   └── page.tsx                                       # Thư viện Khai cuộc ECO A00-E99 (/openings)
│   │   ├── masters/
│   │   │   └── page.tsx                                       # Kho 10 ván đấu Đại kiện tướng kinh điển (/masters)
│   │   ├── news/
│   │   │   └── page.tsx                                       # Tin tức cờ vua tổng hợp RSS (Chess.com & Lichess) (/news)
│   │   ├── watch/
│   │   │   └── page.tsx                                       # Lichess TV trực tiếp & BXH Top Thế giới (/watch)
│   │   ├── account/
│   │   │   └── page.tsx                                       # Hồ sơ, biểu đồ Elo SVG, đồng bộ Guest -> Cloud & cài đặt (/account)
│   │   ├── login/
│   │   │   └── page.tsx                                       # Đăng nhập (Form + 1-click Demo Login) (/login)
│   │   ├── register/
│   │   │   └── page.tsx                                       # Đăng ký (Đo độ mạnh mật khẩu 4 nấc realtime) (/register)
│   │   └── api/
│   │       ├── health/
│   │       │   └── route.ts                                   # GET kiểm tra sức khỏe server & DB
│   │       ├── auth/
│   │       │   ├── login/route.ts                             # POST đăng nhập + cấp HttpOnly cookie cv_session
│   │       │   ├── register/route.ts                          # POST đăng ký + scryptSync hash
│   │       │   ├── logout/route.ts                            # POST xóa cookie phiên
│   │       │   ├── me/route.ts                                # GET lấy thông tin user hiện tại
│   │       │   ├── demo/route.ts                              # POST đăng nhập nhanh demo@chessverse.local
│   │       │   └── providers/route.ts                         # GET trạng thái xác thực & provider khả dụng
│   │       ├── account/
│   │       │   ├── games/route.ts                             # GET / POST lịch sử ván đấu (PGN, Elo, kết quả)
│   │       │   ├── puzzles/route.ts                           # GET / POST tiến độ giải đố & điểm Puzzle Rush
│   │       │   ├── lessons/route.ts                           # GET / POST tiến độ 5 chuyên đề học cờ
│   │       │   ├── stats/route.ts                             # GET thống kê tổng hợp + chuỗi biến thiên Elo
│   │       │   ├── preferences/route.ts                       # GET / PATCH cài đặt (theme, màu bàn cờ, âm thanh)
│   │       │   └── sync/route.ts                              # POST đồng bộ Guest localStorage -> DB (chặn 403 với Demo)
│   │       ├── chess/
│   │       │   ├── daily-puzzle/route.ts                      # GET Lichess Daily Puzzle + fallback thật
│   │       │   ├── openings/route.ts                          # GET ECO A00-E99 tree + optional Lichess Explorer live
│   │       │   ├── tablebase/route.ts                         # GET Syzygy Endgame Tablebase (<= 7 quân)
│   │       │   ├── news/route.ts                              # GET RSS tổng hợp Chess.com News & Lichess Blog
│   │       │   ├── tv/route.ts                                # GET thế cờ trực tiếp Lichess TV
│   │       │   └── leaderboard/route.ts                       # GET BXH Bullet/Blitz/Rapid/Classical thế giới
│   │       ├── rooms/
│   │       │   ├── route.ts                                   # GET danh sách phòng mở & POST tạo phòng PvP 6 ký tự
│   │       │   └── [code]/
│   │       │       ├── route.ts                               # GET trạng thái phòng & PATCH tham gia/đầu hàng/hòa
│   │       │       └── move/route.ts                          # POST đi quân PvP (optimistic lock + server chess.js validate)
│   │       ├── tournaments/
│   │       │   ├── route.ts                                   # GET danh sách giải & POST tạo giải đấu Swiss FIDE
│   │       │   └── [id]/
│   │       │       ├── route.ts                               # GET chi tiết giải, BXH Buchholz/SB & chuyển vòng
│   │       │       └── match/route.ts                         # POST cập nhật kết quả trận / mô phỏng nhanh trận Bot
│   │       └── ai/
│   │           └── coach/route.ts                             # POST Huấn luyện viên Cờ Vua AI tiếng Việt (grounded chess.js)
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx                                   # Khung bố cục chung (ScrollToTop + Navbar + MobileBottomNav + AI Coach + SW)
│   │   │   ├── Navbar.tsx                                     # Thanh điều hướng top 11 mục + Ctrl+K + Theme + Tài khoản
│   │   │   ├── MobileBottomNav.tsx                            # 5 tab đáy mobile/app (touch target >= 48px, safe-area-inset-bottom)
│   │   │   ├── ScrollToTop.tsx                                # Tự reset cuộn về đầu trang khi chuyển route
│   │   │   ├── ThemeToggle.tsx                                # Nút chuyển Dark / Light mode
│   │   │   ├── CommandSearch.tsx                              # Hộp tìm kiếm nhanh toàn trang (Ctrl+K)
│   │   │   └── PwaInstallBanner.tsx                           # Banner cài đặt Web thành App PWA offline
│   │   ├── ui/
│   │   │   ├── SmartImage.tsx                                 # Ảnh chống lỗi trống/vỡ/120x90 kèm fallback SVG đẹp
│   │   │   ├── ToastProvider.tsx                              # Thông báo nổi top-20 right-4 (không che nút AI Coach)
│   │   │   ├── ConfirmDialog.tsx                              # Hộp thoại xác nhận đầu hàng/xóa (thay window.confirm)
│   │   │   └── EloSparklineSvg.tsx                            # Biểu đồ biến thiên Elo bằng inline SVG thuần (0 thư viện chart)
│   │   ├── board/
│   │   │   ├── ChessBoard.tsx                                 # Bàn cờ tương tác SVG (click-to-move, drag-and-drop, mũi tên, phong cấp)
│   │   │   ├── PieceSvg.tsx                                   # 12 quân cờ Staunton SVG sắc nét chuẩn giải đấu
│   │   │   ├── EvalBar.tsx                                    # Thanh đánh giá Stockfish thời gian thực (cp / mate)
│   │   │   ├── MoveList.tsx                                   # Biên bản nước đi SAN + phân loại chất lượng nước
│   │   │   ├── PromotionModal.tsx                             # Hộp thoại chọn quân phong cấp (Hậu/Xe/Tượng/Mã)
│   │   │   └── board-geometry.ts                              # Hệ tọa độ ô cờ, 4 theme bàn cờ & parser bàn trống
│   │   ├── ai/
│   │   │   └── AiCoachDrawer.tsx                              # Ngăn kéo AI Coach đồng bộ trực tiếp thế cờ FEN hiện tại
│   │   └── features/
│   │       ├── HomeClient.tsx                                 # Sảnh chính All-in-One: Hero, Daily Puzzle, 10 trụ cột
│   │       ├── PlayClient.tsx                                 # Điều phối 8 Bot Stockfish + 2P Local + đồng hồ + PGN
│   │       ├── RoomsLobbyClient.tsx                           # Giao diện Sảnh tạo & nhập mã Phòng PvP Online
│   │       ├── RoomPlayClient.tsx                             # Bàn đấu PvP Online realtime polling + đồng hồ + Spectator
│   │       ├── Chess960Client.tsx                             # Giao diện Cờ 960 (#0-#959), random/chọn mã & đấu Bot/2P/PvP
│   │       ├── TournamentsClient.tsx                          # Quản lý giải Swiss FIDE, BXH Buchholz/SB & bàn đấu inline
│   │       ├── PuzzlesClient.tsx                              # Daily Puzzle + lọc 24 bài chiến thuật + Puzzle Rush 3 phút
│   │       ├── LearnClient.tsx                                # 5 chuyên đề học cờ tương tác & Luyện tọa độ 30 giây
│   │       ├── AnalysisClient.tsx                             # Bàn phân tích Stockfish MultiPV Top 3, PGN/FEN & Syzygy
│   │       ├── OpeningsClient.tsx                             # Khám phá cây Khai cuộc ECO A00-E99
│   │       ├── MastersClient.tsx                              # Xem & phân tích 10 ván GM kinh điển (gồm Lê Quang Liêm)
│   │       ├── NewsClient.tsx                                 # Giao diện đọc tin tức cờ vua RSS có lọc & tìm kiếm
│   │       ├── WatchClient.tsx                                # Lichess TV live snapshot & BXH Top Thế giới
│   │       ├── AccountClient.tsx                              # Hồ sơ, biểu đồ Elo SVG, cài đặt bàn cờ & đồng bộ Guest
│   │       ├── LoginClient.tsx                                # Split UI Đăng nhập + Demo 1 chạm
│   │       └── RegisterClient.tsx                             # Split UI Đăng ký + Password strength meter 4 nấc
│   ├── data/
│   │   ├── bots.ts                                            # 8 hồ sơ Bot AI (450-2850 Elo, tính cách, depth & Skill Level)
│   │   ├── puzzles.ts                                         # 24 câu đố chiến thuật xác thực bằng chess.js (6 chủ đề)
│   │   ├── lessons.ts                                         # 5 chuyên đề / 10 bài học cờ vua tương tác từng nước
│   │   ├── openings-tree.ts                                   # 26 khai cuộc ECO A00-E99 kèm số liệu Master
│   │   ├── master-games.ts                                    # 10 ván đấu GM kinh điển (Carlsen, Kasparov, Fischer, Lê Quang Liêm)
│   │   └── fallback-feeds.ts                                  # Dữ liệu fallback thật cho News, Leaderboard, Lichess TV
│   ├── hooks/
│   │   ├── useAuth.tsx                                        # Quản lý phiên đăng nhập (useCallback/useMemo tránh re-render)
│   │   ├── useTheme.tsx                                       # Quản lý Dark/Light mode + lưu localStorage/DB
│   │   ├── useBoardContext.tsx                                # Chia sẻ FEN/PGN/lượt đi hiện tại cho AI Coach
│   │   ├── useChessEngine.ts                                  # Hook quản lý Stockfish WASM Worker & fallback minimax
│   │   └── useLocalProgress.ts                                # Lưu tiến độ ván đấu, giải đố, học cờ cho chế độ Guest/Offline
│   └── lib/
│       ├── chess/
│       │   ├── rules.ts                                       # Bọc luật cờ chess.js an toàn (try/catch nước đi, kết thúc ván)
│       │   ├── notation.ts                                    # Xuất/nhập FEN, PGN & định dạng SAN
│       │   ├── classifier.ts                                  # Phân loại chất lượng nước đi (Tốt nhất / Chính xác / Lỗi / Sai lầm)
│       │   ├── sound.ts                                       # Tổng hợp âm thanh gỗ cờ vua Web Audio API (không cần file mp3)
│       │   ├── chess960.ts                                    # Thuật toán FIDE Scharnagl sinh đủ 960 thế cờ (#0-#959)
│       │   ├── swiss.ts                                       # Thuật toán ghép cặp Swiss FIDE, luân phiên màu, Bye, Buchholz/SB
│       │   ├── puzzle-logic.ts                                # Lõi kiểm tra chuỗi lời giải, gợi ý & chấm điểm Puzzle Rush
│       │   ├── reference-utils.ts                             # Tiện ích tra cứu ECO, lọc bài học & Master games
│       │   └── progress-store.ts                              # Tiện ích lưu/merge trạng thái localStorage an toàn
│       ├── engine/
│       │   ├── types.ts                                       # Interface chuẩn cho UCI Engine & MultiPV eval
│       │   ├── stockfish-controller.ts                        # Điều phối Web Worker Stockfish 17 Lite + hàng đợi stop/bestmove
│       │   └── minimax.ts                                     # Engine Alpha-Beta Minimax thuần TypeScript dự phòng
│       ├── server/                                            # Toàn bộ logic server (KHÔNG đặt helper trong route.ts)
│       │   ├── prisma.ts                                      # PrismaClient singleton
│       │   ├── cache.ts                                       # SwrSingleflightCache (maxEntries=500, không cache fallback lỗi)
│       │   ├── rate-limit.ts                                  # Sliding-window RateLimiter (maxBuckets=2000)
│       │   ├── auth.ts                                        # scryptSync + HS256 JWT + HttpOnly cookie + guard SESSION_SECRET prod
│       │   ├── rooms.ts                                       # Helper tạo mã phòng 6 ký tự, serialize phòng PvP & chống lộ bí mật
│       │   ├── lichess.ts                                     # Adapter Lichess Daily Puzzle, Explorer, Tablebase, TV, Leaderboard
│       │   ├── rss-parser.ts                                  # Parser XML/RSS an toàn cho Chess.com News & Lichess Blog
│       │   └── coach.ts                                       # AI Chess Coach grounded bằng chess.js + optional GEMINI_API_KEY
│       └── validation/
│           └── schemas.ts                                     # Toàn bộ Zod schemas (auth, room, move, tournament, coach, sync)
├── tests/                                                     # Toàn bộ 12 bộ Unit & API Security tests (Vitest — 39/39 PASS)
│   ├── health.test.ts                                         # Test API /api/health
│   ├── chess-core.test.ts                                     # Test luật cờ, FEN/PGN, phân loại nước đi
│   ├── chess-engine.test.ts                                   # Test Stockfish controller & fallback minimax chiếu bí 1 nước
│   ├── board-ui.test.ts                                       # Test tọa độ bàn cờ, theme & bàn trống Coordinate Trainer
│   ├── play-puzzles-learn.test.ts                             # Test luồng giải đố, Puzzle Rush & bài học
│   ├── reference-watch.test.ts                                # Test ECO tree, Master games & tiện ích tham khảo
│   ├── server-data.test.ts                                    # Test 100% tính hợp lệ của 24 câu đố, 10 bài học, 26 khai cuộc, 10 ván GM
│   ├── auth-account.test.ts                                   # Test scrypt, cookie HttpOnly, rate-limit & chặn Demo sync 403
│   ├── ai-coach.test.ts                                       # Test AI Coach tiếng Việt gợi ý nước đi hợp lệ 100%
│   ├── chess960-swiss.test.ts                                 # Test toàn bộ 960 thế cờ Scharnagl & thuật toán ghép cặp Swiss FIDE
│   ├── rooms-tournaments.test.ts                              # Test tạo phòng PvP, optimistic lock & vòng đấu giải Swiss
│   └── review-fixes.test.ts                                   # Regression tests cho SESSION_SECRET prod, cache lỗi, tablebase & Stockfish
├── e2e/
│   └── chessverse.spec.ts                                     # 10 kịch bản Playwright E2E trên Desktop (1280x800) & Mobile (375x812)
├── DESIGN.md                                                  # Design System đầy đủ (tokens, typography, contrast WCAG AA, layout)
├── README.md                                                  # Tài liệu Tiếng Anh chuẩn Portfolio (không gắn thông tin cá nhân)
├── capacitor.config.ts                                        # Cấu hình Capacitor 7 (hosted server.url mode + fallback offline)
├── next.config.ts                                             # OWASP Security Headers (6 headers), poweredByHeader: false
├── vercel.json                                                # Zero-config deploy: { framework: "nextjs", buildCommand: "npm run vercel-build" }
├── package.json
├── tsconfig.json
├── postcss.config.mjs
├── vitest.config.ts
├── playwright.config.ts
├── .env.example
└── .gitignore
```

---

## 8. Kết quả Xác minh Thực tế

- **Vitest:** **12/12 bộ test — 39/39 PASS** (bao gồm kiểm chứng toàn bộ 960 thế cờ Chess960, thuật toán Swiss, 24 câu đố, 10 bài học, 26 khai cuộc, 10 ván GM, PvP Room lock, Auth OWASP & AI Coach).
- **TypeScript (`tsc --noEmit`):** **0 lỗi**.
- **Production Build (`next build`):** **28/28 routes** biên dịch sạch, Shared First Load JS **103 kB**.
- **Playwright E2E (Desktop 1280×800 & Mobile 375×812):** **10/10 PASS** (0 page errors).
- **GitHub Actions CI:** **Xanh 100%** trên nhánh `main` của `hoacongaconba/chessverse-app`.
