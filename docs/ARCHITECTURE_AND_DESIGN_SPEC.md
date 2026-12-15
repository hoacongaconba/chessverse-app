# Bản Đặc tả Thiết kế Hoàn chỉnh — ChessVerse (v2.0)

> **Hệ sinh thái Cờ Vua All-in-One (Web + PWA Offline + Capacitor Native App)**  
> **Repository:** `https://github.com/hoacongaconba/chessverse-app`  
> **Trạng thái:** Đã triển khai hoàn thiện & kiểm chứng (39/39 Vitest, 10/10 Playwright E2E Desktop & Mobile, 28/28 routes build, GitHub Actions CI xanh).

---

## 1. Mục tiêu Sản phẩm & Nguyên tắc Kiến trúc

**ChessVerse** hợp nhất toàn bộ nhu cầu của người chơi cờ vua (từ người mới học đi quân đến kỳ thủ thi đấu) vào một ứng dụng duy nhất, tốc độ tải tức thì, nhẹ RAM và hoạt động mượt trên cả máy tính lẫn điện thoại:

1. **100% Dữ liệu thật — 0% Mock / Nút chết:** Mọi câu đố, bài học, khai cuộc, ván đấu Đại kiện tướng, tin tức RSS, Lichess TV và Bảng xếp hạng đều là dữ liệu thật đã kiểm chứng tính hợp lệ theo luật cờ vua bằng `chess.js`.
2. **Miễn phí 100% — Zero-API-Key mặc định:** Chạy đầy đủ ngay khi mở mà không yêu cầu thẻ thanh toán hay khóa API bắt buộc; hỗ trợ mở rộng không bắt buộc khi người dùng gắn `LICHESS_API_TOKEN` hoặc `GEMINI_API_KEY`.
3. **Một codebase cho cả Web & App:** Next.js 15 Full-Stack + PWA Service Worker (chạy offline với Stockfish WASM, giải đố & học cờ) + Capacitor (`capacitor.config.ts`) đóng gói Android/iOS.
4. **Hiệu năng & Tối ưu RAM:** Không dùng `blur-[130px]` nặng VRAM (chỉ dùng pure CSS `radial-gradient`), biểu đồ Elo vẽ bằng **SVG thuần**, danh sách dài dùng `content-visibility: auto`, bộ đệm SWR giới hạn trần `maxEntries <= 500`, Web Worker Stockfish tự giải phóng khi rời trang, Shared First Load JS giữ ở mức **103 kB**.

---

## 2. Kiến trúc Tổng thể Hệ thống

```mermaid
flowchart TB
  subgraph Client["Client (Web Browser / PWA Offline / Capacitor Android & iOS)"]
    UI["Next.js 15 React 19 UI\n(Grandmaster Emerald & Obsidian Gold • Dark/Light)"]
    Board["Custom Tournament SVG ChessBoard\n(Click + Drag + Arrows + Promotion + Web Audio)"]
    Worker["Stockfish 17 Lite Single-Thread WASM\n(Web Worker + Alpha-Beta TS Fallback)"]
    Local["localStorage Offline Store + PWA Service Worker"]
    UI --> Board
    UI --> Worker
    UI --> Local
  end

  subgraph Server["Next.js 15 App Router API Layer (Vercel Serverless)"]
    AuthAPI["Auth & Account APIs\n(scrypt + HMAC-SHA256 HttpOnly Cookie)"]
    PvPAPI["Online PvP Rooms & Swiss Tournament APIs\n(Optimistic Lock Version + FIDE Swiss Engine)"]
    ProxyAPI["Live Chess Data Proxy\n(SWR + Singleflight Cache + RSS XSS Sanitizer)"]
    CoachAPI["AI Chess Coach API\n(chess.js + Engine Grounded + Optional Gemini)"]
  end

  subgraph Data["Persistence & External Open Chess Sources"]
    DB["Prisma ORM Dual-Schema\n(SQLite Local/CI ↔ Neon PostgreSQL Production)"]
    Lichess["Lichess Public API\n(Daily Puzzle • TV • Leaderboard • Tablebase • Explorer)"]
    RSS["Official RSS/Atom Feeds\n(Chess.com News • Lichess Blog)"]
  end

  UI --> AuthAPI
  UI --> PvPAPI
  UI --> ProxyAPI
  UI --> CoachAPI
  AuthAPI --> DB
  PvPAPI --> DB
  ProxyAPI --> Lichess
  ProxyAPI --> RSS
```

