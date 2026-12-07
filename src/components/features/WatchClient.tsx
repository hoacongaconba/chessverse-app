'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Cpu, ExternalLink, RefreshCw, Trophy, Tv, Search } from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useBoardContext } from '@/hooks/useBoardContext';
import type { LeaderboardPlayer, TvChannelSnapshot } from '@/data/fallback-feeds';

const PERFS = [
  { id: 'blitz', label: 'Blitz' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'rapid', label: 'Rapid' },
  { id: 'classical', label: 'Classical' },
];

export function WatchClient() {
  const { progress } = useLocalProgress();
  const { setBoardState } = useBoardContext();

  const [channels, setChannels] = useState<TvChannelSnapshot[]>([]);
  const [selectedChannelIdx, setSelectedChannelIdx] = useState(0);
  const [tvLoading, setTvLoading] = useState(true);
  const [tvLive, setTvLive] = useState(false);

  const [perf, setPerf] = useState('blitz');
  const [players, setPlayers] = useState<LeaderboardPlayer[]>([]);
  const [lbSearch, setLbSearch] = useState('');
  const [lbSort, setLbSort] = useState<'rank' | 'rating_desc' | 'name'>('rank');

  const loadTv = async () => {
    setTvLoading(true);
    try {
      const res = await fetch('/api/chess/tv');
      if (res.ok) {
        const d = (await res.json()) as { live: boolean; channels: TvChannelSnapshot[] };
        setChannels(d.channels ?? []);
        setTvLive(Boolean(d.live));
      }
    } finally {
      setTvLoading(false);
    }
  };

  useEffect(() => {
    void loadTv();
  }, []);

  useEffect(() => {
    void fetch(`/api/chess/leaderboard?perf=${perf}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { players?: LeaderboardPlayer[] } | null) => d?.players && setPlayers(d.players))
      .catch(() => {});
  }, [perf]);

  const activeGame = channels[selectedChannelIdx] ?? channels[0] ?? null;

  useEffect(() => {
    if (activeGame) {
      setBoardState({
        fen: activeGame.fen,
        movesSan: activeGame.movesSan,
        pageLabel: `Lichess TV: ${activeGame.white.name} vs ${activeGame.black.name}`,
      });
    }
  }, [activeGame, setBoardState]);

  const filteredPlayers = useMemo(() => {
    const q = lbSearch.trim().toLowerCase();
    return players
      .filter((p) => !q || p.username.toLowerCase().includes(q) || (p.title ?? '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (lbSort === 'rating_desc') return b.rating - a.rating;
        if (lbSort === 'name') return a.username.localeCompare(b.username);
        return a.rank - b.rank;
      });
  }, [players, lbSearch, lbSort]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Trực Tiếp Lichess TV &amp; Bảng Xếp Hạng</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Theo dõi ván đấu đỉnh cao đang diễn ra ({tvLive ? 'Live Lichess API' : 'Snapshot dự phòng'}) và Top kỳ thủ thế giới.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTv()}
          className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${tvLoading ? 'animate-spin' : ''}`} />
          <span>Cập nhật thế cờ TV</span>
        </button>
      </div>

      {/* Section 1: Lichess TV Live Board */}
      <section className="grid lg:grid-cols-[minmax(0,480px)_1fr] gap-6 items-start">
        <div className="space-y-3">
          {activeGame && (
            <div className="cv-panel rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold">
                {activeGame.black.title && <span className="text-[var(--cv-gold)] mr-1">{activeGame.black.title}</span>}
                {activeGame.black.name}
              </span>
              <span className="font-mono font-bold tabular-nums text-[var(--cv-ink-muted)]">
                {activeGame.black.rating}
              </span>
            </div>
          )}

          <ChessBoard
            fen={activeGame?.fen ?? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'}
            interactive={false}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
          />

          {activeGame && (
            <div className="cv-panel rounded-xl px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold">
                {activeGame.white.title && <span className="text-[var(--cv-gold)] mr-1">{activeGame.white.title}</span>}
                {activeGame.white.name}
              </span>
              <span className="font-mono font-bold tabular-nums text-[var(--cv-emerald)]">
                {activeGame.white.rating}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Tv className="w-4 h-4 text-[var(--cv-emerald)]" />
              <span>Chọn kênh Lichess TV</span>
            </h2>
            <div className="grid sm:grid-cols-2 gap-2">
              {channels.map((ch, idx) => (
                <button
                  key={ch.channel + ch.gameId}
                  type="button"
                  onClick={() => setSelectedChannelIdx(idx)}
                  className={`text-left p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                    selectedChannelIdx === idx
                      ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)]'
                      : 'bg-[var(--cv-surface-2)]/70 border-[var(--cv-border)] hover:border-[var(--cv-border-strong)]'
                  }`}
                >
                  <div className="font-bold text-[var(--cv-ink)]">{ch.channelVi}</div>
                  <div className="text-[11px] text-[var(--cv-ink-muted)] mt-0.5 truncate">
                    {ch.white.name} ({ch.white.rating}) vs {ch.black.name} ({ch.black.rating})
                  </div>
                </button>
              ))}
            </div>

            {activeGame && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  href={`/analysis?fen=${encodeURIComponent(activeGame.fen)}`}
                  className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Phân tích thế cờ này</span>
                </Link>
                <a
                  href={activeGame.lichessUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
                >
                  <span>Mở trên Lichess</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Section 2: World Top Players Leaderboard */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[var(--cv-gold)]" />
                <span>Bảng Xếp Hạng Top Thế Giới</span>
              </h2>
              <div className="flex gap-1">
                {PERFS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPerf(p.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      perf === p.id ? 'cv-btn-primary' : 'cv-btn-secondary'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cv-ink-muted)]" />
                <input
                  type="search"
                  value={lbSearch}
                  onChange={(e) => setLbSearch(e.target.value)}
                  placeholder="Tìm kỳ thủ (VD: DrNykterstein, GM...)"
                  className="cv-panel-subtle w-full h-10 pl-8 pr-3 rounded-xl text-xs text-[var(--cv-ink)]"
                />
              </div>
              <select
                aria-label="Sắp xếp bảng xếp hạng"
                value={lbSort}
                onChange={(e) => setLbSort(e.target.value as 'rank' | 'rating_desc' | 'name')}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="rank">Theo thứ hạng</option>
                <option value="rating_desc">Elo cao nhất</option>
                <option value="name">Tên A → Z</option>
              </select>
            </div>

            <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--cv-border)]">
              {filteredPlayers.map((pl) => (
                <a
                  key={`${pl.source}-${pl.username}`}
                  href={pl.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-[var(--cv-surface-2)] rounded-lg transition-colors card-virtual"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold tabular-nums w-7 text-[var(--cv-ink-muted)]">
                      #{pl.rank}
                    </span>
                    {pl.title && (
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--cv-gold-soft)] text-[var(--cv-gold)]">
                        {pl.title}
                      </span>
                    )}
                    <span className="text-sm font-semibold text-[var(--cv-ink)] truncate">
                      {pl.username}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums text-[var(--cv-emerald)] shrink-0">
                    {pl.rating}
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
