import { NextResponse } from 'next/server';
import { Chess } from 'chess.js';
import { serverCache } from '@/lib/server/cache';
import { fetchWithTimeout } from '@/lib/server/lichess';
import { FALLBACK_TV_CHANNELS, type TvChannelSnapshot } from '@/data/fallback-feeds';

export const dynamic = 'force-dynamic';

const CHANNEL_LABELS: Record<string, string> = {
  best: 'Trận Đỉnh Cao Nhất',
  blitz: 'Cờ Chớp (Blitz)',
  bullet: 'Cờ Siêu Chớp (Bullet)',
  rapid: 'Cờ Nhanh (Rapid)',
  classical: 'Cờ Tiêu Chuẩn (Classical)',
};

interface LichessTvChannelRaw {
  user?: { name?: string; title?: string };
  rating?: number;
  gameId?: string;
}

export async function GET() {
  try {
    const payload = await serverCache.getOrFetch(
      'chess:tv:channels',
      15_000,
      45_000,
      async () => {
        const res = await fetchWithTimeout('https://lichess.org/api/tv/channels', {
          timeoutMs: 5500,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`Lichess TV HTTP ${res.status}`);
        const channelsRaw = (await res.json()) as Record<string, LichessTvChannelRaw>;

        const keys = ['best', 'blitz', 'rapid', 'bullet', 'classical'].filter(
          (k) => channelsRaw[k]?.gameId,
        );

        const snapshots: TvChannelSnapshot[] = [];

        // Fetch live FEN/moves for up to 3 top distinct games sequentially (respecting Lichess API etiquette)
        const seenGames = new Set<string>();
        for (const key of keys) {
          const item = channelsRaw[key];
          const gameId = item?.gameId;
          if (!gameId || seenGames.has(gameId)) continue;
          seenGames.add(gameId);

          let fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
          let pgn = '';
          let movesSan: string[] = [];
          let white = { name: item.user?.name || 'Kỳ thủ Trắng', title: item.user?.title, rating: item.rating || 2500 };
          let black = { name: 'Đối thủ Đen', title: undefined as string | undefined, rating: item.rating || 2500 };

          if (snapshots.length < 3) {
            try {
              const gameRes = await fetchWithTimeout(
                `https://lichess.org/game/export/${gameId}?pgnInJson=true&clocks=false&evals=false`,
                { timeoutMs: 4500, headers: { Accept: 'application/json' } },
              );
              if (gameRes.ok) {
                const g = (await gameRes.json()) as {
                  moves?: string;
                  pgn?: string;
                  players?: {
                    white?: { user?: { name?: string; title?: string }; rating?: number };
                    black?: { user?: { name?: string; title?: string }; rating?: number };
                  };
                };
                if (g.players?.white?.user?.name) {
                  white = {
                    name: g.players.white.user.name,
                    title: g.players.white.user.title,
                    rating: g.players.white.rating ?? white.rating,
                  };
                }
                if (g.players?.black?.user?.name) {
                  black = {
                    name: g.players.black.user.name,
                    title: g.players.black.user.title,
                    rating: g.players.black.rating ?? black.rating,
                  };
                }
                const chess = new Chess();
                if (g.moves) {
                  for (const san of g.moves.split(/\s+/).filter(Boolean)) {
                    try {
                      chess.move(san);
                    } catch {
                      break;
                    }
                  }
                  fen = chess.fen();
                  movesSan = chess.history();
                  pgn = g.pgn || chess.pgn();
                }
              }
            } catch {
              // Keep base channel snapshot if single game fetch fails
            }
          }

          snapshots.push({
            channel: key,
            channelVi: CHANNEL_LABELS[key] || key,
            gameId,
            white,
            black,
            fen,
            pgn,
            movesSan,
            lichessUrl: `https://lichess.org/${gameId}`,
          });
        }

        if (snapshots.length === 0) throw new Error('No TV snapshots');
        return { live: true, channels: snapshots, updatedAt: new Date().toISOString() };
      },
    );

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45' },
    });
  } catch {
    return NextResponse.json(
      {
        live: false,
        channels: FALLBACK_TV_CHANNELS,
        updatedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
