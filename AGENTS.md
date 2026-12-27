# AGENTS.md — Quy định & Bộ nhớ Ngữ cảnh Bắt buộc cho ChessVerse

> **Hướng dẫn cho AI Agent khi bắt đầu phiên làm việc mới:**
> Đọc tệp này ĐẦU TIÊN cùng với [`docs/CHANGELOG_AND_CONTEXT.md`](docs/CHANGELOG_AND_CONTEXT.md) trước khi sửa mã nguồn. Mọi quy tắc, kiến trúc, hạ tầng triển khai và các lỗi từng gặp của dự án đều được khóa chuẩn tại đây.

---

## 1. Tổng quan Dự án & Hạ tầng Live

- **Tên dự án:** **ChessVerse** — Nền tảng Cờ Vua Toàn Diện (Web & App Mobile PWA/Capacitor).
- **Thư mục local:** `D:\Projects\chessverse-app`
- **GitHub Repository:** `https://github.com/hoacongaconba/chessverse-app` (nhánh chính: `main`).
- **Production URL (Live):** `https://chessverse-app.vercel.app`
- **Vercel Project:** `trong-hoas-projects/chessverse-app` (`prj_KaU8wCaZ4aEKY8SOtfNPUpoWOKpw`, auto-deploy tự động mỗi khi `git push origin main`).
- **Database Production:** **Neon PostgreSQL** (`chessverse-db`, gói Free `free_v3`, vùng Singapore `sin1`) kết nối qua Vercel Marketplace (`DATABASE_URL` tự động cấp cho `Production` & `Preview`).
- **Biến môi trường trên Vercel:**
  - `DATABASE_URL` — tự động bởi Neon Marketplace (`Production`, `Preview`).
  - `SESSION_SECRET` — chuỗi bí mật 64 ký tự hex (`Secret`, `Production`, `Preview`).
  - *(Tùy chọn)* `GEMINI_API_KEY` (nâng cấp AI Coach lên Gemini Flash), `LICHESS_API_TOKEN` (mở rộng Lichess Masters Explorer live).
- **Database Local & CI:** SQLite (`prisma/schema.prisma`, `file:./dev.db`).
- **Database Production:** PostgreSQL (`prisma/schema.postgres.prisma`, `binaryTargets = ["native", "rhel-openssl-3.0.x"]`). **QUY TẮC CỨNG:** Mọi thay đổi model Prisma PHẢI cập nhật đồng thời cả 2 file `schema.prisma` và `schema.postgres.prisma`!

---

## 2. Quy định Bắt buộc & Khẩu vị Kỹ thuật của Chủ Dự Án

1. **Ngôn ngữ giao tiếp & UI:** Giao tiếp ngắn gọn bằng **Tiếng Việt**; toàn bộ UI người dùng bằng Tiếng Việt tự nhiên, chuẩn thuật ngữ cờ vua; `README.md` giữ tiếng Anh sạch chuẩn Portfolio (không gắn thông tin cá nhân).
2. **Dữ liệu 100% thật & hợp lệ:** Tuyệt đối không dùng dữ liệu giả/placeholder hỏng. Mọi câu đố (`src/data/puzzles.ts`), bài học (`src/data/lessons.ts`), khai cuộc (`src/data/openings-tree.ts`), ván GM (`src/data/master-games.ts`) đều bị ràng buộc xác thực từng nước đi bằng `chess.js` trong `tests/server-data.test.ts`.
3. **GitHub Actions CI phải xanh 100%:** Luôn chạy kiểm chứng trước khi push (chủ dự án không muốn nhận email CI đỏ):
   - `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` (0 lỗi)
   - `npm test` (Vitest 100% PASS)
   - `npm run build` (Next.js build sạch)
   - Khi sửa UI/luồng tương tác: chạy thêm `npm run test:e2e` (Playwright Desktop + Mobile) và `impeccable detect src --json` (`[]`).
4. **Conventional Commits & Tự động Push:** Commit rõ ràng (`feat(...)`, `fix(...)`, `chore(...)`, `docs(...)`) rồi `git push origin main` (Vercel tự động deploy bản mới sau ~1–2 phút).
5. **Tối giản & Hiệu năng (`ponytail` + `react-best-practices`):**
   - Không thêm thư viện chart/UI nặng (biểu đồ dùng inline SVG thuần như `EloSparklineSvg.tsx` và biểu đồ ưu thế trong `AnalysisClient.tsx`).
   - Không để code chết, biến/export thừa (kiểm tra định kỳ bằng `npx --yes knip --no-progress`).
   - Không tạo N+1 sequential `await` lên Neon PostgreSQL — dùng `Promise.all` và truy vấn theo batch (`in: [...]`).
   - Không tạo object literal trực tiếp trong React Context Provider (luôn `useMemo` value và `useCallback` hàm, như `useAuth`, `useBoardContext`, `ToastProvider`).
