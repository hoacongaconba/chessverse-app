import { NextResponse } from 'next/server';
import { serverCache } from '@/lib/server/cache';
import { fetchWithTimeout } from '@/lib/server/lichess';
import { parseChessRssXml, type NewsArticle } from '@/lib/server/rss-parser';
import { FALLBACK_NEWS } from '@/data/fallback-feeds';

export const dynamic = 'force-dynamic';

const FEEDS = [
  { url: 'https://www.chess.com/news/rss', source: 'Chess.com News' },
  { url: 'https://lichess.org/blog.atom', source: 'Lichess Blog' },
];

export async function GET() {
  try {
    const payload = await serverCache.getOrFetch(
      'chess:news:all',
      15 * 60_000,
      45 * 60_000,
      async () => {
        const results = await Promise.allSettled(
          FEEDS.map(async (feed) => {
            const res = await fetchWithTimeout(feed.url, { timeoutMs: 6000 });
            if (!res.ok) throw new Error(`RSS ${feed.source} HTTP ${res.status}`);
            const xml = await res.text();
            return parseChessRssXml(xml, feed.source);
          }),
        );

        const articles: NewsArticle[] = [];
        for (const r of results) {
          if (r.status === 'fulfilled') articles.push(...r.value);
        }

        if (articles.length === 0) throw new Error('All news feeds unavailable');

        const seen = new Set<string>();
        const unique = articles
          .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
          .filter((item) => {
            if (seen.has(item.url)) return false;
            seen.add(item.url);
            return true;
          })
          .slice(0, 36);

        return { live: true, articles: unique, updatedAt: new Date().toISOString() };
      },
    );

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800' },
    });
  } catch {
    return NextResponse.json(
      { live: false, articles: FALLBACK_NEWS, updatedAt: new Date().toISOString() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
