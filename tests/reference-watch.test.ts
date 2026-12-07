import { describe, expect, it } from 'vitest';
import { OPENINGS_TREE, matchOpeningFromSanHistory } from '@/data/openings-tree';
import { MASTER_GAMES } from '@/data/master-games';
import { countPieces } from '@/lib/chess/rules';
import { filterAndSortMasterGames, filterAndSortNews } from '@/lib/chess/reference-utils';
import { FALLBACK_NEWS } from '@/data/fallback-feeds';

describe('Reference, Master Games, Tablebase & News Utilities', () => {
  it('matches opening from move prefix accurately', () => {
    const italian = matchOpeningFromSanHistory(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
    expect(italian?.eco).toBe('C50');
    expect(OPENINGS_TREE.length).toBeGreaterThanOrEqual(25);
  });

  it('triggers tablebase check accurately when 7 or fewer pieces remain', () => {
    expect(countPieces('4k3/8/4K3/4P3/8/8/8/8 w - - 0 1')).toBe(3);
    expect(countPieces('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(32);
  });

  it('filters and sorts Master Games and Chess News deterministically', () => {
    const liem = filterAndSortMasterGames(MASTER_GAMES, { query: 'Lê Quang Liêm', sort: 'year_desc' });
    expect(liem.length).toBeGreaterThanOrEqual(1);
    expect(liem[0].year).toBe(2022);

    const oldestFirst = filterAndSortMasterGames(MASTER_GAMES, { sort: 'year_asc' });
    expect(oldestFirst[0].year).toBeLessThanOrEqual(oldestFirst[oldestFirst.length - 1].year);

    const sortedNews = filterAndSortNews(FALLBACK_NEWS, { sort: 'title_asc' });
    expect(sortedNews.length).toBe(FALLBACK_NEWS.length);
  });
});