6. **Quy tắc riêng của Next.js 15 & `chess.js` v1:**
   - **KHÔNG export hàm helper trong `src/app/api/**/route.ts`** (chỉ export `GET`, `POST`, `PATCH`, `DELETE`, `dynamic`...). Đặt toàn bộ logic server vào `src/lib/server/`.
   - **`chess.js` v1 ném exception khi nước đi sai luật** (không trả `null`) → MỌI lời gọi `chess.move(...)` phải nằm trong `try/catch`.
   - **Không bao giờ cache lỗi upstream trong `serverCache.getOrFetch(...)`:** Khi API ngoài (Lichess/RSS) lỗi, bắt buộc `throw` ra ngoài `getOrFetch` rồi `catch` ở handler để trả dữ liệu fallback kèm header `Cache-Control: no-store`.
   - **Stockfish 17 Lite Single-Thread WASM (`public/engine/`):** Giữ bản single-thread để KHÔNG cần header `COOP/COEP` (tránh vỡ ảnh ngoài & WebView Capacitor).
   - **Bảo mật bắt buộc:** Không fallback `SESSION_SECRET` yếu trên production (`src/lib/server/auth.ts`), chặn sync dữ liệu khách vào tài khoản Demo (`403` trong `/api/account/sync`), không dùng `window.alert`/`window.confirm` (dùng `ToastProvider` + `ConfirmDialog`).
   - **Tương thích bàn cờ trống:** `parseBoardPosition()` trong `src/components/board/board-geometry.ts` phải xử lý được FEN trống (`8/8/8/8/8/8/8/8`) cho chế độ Luyện tọa độ.

---

## 3. Bản đồ Kiến trúc & File Trọng yếu

| Mảng tính năng | File trọng yếu cần đọc trước khi sửa |
|---|---|
| **Luật cờ & Phân loại 10 cấp nước đi (`!!` → `??`)** | `src/lib/chess/rules.ts`, `src/lib/chess/classifier.ts`, `src/lib/chess/notation.ts` |
| **Cờ 960 & Giải Swiss FIDE** | `src/lib/chess/chess960.ts`, `src/lib/chess/swiss.ts` |
| **Engine Stockfish WASM & Minimax dự phòng** | `src/lib/engine/stockfish-controller.ts`, `src/lib/engine/minimax.ts`, `src/hooks/useChessEngine.ts` |
| **Bàn cờ SVG, Huy hiệu nước đi & Biên bản** | `src/components/board/ChessBoard.tsx`, `MoveList.tsx`, `EvalBar.tsx`, `board-geometry.ts` |
| **Bàn phân tích, Game Review & Radar Đe Dọa** | `src/components/features/AnalysisClient.tsx`, `src/lib/chess/threat-radar.ts` |
| **Phòng Tập v3.0 (`/vault`, `/editor`, `/arena`)** | `src/components/features/{VaultClient,EditorClient,ArenaClient}.tsx`, `src/lib/chess/{blunder-vault,board-editor,memory-arena}.ts`, `src/components/board/PiecePalette.tsx`, `src/hooks/useZenMode.ts` |
| **Chơi Bot / 2P / PvP Online / Cờ 960 / Swiss** | `src/components/features/{PlayClient,RoomsLobbyClient,RoomPlayClient,Chess960Client,TournamentsClient}.tsx` |
| **Giải đố, Học cờ, Khai cuộc, GM, Tin tức, TV** | `src/components/features/{PuzzlesClient,LearnClient,OpeningsClient,MastersClient,NewsClient,WatchClient}.tsx` |
| **Auth, Bảo mật, Cache SWR, AI Coach, Rooms** | `src/lib/server/{auth,cache,coach,lichess,prisma,rate-limit,rooms,rss-parser}.ts` |
| **Design System & Token màu (`--cv-*`)** | `DESIGN.md`, `src/app/globals.css` *(dùng `--cv-emerald`, `--cv-gold`, `--cv-surface`, `--cv-ink`; KHÔNG dùng `--cv-accent`)* |
| **Đặc tả đầy đủ & Cây thư mục 1:1** | `docs/superpowers/specs/2026-12-15-chessverse-design.md`, `docs/PROJECT_STRUCTURE.md` |
| **Lịch sử thay đổi theo thời gian** | `docs/CHANGELOG_AND_CONTEXT.md` |

---

## 4. Lệnh Kiểm chứng Nhanh (Windows PowerShell)

```powershell
# Kiểm tra TypeScript nghiêm ngặt (kể cả biến/tham số thừa)
npx tsc --noEmit --noUnusedLocals --noUnusedParameters

# Chạy toàn bộ Unit & API Tests (hiện 12 file / 40 tests)
npm test

# Build Production (copy Stockfish WASM + Next.js 15)
npm run build

# Chạy E2E Playwright (Desktop 1280x800 & Mobile 375x812)
npm run test:e2e

# Quét dead code & export thừa
npx --yes knip --no-progress

# Kiểm tra log hoặc trạng thái production trên Vercel
vercel ls
vercel logs --deployment https://chessverse-app.vercel.app
```

---

## 5. Quy tắc Cập nhật Bộ nhớ Dự án

Sau mỗi đợt thêm tính năng lớn, sửa lỗi quan trọng hoặc đổi hạ tầng, **hãy thêm 1 mục ngắn vào đầu [`docs/CHANGELOG_AND_CONTEXT.md`](docs/CHANGELOG_AND_CONTEXT.md)** (ngày, commit hash, tóm tắt thay đổi, trạng thái test) và cập nhật `AGENTS.md` nếu có quy ước/biến môi trường mới.
