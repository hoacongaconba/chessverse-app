import { NextRequest, NextResponse } from 'next/server';
import { serverCache } from '@/lib/server/cache';
import { fetchWithTimeout } from '@/lib/server/lichess';
import { FALLBACK_LEADERBOARD, type LeaderboardPlayer } from '@/data/fallback-feeds';

export const dynamic = 'force-dynamic';

const VALID_PERFS = new Set(['bullet', 'blitz', 'rapid', 'classical']);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const perfRaw = (searchParams.get('perf') || 'blitz').toLowerCase();
  const perf = VALID_PERFS.has(perfRaw) ? perfRaw : 'blitz';

  try {
    const data = await serverCache.getOrFetch(
      `chess:leaderboard:${perf}`,
      10 * 60_000,
      30 * 60_000,
      async () => {
        const res = await fetchWithTimeout(`https://lichess.org/api/player/top/25/${perf}`, {
          timeoutMs: 6000,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`Lichess leaderboard HTTP ${res.status}`);
        const json = (await res.json()) as {
          users?: Array<{
            id: string;
            username: string;
            title?: string;
            perfs?: Record<string, { rating?: number }>;
          }>;
        };

        const players: LeaderboardPlayer[] = (json.users ?? []).map((u, idx) => ({
          rank: idx + 1,
          username: u.username,
          title: u.title,
          rating: u.perfs?.[perf]?.rating ?? 2500,
          profileUrl: `https://lichess.org/@/${encodeURIComponent(u.username)}`,
          source: 'Lichess',
        }));

        if (players.length === 0) throw new Error('Empty leaderboard');
        return { live: true, perf, players, updatedAt: new Date().toISOString() };
      },
    );

    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800' },
    });
  } catch {
    return NextResponse.json(
      {
        live: false,
        perf,
        players: FALLBACK_LEADERBOARD[perf] ?? FALLBACK_LEADERBOARD.blitz,
        updatedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
