# ChessVerse — All-in-One Chess Web & Mobile App

**ChessVerse** is a full-stack chess platform built with **Next.js 15 (App Router, React 19)**, **TypeScript**, **Tailwind CSS v4**, **chess.js**, **Stockfish 17 Single-Threaded Lite WASM**, **Prisma**, **PWA**, and **Capacitor**.

## Core Features
- **Play (`/play`):** 8 distinct AI bots (450–2850 Elo) powered by local Stockfish WASM + resilient TypeScript fallback engine, Pass & Play 2-player mode, tournament clocks, hints, undo, PGN export, and 1-click post-game Stockfish analysis.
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
1. Set `DATABASE_URL` (Neon PostgreSQL) and `SESSION_SECRET` (≥ 32 chars) in Vercel Environment Variables.
2. Override Build Command to `npm run vercel-build` (uses `prisma/schema.postgres.prisma` automatically).

## Mobile Packaging with Capacitor
```bash
# Point Capacitor to your deployed Vercel URL (or local LAN dev URL)
CAPACITOR_SERVER_URL=https://your-chessverse.vercel.app npx cap add android
CAPACITOR_SERVER_URL=https://your-chessverse.vercel.app npm run cap:sync
```