---

## 3. Đặc tả Chi tiết 10 Trụ cột Chức năng

| # | Trụ cột | Route | Chức năng chính & Công nghệ |
| :-: | :--- | :--- | :--- |
| 1 | **Trang chủ & Hub** | `/` | Bàn cờ tương tác thử nước ngay tại Hero, thẻ Daily Puzzle Lichess, Lichess TV trực tiếp, 8 Bot AI & Tin tức cờ vua mới nhất. |
| 2 | **Chơi Cờ (vs AI & 2P)** | `/play` | 8 Bot Stockfish 17 WASM (450–2850 Elo), Pass & Play 2 người cùng máy, đồng hồ Bullet/Blitz/Rapid/Classical/Unlimited, gợi ý mũi tên, đi lại, xác nhận đầu hàng (`ConfirmDialog`), xuất PGN, 1-click sang `/analysis`. |
| 3 | **Phòng Đấu PvP Online** | `/rooms`, `/rooms/[code]` | Tạo phòng mã 6 ký tự (Tiêu chuẩn hoặc Cờ 960), chia sẻ link mời 1 chạm, đồng bộ nước đi & đồng hồ qua polling 1.5s + khóa phiên bản (`version`), chống đi sai lượt (`403`), chế độ Khán giả. |
| 4 | **Cờ 960 (Fischer Random)** | `/chess960` | Bộ sinh chuẩn **FIDE Scharnagl đủ 960 thế cờ (`#0–#959`)**, `#518` là thế cờ tiêu chuẩn `RNBQKBNR`; chơi với 8 Bot Stockfish, 2 người cùng máy hoặc tạo ngay phòng PvP 960. |
| 5 | **Giải Đấu Swiss FIDE** | `/tournaments` | Tạo giải 4–32 kỳ thủ (2–9 vòng, người thật & Bot AI), ghép cặp Swiss tránh tái đấu, cân bằng màu Trắng/Đen, xoay vòng Bye, tính điểm + hệ số **Buchholz & Sonneborn-Berger**, đấu trực tiếp trên bàn cờ trong trang hoặc mô phỏng nhanh các bàn Bot theo Elo. |
| 6 | **Giải Đố & Puzzle Rush** | `/puzzles` | Daily Puzzle thật từ Lichess (`/api/chess/daily-puzzle`), 24 bài chiến thuật đã kiểm chứng từng nước đi bằng `chess.js` (lọc 6 chủ đề + 4 kiểu sắp xếp), và **Puzzle Rush 3 phút sinh tồn** (3 lượt sai). |
| 7 | **Học Cờ & Luyện Tọa Độ** | `/learn` | 5 chuyên đề / 10 bài học thực hành trực tiếp trên bàn cờ (Luật & nước đặc biệt, Chiếu hết, Chiến thuật, Khai cuộc, Tàn cuộc) + **Coordinate Trainer 30 giây** trên bàn cờ trống 64 ô. |
| 8 | **Phân Tích & Tham Khảo** | `/analysis`, `/openings`, `/masters` | Eval Bar thời gian thực, Top 3 nhánh MultiPV Stockfish, mũi tên nước hay nhất, tự động tra **Syzygy Endgame Tablebase** khi còn `≤ 7` quân, nhập/xuất FEN & PGN an toàn; cây khai cuộc **ECO A00–E99** (26 biến thể + thanh Thắng/Hòa/Thua); **10 ván đấu Đại kiện tướng** (gồm **Lê Quang Liêm thắng Magnus Carlsen 2022**). |
| 9 | **Tin Tức & Trực Tiếp** | `/news`, `/watch` | Tin tức RSS thật từ Chess.com News & Lichess Blog (lọc XSS, tìm kiếm/lọc/sắp xếp, `SmartImage` chống ảnh lỗi); Lichess TV live snapshot + BXH Top Thế giới Bullet/Blitz/Rapid/Classical. |
| 10 | **AI Coach, Hồ Sơ & `Ctrl+K`** | Drawer nổi, `/account`, `/login`, `/register` | Huấn luyện viên AI tiếng Việt đọc trực tiếp FEN/PGN hiện tại trên bàn cờ, chỉ đề xuất nước đi hợp lệ đã xác thực qua `chess.js`; hồ sơ thống kê + biểu đồ Elo **SVG thuần**, 1-click Demo Login, đồng bộ khách ↔ tài khoản (có chặn tài khoản Demo), tìm nhanh toàn trang `Ctrl+K`. |

