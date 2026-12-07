# ChessVerse — Full-Stack Chess Web & App Design Specification

**Date:** 2026-12-07  
**Project Root:** `D:\Projects\chessverse-app`  
**Status:** Ready for User Approval (Builder Check Completed & Resolved)

---

## 1. Intent & Why

Build **ChessVerse**, an all-in-one chess web and mobile application where a chess player of any skill level (absolute beginner to tournament player) can do everything related to chess in a single fast, cohesive, modern workspace: **Play** (against real Stockfish AI or 2-player local), **Solve Puzzles** (live Lichess daily puzzle, thematic tactics, Puzzle Rush), **Learn** (interactive lessons & coordinate trainer), **Analyze & Reference** (Stockfish WASM live evaluation, real Opening Explorer, Endgame Tablebase, famous Grandmaster games, PGN/FEN import/export), **Read News & Watch** (real chess news feeds, live Lichess TV games, global leaderboards), **Chat with an AI Chess Coach** (Vietnamese-first tactical & strategic explanations powered by real engine evaluation), and **Track Personal Progress** (account, stats, streak, game history, Elo chart).

This specification directly incorporates all quality standards and operational lessons learned from the user's prior project (`cineflow-app`, conversation `e37044fd`):
- **100% real data, 0% mock/dummy placeholders** — every visible screen and button works end-to-end.
- **100% free & zero-API-key-by-default** — no credit cards, no mandatory Google Cloud/MFA friction, all live data sourced from official open chess APIs & RSS feeds.
- **Instant load & ultra-low RAM** — smooth on low-spec devices, zero cold-start hibernation traps, zero heavy GPU blur or bloated third-party chart packages.
- **Distinctive, modern tournament aesthetics** — *Grandmaster Emerald & Obsidian Gold* (Dark Mode primary with full Light Mode parity), not generic AI gradients.
- **Production-grade security, testing & CI hygiene** — OWASP hardening, Vitest + Playwright E2E, always-green CI workflows.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Complete 7-Pillar All-in-One Chess Experience:** Play, Puzzles, Learn, Analysis & Reference (Openings + Tablebase + Master Games), News & Watch (RSS News + Lichess TV + Leaderboards), AI Chess Coach, and Account/Profile Stats.
2. **True Web + App Delivery from One Codebase:** Responsive Next.js 15 web app + installable **PWA** (offline-capable for Stockfish play, curated puzzles, and lessons) + **Capacitor** configuration ready to package as native Android/iOS apps.
3. **Real Engine & Real Chess Knowledge:** Single-threaded Stockfish WASM in a Web Worker (no COOP/COEP cross-origin breakage) paired with a fast built-in TypeScript alpha-beta fallback engine so bot moves & evaluations never stall or crash even offline or on constrained browsers.
4. **Vietnamese-First Clarity & Modern Controls:** Full Vietnamese UI (`Be Vietnam Pro` + `JetBrains Mono` for algebraic notation/FEN/clocks with `tabular-nums`), global `Ctrl+K` quick-jump search, comprehensive sorting/filtering on every catalog view, and keyboard shortcuts.
5. **Security & Verification Built In:** OWASP security headers, Zod validation, Argon2/scrypt password hashing, HttpOnly session cookies, 1-click Demo Login, optional Google/GitHub OAuth, automated Unit + API + Playwright E2E test suites.

### Non-Goals (Out of Scope for v1)
- Real-time PvP multiplayer matchmaking server (requires a persistent WebSocket backend; left cleanly extensible for v2).
- Paid subscriptions, payment gateways, or copyrighted commercial course scraping.
- Building separate native SwiftUI/Kotlin/React Native UIs (Capacitor + PWA fulfills mobile app delivery from the unified codebase).

