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
│       └── ci.yml                                    # CI xanh 100% trên SQLite (prisma generate/push, tsc, vitest, next build)
├── docs/
│   ├── ARCHITECTURE_AND_DESIGN_SPEC.md               # Kiến trúc hệ thống, sơ đồ Mermaid, 10 trụ cột & bảng 26 API
│   ├── PROJECT_STRUCTURE.md                          # Tài liệu cây thư mục & quy ước tổ chức mã nguồn
│   ├── deployment.md                                 # Hướng dẫn deploy Vercel + Neon + build Capacitor Android/iOS
│   ├── git-workflow.md                               # Quy ước Conventional Commits & quy trình kiểm chứng trước push
│   └── superpowers/
│       ├── specs/
│       │   ├── 2026-12-07-chessverse-design.md       # Bản thiết kế giai đoạn 1 (đã qua Builder Check)
│       │   └── 2026-12-15-chessverse-design.md       # Bản đặc tả thiết kế hoàn chỉnh v2.0 (gồm PvP, Cờ 960, Swiss)
│       └── plans/
│           └── 2026-12-07-chessverse-implementation-plan.md # Kế hoạch triển khai 10 task TDD
├── prisma/
│   ├── schema.prisma                                 # SQLite (9 models) cho Local Dev & GitHub Actions CI
│   ├── schema.postgres.prisma                        # PostgreSQL (binaryTargets rhel-openssl-3.0.x) cho Vercel + Neon
│   └── seed.ts                                       # Seed tài khoản demo@chessverse.local + 2 ván mẫu
├── public/
│   ├── icons/
│   │   ├── icon-192.svg                              # Icon app PWA vector sắc nét 192x192
│   │   └── icon-512.svg                              # Icon app PWA độ phân giải cao 512x512
│   ├── manifest.webmanifest                          # Cấu hình PWA cài ra màn hình chính (standalone)
│   ├── offline.html                                  # Trang dự phòng khi mất mạng (chỉ dùng cho request.mode === 'navigate')
│   ├── sw.js                                         # Service Worker (cache-first Stockfish WASM, network-first navigation, bỏ qua /api/)
│   └── engine/                                       # (Tự sinh khi install/build) Stockfish 17 Lite Single-Thread JS + WASM
├── scripts/
│   └── copy-stockfish.mjs                            # Copy tài sản Stockfish 17 Lite Single-Thread vào public/engine/
├── src/
│   ├── app/
│   │   ├── globals.css                               # Design tokens (--cv-*), Dark/Light mode, contrast WCAG AA, safe-area
│   │   ├── layout.tsx                                # RootLayout: Be Vietnam Pro + JetBrains Mono, PWA metadata, AppShell
│   │   ├── page.tsx                                  # Trang chủ All-in-One Hub (/)
│   │   ├── play/
│   │   │   └── page.tsx                              # Chơi với 8 Bot Stockfish & 2 người cùng máy (/play)
│   │   ├── rooms/
│   │   │   ├── page.tsx                              # Sảnh tạo & vào Phòng PvP Online (/rooms)
│   │   │   └── [code]/
│   │   │       └── page.tsx                          # Bàn đấu PvP trực tuyến theo mã 6 ký tự (/rooms/[code])
│   │   ├── chess960/
│   │   │   └── page.tsx                              # Cờ 960 Fischer Random (#0–#959) (/chess960)
│   │   ├── tournaments/
│   │   │   └── page.tsx                              # Quản lý & thi đấu Giải Swiss FIDE (/tournaments)
│   │   ├── puzzles/
│   │   │   └── page.tsx                              # Lichess Daily Puzzle, 24 bài chiến thuật & Puzzle Rush 3p (/puzzles)
│   │   ├── learn/
│   │   │   └── page.tsx                              # 5 chuyên đề học cờ tương tác & Luyện tọa độ 30s (/learn)
│   │   ├── analysis/
│   │   │   └── page.tsx                              # Phân tích Stockfish MultiPV, Eval Bar, PGN/FEN & Tablebase (/analysis)
│   │   ├── openings/
│   │   │   └── page.tsx                              # Thư viện Khai cuộc ECO A00–E99 (/openings)
│   │   ├── masters/
│   │   │   └── page.tsx                              # Kho 10 ván đấu Đại kiện tướng kinh điển (/masters)
│   │   ├── news/
│   │   │   └── page.tsx                              # Tin tức cờ vua RSS tổng hợp (/news)
│   │   ├── watch/
│   │   │   └── page.tsx                              # Lichess TV trực tiếp & BXH Top Thế giới (/watch)
│   │   ├── account/
│   │   │   └── page.tsx                              # Hồ sơ, biểu đồ Elo SVG, đồng bộ & tùy chỉnh (/account)
│   │   ├── login/
│   │   │   └── page.tsx                              # Đăng nhập Email/Pass + Demo 1 chạm (/login)
│   │   ├── register/
│   │   │   └── page.tsx                              # Đăng ký tài khoản + thanh đo độ mạnh mật khẩu (/register)
│   │   └── api/
│   │       ├── health/route.ts                       # GET /api/health
│   │       ├── ai/coach/route.ts                     # POST /api/ai/coach
│   │       ├── auth/{demo,login,logout,me,providers,register}/route.ts
│   │       ├── account/{games,lessons,preferences,puzzles,stats,sync}/route.ts
│   │       ├── chess/{daily-puzzle,leaderboard,news,openings,tablebase,tv}/route.ts
│   │       ├── rooms/route.ts & [code]/{route.ts,move/route.ts}
│   │       └── tournaments/route.ts & [id]/{route.ts,match/route.ts}
│   ├── components/
│   │   ├── ai/AiCoachDrawer.tsx                      # Ngăn chat Huấn luyện viên AI nổi toàn trang
│   │   ├── board/
│   │   │   ├── ChessBoard.tsx                        # Bàn cờ tương tác SVG (click, drag, mũi tên, phong cấp)
│   │   │   ├── EvalBar.tsx                           # Thanh đánh giá Stockfish thời gian thực
│   │   │   ├── MoveList.tsx                          # Biên bản nước đi SAN + phân loại chất lượng nước
│   │   │   ├── PieceSvg.tsx                          # 12 quân cờ Staunton SVG chuẩn giải đấu
│   │   │   ├── PromotionModal.tsx                    # Hộp thoại chọn quân phong cấp
│   │   │   └── board-geometry.ts                     # Hệ tọa độ, 4 theme bàn cờ & parse bàn trống
│   │   ├── features/                                 # 16 Client Components tương ứng 16 trang chức năng
│   │   │   ├── HomeClient.tsx, PlayClient.tsx, RoomsLobbyClient.tsx, RoomPlayClient.tsx
│   │   │   ├── Chess960Client.tsx, TournamentsClient.tsx, PuzzlesClient.tsx, LearnClient.tsx
│   │   │   ├── AnalysisClient.tsx, OpeningsClient.tsx, MastersClient.tsx, NewsClient.tsx
│   │   │   └── WatchClient.tsx, AccountClient.tsx, LoginClient.tsx, RegisterClient.tsx
│   │   ├── layout/
│   │   │   ├── AppShell.tsx                          # Providers + Navbar + MobileBottomNav + AI Coach + PWA + SW
│   │   │   ├── CommandSearch.tsx                     # Tìm nhanh toàn trang (Ctrl+K)
│   │   │   ├── MobileBottomNav.tsx                   # Thanh điều hướng đáy 5 mục chuẩn safe-area
│   │   │   ├── Navbar.tsx                            # Thanh điều hướng đỉnh 11 mục
│   │   │   ├── PwaInstallBanner.tsx                  # Gợi ý cài ứng dụng PWA offline
│   │   │   └── ThemeToggle.tsx                       # Nút chuyển Dark / Light Mode
│   │   └── ui/
│   │       ├── ConfirmDialog.tsx                     # Hộp thoại xác nhận trước thao tác đầu hàng / xóa
│   │       ├── EloSparklineSvg.tsx                   # Biểu đồ Elo vẽ bằng SVG thuần (siêu nhẹ RAM)
│   │       ├── SmartImage.tsx                        # Component ảnh chống lỗi trống/120x90 có fallback SVG
│   │       └── ToastProvider.tsx                     # Thông báo nổi góc trên phải (không đè AI Coach)
│   ├── data/                                         # 6 kho dữ liệu thật xác thực bằng chess.js
│   │   ├── bots.ts                                   # 8 hồ sơ Bot AI (450–2850 Elo)
│   │   ├── fallback-feeds.ts                         # Fallback thật cho News, Leaderboard, TV
│   │   ├── lessons.ts                                # 5 chuyên đề / 10 bài học tương tác
│   │   ├── master-games.ts                           # 10 ván đấu GM kinh điển (gồm Lê Quang Liêm)
│   │   ├── openings-tree.ts                          # 26 khai cuộc ECO A00–E99 + số liệu Master
│   │   └── puzzles.ts                                # 24 câu đố chiến thuật 6 chủ đề
│   ├── hooks/
│   │   ├── useAuth.tsx                               # Context xác thực & phiên đăng nhập
│   │   ├── useBoardContext.tsx                       # Context chia sẻ thế cờ hiện tại cho AI Coach
│   │   ├── useChessEngine.ts                         # Hook quản lý Stockfish WASM Worker
│   │   ├── useLocalProgress.ts                       # Lưu cục bộ cho khách & chế độ offline
│   │   └── useTheme.tsx                              # Context quản lý Dark / Light Mode
│   └── lib/
│       ├── chess/                                    # Lõi cờ vua thuần (9 module: rules, notation, classifier, sound, chess960, swiss, puzzle-logic, reference-utils, progress-store)
│       ├── engine/                                   # Stockfish controller + alpha-beta minimax fallback + types
│       ├── server/                                   # Auth scrypt/JWT, SWR cache, rate-limit, coach, lichess, prisma, rooms, rss-parser
│       └── validation/schemas.ts                     # Toàn bộ Zod schema cho API
├── tests/                                            # 12 bộ test Vitest (39/39 PASS)
├── e2e/chessverse.spec.ts                            # 10 kịch bản Playwright E2E (Desktop + Mobile PASS)
├── DESIGN.md                                         # Hệ thống thiết kế màu sắc & typography
├── README.md                                         # Hướng dẫn tổng quan, cài đặt & deploy
├── capacitor.config.ts                               # Cấu hình Capacitor Android / iOS
├── next.config.ts                                    # Cấu hình Next.js 15 + 6 OWASP Security Headers
├── playwright.config.ts                              # Cấu hình Playwright Desktop & Mobile
├── vercel.json                                       # Zero-config deploy Vercel + Neon PostgreSQL
└── package.json / tsconfig.json / vitest.config.ts   # Cấu hình build, TypeScript & test
```

---

## 8. Kết quả Xác minh Thực tế

- **Vitest:** **12/12 bộ test — 39/39 PASS** (bao gồm kiểm chứng toàn bộ 960 thế cờ Chess960, thuật toán Swiss, 24 câu đố, 10 bài học, 26 khai cuộc, 10 ván GM, PvP Room lock, Auth OWASP & AI Coach).
- **TypeScript (`tsc --noEmit`):** **0 lỗi**.
- **Production Build (`next build`):** **28/28 routes** biên dịch sạch, Shared First Load JS **103 kB**.
- **Playwright E2E (Desktop 1280×800 & Mobile 375×812):** **10/10 PASS** (0 page errors).
- **GitHub Actions CI:** **Xanh 100%** trên nhánh `main` của `hoacongaconba/chessverse-app`.
