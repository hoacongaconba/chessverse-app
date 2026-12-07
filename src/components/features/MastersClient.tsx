'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Crown,
  Play,
  Pause,
  Search,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { MoveList } from '@/components/board/MoveList';
import { MASTER_GAMES, type MasterGame } from '@/data/master-games';
import { safeLoadPgn } from '@/lib/chess/notation';
import { filterAndSortMasterGames, type MasterSort } from '@/lib/chess/reference-utils';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useBoardContext } from '@/hooks/useBoardContext';

export function MastersClient() {
  const { progress } = useLocalProgress();
  const { setBoardState } = useBoardContext();

  const [query, setQuery] = useState('');
  const [resultFilter, setResultFilter] = useState('all');
  const [sortBy, setSortBy] = useState<MasterSort>('year_desc');
  const [selected, setSelected] = useState<MasterGame>(MASTER_GAMES[4]); // Lê Quang Liêm vs Carlsen featured!
  const [ply, setPly] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(false);

  const filtered = useMemo(
    () => filterAndSortMasterGames(MASTER_GAMES, { query, result: resultFilter, sort: sortBy }),
    [query, resultFilter, sortBy],
  );

  const parsed = useMemo(() => safeLoadPgn(selected.pgn), [selected.pgn]);
  const fens = parsed.ok ? parsed.fens : ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'];
  const moves = parsed.ok ? parsed.moves : [];
  const currentFen = fens[ply] ?? fens[0];

  useEffect(() => {
    setBoardState({
      fen: currentFen,
      movesSan: moves.slice(0, ply).map((m) => m.san),
      pageLabel: `Ván đấu GM: ${selected.white} vs ${selected.black}`,
    });
  }, [currentFen, moves, ply, selected.white, selected.black, setBoardState]);

  useEffect(() => {
    if (!autoPlaying) return;
    const timer = setInterval(() => {
      setPly((p) => {
        if (p >= fens.length - 1) {
          setAutoPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, 900);
    return () => clearInterval(timer);
  }, [autoPlaying, fens.length]);

  const chooseGame = (g: MasterGame) => {
    setSelected(g);
    setPly(0);
    setAutoPlaying(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Kho Ván Đấu Đại Kiện Tướng</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Xem lại từng nước đi của các kiệt tác kinh điển (Carlsen, Kasparov, Fischer, Tal, Lê Quang Liêm...) và mở phân tích Stockfish ngay.
          </p>
        </div>
        <Link
          href={`/analysis?pgn=${encodeURIComponent(selected.pgn)}`}
          className="cv-btn-primary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
        >
          <Cpu className="w-4 h-4" />
          <span>Phân tích ván này bằng Stockfish</span>
        </Link>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,520px)_1fr] gap-6 items-start">
        <div className="space-y-3">
          <div className="cv-panel rounded-xl p-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-[var(--cv-gold)]">
                {selected.event} ({selected.year}) • {selected.eco}
              </span>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[var(--cv-emerald-soft)] text-[var(--cv-emerald)]">
                {selected.result}
              </span>
            </div>
            <h2 className="font-bold text-base text-[var(--cv-ink)]">{selected.title}</h2>
            <p className="text-xs text-[var(--cv-ink-muted)]">
              Trắng: <strong>{selected.white}</strong> ({selected.whiteElo}) vs Đen:{' '}
              <strong>{selected.black}</strong> ({selected.blackElo})
            </p>
            <p className="text-xs text-[var(--cv-ink)] pt-1">{selected.summaryVi}</p>
          </div>

          <ChessBoard
            fen={currentFen}
            interactive={false}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            lastMove={
              ply > 0 && moves[ply - 1]
                ? { from: moves[ply - 1].from, to: moves[ply - 1].to }
                : null
            }
          />

          <div className="cv-panel rounded-xl p-2 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setPly(0);
                }}
                aria-label="Về đầu ván"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setPly((p) => Math.max(0, p - 1));
                }}
                aria-label="Nước trước"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAutoPlaying((a) => !a)}
                aria-label={autoPlaying ? 'Tạm dừng tự chạy' : 'Tự chạy nước đi'}
                className="cv-btn-primary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                {autoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setPly((p) => Math.min(fens.length - 1, p + 1));
                }}
                aria-label="Nước sau"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoPlaying(false);
                  setPly(fens.length - 1);
                }}
                aria-label="Đến cuối ván"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>
            <span className="font-mono text-xs tabular-nums text-[var(--cv-ink-muted)] pr-2">
              Nước {ply} / {fens.length - 1}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="cv-panel rounded-2xl p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cv-ink-muted)] mb-2">
              Biên bản ván đấu
            </h3>
            <MoveList
              moves={moves.map((m, idx) => ({ san: m.san, ply: idx + 1 }))}
              currentPly={ply}
              onSelectPly={(nextPly) => {
                setAutoPlaying(false);
                setPly(nextPly);
              }}
              maxHeightClass="max-h-[200px]"
            />
          </div>

          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cv-ink-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm Carlsen, Lê Quang Liêm, Kasparov..."
                  className="cv-panel-subtle w-full h-10 pl-8 pr-3 rounded-xl text-xs text-[var(--cv-ink)]"
                />
              </div>
              <select
                aria-label="Lọc kết quả"
                value={resultFilter}
                onChange={(e) => setResultFilter(e.target.value)}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="all">Mọi kết quả</option>
                <option value="1-0">Trắng thắng (1-0)</option>
                <option value="0-1">Đen thắng (0-1)</option>
              </select>
              <select
                aria-label="Sắp xếp ván đấu"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as MasterSort)}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="year_desc">Mới nhất trước</option>
                <option value="year_asc">Cổ điển trước</option>
                <option value="elo_desc">Elo cao nhất</option>
                <option value="title_asc">Tên A → Z</option>
              </select>
            </div>

            <div className="max-h-[320px] overflow-y-auto space-y-2 pr-1">
              {filtered.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => chooseGame(g)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer card-virtual ${
                    selected.id === g.id
                      ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)]'
                      : 'bg-[var(--cv-surface-2)]/70 border-[var(--cv-border)] hover:border-[var(--cv-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-[var(--cv-ink)] flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-[var(--cv-gold)] shrink-0" />
                      <span>{g.title}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--cv-gold)] tabular-nums shrink-0">
                      {g.year}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--cv-ink-muted)] mt-1">
                    {g.white} vs {g.black} • {g.opening} ({g.result})
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