### Anti-Goals (What Would Make This a Failure Even If It Technically Works)
- **Fake or broken content:** Dead links, empty image boxes, 120×90 broken thumbnails, placeholder "coming soon" tabs, or hallucinated chess moves in AI Coach.
- **Heavy RAM / UI lag:** Main-thread engine blocking, multi-hundred-pixel GPU blur layers (`blur-[130px]`), uncleaned Web Workers, unbounded client caches, or heavy third-party charting libraries.
- **SharedArrayBuffer COOP/COEP traps:** Enabling COEP headers that break external Chess.com/Lichess/News images or Capacitor WebView.
- **CI spam / broken builds:** Failing GitHub Actions due to missing test env vars, or uncommitted TypeScript/build errors.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| :--- | :--- | :--- | :--- |
| **A. Unified Next.js 15 Full-Stack + PWA + Capacitor** | Single codebase: Next.js 15 App Router + Route Handlers + Prisma (SQLite local, PostgreSQL/Neon ready) + PWA Service Worker + Capacitor Android/iOS wrapper. | Pros: 100% feature parity across Web & App, lowest RAM/maintenance overhead, zero Render cold-start sleep, 1-place Vercel deploy. Cons: Mobile app runs in Capacitor WebView rather than raw native widgets (ideal for 2D SVG chessboards). | **Selected (User Approved)** |
| **B. Monorepo Web (Next.js) + Native Mobile (React Native / Expo)** | Shared `chess-core` logic with two separate UI layers. | Pros: Raw native UI components. Cons: ~2× implementation/test surface, complex Stockfish native bridge on Windows without Mac/Android build tooling. | Rejected |
| **C. Split Frontend (Next.js) + Separate Backend (Fastify + Prisma)** | Mirror of `cineflow-app` two-repo architecture. | Pros: Ready for standalone WebSocket server later. Cons: Two projects to deploy/sync unnecessarily before PvP WebSocket exists. | Rejected |

---

## 4. Constraints & Environment

- **Project Location:** `D:\Projects\chessverse-app`
- **Local Toolchain:** Windows, Node `v22.16.0`, `npm 10.9.2` (do not assume `pnpm`, `gh`, or `vercel` CLI).
- **Database Strategy (Architect Call):** Maintain `prisma/schema.prisma` configured for **SQLite (`file:./dev.db`)** for zero-friction local development & CI testing, alongside an identical-model `prisma/schema.postgres.prisma` wired into `npm run vercel-build` (`prisma generate --schema=prisma/schema.postgres.prisma && prisma db push --schema=prisma/schema.postgres.prisma && next build`) for zero-edit Vercel + Neon PostgreSQL deployment.
- **Guest/Offline vs Authenticated Storage (Architect Call):** Clean storage adapter: authenticated accounts read/write to Prisma DB, while guests and offline PWA users persist seamlessly in `localStorage`. Authenticated non-demo accounts also get an explicit **"Đồng bộ dữ liệu khách vào tài khoản"** button (`POST /api/account/sync` with deterministic deduplication IDs), keeping the shared `demo@chessverse.local` account clean.
- **Performance & Memory Budgets:**
  - Zero GPU-heavy ambient blur layers; use pure CSS radial gradients.
  - Client in-memory caches capped (`maxEntries <= 100`); server SWR cache capped (`maxEntries <= 500`) with singleflight coalescing.
  - Charts rendered with pure SVG (no Recharts/Chart.js).
  - Stockfish runs strictly inside a dedicated Web Worker, terminated/recycled cleanly on unmount.
  - `content-visibility: auto` on long lists (news, master games, openings, leaderboards).
- **External API Etiquette (Zero-Key Real Sources):**
  - Descriptive `User-Agent: ChessVerse/1.0 (https://chessverse.local)` on all outbound fetches.
  - Server-side Route Handlers proxy external APIs (`lichess.org`, `explorer.lichess.ovh`, `tablebase.lichess.ovh`, `api.chess.com`, RSS feeds) with SWR + singleflight caching + graceful fallback to verified built-in real datasets on HTTP `429`/offline so the user never sees a blank page.

---

## 5. System Architecture & 7 Functional Pillars

