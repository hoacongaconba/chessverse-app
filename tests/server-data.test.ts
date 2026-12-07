import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { SwrSingleflightCache } from '@/lib/server/cache';
import { parseChessRssXml } from '@/lib/server/rss-parser';
import { CURATED_PUZZLES } from '@/data/puzzles';
import { LEARNING_MODULES } from '@/data/lessons';
import { OPENINGS_TREE } from '@/data/openings-tree';
import { MASTER_GAMES } from '@/data/master-games';

describe('Server Cache, RSS Sanitizer & Verified Real Chess Datasets', () => {
  it('SWR singleflight cache coalesces concurrent calls and enforces maxEntries cap', async () => {
    const cache = new SwrSingleflightCache(2);
    let calls = 0;
    const fetcher = async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 20));
      return { value: calls };
    };

    const [a, b, c] = await Promise.all([
      cache.getOrFetch('k1', 5000, 10000, fetcher),
      cache.getOrFetch('k1', 5000, 10000, fetcher),
      cache.getOrFetch('k1', 5000, 10000, fetcher),
    ]);
    expect(calls).toBe(1);
    expect(a.value).toBe(1);
    expect(b.value).toBe(1);
    expect(c.value).toBe(1);

    await cache.getOrFetch('k2', 5000, 10000, async () => 2);
    await cache.getOrFetch('k3', 5000, 10000, async () => 3);
    expect(cache.size()).toBeLessThanOrEqual(2);
  });

  it('RSS parser strips scripts/XSS tags and extracts title, link, and image', () => {
    const xml = `<?xml version="1.0"?>
      <rss><channel>
        <item>
          <title><![CDATA[Magnus Carlsen Wins <script>alert(1)</script>Title]]></title>
          <link>https://www.chess.com/news/view/magnus-wins</link>
          <pubDate>Mon, 07 Dec 2026 08:00:00 GMT</pubDate>
          <description><![CDATA[<p>Great game <img src="https://images.chesscomfiles.com/test.jpg" onerror="alert(1)"/></p>]]></description>
        </item>
      </channel></rss>`;
    const items = parseChessRssXml(xml, 'Chess.com');
    expect(items.length).toBe(1);
    expect(items[0].title).not.toContain('<script>');
    expect(items[0].summary).not.toContain('<img');
    expect(items[0].imageUrl).toBe('https://images.chesscomfiles.com/test.jpg');
  });

  it('every curated tactical puzzle has a valid FEN and 100% legal solution line in chess.js', () => {
    expect(CURATED_PUZZLES.length).toBeGreaterThanOrEqual(24);
    for (const p of CURATED_PUZZLES) {
      const chess = new Chess(p.fen);
      expect(p.solutionUci.length).toBeGreaterThanOrEqual(1);
      for (const uci of p.solutionUci) {
        const move = chess.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        });
        expect(move, `Illegal move ${uci} in puzzle ${p.id}`).not.toBeNull();
      }
    }
  });

  it('every interactive learning drill move is 100% legal in chess.js', () => {
    expect(LEARNING_MODULES.length).toBe(5);
    const totalLessons = LEARNING_MODULES.reduce((acc, m) => acc + m.lessons.length, 0);
    expect(totalLessons).toBeGreaterThanOrEqual(10);

    for (const mod of LEARNING_MODULES) {
      for (const lesson of mod.lessons) {
        for (const step of lesson.steps) {
          const chess = new Chess(step.fen);
          for (const uci of step.expectedUci) {
            const m = chess.move({
              from: uci.slice(0, 2),
              to: uci.slice(2, 4),
              promotion: uci[4],
            });
            expect(m, `Illegal move ${uci} in lesson ${lesson.id}`).not.toBeNull();
          }
        }
      }
    }
  });

  it('every opening tree entry and master game PGN parses cleanly in chess.js', () => {
    expect(OPENINGS_TREE.length).toBeGreaterThanOrEqual(25);
    for (const op of OPENINGS_TREE) {
      const chess = new Chess();
      for (const san of op.movesSan) {
        expect(chess.move(san), `Illegal opening move ${san} in ${op.eco}`).not.toBeNull();
      }
    }

    expect(MASTER_GAMES.length).toBeGreaterThanOrEqual(10);
    expect(MASTER_GAMES.some((g) => g.white.includes('Lê Quang Liêm') || g.black.includes('Lê Quang Liêm'))).toBe(true);
    for (const game of MASTER_GAMES) {
      const chess = new Chess();
      chess.loadPgn(game.pgn);
      expect(chess.history().length, `Empty PGN in master game ${game.id}`).toBeGreaterThanOrEqual(12);
    }
  });
});