---

## 4. Mô hình Cơ sở Dữ liệu (Prisma Dual-Schema)

Dự án duy trì 2 file schema đồng nhất 100% mô hình dữ liệu:
- `prisma/schema.prisma`: **SQLite** (`file:./dev.db`) cho môi trường Local Dev & GitHub Actions CI chạy tức thì không cần Docker.
- `prisma/schema.postgres.prisma`: **PostgreSQL** (`binaryTargets = ["native", "rhel-openssl-3.0.x"]`) tự động sử dụng khi chạy `npm run vercel-build` để deploy lên **Vercel + Neon PostgreSQL**.

### Danh sách 9 bảng dữ liệu (`models`)
1. `User` — Thông tin tài khoản, `passwordHash` (`scrypt`), `eloRating`, `puzzleRating`, `streakDays`.
2. `GameRecord` — Lịch sử ván đấu (mode, đối thủ, màu quân, kết quả, khai cuộc, PGN, FEN cuối, Elo sau trận, `clientRefId` chống trùng khi sync).
3. `PuzzleProgress` — Trạng thái giải từng câu đố (`userId + puzzleId` unique).
4. `LessonProgress` — Tiến độ hoàn thành bài học tương tác (`userId + lessonId` unique).
5. `UserPreference` — Giao diện Tối/Sáng, màu bàn cờ, âm thanh, tọa độ, kỷ lục Puzzle Rush & Coordinate Trainer.
6. `OnlineRoom` — Trạng thái phòng PvP trực tuyến (`code` 6 ký tự unique, `variant`, `chess960Id`, `startFen`, `fen`, `pgn`, đồng hồ `whiteMs`/`blackMs`, `whiteToken`/`blackToken` giữ mật ở server, khóa phiên bản `version`).
7. `Tournament` — Thông tin giải đấu Swiss (`name`, `variant`, `totalRounds`, `currentRound`, `status`).
8. `TournamentPlayer` — Kỳ thủ trong giải (`elo`, `isBot`, `botId`, `score`, `buchholz`, `sb`, `hadBye`, `colorsHistory`).
9. `TournamentMatch` — Từng cặp đấu theo vòng (`round`, `boardNumber`, `whitePlayerId`, `blackPlayerId`, `result`, `pgn`, `isBye`).

---

## 5. Đặc tả Toàn bộ API Endpoints (26 Route Handlers)