### 5.1 Core Chess Engine & Interactive Board (`src/lib/chess/` + `src/components/board/`)
- **Rules & State (`chess.js`):** Full legal move generation, FEN/PGN parsing & export, castling, en passant, promotion, threefold repetition, 50-move rule, insufficient material, stalemate, checkmate, algebraic notation (SAN) and UCI conversion.
- **Custom Tournament SVG Chessboard (`ChessBoard.tsx`):**
  - Built natively for React 19 + Tailwind v4 (zero legacy React 18 peer-dependency friction).
  - Crisp vector Staunton chess pieces (SVG) + 4 board themes (*Grandmaster Emerald*, *Obsidian Slate*, *Tournament Walnut*, *Arctic Glass*).
  - Supports click-to-move, pointer drag-and-drop (desktop + mobile touch without scroll-hijack), legal-move indicators, last-move highlight, check halo, right-click arrow drawing & square annotation, board flip, coordinate labels, sound effects (Web Audio API synthesized crisp wooden piece sounds — 0 external MP3 failures!), and accessible keyboard/button controls (promotion modal, move navigation `←`/`→`).
  - Touch targets ≥ 44×44px on mobile controls.
- **Dual-Layer Chess Engine (`src/lib/engine/`):**
  - **Primary:** Single-threaded Stockfish Lite WASM (`stockfish` npm package asset copied to `public/engine/` and spawned in a Web Worker) supporting UCI `Skill Level` (0–20), `UCI_LimitStrength` / `UCI_Elo` (800–2850), `MultiPV` (top 3 analysis lines), `depth`, and `movetime`.
  - **Resilient Built-in Fallback (`minimax.ts`):** Pure TypeScript alpha-beta pruning + piece-square tables + MVV-LVA move ordering + quiescence search (runs asynchronously in micro-chunks/Worker fallback if WASM fails to load in headless/restricted environments). Guarantees play & eval work 100% reliably everywhere, including Playwright E2E and offline mode.

### 5.2 Pillar 1: Play (`/play`)
- **Play vs AI Bots:** 8 distinct bot personalities spanning 400 to 2800 Elo (*Tân Binh 450*, *Câu Lạc Bộ 900*, *Chiến Thuật Gia 1300*, *Kiện Tướng Trẻ 1700*, *Bậc Thầy Khai Cuộc 2050*, *Đại Kiện Tướng 2400*, *Siêu Máy Tính Stockfish 2850*, *Sát Thủ Tấn Công 1600*). Each has a clean badge, style description, and configured Stockfish skill/depth.
- **Pass & Play (2 Players Local):** Side-by-side or auto-flip board mode for two people on one phone/PC.
- **Time Controls:** Bullet (`1+0`, `2+1`), Blitz (`3+0`, `3+2`, `5+0`), Rapid (`10+0`, `15+10`), Classical (`30+0`), Unlimited. Accurate chess clocks with `tabular-nums` and low-time visual warning.
- **In-Game Utilities:** Move list with PGN copy/download, hint arrow (practice mode), undo move (practice mode), resign with `ConfirmDialog`, offer draw, instant **"Phân tích ván này" (Analyze Game)** button upon game end (opens `/analysis` with full PGN preloaded!), auto-save finished games to DB/localStorage.

### 5.3 Pillar 2: Puzzles (`/puzzles`)
- **Daily Puzzle (Live Real Data):** Fetched via `/api/chess/daily-puzzle` from `GET https://lichess.org/api/puzzle/daily` (SWR cached 1 hour; gracefully falls back to verified real Lichess puzzle archive if offline).
- **Thematic Tactics Library:** Real curated & verified tactical puzzles tagged by theme (*Chiếu hết 1–3 nước*, *Đòn chĩa đôi*, *Đòn xiên*, *Ghim quân*, *Hy sinh*, *Tàn cuộc*, *Phản công*) with **Elo filter, Theme filter, and Sort options** (Dễ → Khó, Khó → Dễ, Mới nhất, Chưa giải).
- **Puzzle Rush (3-Minute Survival):** Solve progressively harder tactics against a 3-minute timer (3 strikes max), streak counter, high-score tracking, and post-run review of missed puzzles.
- **Hint & Solution Walkthrough:** Step-by-step opponent auto-reply, hint square highlight, and "Mở bàn cờ phân tích" button after solving.

