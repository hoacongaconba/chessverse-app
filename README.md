# ChessVerse — All-in-One Chess Web & Mobile App

**ChessVerse** is a full-stack chess platform built with **Next.js 15 (App Router, React 19)**, **TypeScript**, **Tailwind CSS v4**, **chess.js**, **Stockfish 17 Single-Threaded Lite WASM**, **Prisma**, **PWA**, and **Capacitor**.

## Documentation & Specifications
- **AI Agent Rules & Project Memory:** [`AGENTS.md`](AGENTS.md)
- **Chronological Change Log & Context:** [`docs/CHANGELOG_AND_CONTEXT.md`](docs/CHANGELOG_AND_CONTEXT.md)
- **Complete Design Specification v2.0 (Vietnamese, with Directory Tree):** [`docs/superpowers/specs/2026-12-15-chessverse-design.md`](docs/superpowers/specs/2026-12-15-chessverse-design.md)
- **Full Architecture & Design Specification (English, Mermaid & API Table):** [`docs/ARCHITECTURE_AND_DESIGN_SPEC.md`](docs/ARCHITECTURE_AND_DESIGN_SPEC.md)
- **Complete Directory & File Tree:** [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md)
- **Deployment Guide (Vercel + Neon + Capacitor):** [`docs/deployment.md`](docs/deployment.md)
- **Git Workflow & Verification Checklist:** [`docs/git-workflow.md`](docs/git-workflow.md)
- **Visual Design System:** [`DESIGN.md`](DESIGN.md)

## Core Features
- **Play (`/play`):** 8 distinct AI bots (450–2850 Elo) powered by local Stockfish WASM + resilient TypeScript fallback engine, Pass & Play 2-player mode, tournament clocks, hints, undo, PGN export, and 1-click post-game Stockfish analysis.
- **Online PvP Rooms (`/rooms` & `/rooms/[code]`):** Create 6-character shareable rooms (Standard or Chess960), live clock & optimistic-lock move sync compatible with Vercel Serverless, plus Spectator mode.
- **Chess960 / Fischer Random (`/chess960`):** Exact FIDE Scharnagl generator covering all 960 legal starting positions (`#0–#959`), playable against 8 Stockfish bots, 2P local, or Online PvP rooms.
- **Swiss Tournaments (`/tournaments`):** Create 4–32 player FIDE-style Swiss tournaments (mix of humans & bots) with rematch-avoiding pairings, color balancing, Bye rotation, Buchholz & Sonneborn-Berger tiebreaks, and live in-page tournament boards.
- **Puzzles (`/puzzles`):** Live Lichess Daily Puzzle (`/api/chess/daily-puzzle`), 24 verified tactical puzzles with theme/Elo filtering & sorting, and 3-minute **Puzzle Rush** survival mode.
- **Interactive Learning (`/learn`):** 5 playable curriculum modules (Rules, Checkmates, Tactics, Openings, Endgames) + 30-second **Coordinate Trainer**.
- **Analysis & Reference (`/analysis`, `/openings`, `/masters`):** Real-time Stockfish Eval Bar & Top-3 MultiPV lines, automatic **Syzygy Endgame Tablebase** (≤ 7 pieces), PGN/FEN import/export, ECO A00–E99 Opening Explorer, and 10 iconic GM games (including **Lê Quang Liêm vs Magnus Carlsen**).
- **Live News & Watch (`/news`, `/watch`):** Aggregated official RSS feeds (Chess.com News & Lichess Blog), live Lichess TV position snapshots, and World Top Leaderboards.
- **Vietnamese AI Chess Coach:** Floating assistant synced with your active chessboard, grounded in real `chess.js` + engine evaluation (zero-key default, optional `GEMINI_API_KEY`).
- **Account, Security & Mobile:** OWASP security headers, scrypt password hashing, `HttpOnly` cookies, 1-click Demo Login, pure SVG Elo chart, installable PWA (`sw.js`), and Capacitor Android/iOS config (`capacitor.config.ts`).

## Local Setup
```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

## Verification & Testing
```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```

## Deploy to Vercel + Neon PostgreSQL
1. Connect this repository to Vercel.
2. Add Environment Variables:
   - `DATABASE_URL` — Neon PostgreSQL connection string (`postgresql://...`)
   - `SESSION_SECRET` — Random secret string (`>= 32` characters)
3. Set Build Command to `npm run vercel-build` (automatically builds against `prisma/schema.postgres.prisma` and pushes tables to Neon).

## Mobile Packaging with Capacitor
```bash
CAPACITOR_SERVER_URL=https://your-chessverse.vercel.app npx cap add android
CAPACITOR_SERVER_URL=https://your-chessverse.vercel.app npm run cap:sync
```
