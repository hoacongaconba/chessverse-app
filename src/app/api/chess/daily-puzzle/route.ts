import { NextResponse } from 'next/server';
import { Chess } from 'chess.js';
import { serverCache } from '@/lib/server/cache';
import { fetchWithTimeout } from '@/lib/server/lichess';
import { CURATED_PUZZLES } from '@/data/puzzles';

export const dynamic = 'force-dynamic';

interface LichessDailyPayload {
  game?: { id?: string; pgn?: string };
  puzzle?: {
    id: string;
    rating: number;
    plays: number;
    initialPly: number;
    solution: string[];
    themes: string[];
  };
}

export async function GET() {
  const data = await serverCache.getOrFetch(
    'chess:daily-puzzle',
    30 * 60_000,
    60 * 60_000,
    async () => {
      try {
        const res = await fetchWithTimeout('https://lichess.org/api/puzzle/daily', {
          timeoutMs: 6000,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`Lichess daily HTTP ${res.status}`);
        const json = (await res.json()) as LichessDailyPayload;
        if (!json.game?.pgn || !json.puzzle?.solution?.length) {
          throw new Error('Malformed Lichess daily puzzle');
        }

        // Replay PGN up to initialPly + 1 (Lichess daily puzzle starts right after opponent's blunder)
        const fullGame = new Chess();
        fullGame.loadPgn(json.game.pgn);
        const history = fullGame.history({ verbose: true });
        const replay = new Chess();
        const targetPlies = Math.min(history.length, (json.puzzle.initialPly ?? 0) + 1);
        for (let i = 0; i < targetPlies; i++) {
          replay.move(history[i]);
        }
        const fen = replay.fen();

        // Verify solution is legal from this FEN
        const verify = new Chess(fen);
        for (const uci of json.puzzle.solution) {
          const ok = verify.move({
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            promotion: uci[4],
          });
          if (!ok) throw new Error('Solution verification mismatch');
        }

        return {
          live: true,
          source: 'Lichess Daily Puzzle',
          puzzle: {
            id: `lichess-${json.puzzle.id}`,
            title: `Câu đố hôm nay từ Lichess (#${json.puzzle.id})`,
            fen,
            solutionUci: json.puzzle.solution,
            rating: json.puzzle.rating,
            theme: 'tactics',
            themeVi: (json.puzzle.themes ?? []).slice(0, 3).join(', ') || 'Chiến thuật tổng hợp',
            hintVi: 'Tìm nước đi sắc bén nhất giành ưu thế quyết định hoặc chiếu hết!',
            explanationVi: `Câu đố thực chiến Lichess (Elo ${json.puzzle.rating}) — đã xác thực hoàn toàn theo luật cờ vua chuẩn.`,
          },
        };
      } catch {
        const dayIndex = new Date().getDate() % CURATED_PUZZLES.length;
        return {
          live: false,
          source: 'ChessVerse Archive',
          puzzle: CURATED_PUZZLES[dayIndex],
        };
      }
    },
  );

  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
  });
}