### 5.4 Pillar 3: Learn (`/learn`)
- **Structured Interactive Curriculum:** 5 modules with playable step-by-step interactive board drills (each lesson validates real moves on the board and tracks completion %):
  1. *Luật chơi & Nước đi đặc biệt* (Nhập thành, Bắt tốt qua đường, Phong cấp, Chiếu & Chiếu hết)
  2. *Chiếu hết căn bản* (2 Xe, Hậu + Vua, 1 Xe + Vua, Chiếu hết hành lang)
  3. *Chiến thuật trung cuộc* (Chĩa đôi, Ghim, Xiên, Đòn mở, Loại bỏ quân phòng thủ)
  4. *Nguyên tắc Khai cuộc* (Kiểm soát trung tâm, Phát triển quân, An toàn Vua + 6 khai cuộc cốt lõi)
  5. *Tàn cuộc thiết yếu* (Đối Vua / Opposition, Ô vuông của Tốt, Thế Lucena & Philidor)
- **Coordinate Trainer (Luyện tọa độ):** 30-second reflex drill asking the player to click target squares (with/without coordinate labels visible) in White or Black perspective, tracking accuracy & personal best.

### 5.5 Pillar 4: Analysis & Reference (`/analysis`, `/openings`, `/masters`)
- **Analysis Board (`/analysis`):**
  - Live **Stockfish Eval Bar** (animated smoothly, centipawns & Mate-in-N display).
  - **MultiPV Top 3 Engine Lines** with clickable SAN variations and best-move arrow overlay on the board.
  - **Move Classification** (Best / Good / Inaccuracy / Mistake / Blunder) via centipawn loss delta when stepping through a game.
  - **PGN & FEN Import / Export** + Load sample games + URL query support (`?pgn=...` or `?fen=...`).
  - **Live Endgame Tablebase Panel** (automatically queries `/api/chess/tablebase` → `tablebase.lichess.ovh/standard` whenever ≤ 7 pieces remain on the board, showing exact Win/Draw/Loss & DTM/DTZ!).
- **Opening Explorer (`/openings`) (Architect Call):**
  - Because `explorer.lichess.ovh` now returns `401` on anonymous requests, `/openings` ships with a rich, **verified built-in multi-ply ECO Opening Tree & real Master statistics database** (`src/data/openings-tree.ts`, covering ECO A00–E99 across 60+ deep opening positions & master lines) as the instantaneous **zero-API-key default**.
  - When an optional `LICHESS_API_TOKEN` env var is present, `/api/chess/openings` transparently augments results with live `explorer.lichess.ovh/masters` & `/lichess` data under SWR caching.
  - Shows White win / Draw / Black win stacked bars, game counts, ECO code & Vietnamese opening explanation, searchable & sortable opening directory (Sicilian, Ruy Lopez, Queen's Gambit, French, Caro-Kann, Italian, King's Indian, London System, etc.).
- **Master Games Archive (`/masters`):**
  - Curated verified famous games of legends (Magnus Carlsen, Garry Kasparov, Bobby Fischer, Mikhail Tal, Anatoly Karpov, Hikaru Nakamura, **Lê Quang Liêm**, Judit Polgár) with full real PGNs, annotations, filter/sort by Player/Year/Opening/Result, and 1-click **"Mở phân tích Stockfish"**.

### 5.6 Pillar 5: News & Live Watch (`/news`, `/watch`)
- **Chess News Hub (`/news`):**
  - Server route `/api/chess/news` aggregates official RSS/Atom feeds (`https://www.chess.com/news/rss`, `https://lichess.org/blog.atom`, plus FIDE/chess feeds) with SWR caching (15 min), HTML sanitization, real cover image extraction + `SmartImage` fallback (never blank/broken boxes), category filter, search, and **Sort options** (Mới nhất, Nguồn tin, A→Z).
