# Cấu trúc Thư mục & Cây File Hoàn chỉnh — ChessVerse

> Tài liệu này liệt kê **100% các thư mục và tệp mã nguồn thực tế** đang được quản lý trong repository `hoacongaconba/chessverse-app` (không bao gồm thư mục sinh tự động `node_modules/`, `.next/`, `public/engine/*.wasm`).

---

## 1. Cây Thư mục & Tệp Hoàn chỉnh

```text
chessverse-app/
├── .env.example                                  # Biến môi trường mẫu (SQLite local / Neon PostgreSQL / API tùy chọn)
├── .gitignore                                    # Loại trừ node_modules, .next, .env, dev.db, stockfish WASM copy, android/ios
├── .github/
│   └── workflows/
│       └── ci.yml                                # GitHub Actions CI: prisma generate/push, typecheck, Vitest, next build
├── DESIGN.md                                     # Hệ thống thiết kế UI/UX: Grandmaster Emerald & Obsidian Gold (Dark + Light)
├── README.md                                     # Tài liệu tổng quan dự án, cài đặt local, deploy Vercel + Neon & Capacitor
├── capacitor.config.ts                           # Cấu hình đóng gói App Android/iOS native bằng Capacitor
├── next.config.ts                                # Cấu hình Next.js 15 + 6 OWASP Security Headers
├── package.json                                  # Dependencies & scripts (dev, build, vercel-build, test, test:e2e, cap:sync)
├── package-lock.json                             # Khóa phiên bản npm đảm bảo build nhất quán
├── playwright.config.ts                          # Cấu hình Playwright E2E (Desktop 1280x800 & Mobile 375x812)
├── postcss.config.mjs                            # Plugin PostCSS cho Tailwind CSS v4
├── tsconfig.json                                 # Cấu hình TypeScript strict + path alias @/*
├── vercel.json                                   # Zero-config Vercel deploy (tự gọi npm run vercel-build cho Neon)
├── vitest.config.ts                              # Cấu hình Vitest cho toàn bộ unit/API tests
│
├── docs/
│   ├── ARCHITECTURE_AND_DESIGN_SPEC.md           # Bản Đặc tả Thiết kế & Kiến trúc Hoàn chỉnh (v2.0 — 10 trụ cột + 26 APIs)
│   ├── PROJECT_STRUCTURE.md                      # Tài liệu Cấu trúc Thư mục & Cây File Hoàn chỉnh (file hiện tại)
│   ├── deployment.md                             # Hướng dẫn deploy Vercel + Neon + build Capacitor Android/iOS
│   ├── git-workflow.md                           # Quy ước Conventional Commits & quy trình kiểm chứng trước push
│   └── superpowers/
│       ├── specs/
│       │   ├── 2026-12-07-chessverse-design.md   # Spec thiết kế gốc giai đoạn 1 (đã qua Builder Check)
│       │   └── 2026-12-15-chessverse-design.md   # Bản Đặc tả Thiết kế hoàn chỉnh v2.0 (gồm PvP, Cờ 960, Swiss)
│       └── plans/
│           └── 2026-12-07-chessverse-implementation-plan.md # Kế hoạch triển khai 10 task TDD giai đoạn 1
│
├── prisma/
│   ├── schema.prisma                             # Schema Prisma cho SQLite (Local Dev & CI) — 9 models
│   ├── schema.postgres.prisma                    # Schema Prisma cho PostgreSQL/Neon (Production Vercel) — 9 models đồng nhất
│   └── seed.ts                                   # Script seed tài khoản Demo (demo@chessverse.local) & 2 ván mẫu
│
├── public/
│   ├── manifest.webmanifest                      # Manifest cài đặt PWA trên điện thoại & desktop
│   ├── offline.html                              # Trang dự phòng khi mất mạng cho PWA / Capacitor
│   ├── sw.js                                     # Service Worker cache App Shell & Stockfish WASM chơi offline
│   ├── icons/
│   │   ├── icon-192.svg                          # Icon vector PWA 192x192
│   │   └── icon-512.svg                          # Icon vector PWA 512x512
│   └── engine/                                   # (Tự động sinh bởi postinstall/build — Stockfish 17 Lite Single-Thread JS/WASM)
│
├── scripts/
│   └── copy-stockfish.mjs                        # Copy asset Stockfish 17 Lite Single-Thread từ node_modules sang public/engine/
│
├── src/
│   ├── app/                                      # Next.js 15 App Router (16 trang UI + 26 API Route Handlers)
│   │   ├── globals.css                           # Biến màu Dark/Light, contrast WCAG AA, scrollbar, safe-area, .card-virtual
│   │   ├── icon.svg                              # Favicon Vua cờ vua vector sắc nét
│   │   ├── layout.tsx                            # Root Layout (Be Vietnam Pro, JetBrains Mono, PWA metadata, AppShell)
│   │   ├── loading.tsx                           # Skeleton tải trang chống nháy màn hình trống khi chuyển route
│   │   ├── not-found.tsx                         # Trang 404 chuẩn ChessVerse kèm nút điều hướng nhanh
│   │   ├── page.tsx                              # Trang chủ (/) — Hero bàn cờ tương tác, Daily Puzzle, Lichess TV, Tin tức
│   │   ├── play/page.tsx                         # Chơi cờ (/play) — 8 Bot Stockfish & 2 người cùng máy
│   │   ├── rooms/
│   │   │   ├── page.tsx                          # Sảnh Phòng PvP Online (/rooms)
│   │   │   └── [code]/page.tsx                   # Phòng đấu PvP trực tiếp theo mã 6 ký tự (/rooms/[code])
│   │   ├── chess960/page.tsx                     # Cờ 960 / Fischer Random (#0–#959) (/chess960)
│   │   ├── tournaments/page.tsx                  # Quản lý & thi đấu Giải Swiss FIDE (/tournaments)
│   │   ├── puzzles/page.tsx                      # Giải đố Lichess Daily, Kho 24 bài & Puzzle Rush 3p (/puzzles)
│   │   ├── learn/page.tsx                        # 5 chuyên đề học cờ tương tác & Luyện tọa độ 30s (/learn)
│   │   ├── analysis/page.tsx                     # Bàn cờ phân tích Stockfish MultiPV, Eval Bar & Tablebase (/analysis)
│   │   ├── openings/page.tsx                     # Thư viện Khai cuộc ECO A00–E99 (/openings)
│   │   ├── masters/page.tsx                      # Kho 10 ván đấu Đại kiện tướng kinh điển (/masters)
│   │   ├── news/page.tsx                         # Tin tức cờ vua RSS tổng hợp (/news)
│   │   ├── watch/page.tsx                        # Lichess TV trực tiếp & BXH Top Thế giới (/watch)
│   │   ├── account/page.tsx                      # Hồ sơ, KPI, biểu đồ Elo SVG, lịch sử & cài đặt (/account)
│   │   ├── login/page.tsx                        # Đăng nhập Email/Pass + Demo 1 chạm (/login)
│   │   ├── register/page.tsx                     # Đăng ký kèm thanh đo độ mạnh mật khẩu 4 tiêu chí (/register)
│   │   └── api/
│   │       ├── health/route.ts                   # GET /api/health — kiểm tra DB & phiên bản
│   │       ├── ai/
│   │       │   └── coach/route.ts                # POST /api/ai/coach — Huấn luyện viên AI tiếng Việt
│   │       ├── auth/
│   │       │   ├── demo/route.ts                 # POST /api/auth/demo — đăng nhập Demo 1 chạm
│   │       │   ├── login/route.ts                # POST /api/auth/login — đăng nhập & cấp HttpOnly cookie
│   │       │   ├── logout/route.ts               # POST /api/auth/logout — đăng xuất
│   │       │   ├── me/route.ts                   # GET /api/auth/me — lấy người dùng hiện tại
│   │       │   ├── providers/route.ts            # GET /api/auth/providers — trạng thái OAuth/Demo
│   │       │   └── register/route.ts             # POST /api/auth/register — đăng ký tài khoản mới
│   │       ├── account/
│   │       │   ├── games/route.ts                # POST/DELETE /api/account/games — lưu & xóa lịch sử ván cờ
│   │       │   ├── lessons/route.ts              # POST /api/account/lessons — lưu tiến độ học cờ
│   │       │   ├── preferences/route.ts          # PATCH /api/account/preferences — lưu cài đặt & kỷ lục
│   │       │   ├── puzzles/route.ts              # POST /api/account/puzzles — lưu câu đố đã giải & Puzzle Elo
│   │       │   ├── stats/route.ts                # GET /api/account/stats — tổng hợp thống kê tài khoản
│   │       │   └── sync/route.ts                 # POST /api/account/sync — đồng bộ dữ liệu khách (chặn Demo 403)
│   │       ├── chess/
│   │       │   ├── daily-puzzle/route.ts         # GET /api/chess/daily-puzzle — Lichess Daily Puzzle (SWR)
│   │       │   ├── leaderboard/route.ts          # GET /api/chess/leaderboard — Top 25 kỳ thủ thế giới
│   │       │   ├── news/route.ts                 # GET /api/chess/news — RSS Chess.com News & Lichess Blog
│   │       │   ├── openings/route.ts             # GET /api/chess/openings — ECO Tree + Lichess Explorer tùy chọn
│   │       │   ├── tablebase/route.ts            # GET /api/chess/tablebase — Syzygy Endgame Tablebase (≤ 7 quân)
│   │       │   └── tv/route.ts                   # GET /api/chess/tv — Lichess TV live FEN snapshots
│   │       ├── rooms/
│   │       │   ├── route.ts                      # GET/POST /api/rooms — danh sách & tạo phòng PvP Online
│   │       │   └── [code]/
│   │       │       ├── route.ts                  # GET/POST /api/rooms/[code] — xem phòng & tham gia Quân Đen
│   │       │       └── move/route.ts             # POST /api/rooms/[code]/move — gửi nước đi, đầu hàng, hòa cờ
│   │       └── tournaments/
│   │           ├── route.ts                      # GET/POST /api/tournaments — danh sách & tạo giải Swiss
│   │           └── [id]/
│   │               ├── route.ts                  # GET/DELETE /api/tournaments/[id] — chi tiết BXH & xóa giải
│   │               └── match/route.ts            # POST /api/tournaments/[id]/match — ghi kết quả & chia vòng kế
│   │
│   ├── components/
│   │   ├── ai/
│   │   │   └── AiCoachDrawer.tsx                 # Ngăn chat AI Coach nổi toàn trang, đồng bộ thế cờ hiện tại
│   │   ├── board/
│   │   │   ├── ChessBoard.tsx                    # Bàn cờ tương tác SVG (click, drag >6px, mũi tên, phong cấp)
│   │   │   ├── EvalBar.tsx                       # Thanh đánh giá ưu thế thời gian thực (+cp / Mate)
│   │   │   ├── MoveList.tsx                      # Biên bản nước đi chuẩn SAN kèm ký hiệu chất lượng nước
│   │   │   ├── PieceSvg.tsx                      # Bộ 12 quân cờ Staunton SVG sắc nét chuẩn giải đấu
│   │   │   ├── PromotionModal.tsx                # Hộp thoại chọn quân phong cấp (Hậu/Xe/Tượng/Mã)
│   │   │   └── board-geometry.ts                 # Hệ tọa độ bàn cờ, 4 bảng màu bàn cờ & parse thế cờ trống
│   │   ├── features/
│   │   │   ├── AccountClient.tsx                 # Giao diện Hồ sơ, biểu đồ Elo SVG, đồng bộ & cài đặt
│   │   │   ├── AnalysisClient.tsx                # Giao diện Phân tích Stockfish MultiPV, Tablebase, FEN/PGN
│   │   │   ├── Chess960Client.tsx                # Giao diện Cờ 960 (#0–#959) đấu Bot/2P/PvP
│   │   │   ├── HomeClient.tsx                    # Giao diện Trang chủ All-in-One
│   │   │   ├── LearnClient.tsx                   # Giao diện Học cờ tương tác & Luyện tọa độ 30s
│   │   │   ├── LoginClient.tsx                   # Giao diện Đăng nhập & Demo 1 chạm
│   │   │   ├── MastersClient.tsx                 # Giao diện Kho ván đấu Đại kiện tướng có phát tự động
│   │   │   ├── NewsClient.tsx                    # Giao diện Tin tức cờ vua (tìm kiếm, lọc, sắp xếp)
│   │   │   ├── OpeningsClient.tsx                # Giao diện Thư viện Khai cuộc ECO tương tác
│   │   │   ├── PlayClient.tsx                    # Giao diện Chơi cờ vs 8 Bot & 2 người + đồng hồ cờ
│   │   │   ├── PuzzlesClient.tsx                 # Giao diện Daily Puzzle, Kho 24 bài & Puzzle Rush 3p
│   │   │   ├── RegisterClient.tsx                # Giao diện Đăng ký tài khoản
│   │   │   ├── RoomPlayClient.tsx                # Giao diện Bàn đấu PvP Online trực tiếp theo mã phòng
│   │   │   ├── RoomsLobbyClient.tsx              # Giao diện Sảnh tạo/vào Phòng PvP Online
│   │   │   ├── TournamentsClient.tsx             # Giao diện Quản lý & thi đấu Giải Swiss FIDE
│   │   │   └── WatchClient.tsx                   # Giao diện Lichess TV & BXH Top Thế giới
│   │   ├── layout/
│   │   │   ├── AppShell.tsx                      # Bọc Providers, ScrollToTop, Navbar, MobileBottomNav, AI Coach, PWA Banner & SW
│   │   │   ├── CommandSearch.tsx                 # Hộp tìm kiếm nhanh toàn trang (Ctrl+K)
│   │   │   ├── MobileBottomNav.tsx               # Thanh điều hướng đáy 5 mục chuẩn safe-area trên mobile
│   │   │   ├── Navbar.tsx                        # Thanh điều hướng đỉnh desktop đầy đủ 11 mục
│   │   │   ├── PwaInstallBanner.tsx              # Gợi ý cài ứng dụng PWA (offline)
│   │   │   ├── ScrollToTop.tsx                   # Tự reset vị trí cuộn về đầu trang khi chuyển route
│   │   │   └── ThemeToggle.tsx                   # Nút chuyển giao diện Tối / Sáng
│   │   └── ui/
│   │       ├── ConfirmDialog.tsx                 # Hộp thoại xác nhận trước thao tác nguy hiểm (đầu hàng/xóa)
│   │       ├── EloSparklineSvg.tsx               # Biểu đồ tiến bộ Elo vẽ bằng SVG thuần (0 thư viện nặng)
│   │       ├── SmartImage.tsx                    # Component ảnh chống lỗi ô trống/cache/120x90 có fallback SVG
│   │       └── ToastProvider.tsx                 # Hệ thống thông báo nổi góc trên phải (không đè nút AI Coach)
│   │
│   ├── data/                                     # Kho dữ liệu cờ vua thật đã xác thực bằng unit test
│   │   ├── bots.ts                               # 8 hồ sơ Bot AI (450–2850 Elo)
│   │   ├── fallback-feeds.ts                     # Dữ liệu dự phòng thật cho News, Leaderboard, Lichess TV khi offline
│   │   ├── lessons.ts                            # 5 chuyên đề / 10 bài học tương tác đã xác thực chess.js
│   │   ├── master-games.ts                       # 10 ván đấu kinh điển (gồm Lê Quang Liêm vs Carlsen)
│   │   ├── openings-tree.ts                      # 26 khai cuộc ECO A00–E99 + tỷ lệ Thắng/Hòa/Thua Master
│   │   └── puzzles.ts                            # 24 câu đố chiến thuật 6 chủ đề đã xác thực từng nước đi
│   │
│   ├── hooks/
│   │   ├── useAuth.tsx                           # Context xác thực (login, register, loginDemo, logout, refresh)
│   │   ├── useBoardContext.tsx                   # Context chia sẻ FEN/SAN/eval hiện tại cho AI Coach (memoized)
│   │   ├── useChessEngine.ts                     # Hook quản lý vòng đời Stockfish Web Worker (stable callbacks)
│   │   ├── useLocalProgress.ts                   # Lưu tiến độ/cài đặt/ván đấu vào localStorage cho khách & offline
│   │   └── useTheme.tsx                          # Context quản lý Dark / Light Mode đồng bộ DOM & localStorage
│   │
│   └── lib/
│       ├── chess/
│       │   ├── chess960.ts                       # Bộ sinh chuẩn FIDE Scharnagl #0–#959 & kiểm tra tính hợp lệ
│       │   ├── classifier.ts                     # Phân loại nước đi (Best/Good/Inaccuracy/Mistake/Blunder) & Eval %
│       │   ├── notation.ts                       # Parser PGN an toàn, chuyển đổi UCI ↔ SAN
│       │   ├── progress-store.ts                 # Kiểu dữ liệu & hàm gộp chống trùng tiến độ cục bộ
│       │   ├── puzzle-logic.ts                   # Logic chấm bước giải đố, tự đi nước đáp trả, lọc & sắp xếp
│       │   ├── reference-utils.ts                # Lọc & sắp xếp ván đấu Đại kiện tướng và Tin tức
│       │   ├── rules.ts                          # Wrapper chess.js an toàn (FEN/phong cấp/kết cục/vật chất)
│       │   ├── sound.ts                          # Tổng hợp âm thanh quân cờ bằng Web Audio API (0 file MP3 lỗi)
│       │   └── swiss.ts                          # Thuật toán ghép cặp Swiss FIDE + tính Buchholz & Sonneborn-Berger
│       ├── engine/
│       │   ├── minimax.ts                        # Engine alpha-beta + PST dự phòng chạy siêu nhanh mọi môi trường
│       │   ├── stockfish-controller.ts           # Trình điều khiển Stockfish 17 WASM Worker (có rào cản readyok)
│       │   └── types.ts                          # Kiểu EngineEval & BotProfile
│       ├── server/
│       │   ├── auth.ts                           # Băm mật khẩu scrypt, ký/xác thực JWT HMAC-SHA256 & bảo vệ secret
│       │   ├── cache.ts                          # Bộ đệm SWR + Singleflight coalescing có giới hạn maxEntries
│       │   ├── coach.ts                          # Lõi AI Coach phân tích thế cờ grounded + tùy chọn Gemini Flash
│       │   ├── lichess.ts                        # HTTP client gọi API ngoài có User-Agent & timeout 6s
│       │   ├── prisma.ts                         # PrismaClient singleton tránh cạn connection pool
│       │   ├── rate-limit.ts                     # Bộ giới hạn tần suất sliding-window theo IP
│       │   ├── rooms.ts                          # Serializer phòng PvP ẩn token bí mật & tính đồng hồ trực tiếp
│       │   └── rss-parser.ts                     # Bộ đọc RSS/Atom có lọc bỏ script/HTML chống XSS
│       └── validation/
│           └── schemas.ts                        # Toàn bộ schema Zod kiểm tra dữ liệu đầu vào API
│
├── tests/                                        # 12 bộ kiểm thử tự động Vitest (39/39 tests PASS)
│   ├── ai-coach.test.ts                          # Kiểm thử AI Coach tiếng Việt & tính hợp lệ của nước đề xuất
│   ├── auth-account.test.ts                      # Kiểm thử scrypt, JWT, rate-limit, 401 & chặn sync Demo 403
│   ├── board-ui.test.ts                          # Kiểm thử tọa độ bàn cờ, mũi tên SVG & gộp tiến độ
│   ├── chess-core.test.ts                        # Kiểm thử FEN/PGN lỗi, phong cấp, chiếu hết, hòa cờ & vật chất
│   ├── chess-engine.test.ts                      # Kiểm thử tìm chiếu hết 1 nước, phân tích UCI & fallback Worker
│   ├── chess960-swiss.test.ts                    # Kiểm thử đủ 960 vị trí Chess960 & ghép cặp Swiss không tái đấu
│   ├── health.test.ts                            # Kiểm thử GET /api/health
│   ├── play-puzzles-learn.test.ts                # Kiểm thử lọc/sắp xếp câu đố & tiến trình giải nhiều nước
│   ├── reference-watch.test.ts                   # Kiểm thử nhận diện khai cuộc, ngưỡng 7 quân Tablebase & lọc tin
│   ├── review-fixes.test.ts                      # 4 regression tests (SESSION_SECRET prod, Tablebase 400, bàn trống, mate-03)
│   ├── rooms-tournaments.test.ts                 # Kiểm thử API Phòng PvP (lượt đi, ẩn token) & Giải đấu Swiss
│   └── server-data.test.ts                       # Kiểm thử SWR singleflight, lọc XSS RSS & toàn bộ kho dữ liệu cờ
│
└── e2e/
    └── chessverse.spec.ts                        # 10 kịch bản Playwright E2E trên Desktop (1280x800) & Mobile (375x812)
```

---

## 2. Quy ước Tổ chức Mã nguồn

- **Tách rõ Server / Client:** Toàn bộ mã chạm DB (`prisma`), bí mật phiên (`auth.ts`), bộ đệm (`cache.ts`) và gọi API ngoài nằm trong `src/lib/server/` và `src/app/api/`. Toàn bộ giao diện tương tác nằm trong `src/components/features/`, `src/components/board/`, `src/hooks/`.
- **Lõi thuần không phụ thuộc UI:** Toàn bộ luật cờ, Cờ 960, ghép cặp Swiss, phân loại nước đi, logic giải đố nằm trong `src/lib/chess/` để dễ viết Unit Test tốc độ cao (< 2 giây).
- **Bảo toàn dữ liệu thật:** Mọi tập dữ liệu trong `src/data/` đều bị ràng buộc trực tiếp bởi `tests/server-data.test.ts` — nếu bất kỳ FEN, nước giải đố, bài học hay PGN nào sai luật cờ vua, bộ test và CI sẽ chặn ngay lập tức.
