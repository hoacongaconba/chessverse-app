# ChessVerse Full-Stack Chess Web & App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build **ChessVerse**, a fast, zero-mock, zero-key-by-default all-in-one chess web and mobile app (Next.js 15 Full-Stack + PWA + Capacitor) covering Play (Stockfish WASM + local 2P), Puzzles (Lichess Daily + Tactics + Puzzle Rush), Interactive Learning & Coordinate Trainer, Analysis & Reference (Eval Bar, Opening Explorer, Endgame Tablebase, Master Games), Live News & Watch (RSS + Lichess TV + Leaderboards), Vietnamese AI Chess Coach, and Account/Stats.

**Architecture:** Single unified Next.js 15 App Router TypeScript codebase at `D:\Projects\chessverse-app`. External chess APIs and RSS feeds are proxied through Next.js Route Handlers with capped SWR + singleflight caching and verified built-in real fallback datasets. Chess rules run via `chess.js` v1; engine analysis/bots run via single-threaded Stockfish WASM in a dedicated Web Worker with a pure TypeScript alpha-beta fallback engine. Persistence uses Prisma (`schema.prisma` SQLite for local/CI + `schema.postgres.prisma` for zero-edit Vercel/Neon deploy) paired with a clean `localStorage` offline/guest storage adapter and explicit sync.

**Tech Stack:** Next.js 15 (App Router, React 19), TypeScript 5, Tailwind CSS v4, `chess.js`, `stockfish` (single-threaded Lite WASM Web Worker), Prisma ORM, Zod, `lucide-react`, Vitest, Playwright, PWA Service Worker, Capacitor (`@capacitor/core`, `@capacitor/cli`).