- **Live Watch & World Leaderboards (`/watch`) (Architect Call):**
  - **Lichess TV Channels** (`/api/chess/tv`): Server proxy fetches `GET https://lichess.org/api/tv/channels` AND chains `GET https://lichess.org/game/export/{gameId}?pgnInJson=true&moves=true` (for the selected/top channel) under a **15-second SWR + Singleflight cache**, returning real live FEN + move list + PGN + player ratings with a clean "Làm mới thế cờ" polling toggle (no long-lived serverless stream timeouts). Preview live position on our interactive board and jump straight to `/analysis`!
  - **World Top Players Leaderboard** (`/api/chess/leaderboard` → Lichess Top Players + Chess.com Public Leaderboards with real player avatars via `/api/chess/player`), filterable by time control & sortable by Rating/Rank/Name.

### 5.7 Pillar 6: AI Chess Coach (`AiCoachDrawer` + `/api/ai/coach`)
- Accessible from a floating toggle button on every page AND tightly integrated into `/play`, `/puzzles`, and `/analysis` (automatically receives current FEN, last move, game phase, and Stockfish eval/best move!).
- **Zero-Key Local Engine + Tactical Knowledge Mode (Works Out of the Box):** Evaluates material balance, king safety, center control, opening recognition (ECO lookup), and translates Stockfish's best move / centipawn loss into clear, encouraging Vietnamese coaching advice—never hallucinating illegal moves because every suggested move is verified via `chess.js`.
- **Optional Gemini Upgrade:** If `GEMINI_API_KEY` is configured in `.env`, enriches natural-language explanations while keeping `chess.js` + Stockfish facts as strict grounding context.
- **Rate Limited:** 25 requests/min per IP, Zod validation (max 500 chars, strips control chars).

### 5.8 Pillar 7: Account, Profile, Stats & Global Search (`/account`, `/login`, `/register`, `Ctrl+K`)
- **Authentication:**
  - Email + Password (scrypt/Argon2id hashed, password strength meter on `/register`), JWT signed session in `HttpOnly`, `SameSite=Lax`, `Secure` (prod) Cookie.
  - **1-Click Demo Login** (`demo@chessverse.local` / auto-provisioned) so users can test full persistence instantly.
  - Optional Google & GitHub OAuth 2.0 routes wired cleanly (hidden from non-admin/unconfigured states so users never see broken buttons).
- **Profile & Stats Dashboard (`/account`):**
  - Summary KPIs (Games Played, Win Rate, Puzzles Solved, Puzzle Rush Best, Learning Streak, Estimated Elo).
  - Pure **SVG Elo & Accuracy Trend Chart** (zero external chart dependencies, ultra-light RAM).
  - Saved Game History (click to replay/analyze, delete with `ConfirmDialog`), Preferences (default board theme, sound toggle, light/dark mode).
- **Global Command Search (`Ctrl+K`):** Jump instantly to any tool, opening, lesson, master game, news article, or player lookup.

### 5.9 PWA & Capacitor Mobile App Packaging
- **PWA:** Valid `manifest.webmanifest`, custom vector app icons (`192×192`, `512×512`), offline-friendly Service Worker (`public/sw.js`) caching app shell + Stockfish WASM assets + offline fallback, plus an unobtrusive **"Cài ứng dụng"** install prompt.
- **Capacitor (`capacitor.config.ts`) (Architect Call):** Pre-configured `@capacitor/core` + `@capacitor/cli` in **hosted `server.url` mode** (reads `CAPACITOR_SERVER_URL`, defaulting to `http://localhost:3000` in dev and production Vercel URL in release) with a local `public/offline.html` fallback shell. This preserves 100% of Next.js Route Handlers, SSR, Prisma DB, and `HttpOnly` cookie auth with zero fragile static-export hacks, while PWA Service Worker handles offline play/puzzles/lessons. Includes `npm run cap:sync`, safe-area CSS (`env(safe-area-inset-top/bottom)`), and a bottom mobile nav bar (≤ 5 tabs).

---