| Nhóm | Method & Endpoint | Mô tả & Quy tắc Bảo mật |
| :--- | :--- | :--- |
| **Hệ thống** | `GET /api/health` | Kiểm tra kết nối DB (`SELECT 1`), trả `{ status, database, version }`. |
| **Xác thực** | `POST /api/auth/register` | Validate Zod, băm `scrypt` muối ngẫu nhiên, cấp cookie `cv_session` (`HttpOnly`, `SameSite=Lax`), rate limit `10/phút`. |
| | `POST /api/auth/login` | Xác thực `timingSafeEqual`, cấp cookie `cv_session`, rate limit `15/phút`. |
| | `POST /api/auth/demo` | Khởi tạo & đăng nhập 1 chạm `demo@chessverse.local`, rate limit `20/phút`. |
| | `POST /api/auth/logout` | Xóa cookie phiên đăng nhập. |
| | `GET /api/auth/me` | Trả thông tin người dùng hiện tại từ cookie hợp lệ. |
| | `GET /api/auth/providers` | Báo trạng thái các nhà cung cấp đăng nhập (Google/GitHub/Demo). |
| **Tài khoản** | `GET /api/account/stats` | Yêu cầu đăng nhập (`401` nếu chưa), trả KPI, 30 ván gần nhất, tiến độ & tùy chọn. |
| | `POST / DELETE /api/account/games` | Lưu ván đấu mới (cập nhật Elo) hoặc xóa ván theo `id` sở hữu. |
| | `POST /api/account/puzzles` | Lưu tiến độ câu đố & cộng điểm Puzzle Elo. |
| | `POST /api/account/lessons` | Lưu trạng thái hoàn thành bài học tương tác. |
| | `PATCH /api/account/preferences` | Cập nhật màu bàn cờ, âm thanh, tọa độ, kỷ lục Rush/Tọa độ. |
| | `POST /api/account/sync` | Đồng bộ dữ liệu khách (`localStorage`) vào tài khoản thật (chống trùng theo `clientRefId`, chặn tài khoản Demo với `403`). |
| **Cờ Vua Live** | `GET /api/chess/daily-puzzle` | Proxy Lichess Daily Puzzle (SWR 30p, fallback an toàn `no-store`). |
| | `GET /api/chess/openings` | Trả cây khai cuộc ECO A00–E99 tích hợp sẵn; tự bổ sung Lichess Explorer live nếu có `LICHESS_API_TOKEN`. |
| | `GET /api/chess/tablebase` | Validate FEN (`400` nếu trống/sai), tra Syzygy Tablebase khi `≤ 7` quân. |
| | `GET /api/chess/tv` | Ghép Lichess TV channels + `game/export` lấy FEN thật (SWR 15s). |
| | `GET /api/chess/leaderboard` | Top 25 kỳ thủ Lichess theo `bullet/blitz/rapid/classical` (SWR 10p). |
| | `GET /api/chess/news` | Gom RSS Chess.com News & Lichess Blog, lọc bỏ `<script>`/HTML độc hại (SWR 15p). |
| **PvP Online** | `GET / POST /api/rooms` | Liệt kê phòng đang mở / tạo phòng 6 ký tự mới (ẩn token khỏi response công khai). |
| | `GET / POST /api/rooms/[code]` | Lấy trạng thái phòng & đồng hồ trực tiếp / tham gia cầm Quân Đen. |
| | `POST /api/rooms/[code]/move` | Gửi nước đi / đầu hàng / hòa cờ; kiểm tra token, lượt đi (`403`), phiên bản (`409`), luật `chess.js` & đồng hồ. |
| **Giải Swiss** | `GET / POST /api/tournaments` | Danh sách giải / tạo giải 4–32 kỳ thủ & tự động chia cặp Vòng 1. |
| | `GET / DELETE /api/tournaments/[id]` | Chi tiết giải + bảng xếp hạng Buchholz/SB trực tiếp / xóa giải. |
| | `POST /api/tournaments/[id]/match` | Ghi nhận kết quả ván & tự động chia cặp vòng tiếp theo khi đủ kết quả vòng hiện tại. |
| **AI Coach** | `POST /api/ai/coach` | Validate Zod (tối đa 500 ký tự, lọc control chars), rate limit `25/phút`, phân tích FEN + đề xuất nước hợp lệ 100% (`chess.js`), tùy chọn nâng cấp Gemini 2.0 Flash. |

---

## 6. Thiết kế Giao diện, Bảo mật OWASP & Kiểm thử

- **Hệ thống Giao diện ([DESIGN.md](file:///D:/Projects/chessverse-app/DESIGN.md)):** *Grandmaster Emerald & Obsidian Gold* — Dark Mode chủ đạo (`#070B0A`) + Light Mode (`#F6F7F4`), tương phản nút chính `.cv-btn-primary` đạt **5.48:1 (WCAG AA)**, font `Be Vietnam Pro` + `JetBrains Mono` (`tabular-nums`), quân cờ vector Staunton SVG sắc nét, vùng chạm di động `≥ 44×44px`.
- **Bảo mật OWASP:**
  - Header bảo mật ở `next.config.ts`: `poweredByHeader: false`, `HSTS`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
  - Chặn khởi chạy phiên với `SESSION_SECRET` rỗng/ngắn (`< 32` ký tự) ở môi trường `production`.
  - Lọc XSS đầu vào RSS, chặn lưu lỗi upstream vào cache dài hạn, rate-limit sliding-window trên Auth, AI Coach, tạo phòng & tạo giải.
- **Chiến lược Kiểm thử & CI:**
  - **12 bộ Vitest (39 tests):** Kiểm tra luật `chess.js`, FEN/PGN lỗi, Stockfish controller & fallback, 960 vị trí Chess960, thuật toán Swiss & Buchholz/SB, toàn bộ 24 câu đố / 10 bài học / 26 khai cuộc / 10 ván GM, Auth/Sync, PvP Rooms, AI Coach & regression tests.
  - **10 kịch bản Playwright E2E (Desktop 1280×800 & Mobile 375×812):** Xác minh tương tác thật trên toàn bộ các trang, 0 lỗi JS.
  - **GitHub Actions CI (`.github/workflows/ci.yml`):** Tự chạy `npm ci → prisma generate → prisma db push → typecheck → npm test → npm run build` xanh 100%.
