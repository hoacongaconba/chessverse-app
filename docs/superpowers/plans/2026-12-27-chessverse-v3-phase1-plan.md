# ChessVerse v3.0 (Phase 1: Phòng Tập Đại Kiện Tướng) Implementation Plan

> **For agentic workers:** Implementing inline task-by-task with strict TDD, dual-schema parity, and full verification gates before pushing.

**Goal:** Ship all 6 v3.0 Phase 1 features (Premove + Zen Mode, Retry Mistakes + Personal Blunder Vault `/vault` with Spaced Repetition & Neon sync, Board Editor `/editor`, Threat Radar & Control Heatmap on `/analysis`, and Blindfold & Memory Arena `/arena`), plus auto-hiding unconfigured OAuth buttons.

**Architecture:** Keep all core chess computation pure in `src/lib/chess/` (`blunder-vault.ts`, `threat-radar.ts`, `board-editor.ts`, `memory-arena.ts`) for fast Vitest coverage, extend `ChessBoard.tsx` cleanly with optional overlays (`premove`, `heatmap`, `hangingSquares`, `pieceVisibility`), add `BlunderCard` symmetrically to both Prisma schemas (`SQLite` + `PostgreSQL`), and build focused App Router pages `/vault`, `/editor`, `/arena` wired into Home, `CommandSearch`, and contextual entry points without bloating `Navbar`.

