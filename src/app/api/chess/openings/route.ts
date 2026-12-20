import { NextRequest, NextResponse } from 'next/server';
import { serverCache } from '@/lib/server/cache';
import { fetchWithTimeout } from '@/lib/server/lichess';
import { OPENINGS_TREE, matchOpeningFromSanHistory } from '@/data/openings-tree';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fen = searchParams.get('fen')?.trim() || '';
  const movesParam = searchParams.get('moves')?.trim() || '';
  const movesSan = movesParam ? movesParam.split(',').filter(Boolean) : [];

  const matched = matchOpeningFromSanHistory(movesSan);
  const lichessToken = process.env.LICHESS_API_TOKEN?.trim();

  // Optional live Lichess Explorer augmentation when token is configured
  if (lichessToken && fen) {
    try {
      const live = await serverCache.getOrFetch(
        `chess:openings:${fen}`,
        10 * 60_000,
        30 * 60_000,
        async () => {
          const url = `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}`;
          const res = await fetchWithTimeout(url, {
            timeoutMs: 5000,
            headers: {
              Authorization: `Bearer ${lichessToken}`,
              Accept: 'application/json',
            },
          });
          if (!res.ok) throw new Error(`Lichess explorer HTTP ${res.status}`);
          return (await res.json()) as {
            white: number;
            draws: number;
            black: number;
            opening?: { eco: string; name: string };
            moves: Array<{
              uci: string;
              san: string;
              white: number;
              draws: number;
              black: number;
              averageRating: number;
            }>;
          };
        },
      );

      if (live.moves?.length > 0) {
        return NextResponse.json({
          source: 'Lichess Masters Live',
          matchedOpening: matched,
          liveOpeningName: live.opening ? `${live.opening.eco} — ${live.opening.name}` : null,
          moves: live.moves.slice(0, 8),
          catalog: OPENINGS_TREE,
        });
      }
    } catch {
      // Fall through cleanly to built-in ECO master tree without caching transient errors
    }
  }

  // Zero-API-key instant built-in opening tree matching
  let continuations = matched?.continuations ?? [];
  if (movesSan.length === 0) {
    continuations = [
      { san: 'e4', uci: 'e2e4', white: 382000, draws: 312000, black: 291000, averageRating: 2530 },
      { san: 'd4', uci: 'd2d4', white: 341000, draws: 332000, black: 229000, averageRating: 2545 },
      { san: 'Nf3', uci: 'g1f3', white: 112000, draws: 114000, black: 71000, averageRating: 2540 },
      { san: 'c4', uci: 'c2c4', white: 98000, draws: 94000, black: 62000, averageRating: 2535 },
    ];
  } else if (continuations.length === 0) {
    // Collect any openings extending current prefix
    const nextMap = new Map<string, { san: string; uci: string; white: number; draws: number; black: number; averageRating: number }>();
    for (const op of OPENINGS_TREE) {
      if (op.movesSan.length > movesSan.length) {
        const matchesPrefix = movesSan.every((m, idx) => op.movesSan[idx] === m);
        if (matchesPrefix) {
          const nextSan = op.movesSan[movesSan.length];
          if (!nextMap.has(nextSan)) {
            nextMap.set(nextSan, {
              san: nextSan,
              uci: '',
              white: Math.round((op.masterGames * op.whiteWinPct) / 100),
              draws: Math.round((op.masterGames * op.drawPct) / 100),
              black: Math.round((op.masterGames * op.blackWinPct) / 100),
              averageRating: 2520,
            });
          }
        }
      }
    }
    continuations = Array.from(nextMap.values());
  }

  return NextResponse.json({
    source: 'ChessVerse ECO Master Tree',
    matchedOpening: matched,
    liveOpeningName: matched ? `${matched.eco} — ${matched.nameVi}` : null,
    moves: continuations,
    catalog: OPENINGS_TREE,
  });
}