## 6. Visual Design System: Grandmaster Emerald & Obsidian Gold

- **Mode:** Dark Mode primary (`#070B0A` Obsidian Slate base, `#0E1513` elevated surface, `#15201D` card surface) + full Light Mode toggle (`#F6F7F4` Warm Ivory Paper base, `#FFFFFF` card surface, `#10201A` deep ink text) with verified ≥ 4.5:1 WCAG AA contrast in BOTH themes.
- **Accents:**
  - Primary Action & Active Brand: **Tournament Emerald** (`#10B981` / `#059669`)
  - Prestige / Elo / Stars / Best Move / Trophy: **Grandmaster Gold** (`#EAB308` / `#F59E0B`)
  - Semantic Feedback: Best/Win `#22C55E`, Mistake/Warning `#F59E0B`, Blunder/Check `#EF4444`, Brilliant/Info `#38BDF2`.
- **Typography:**
  - UI & Vietnamese prose: `Be Vietnam Pro` (`next/font/google` with system fallback).
  - Moves (SAN), FEN, Clocks, Eval Score: `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
- **Navigation Shell:**
  - Desktop: Clean sticky top bar + compact icon/label nav (Chơi, Giải đố, Học, Phân tích, Khai cuộc, Tin tức & Xem) + `Ctrl+K` Search + Theme Toggle + Account pill.
  - Mobile (< 768px): Safe-area bottom navigation bar (5 core tabs: Trang chủ, Chơi, Giải đố, Học, Thêm/Khám phá) with ≥ 48px tap targets.
- **Design Doc Source of Truth:** Project will include `DESIGN.md` (aligned with `impeccable` & `ui-ux-pro-max` standards) written before UI implementation and audited via `impeccable` checklist before completion.

---

## 7. Security, Testing & CI Standards

- **OWASP Security Hardening:**
  - `next.config.ts`: `poweredByHeader: false`, `HSTS`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
  - All API inputs validated with **Zod**; HTML from RSS feeds stripped/sanitized before rendering; strict URL validation on external image proxy; rate limiting on Auth & AI Coach endpoints; generic error responses in production (zero stack traces).
  - Never commit `.env`; provide `.env.example` with safe defaults.
- **Testing Strategy (TDD & Verification Before Completion):**
  - **Vitest Unit & API Tests (`tests/`):** Chess core rules & SAN/PGN utilities, minimax fallback engine, opening/tactical puzzle verifier, SWR/Singleflight cache, AI Coach grounded responder, Auth hashing & session verification, News RSS sanitizer.
  - **Playwright E2E Tests (`e2e/`):** Full browser verification across Desktop (1280×800) & Mobile (375×812) testing: Home dashboard, Play vs Bot (actually making legal moves and verifying bot reply!), Daily Puzzle solving, Interactive Lesson step completion, Analysis Board FEN/PGN & Eval Bar, Opening Explorer, News & Watch tabs, AI Coach drawer reply, Demo 1-click Login & Account persistence, Light/Dark theme switch, and zero console/hydration errors.
  - **GitHub Actions CI (`.github/workflows/ci.yml`):** Pre-populated with safe test env vars (`DATABASE_URL`, `SESSION_SECRET`) so CI runs `prisma generate`, `tsc --noEmit`, `npm test`, and `npm run build` green on every push.

---

## 8. Left to the Builder (Implementation-Level Discretion)

- Exact Prisma table column names/indexes (must cover `User`, `GameRecord`, `PuzzleProgress`, `LessonProgress`, `UserPreference`).
- Exact file decomposition inside `src/components/` and `src/lib/` (keeping files focused and modular).
- Exact number of seeded fallback puzzles (minimum 24 verified real tactical puzzles across all 6 themes), curated master games (minimum 10 famous real games including Lê Quang Liêm), and interactive lessons (minimum 10 playable lessons across 5 modules).
- Exact Stockfish WASM worker bundling mechanism (copying `stockfish` single-threaded lite `.js`/`.wasm` to `public/engine/` via npm script so Next.js serves them statically without bundler breakage).