**Tech Stack:** Next.js 15 (App Router, React 19), TypeScript strict, Tailwind CSS v4, `chess.js`, Stockfish 17 Lite Single-Thread WASM, Prisma Dual-Schema, Zod, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-21-chessverse-v3-phase1-design.md`

## Global Constraints
- Update BOTH `prisma/schema.prisma` (SQLite) and `prisma/schema.postgres.prisma` (PostgreSQL Neon) symmetrically.
- Never export non-handler helpers inside `src/app/api/**/route.ts`.
- Wrap every `chess.move(...)` call in `try/catch`.
- Never use `--cv-accent` (use `--cv-emerald`, `--cv-gold`, `--cv-danger`, `--cv-surface`, `--cv-ink`).
- Zero new npm dependencies; Shared First Load JS stays lean (~103–110 kB).
- All verification gates (`tsc --noUnusedLocals --noUnusedParameters`, `vitest run`, `next build`, `knip`, `impeccable detect src --json`) must pass 100% cleanly before push.

## Review Focus
1. `buildNullMoveFen` on a position where the moving side is currently in check must return `null` (never produce an illegal FEN where the non-moving king is in check).
2. `isPseudoLegalPremove` must allow queuing moves across currently blocked/enemy squares while rejecting impossible piece geometry (e.g. knight moving like rook), and invalid premoves must cancel silently on turn return without throwing.
3. `BlunderCard` API (`/api/account/blunders/[id]`) must reject cross-user PATCH/DELETE (anti-IDOR 404) and `/api/account/sync` must keep blocking Demo account (`403`) while merging `blunderCards` safely.
4. `validateEditorPosition` must reject missing kings, two kings of same color, pawns on rank 1 or 8, and positions where the side NOT to move is already in check.
5. `useZenMode` must always clear `data-zen` from `<html>` on unmount so navigating away never leaves the Navbar hidden.

---

### Task 1: Auto-hide unconfigured OAuth buttons (`SocialAuthButtons.tsx`)
- **Files:** `src/components/features/SocialAuthButtons.tsx`
- Render only enabled providers returned by `/api/auth/providers` (currently GitHub + Lichess; Google/Facebook/Discord appear automatically when keys are set on Vercel).

### Task 2: Dual-Schema Prisma `BlunderCard` + Zod Schemas + Pure v3.0 Core Modules (TDD)
- **Files:**
  - Modify: `prisma/schema.prisma`, `prisma/schema.postgres.prisma`, `src/lib/validation/schemas.ts`, `src/lib/chess/progress-store.ts`, `src/hooks/useLocalProgress.ts`
  - Create: `src/lib/chess/blunder-vault.ts`, `src/lib/chess/threat-radar.ts`, `src/lib/chess/board-editor.ts`, `src/lib/chess/memory-arena.ts`
  - Test: `tests/v3-training-arena.test.ts`
- **Interfaces:**
  - `blunder-vault.ts`: `BlunderCardItem`, `createBlunderFingerprint(fenBefore, bestMoveUci)`, `applySpacedRepetitionResult(card, solvedCleanly, nowMs?)`, `getDueBlunderCards(cards, nowMs?)`, `mergeBlunderCards(base, incoming)`
  - `threat-radar.ts`: `analyzeThreatRadar(fen)`, `buildNullMoveFen(fen)`
  - `board-editor.ts`: `EditorBoardMap`, `buildFenFromSetup(board, turn, castling, enPassant)`, `parseFenToSetup(fen)`, `validateEditorPosition(fen)`, `EDITOR_PRESETS`
  - `memory-arena.ts`: `MEMORY_POSITIONS` (18 chess.js-verified positions across easy/medium/hard), `gradeMemoryReconstruction(targetFen, placed)`

### Task 3: Blunder Vault APIs (`/api/account/blunders` & `[id]`) + Guest Sync Integration
- **Files:**
  - Create: `src/app/api/account/blunders/route.ts`, `src/app/api/account/blunders/[id]/route.ts`
  - Modify: `src/app/api/account/sync/route.ts`
  - Test: `tests/v3-training-arena.test.ts` (401 unauth, CRUD, anti-IDOR)

### Task 4: Board & Shell Upgrades — `ChessBoard.tsx` (Premove, Heatmap, Hanging Pieces, Blindfold), `PiecePalette.tsx`, `useZenMode.ts`, `globals.css`, `AppShell.tsx`
- **Files:**
  - Create: `src/hooks/useZenMode.ts`, `src/components/board/PiecePalette.tsx`
  - Modify: `src/components/board/ChessBoard.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/MobileBottomNav.tsx`, `src/components/ai/AiCoachDrawer.tsx`, `src/components/layout/PwaInstallBanner.tsx`, `src/app/globals.css`

### Task 5: Upgrade Existing Play/Rooms/Analysis Clients
- **Files:**
  - Modify: `src/components/features/PlayClient.tsx` (Premove, Zen Mode toggle, `?fen=` query support, custom editor link)
  - Modify: `src/components/features/RoomPlayClient.tsx` (Premove during opponent turn, Zen Mode toggle)
  - Modify: `src/components/features/AnalysisClient.tsx` (Threat Radar toggle + red null-move threat arrow, Retry Mistakes drill mode, Save-to-Blunder-Vault single & bulk buttons, Zen Mode toggle)

### Task 6: Build New Feature Pages (`/vault`, `/editor`, `/arena`) + Home & `CommandSearch` Discovery
- **Files:**
  - Create: `src/app/vault/page.tsx`, `src/components/features/VaultClient.tsx`
  - Create: `src/app/editor/page.tsx`, `src/components/features/EditorClient.tsx`
  - Create: `src/app/arena/page.tsx`, `src/components/features/ArenaClient.tsx`
  - Modify: `src/components/layout/CommandSearch.tsx`, `src/components/features/HomeClient.tsx`, `src/components/features/LearnClient.tsx`, `src/components/features/PuzzlesClient.tsx`

### Task 7: Verification, E2E, Changelog Update & Push
- Update `e2e/chessverse.spec.ts` to cover `/vault`, `/editor`, `/arena`.
- Update `docs/CHANGELOG_AND_CONTEXT.md` & `AGENTS.md`.
- Run `npx prisma generate && npx prisma db push`, `tsc --noUnusedLocals --noUnusedParameters`, `npm test`, `npm run build`, `npm run test:e2e`, `knip`, `impeccable detect src --json`, commit & push to `origin main`.
