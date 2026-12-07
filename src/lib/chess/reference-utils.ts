import type { MasterGame } from '@/data/master-games';
import type { NewsArticle } from '@/lib/server/rss-parser';

export type MasterSort = 'year_desc' | 'year_asc' | 'elo_desc' | 'title_asc';
export type NewsSort = 'newest' | 'oldest' | 'source' | 'title_asc';

export function filterAndSortMasterGames(
  games: MasterGame[],
  options: { query?: string; result?: string; sort?: MasterSort } = {},
): MasterGame[] {
  const { query = '', result = 'all', sort = 'year_desc' } = options;
  const q = query.trim().toLowerCase();

  const filtered = games.filter((g) => {
    if (result !== 'all' && g.result !== result) return false;
    if (q) {
      const hay = `${g.title} ${g.white} ${g.black} ${g.opening} ${g.eco} ${g.event} ${g.year}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case 'year_asc':
        return a.year - b.year;
      case 'elo_desc':
        return Math.max(b.whiteElo, b.blackElo) - Math.max(a.whiteElo, a.blackElo);
      case 'title_asc':
        return a.title.localeCompare(b.title, 'vi');
      case 'year_desc':
      default:
        return b.year - a.year;
    }
  });
}

export function filterAndSortNews(
  articles: NewsArticle[],
  options: { query?: string; source?: string; category?: string; sort?: NewsSort } = {},
): NewsArticle[] {
  const { query = '', source = 'all', category = 'all', sort = 'newest' } = options;
  const q = query.trim().toLowerCase();

  const filtered = articles.filter((a) => {
    if (source !== 'all' && a.source !== source) return false;
    if (category !== 'all' && a.category !== category) return false;
    if (q && !`${a.title} ${a.summary} ${a.source}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case 'oldest':
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      case 'source':
        return a.source.localeCompare(b.source);
      case 'title_asc':
        return a.title.localeCompare(b.title, 'vi');
      case 'newest':
      default:
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    }
  });
}