**Spec:** [2026-12-07-chessverse-design.md](file:///D:/Projects/chessverse-app/docs/superpowers/specs/2026-12-07-chessverse-design.md)

## Global Constraints

- **Project Root:** `D:\Projects\chessverse-app` (Windows, Node v22.16.0, `npm` only — no `pnpm`).
- **100% Real Data, 0% Mock / Broken UI:** Every route, filter, sort option, puzzle, lesson, opening, master game, news item, TV game, and leaderboard entry must work end-to-end with zero dead links, zero empty image boxes, and zero COOP/COEP cross-origin image breakage.
- **Zero-API-Key Default:** Works fully out of the box with no required API keys; optional `LICHESS_API_TOKEN`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` enhance features transparently when present.
- **Performance & Low RAM:** Zero `blur-[130px]` GPU layers (pure CSS radial gradients only), pure SVG charts (zero external chart libs), `content-visibility: auto` on long lists, capped caches (`<= 100` client, `<= 500` server), Web Workers cleanly terminated on unmount.
- **Visual System:** *Grandmaster Emerald & Obsidian Gold* Dark Mode primary + full Light Mode toggle (`>= 4.5:1` WCAG AA contrast in both themes), `Be Vietnam Pro` + `JetBrains Mono` (`tabular-nums`), vector Staunton SVG pieces, touch targets `>= 44×44px` on mobile, `DESIGN.md` committed as source of truth.
- **Security & CI:** OWASP headers in `next.config.ts`, Zod validation, scrypt/Argon2 password hashing, `HttpOnly`/`SameSite=Lax` cookies, rate limiting on Auth & AI Coach, safe env defaults in `.github/workflows/ci.yml` so CI is always green.
- **Commits:** Conventional Commits (`feat(...)`, `fix(...)`, `test(...)`, `chore(...)`), verified green before committing.

## Review Focus

1. **Invalid / Malformed FEN & PGN input in `/analysis` or URL query `?fen=...` / `?pgn=...`:** Must never throw unhandled exceptions or crash React render; must show clear Vietnamese inline validation error and preserve the last valid board state (pinned by tests in Task 2).
2. **Pawn Promotion & Special Rules (Castling, En Passant, Threefold/Stalemate) on Click & Drag:** Moving a pawn to rank 8/1 must always trigger the promotion piece picker (Q/R/B/N) rather than silently failing or defaulting invisibly; illegal moves must snap back cleanly (pinned by tests in Task 2 & Task 4).
3. **External API HTTP 429 / Timeout / Offline Failure (Lichess, Chess.com, RSS):** Server proxies must coalesce concurrent requests, enforce fetch timeouts (`<= 6s`), sanitize untrusted RSS HTML (preventing XSS), and gracefully return verified built-in real fallback data with a subtle status indicator—never a 500 error or blank screen (pinned by tests in Task 5 & Task 8).
4. **Stockfish Web Worker Unavailability / Rapid Move Cancellation:** If WASM fails to load (e.g., restricted WebView or slow device) or user steps rapidly through moves during analysis, the engine controller must cancel stale searches, fall back seamlessly to the TypeScript alpha-beta engine, and terminate workers cleanly on unmount without memory leaks (pinned by tests in Task 3).
5. **Auth & Sync Boundary (Guest vs Demo vs Real Account):** Unauthenticated requests to `/api/account/*` must return `401`; Demo account (`demo@chessverse.local`) must reject guest-data merge (`403`) to avoid polluting shared demo data; Auth & AI Coach rate limits must return `429` cleanly without leaking stack traces (pinned by tests in Task 6 & Task 9).

---

## File Structure Map

```text
D:\Projects\chessverse-app\
├── .github/workflows/ci.yml            # Green CI (SQLite, Vitest, tsc, next build)
├── DESIGN.md                           # Grandmaster Emerald & Obsidian Gold design system
├── capacitor.config.ts                 # Capacitor native Android/iOS wrapper config
├── next.config.ts                      # OWASP headers, image domains, poweredByHeader: false
├── package.json                        # Scripts: dev, build, vercel-build, test, test:e2e, cap:sync
├── playwright.config.ts                # Desktop + Mobile E2E verification suite
├── vitest.config.ts                    # Unit & API test runner
├── prisma/
│   ├── schema.prisma                   # SQLite local & CI schema
│   ├── schema.postgres.prisma          # Identical-model PostgreSQL schema for Vercel/Neon
│   └── seed.ts                         # Seeds demo@chessverse.local with real sample game
├── public/
│   ├── engine/                         # Copied single-threaded Stockfish Lite JS + WASM
│   ├── icons/                          # Vector/SVG PWA icons (192, 512, maskable)
│   ├── manifest.webmanifest            # Installable PWA manifest
│   ├── offline.html                    # Clean offline fallback page for Capacitor
│   └── sw.js                           # Offline-capable Service Worker
├── src/
│   ├── app/
│   │   ├── globals.css                 # Theme tokens (Dark + Light), board colors, safe areas
│   │   ├── layout.tsx                  # Fonts, ThemeProvider, AuthProvider, Navbar, MobileNav, AiCoach, Ctrl+K
│   │   ├── page.tsx                    # Home Hub (Hero live board preview, Quick Play, Daily Puzzle, News, TV)
│   │   ├── play/page.tsx               # Play vs 8 Bots / 2P Local / Clocks / PGN / Post-game analysis link
│   │   ├── puzzles/page.tsx            # Daily Puzzle + Thematic Tactics (filter/sort) + Puzzle Rush 3m
│   │   ├── learn/page.tsx              # 5 Interactive Modules + Coordinate Trainer
│   │   ├── analysis/page.tsx           # Eval Bar, MultiPV Top 3, Move Classification, Tablebase, PGN/FEN
│   │   ├── openings/page.tsx           # Multi-ply ECO Tree + Optional live Lichess Explorer
│   │   ├── masters/page.tsx            # Curated GM Games (incl. Lê Quang Liêm) + Filter/Sort + Replay
│   │   ├── news/page.tsx               # Aggregated RSS Chess News + Search/Filter/Sort
│   │   ├── watch/page.tsx              # Lichess TV Live Snapshot Board + World Top Leaderboards
│   │   ├── account/page.tsx            # Stats KPIs, SVG Elo Chart, Game History, Sync Guest Data, Preferences
│   │   ├── login/page.tsx              # Email/Pass + 1-click Demo + Conditional OAuth
│   │   ├── register/page.tsx           # Registration + 4-criteria password strength meter
│   │   └── api/
│   │       ├── health/route.ts         # DB + version + runtime check
│   │       ├── auth/{login,register,logout,me,demo,providers}/route.ts
│   │       ├── account/{stats,games,puzzles,lessons,preferences,sync}/route.ts
│   │       ├── chess/{daily-puzzle,openings,tablebase,tv,leaderboard,news}/route.ts
│   │       └── ai/coach/route.ts       # Grounded Vietnamese Chess Coach (Stockfish/chess.js + optional Gemini)
│   ├── components/
│   │   ├── board/{ChessBoard.tsx,PieceSvg.tsx,EvalBar.tsx,PromotionModal.tsx,MoveList.tsx}
│   │   ├── layout/{Navbar.tsx,MobileBottomNav.tsx,CommandSearch.tsx,ThemeToggle.tsx,PwaInstallBanner.tsx}
│   │   ├── ui/{SmartImage.tsx,ToastProvider.tsx,ConfirmDialog.tsx,EloSparklineSvg.tsx}
│   │   ├── ai/AiCoachDrawer.tsx
│   │   └── features/{PlayClient.tsx,PuzzlesClient.tsx,LearnClient.tsx,AnalysisClient.tsx,OpeningsClient.tsx,MastersClient.tsx,NewsClient.tsx,WatchClient.tsx,AccountClient.tsx}
│   ├── data/
│   │   ├── bots.ts                     # 8 bot personalities (450–2850 Elo)
│   │   ├── puzzles.ts                  # 24+ verified real tactical puzzles across 6 themes
│   │   ├── lessons.ts                  # 10+ playable interactive lessons across 5 modules
│   │   ├── openings-tree.ts            # Verified ECO A00–E99 multi-ply tree & master W/D/L stats
│   │   ├── master-games.ts             # 10+ verified real GM games (Carlsen, Kasparov, Fischer, Tal, Lê Quang Liêm...)
│   │   └── fallback-feeds.ts           # Verified real news/leaderboard/TV fallback snapshots
│   ├── hooks/{useAuth.tsx,useTheme.tsx,useChessEngine.ts,useChessSound.ts,useLocalProgress.ts}
│   └── lib/
│       ├── chess/{rules.ts,notation.ts,classifier.ts,sound.ts}
│       ├── engine/{types.ts,minimax.ts,stockfish-controller.ts}
│       ├── server/{prisma.ts,cache.ts,rate-limit.ts,auth.ts,rss-parser.ts,lichess.ts,coach.ts}
│       └── validation/schemas.ts
├── tests/                              # Vitest unit & API tests
└── e2e/chessverse.spec.ts              # Playwright Desktop + Mobile E2E tests
```

---

### Task 1: Project Scaffolding, Security Config, Prisma Dual-Schema & `DESIGN.md`

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `prisma/schema.prisma`, `prisma/schema.postgres.prisma`, `prisma/seed.ts`
- Create: `DESIGN.md`, `src/app/globals.css`, `src/lib/server/prisma.ts`, `src/app/api/health/route.ts`
- Create: `.github/workflows/ci.yml`
- Test: `tests/health.test.ts`

**Interfaces:**
- Produces: `prisma` singleton (`src/lib/server/prisma.ts`), `GET /api/health` returning `{ status: 'ok', database: 'connected', version: '1.0.0', timestamp: string }`, Prisma models `User`, `GameRecord`, `PuzzleProgress`, `LessonProgress`, `UserPreference`, CSS design tokens (`--cv-bg`, `--cv-surface`, `--cv-emerald`, `--cv-gold`, `--cv-ink`, board themes).

- [ ] **Step 1: Initialize `D:\Projects\chessverse-app` with git, `package.json`, dependencies (`next@15`, `react@19`, `react-dom@19`, `chess.js`, `stockfish`, `zod`, `lucide-react`, `@prisma/client`, `@capacitor/core`, plus devDeps `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `prisma`, `vitest`, `@capacitor/cli`, `tsx`) and copy Stockfish single-threaded lite JS/WASM assets to `public/engine/` via `scripts/copy-stockfish.mjs`.**
- [ ] **Step 2: Write `next.config.ts` (OWASP headers, `poweredByHeader: false`, safe image config), `tsconfig.json`, `vitest.config.ts`, `.env.example`, `.env` (local SQLite), `.github/workflows/ci.yml`, and `DESIGN.md` (Grandmaster Emerald & Obsidian Gold spec with Light/Dark contrast tokens).**
- [ ] **Step 3: Create identical-model `prisma/schema.prisma` (SQLite) and `prisma/schema.postgres.prisma` (PostgreSQL), `prisma/seed.ts`, and `src/lib/server/prisma.ts`; run `npx prisma generate && npx prisma db push && npx tsx prisma/seed.ts`.**
- [ ] **Step 4: Write failing test `tests/health.test.ts` verifying `GET /api/health` returns `200` and `{ status: 'ok', database: 'connected' }`. Run `npm test` to confirm FAIL.**
- [ ] **Step 5: Implement `src/app/api/health/route.ts` and `src/app/globals.css` (Dark + Light tokens, zero heavy GPU blur, `.card-virtual` `content-visibility: auto`, safe-area helpers). Run `npm test` and `npx tsc --noEmit` to confirm PASS.**
- [ ] **Step 6: Commit `chore(init): scaffold ChessVerse Next.js 15 project, Prisma dual-schema, security headers, and DESIGN.md`.**

---

### Task 2: Chess Core Library, FEN/PGN Safety & Move Classifier

**Files:**
- Create: `src/lib/chess/rules.ts`, `src/lib/chess/notation.ts`, `src/lib/chess/classifier.ts`, `src/lib/chess/sound.ts`
- Test: `tests/chess-core.test.ts`

**Interfaces:**
- Produces:
  - `safeCreateGame(fen?: string): { ok: true; game: Chess } | { ok: false; error: string }`
  - `safeLoadPgn(pgn: string): { ok: true; game: Chess; headers: Record<string, string>; fens: string[]; moves: Move[] } | { ok: false; error: string }`
  - `isPromotionMove(fen: string, from: Square, to: Square): boolean`
  - `getLegalTargets(fen: string, square: Square): Square[]`
  - `getGameOutcome(game: Chess): { over: boolean; result: '1-0' | '0-1' | '1/2-1/2' | '*'; reasonVi: string }`
  - `classifyMoveDelta(cpLoss: number, isBestMove: boolean): MoveQuality` (`'brilliant' | 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder'`)
  - `computeMaterialBalance(fen: string): { white: number; black: number; diff: number; capturedByWhite: PieceSymbol[]; capturedByBlack: PieceSymbol[] }`

- [ ] **Step 1: Write failing tests in `tests/chess-core.test.ts` covering valid/malformed FEN (`Review Focus #1`), malformed PGN, promotion detection (`e7->e8`, `a2->a1`, `Review Focus #2`), castling/en passant/checkmate/stalemate outcomes, material balance, and centipawn-loss move classification.**
- [ ] **Step 2: Run `npx vitest run tests/chess-core.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `rules.ts`, `notation.ts`, `classifier.ts`, and Web Audio synthesizer `sound.ts` (crisp wood move/capture/check/castle/end tones, no-op safely in SSR/non-audio envs).**
- [ ] **Step 4: Run `npx vitest run tests/chess-core.test.ts` to confirm PASS.**
- [ ] **Step 5: Commit `feat(chess): add safe chess.js rules wrapper, PGN parser, move classifier, and Web Audio sound synth`.**

---

### Task 3: Dual-Layer Chess Engine (Stockfish Single-Thread WASM Worker + TypeScript Alpha-Beta Fallback)

**Files:**
- Create: `src/lib/engine/types.ts`, `src/lib/engine/minimax.ts`, `src/lib/engine/stockfish-controller.ts`, `src/hooks/useChessEngine.ts`, `src/data/bots.ts`
- Test: `tests/chess-engine.test.ts`

**Interfaces:**
- Consumes: `src/lib/chess/rules.ts`
- Produces:
  - `EngineEval { depth: number; scoreCp: number; mate: number | null; bestMove: string; pv: string[]; multipv: number }`
  - `findBestMoveFallback(fen: string, options: { depth?: number; skillLevel?: number }): EngineEval`
  - `parseUciInfoLine(line: string, turn: 'w' | 'b'): EngineEval | null`
  - `ChessEngineController` class (spawns Stockfish single-threaded WASM Web Worker, supports `analyze(fen, { depth, multipv, onUpdate })`, `getBotMove(fen, botConfig)`, `stop()`, `terminate()`, cancels stale requests via search ID, and seamlessly falls back to `findBestMoveFallback` if Worker/WASM fails — `Review Focus #4`)
  - `BOT_PROFILES` (8 distinct bots from 450 to 2850 Elo in `src/data/bots.ts`).

- [ ] **Step 1: Write failing tests in `tests/chess-engine.test.ts` verifying: fallback engine finds forced mate-in-1 (`Qh7#`) and winning captures, never returns illegal moves, `parseUciInfoLine` accurately normalizes White-perspective centipawns & Mate scores for both `w` and `b` turns, and `ChessEngineController` falls back cleanly & cancels stale searches when Worker is unavailable (`Review Focus #4`).**
- [ ] **Step 2: Run `npx vitest run tests/chess-engine.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `types.ts`, `minimax.ts` (alpha-beta + PST + MVV-LVA + skill randomness), `stockfish-controller.ts`, `useChessEngine.ts`, and `src/data/bots.ts`.**
- [ ] **Step 4: Run `npx vitest run tests/chess-engine.test.ts` to confirm PASS.**
- [ ] **Step 5: Commit `feat(engine): add single-threaded Stockfish WASM controller, alpha-beta fallback, and 8 bot profiles`.**

---

### Task 4: Custom Tournament SVG Chessboard, Shared UI Shell & Global Navigation (`Ctrl+K`)

**Files:**
- Create: `src/components/board/{PieceSvg.tsx,PromotionModal.tsx,EvalBar.tsx,MoveList.tsx,ChessBoard.tsx}`
- Create: `src/components/ui/{SmartImage.tsx,ToastProvider.tsx,ConfirmDialog.tsx,EloSparklineSvg.tsx}`
- Create: `src/hooks/{useTheme.tsx,useLocalProgress.ts}`
- Create: `src/components/layout/{Navbar.tsx,MobileBottomNav.tsx,ThemeToggle.tsx,CommandSearch.tsx}`
- Modify: `src/app/layout.tsx`
- Test: `tests/board-ui.test.ts`

**Interfaces:**
- Consumes: `src/lib/chess/rules.ts`, `src/lib/chess/sound.ts`
- Produces:
  - `<ChessBoard fen orientation interactive onMove arrows highlights theme showCoordinates disabled />` (supports click-to-move, pointer drag-and-drop, right-click arrows/highlights, promotion modal `Review Focus #2`, keyboard accessibility)
  - `<EvalBar scoreCp mate orientation />`, `<MoveList moves currentPly onSelectPly />`
  - `<SmartImage />` (checks `img.complete` & `naturalWidth <= 120`, clean fallback, zero `opacity-0` stuck images)
  - `<CommandSearch />` (`Ctrl+K` instant search across routes, bots, openings, lessons, master games)
  - `<EloSparklineSvg />` (pure SVG chart, 0 external libs).

- [ ] **Step 1: Write failing tests in `tests/board-ui.test.ts` validating coordinate/square geometry mapping (White vs Black flip), arrow SVG coordinate projection, local progress storage serialization/dedup, and command search matching.**
- [ ] **Step 2: Run `npx vitest run tests/board-ui.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement tournament Staunton `PieceSvg.tsx`, `PromotionModal.tsx`, `EvalBar.tsx`, `MoveList.tsx`, `ChessBoard.tsx`, `SmartImage.tsx`, `ToastProvider.tsx`, `ConfirmDialog.tsx`, `EloSparklineSvg.tsx`, `useTheme.tsx`, `useLocalProgress.ts`, `Navbar.tsx`, `MobileBottomNav.tsx`, `CommandSearch.tsx`, and wire `src/app/layout.tsx`.**
- [ ] **Step 4: Run `npx vitest run tests/board-ui.test.ts` and `npx tsc --noEmit` to confirm PASS.**
- [ ] **Step 5: Commit `feat(ui): build tournament SVG ChessBoard, EvalBar, SmartImage, Ctrl+K search, and responsive navigation shell`.**

---

### Task 5: Server Cache (SWR + Singleflight), Real Data Proxies & Curated Verified Chess Datasets

**Files:**
- Create: `src/lib/server/{cache.ts,rate-limit.ts,rss-parser.ts,lichess.ts}`
- Create: `src/data/{puzzles.ts,lessons.ts,openings-tree.ts,master-games.ts,fallback-feeds.ts}`
- Create: `src/app/api/chess/{daily-puzzle,openings,tablebase,tv,leaderboard,news}/route.ts`
- Test: `tests/server-data.test.ts`

**Interfaces:**
- Produces:
  - `SwrSingleflightCache` (`maxEntries: 500`, `getOrFetch(key, ttlMs, staleMs, fetcher)`)
  - `RateLimiter` (`check(key, limit, windowMs): { allowed: boolean; remaining: number; retryAfterSec: number }`)
  - `parseChessRssXml(xml: string, source: string): NewsArticle[]` (strips unsafe HTML/script tags — `Review Focus #3`)
  - Verified datasets: `CURATED_PUZZLES` (24 real puzzles across 6 themes, every solution move verified legal via `chess.js` in unit tests!), `LEARNING_MODULES` (5 modules / 10 interactive lessons, every drill verified legal!), `OPENINGS_TREE` (60+ real ECO positions A00–E99), `MASTER_GAMES` (10 real verified GM games including Lê Quang Liêm, every PGN verified parseable via `chess.js`!).
  - Live proxy routes: `/api/chess/daily-puzzle`, `/api/chess/openings`, `/api/chess/tablebase`, `/api/chess/tv`, `/api/chess/leaderboard`, `/api/chess/news` (all with 6s fetch timeout, `User-Agent`, SWR caching, and graceful real fallback — `Review Focus #3`).

- [ ] **Step 1: Write failing tests in `tests/server-data.test.ts` verifying: SWR singleflight coalesces concurrent calls to 1 fetch and evicts at cap; RSS parser strips `<script>`/event handlers & extracts cover images; EVERY puzzle in `CURATED_PUZZLES`, EVERY lesson step in `LEARNING_MODULES`, EVERY opening line in `OPENINGS_TREE`, and EVERY PGN in `MASTER_GAMES` passes strict `chess.js` move/FEN legality validation!**
- [ ] **Step 2: Run `npx vitest run tests/server-data.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `cache.ts`, `rate-limit.ts`, `rss-parser.ts`, `lichess.ts`, all 5 verified datasets in `src/data/`, and all 6 `/api/chess/*` Route Handlers.**
- [ ] **Step 4: Run `npx vitest run tests/server-data.test.ts` to confirm PASS.**
- [ ] **Step 5: Commit `feat(data): add SWR singleflight cache, verified chess datasets, and live Lichess/Chess.com/RSS proxy APIs`.**

---

### Task 6: OWASP Authentication, Demo 1-Click, Account Persistence & Guest Sync API

**Files:**
- Create: `src/lib/validation/schemas.ts`, `src/lib/server/auth.ts`, `src/hooks/useAuth.tsx`
- Create: `src/app/api/auth/{login,register,logout,me,demo,providers}/route.ts`
- Create: `src/app/api/account/{stats,games,puzzles,lessons,preferences,sync}/route.ts`
- Test: `tests/auth-account.test.ts`

**Interfaces:**
- Consumes: `src/lib/server/prisma.ts`, `src/lib/server/rate-limit.ts`
- Produces:
  - Password hashing (`crypto.scrypt` with per-user random salt + timing-safe comparison), signed JWT session token (HMAC-SHA256 via `crypto`) in `HttpOnly; SameSite=Lax; Path=/` cookie (`Secure` in prod).
  - `getSessionUser(request): Promise<SafeUser | null>`
  - Auth endpoints (`/api/auth/*`) + Account CRUD & explicit guest sync (`POST /api/account/sync`, rejecting `demo@chessverse.local` with `403` — `Review Focus #5`).
  - `useAuth()` hook providing `user`, `login`, `register`, `loginDemo`, `logout`, `refresh`.

- [ ] **Step 1: Write failing tests in `tests/auth-account.test.ts` verifying: password hashing & verification, JWT sign/verify/tamper rejection, rate limiter `429` response, unauthenticated `/api/account/stats` returns `401`, and `POST /api/account/sync` blocks `demo@chessverse.local` with `403` (`Review Focus #5`).**
- [ ] **Step 2: Run `npx vitest run tests/auth-account.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `schemas.ts`, `auth.ts`, all `/api/auth/*` and `/api/account/*` routes, and `src/hooks/useAuth.tsx` (wired into `src/app/layout.tsx`).**
- [ ] **Step 4: Run `npx vitest run tests/auth-account.test.ts` to confirm PASS.**
- [ ] **Step 5: Commit `feat(auth): implement OWASP scrypt/cookie auth, 1-click Demo login, account APIs, and guarded guest sync`.**

---

### Task 7: Core Playing, Puzzles & Interactive Learning Pages (`/`, `/play`, `/puzzles`, `/learn`)

**Files:**
- Create: `src/components/features/{HomeClient.tsx,PlayClient.tsx,PuzzlesClient.tsx,LearnClient.tsx}`
- Create: `src/app/{page.tsx,play/page.tsx,puzzles/page.tsx,learn/page.tsx}`
- Test: `tests/play-puzzles-learn.test.ts`

**Interfaces:**
- Consumes: `ChessBoard`, `MoveList`, `useChessEngine`, `useAuth`, `useLocalProgress`, `BOT_PROFILES`, `CURATED_PUZZLES`, `LEARNING_MODULES`, `/api/chess/daily-puzzle`, `/api/chess/news`, `/api/chess/tv`, `/api/account/*`.
- Produces:
  - `/` Home Hub: Grandmaster Hero with live interactive board teaser, Quick Play launcher, Daily Puzzle widget, News highlights, Live TV preview, and 7-pillar quick access.
  - `/play`: Bot selector (8 personalities) + Pass & Play 2P, Time Controls (Bullet/Blitz/Rapid/Classical/Unlimited), Clocks, Captured Material, Hint/Undo (practice), Resign (`ConfirmDialog`), PGN Export, Auto-save game, and 1-click **"Phân tích ván này"** → `/analysis?pgn=...`.
  - `/puzzles`: Live Lichess Daily Puzzle tab, Thematic Tactics library with **Theme filter + Elo filter + 4 Sort options**, and **Puzzle Rush 3-minute survival mode** (3 strikes, timer, streak, best score).
  - `/learn`: 5 interactive playable modules with step-by-step board validation & progress bars + **30-second Coordinate Trainer** (White/Black, coordinates on/off, score & accuracy).

- [ ] **Step 1: Write failing tests in `tests/play-puzzles-learn.test.ts` testing puzzle solution progression logic (player move + auto opponent reply + strike counting), puzzle sorting/filtering, and lesson drill step completion state.**
- [ ] **Step 2: Run `npx vitest run tests/play-puzzles-learn.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `HomeClient.tsx`, `PlayClient.tsx`, `PuzzlesClient.tsx`, `LearnClient.tsx` and their App Router pages.**
- [ ] **Step 4: Run `npx vitest run tests/play-puzzles-learn.test.ts` and `npx tsc --noEmit` to confirm PASS.**
- [ ] **Step 5: Commit `feat(play-learn): build Home hub, Play vs Stockfish/2P, Daily & Rush Puzzles, and Interactive Learning`.**

---

### Task 8: Analysis, Opening Explorer, Master Games, News & Live Watch (`/analysis`, `/openings`, `/masters`, `/news`, `/watch`)

**Files:**
- Create: `src/components/features/{AnalysisClient.tsx,OpeningsClient.tsx,MastersClient.tsx,NewsClient.tsx,WatchClient.tsx}`
- Create: `src/app/{analysis/page.tsx,openings/page.tsx,masters/page.tsx,news/page.tsx,watch/page.tsx}`
- Test: `tests/reference-watch.test.ts`

**Interfaces:**
- Consumes: `ChessBoard`, `EvalBar`, `MoveList`, `SmartImage`, `useChessEngine`, `OPENINGS_TREE`, `MASTER_GAMES`, `/api/chess/{openings,tablebase,tv,leaderboard,news}`.
- Produces:
  - `/analysis`: Live Stockfish Eval Bar, MultiPV Top 3 clickable lines, best-move arrow, Move Classification badges, automatic **Endgame Tablebase panel** when `<= 7` pieces remain, PGN/FEN import/export with inline Vietnamese validation errors (`Review Focus #1`), URL `?pgn=`/`?fen=` preload.
  - `/openings`: Interactive board synced with built-in multi-ply ECO tree + optional Lichess Explorer augmentation, Win/Draw/Loss stacked bars, ECO search & sort.
  - `/masters`: Curated Grandmaster games (Carlsen, Kasparov, Fischer, Tal, Karpov, Polgár, Nakamura, **Lê Quang Liêm**), filter by player/opening, sort by year/elo/title, interactive replay board + **"Phân tích Stockfish"** button.
  - `/news`: Real RSS chess news feed with `SmartImage` fallback, source filter, keyword search, and Sort (Mới nhất / Nguồn / A→Z).
  - `/watch`: Lichess TV live position board snapshot (with auto/manual refresh + "Phân tích thế cờ") + World Top Players Leaderboard (Bullet/Blitz/Rapid/Classical tabs, search, sort by Rating/Rank/Name).

- [ ] **Step 1: Write failing tests in `tests/reference-watch.test.ts` validating opening tree lookup by FEN/move prefix, master games filtering/sorting, piece-count tablebase trigger (`<= 7`), and news sorting/filtering.**
- [ ] **Step 2: Run `npx vitest run tests/reference-watch.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `AnalysisClient.tsx`, `OpeningsClient.tsx`, `MastersClient.tsx`, `NewsClient.tsx`, `WatchClient.tsx` and their App Router pages.**
- [ ] **Step 4: Run `npx vitest run tests/reference-watch.test.ts` and `npx tsc --noEmit` to confirm PASS.**
- [ ] **Step 5: Commit `feat(reference): build Analysis Board with Tablebase, Opening Explorer, Master Games, News, and Live Watch`.**

---

### Task 9: Vietnamese AI Chess Coach, Account Dashboard & Auth UI (`/account`, `/login`, `/register`, `AiCoachDrawer`)

**Files:**
- Create: `src/lib/server/coach.ts`, `src/app/api/ai/coach/route.ts`, `src/components/ai/AiCoachDrawer.tsx`
- Create: `src/hooks/useBoardContext.tsx` (shares active FEN/PGN/eval with AI Coach seamlessly across pages!)
- Create: `src/components/features/{AccountClient.tsx,LoginClient.tsx,RegisterClient.tsx}`
- Create: `src/app/{account/page.tsx,login/page.tsx,register/page.tsx}`
- Modify: `src/app/layout.tsx` (mount `BoardContextProvider` + `AiCoachDrawer`)
- Test: `tests/ai-coach.test.ts`

**Interfaces:**
- Consumes: `src/lib/chess/rules.ts`, `src/data/openings-tree.ts`, `src/lib/engine/minimax.ts`, `src/lib/server/rate-limit.ts`, `useAuth`, `useLocalProgress`, `EloSparklineSvg`, `ConfirmDialog`.
- Produces:
  - `POST /api/ai/coach` (Zod validated, rate limited `25/min`, analyzes submitted FEN with `chess.js` + material/king-safety/opening detection + Stockfish/minimax best move so every suggested move is 100% legal; optionally enhances prose via `GEMINI_API_KEY`).
  - `<AiCoachDrawer />` floating assistant widget with quick chess prompts ("Đánh giá thế cờ hiện tại", "Gợi ý nước tốt nhất", "Giải thích khai cuộc này", "Kế hoạch trung cuộc").
  - `/account` dashboard (KPI cards, pure SVG Elo/Progress chart, Game History with Replay/Analyze/Delete `ConfirmDialog`, Guest-to-Account Sync button, Board Theme & Sound Preferences).
  - `/login` (Split Grandmaster shell, Email/Pass, 1-click Demo button, conditional OAuth buttons) & `/register` (4-criteria password strength meter).

- [ ] **Step 1: Write failing tests in `tests/ai-coach.test.ts` verifying: AI Coach returns Vietnamese explanation containing only legal moves verified by `chess.js`, handles invalid FEN safely, enforces message length & control-char sanitization, and rate-limits excessive requests (`Review Focus #5`).**
- [ ] **Step 2: Run `npx vitest run tests/ai-coach.test.ts` to confirm FAIL.**
- [ ] **Step 3: Implement `coach.ts`, `/api/ai/coach/route.ts`, `useBoardContext.tsx`, `AiCoachDrawer.tsx`, `AccountClient.tsx`, `LoginClient.tsx`, `RegisterClient.tsx`, and mount globally in `layout.tsx`.**
- [ ] **Step 4: Run `npx vitest run tests/ai-coach.test.ts` and `npx tsc --noEmit` to confirm PASS.**
- [ ] **Step 5: Commit `feat(ai-account): add grounded Vietnamese AI Chess Coach, Account stats dashboard, and Auth pages`.**

---

### Task 10: PWA Offline Support, Capacitor Config, Impeccable UI Polish & Full Verification (Vitest + Playwright E2E + Production Build)

**Files:**
- Create: `public/manifest.webmanifest`, `public/sw.js`, `public/offline.html`, `public/icons/{icon-192.svg,icon-512.svg}`
- Create: `capacitor.config.ts`, `src/components/layout/PwaInstallBanner.tsx`
- Create: `playwright.config.ts`, `e2e/chessverse.spec.ts`
- Modify: `src/app/layout.tsx`, `README.md`

**Interfaces:**
- Produces: Installable PWA (`manifest.webmanifest` + Service Worker caching shell & Stockfish assets), ready-to-sync Capacitor native config (`CAPACITOR_SERVER_URL`), polished UI verified against `impeccable` craft floor & `ui-ux-pro-max` pre-delivery checklist (Dark + Light contrast, 375px mobile & 1280px desktop, keyboard focus, touch targets ≥ 44px), and verified green E2E + Unit + Build pipeline.

- [ ] **Step 1: Add PWA manifest, vector icons, `sw.js`, `offline.html`, `PwaInstallBanner.tsx`, and `capacitor.config.ts` (`server.url` via `CAPACITOR_SERVER_URL` with clean dev/prod docs in `README.md`).**
- [ ] **Step 2: Run `impeccable` UI polish & accessibility audit across all routes (check Dark & Light contrast, focus rings, touch targets ≥ 44px, reduced-motion, zero broken images, zero horizontal overflow on 375px mobile).**
- [ ] **Step 3: Write comprehensive Playwright E2E test suite `e2e/chessverse.spec.ts` covering Desktop (1280×800) & Mobile (375×812): Home, Play vs Bot (make legal move `e2->e4` & assert bot replies!), Puzzles (Daily + Rush), Learn (complete interactive step), Analysis (load FEN/PGN, Eval Bar, invalid FEN error handling), Openings, Masters, News, Watch, AI Coach reply, 1-click Demo Login + Account stats, Light/Dark theme switch, and 0 console/page errors.**
- [ ] **Step 4: Run FULL verification suite (fresh, complete):**
  - `npx tsc --noEmit` (0 errors)
  - `npm test` (100% Vitest pass)
  - `npm run build` (clean Next.js production build, 0 errors; clear `.next` first if Windows `EPERM` lock occurs)
  - Start local production server & run `npx playwright test` (100% E2E pass on Desktop + Mobile)
- [ ] **Step 5: Commit `feat(pwa-mobile): add PWA offline support, Capacitor config, UI polish, and Playwright E2E suite`.**
