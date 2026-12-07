'use client';

import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Newspaper, RefreshCw, Search } from 'lucide-react';
import { SmartImage } from '@/components/ui/SmartImage';
import { filterAndSortNews, type NewsSort } from '@/lib/chess/reference-utils';
import type { NewsArticle } from '@/lib/server/rss-parser';

export function NewsClient() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<NewsSort>('newest');

  const fetchNews = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/chess/news');
      if (res.ok) {
        const data = (await res.json()) as { live: boolean; articles: NewsArticle[] };
        setArticles(data.articles ?? []);
        setIsLive(Boolean(data.live));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchNews();
  }, []);

  const sources = useMemo(() => Array.from(new Set(articles.map((a) => a.source))), [articles]);
  const categories = useMemo(() => Array.from(new Set(articles.map((a) => a.category))), [articles]);

  const filtered = useMemo(
    () =>
      filterAndSortNews(articles, {
        query,
        source: sourceFilter,
        category: categoryFilter,
        sort: sortBy,
      }),
    [articles, query, sourceFilter, categoryFilter, sortBy],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Tin Tức Cờ Vua Thế Giới</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Tổng hợp trực tiếp từ Chess.com News &amp; Lichess Blog ({isLive ? 'Nguồn RSS trực tiếp' : 'Bản lưu dự phòng'}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchNews()}
          className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới tin</span>
        </button>
      </div>

      {/* Filter & Sort Controls */}
      <div className="cv-panel rounded-2xl p-4 flex flex-wrap gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cv-ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm giải đấu, kỳ thủ, bài phân tích..."
            className="cv-panel-subtle w-full h-11 pl-9 pr-3 rounded-xl text-sm text-[var(--cv-ink)]"
          />
        </div>
        <select
          aria-label="Lọc nguồn tin"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="cv-panel-subtle h-11 px-3 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
        >
          <option value="all">Tất cả nguồn</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc chuyên mục"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="cv-panel-subtle h-11 px-3 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
        >
          <option value="all">Tất cả chuyên mục</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Sắp xếp tin tức"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as NewsSort)}
          className="cv-panel-subtle h-11 px-3 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
        >
          <option value="newest">Mới nhất</option>
          <option value="oldest">Cũ nhất</option>
          <option value="source">Theo nguồn tin</option>
          <option value="title_asc">Tiêu đề A → Z</option>
        </select>
      </div>

      {loading && articles.length === 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="cv-panel rounded-2xl h-72 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="cv-panel rounded-2xl p-10 text-center space-y-2">
          <Newspaper className="w-8 h-8 text-[var(--cv-ink-muted)] mx-auto" />
          <p className="text-sm text-[var(--cv-ink-muted)]">Không tìm thấy bài viết nào phù hợp bộ lọc hiện tại.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="cv-panel rounded-2xl overflow-hidden hover:border-[var(--cv-emerald)] transition-colors flex flex-col card-virtual group"
            >
              <div className="aspect-[16/9] bg-[var(--cv-surface-2)] overflow-hidden">
                <SmartImage src={item.imageUrl} alt={item.title} fallbackLabel={item.source} />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[var(--cv-emerald)]">{item.source}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--cv-surface-2)] text-[var(--cv-ink-muted)]">
                      {item.category}
                    </span>
                  </div>
                  <h2 className="font-bold text-base text-[var(--cv-ink)] group-hover:text-[var(--cv-emerald)] transition-colors line-clamp-2">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[var(--cv-ink-muted)] line-clamp-3 leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--cv-border)] text-xs text-[var(--cv-ink-muted)]">
                  <span className="font-mono tabular-nums">
                    {new Date(item.publishedAt).toLocaleDateString('vi-VN')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--cv-emerald)] font-medium">
                    <span>Đọc chi tiết</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
