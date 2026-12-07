'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { PieceSymbol, Square } from 'chess.js';
import {
  Flame,
  Lightbulb,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Cpu,
  Timer,
  Trophy,
  Search,
  Sparkles,
} from 'lucide-react';
import { ChessBoard } from '@/components/board/ChessBoard';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useAuth } from '@/hooks/useAuth';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useToast } from '@/components/ui/ToastProvider';
import {
  CURATED_PUZZLES,
  PUZZLE_THEME_LABELS,
  type ChessPuzzleItem,
  type PuzzleTheme,
} from '@/data/puzzles';
import {
  evaluatePuzzleAttempt,
  filterAndSortPuzzles,
  type PuzzleSort,
} from '@/lib/chess/puzzle-logic';
import { playChessSound } from '@/lib/chess/sound';

type PuzzleTab = 'daily' | 'library' | 'rush';

export function PuzzlesClient() {
  const { user } = useAuth();
  const { progress, markPuzzleSolved, updateBestScores } = useLocalProgress();
  const { setBoardState } = useBoardContext();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<PuzzleTab>('daily');
  const [dailyPuzzle, setDailyPuzzle] = useState<ChessPuzzleItem>(CURATED_PUZZLES[0]);
  const [dailySource, setDailySource] = useState('Đang tải Lichess Daily...');

  const [themeFilter, setThemeFilter] = useState<PuzzleTheme | 'all'>('all');
  const [sortBy, setSortBy] = useState<PuzzleSort>('elo_asc');
  const [search, setSearch] = useState('');

  const [activePuzzle, setActivePuzzle] = useState<ChessPuzzleItem>(CURATED_PUZZLES[0]);
  const [currentFen, setCurrentFen] = useState(CURATED_PUZZLES[0].fen);
  const [stepIdx, setStepIdx] = useState(0);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hintSquares, setHintSquares] = useState<Square[]>([]);
  const [status, setStatus] = useState<'playing' | 'wrong' | 'solved'>('playing');

  // Puzzle Rush 3-minute survival state
  const [rushActive, setRushActive] = useState(false);
  const [rushSeconds, setRushSeconds] = useState(180);
  const [rushScore, setRushScore] = useState(0);
  const [rushStrikes, setRushStrikes] = useState(0);
  const [rushQueueIdx, setRushQueueIdx] = useState(0);

  const solvedSet = useMemo(() => new Set(progress.solvedPuzzles), [progress.solvedPuzzles]);

  const rushOrder = useMemo(
    () => [...CURATED_PUZZLES].sort((a, b) => a.rating - b.rating),
    [],
  );

  const filteredLibrary = useMemo(
    () =>
      filterAndSortPuzzles(CURATED_PUZZLES, {
        theme: themeFilter,
        search,
        sort: sortBy,
        solvedIds: solvedSet,
      }),
    [themeFilter, search, sortBy, solvedSet],
  );

  const loadPuzzle = (p: ChessPuzzleItem) => {
    setActivePuzzle(p);
    setCurrentFen(p.fen);
    setStepIdx(0);
    setLastMove(null);
    setHintSquares([]);
    setStatus('playing');
  };

  const activeTabRef = useRef<PuzzleTab>('daily');
  const rushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rushScoreRef = useRef(0);

  useEffect(() => {
    activeTabRef.current = tab;
    if (tab !== 'rush' && rushTimerRef.current) {
      clearTimeout(rushTimerRef.current);
      rushTimerRef.current = null;
    }
  }, [tab]);

  useEffect(() => {
    rushScoreRef.current = rushScore;
  }, [rushScore]);

  useEffect(() => {
    return () => {
      if (rushTimerRef.current) clearTimeout(rushTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/chess/daily-puzzle')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { source?: string; puzzle?: ChessPuzzleItem } | null) => {
        if (cancelled || !d?.puzzle) return;
        setDailyPuzzle(d.puzzle);
        setDailySource(d.source || 'Lichess Daily');
        if (activeTabRef.current === 'daily') {
          loadPuzzle(d.puzzle);
        }
      })
      .catch(() => {
        if (!cancelled) setDailySource('ChessVerse Archive');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setBoardState({
      fen: currentFen,
      movesSan: [],
      pageLabel: `Giải đố: ${activePuzzle.title}`,
    });
  }, [currentFen, activePuzzle.title, setBoardState]);

  // Rush countdown timer (stable 1s interval — never resets on score changes)
  useEffect(() => {
    if (!rushActive) return;
    const timer = setInterval(() => {
      setRushSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [rushActive]);

  useEffect(() => {
    if (!rushActive || rushSeconds > 0) return;
    setRushActive(false);
    if (rushTimerRef.current) {
      clearTimeout(rushTimerRef.current);
      rushTimerRef.current = null;
    }
    const finalScore = rushScoreRef.current;
    updateBestScores({ puzzleRushBest: finalScore });
    pushToast(`Hết giờ Puzzle Rush! Bạn giải đúng ${finalScore} câu.`, 'info');
  }, [rushActive, rushSeconds, pushToast, updateBestScores]);

  const startRush = () => {
    setTab('rush');
    setRushActive(true);
    setRushSeconds(180);
    setRushScore(0);
    setRushStrikes(0);
    setRushQueueIdx(0);
    loadPuzzle(rushOrder[0]);
  };

  const persistSolved = (puzzle: ChessPuzzleItem) => {
    markPuzzleSolved(puzzle.id, 12);
    if (user) {
      void fetch('/api/account/puzzles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          puzzleId: puzzle.id,
          solved: true,
          rating: puzzle.rating,
          theme: puzzle.theme,
          ratingDelta: 12,
        }),
      }).catch(() => {});
    }
  };

  const handleMove = (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
    if (status === 'solved') return false;
    const playedUci = `${from}${to}${promotion ?? ''}`;
    const result = evaluatePuzzleAttempt(currentFen, activePuzzle.solutionUci, stepIdx, playedUci);

    if (result.status === 'wrong') {
      playChessSound('illegal', progress.soundEnabled);
      setStatus('wrong');

      if (tab === 'rush' && rushActive) {
        const nextStrikes = rushStrikes + 1;
        setRushStrikes(nextStrikes);
        if (nextStrikes >= 3) {
          setRushActive(false);
          updateBestScores({ puzzleRushBest: rushScore });
          pushToast(`Puzzle Rush kết thúc (3 lỗi)! Điểm của bạn: ${rushScore}.`, 'error');
        } else {
          const nextIdx = (rushQueueIdx + 1) % rushOrder.length;
          setRushQueueIdx(nextIdx);
          if (rushTimerRef.current) clearTimeout(rushTimerRef.current);
          rushTimerRef.current = setTimeout(() => {
            if (activeTabRef.current === 'rush') loadPuzzle(rushOrder[nextIdx]);
          }, 450);
        }
      }
      return false;
    }

    playChessSound(result.status === 'solved' ? 'end' : 'move', progress.soundEnabled);
    setCurrentFen(result.fen);
    setStepIdx(result.nextIndex);
    setHintSquares([]);
    if (result.lastMove) {
      setLastMove({ from: result.lastMove.from as Square, to: result.lastMove.to as Square });
    }

    if (result.status === 'solved') {
      setStatus('solved');
      persistSolved(activePuzzle);

      if (tab === 'rush' && rushActive) {
        const nextScore = rushScore + 1;
        setRushScore(nextScore);
        updateBestScores({ puzzleRushBest: nextScore });
        if (user) {
          void fetch('/api/account/preferences', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ puzzleRushBest: nextScore }),
          }).catch(() => {});
        }
        const nextIdx = (rushQueueIdx + 1) % rushOrder.length;
        setRushQueueIdx(nextIdx);
        if (rushTimerRef.current) clearTimeout(rushTimerRef.current);
        rushTimerRef.current = setTimeout(() => {
          if (activeTabRef.current === 'rush') loadPuzzle(rushOrder[nextIdx]);
        }, 420);
      } else {
        pushToast('Chính xác! Bạn đã giải xong câu đố.', 'success');
      }
    } else {
      setStatus('playing');
    }

    return true;
  };

  const showHint = () => {
    const expected = activePuzzle.solutionUci[stepIdx];
    if (!expected) return;
    setHintSquares([expected.slice(0, 2) as Square]);
    pushToast(activePuzzle.hintVi, 'info');
  };

  const turnColor = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">Giải Đố Chiến Thuật</h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            Daily Puzzle từ Lichess thật, 24+ bài chiến thuật phân loại Elo và chế độ Puzzle Rush 3 phút.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <div className="cv-panel-subtle px-3 py-2 rounded-xl flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-[var(--cv-gold)]" />
            <span>Puzzle Elo: <strong>{progress.puzzleRating}</strong></span>
          </div>
          <div className="cv-panel-subtle px-3 py-2 rounded-xl flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-[var(--cv-emerald)]" />
            <span>Rush Kỷ lục: <strong>{progress.puzzleRushBest}</strong></span>
          </div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('daily');
            setRushActive(false);
            loadPuzzle(dailyPuzzle);
          }}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] cursor-pointer inline-flex items-center gap-2 ${
            tab === 'daily' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Câu Đố Hôm Nay</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('library');
            setRushActive(false);
          }}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] cursor-pointer inline-flex items-center gap-2 ${
            tab === 'library' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>Kho Chiến Thuật ({CURATED_PUZZLES.length})</span>
        </button>
        <button
          type="button"
          onClick={startRush}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] cursor-pointer inline-flex items-center gap-2 ${
            tab === 'rush' ? 'cv-btn-primary' : 'cv-btn-secondary'
          }`}
        >
          <Timer className="w-4 h-4 text-[var(--cv-gold)]" />
          <span>Puzzle Rush 3 Phút</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,540px)_1fr] gap-6 items-start">
        {/* Interactive Puzzle Board */}
        <div className="space-y-3">
          <div className="cv-panel rounded-xl px-4 py-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-sm text-[var(--cv-ink)]">{activePuzzle.title}</h2>
              <p className="text-xs text-[var(--cv-ink-muted)]">
                {tab === 'daily' ? dailySource : activePuzzle.themeVi} • Lượt{' '}
                <strong className="text-[var(--cv-ink)]">{turnColor === 'w' ? 'Quân Trắng' : 'Quân Đen'}</strong> đi
              </p>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-lg bg-[var(--cv-gold-soft)] text-[var(--cv-gold)]">
              Elo {activePuzzle.rating}
            </span>
          </div>

          <ChessBoard
            fen={currentFen}
            orientation={activePuzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w'}
            interactive={status !== 'solved' && (tab !== 'rush' || rushActive)}
            theme={progress.boardTheme}
            showCoordinates={progress.showCoordinates}
            lastMove={lastMove}
            hintSquares={hintSquares}
            onMove={handleMove}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={showHint}
              disabled={status === 'solved'}
              className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <Lightbulb className="w-4 h-4 text-[var(--cv-gold)]" />
              <span>Gợi ý nước đi</span>
            </button>
            <button
              type="button"
              onClick={() => loadPuzzle(activePuzzle)}
              className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Thử lại câu này</span>
            </button>
            <Link
              href={`/analysis?fen=${encodeURIComponent(activePuzzle.fen)}`}
              className="cv-btn-secondary px-4 py-2.5 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
            >
              <Cpu className="w-4 h-4 text-[var(--cv-emerald)]" />
              <span>Phân tích Stockfish</span>
            </Link>
          </div>
        </div>

        {/* Right Column: Feedback / Rush HUD / Library */}
        <div className="space-y-4">
          {/* Status Card */}
          <div className="cv-panel rounded-2xl p-4 space-y-2.5">
            {status === 'playing' && (
              <p className="text-sm text-[var(--cv-ink)]">
                Tìm nước đi tối ưu nhất cho <strong>{turnColor === 'w' ? 'Trắng' : 'Đen'}</strong> trên bàn cờ.
              </p>
            )}
            {status === 'wrong' && (
              <div className="flex items-start gap-2.5 text-sm text-[var(--cv-danger)]">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Chưa chính xác!</div>
                  <p className="text-xs text-[var(--cv-ink-muted)] mt-0.5">
                    Hãy kiểm tra các nước chiếu, ăn quân hoặc bấm Gợi ý để xem manh mối.
                  </p>
                </div>
              </div>
            )}
            {status === 'solved' && (
              <div className="flex items-start gap-2.5 text-sm text-[var(--cv-emerald)]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Xuất sắc — Đã giải chính xác!</div>
                  <p className="text-xs text-[var(--cv-ink)] mt-1 leading-relaxed">
                    {activePuzzle.explanationVi}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Puzzle Rush HUD */}
          {tab === 'rush' && (
            <div className="cv-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">Puzzle Rush — Sinh tồn 3 phút</h3>
                <span className="font-mono text-2xl font-bold tabular-nums text-[var(--cv-gold)]">
                  {Math.floor(rushSeconds / 60)}:{(rushSeconds % 60).toString().padStart(2, '0')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="cv-panel-subtle rounded-xl p-3 text-center">
                  <div className="text-xs text-[var(--cv-ink-muted)]">Điểm hiện tại</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-[var(--cv-emerald)]">
                    {rushScore}
                  </div>
                </div>
                <div className="cv-panel-subtle rounded-xl p-3 text-center">
                  <div className="text-xs text-[var(--cv-ink-muted)]">Lượt sai còn lại</div>
                  <div className="font-mono text-2xl font-bold tabular-nums text-[var(--cv-danger)]">
                    {Math.max(0, 3 - rushStrikes)} / 3
                  </div>
                </div>
              </div>
              {!rushActive && (
                <button
                  type="button"
                  onClick={startRush}
                  className="cv-btn-primary w-full min-h-[44px] rounded-xl text-sm cursor-pointer"
                >
                  Chơi lại Puzzle Rush
                </button>
              )}
            </div>
          )}

          {/* Filterable & Sortable Tactics Library */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm bài giải đố..."
                className="cv-panel-subtle flex-1 min-w-[160px] h-10 px-3 rounded-xl text-xs text-[var(--cv-ink)] placeholder:text-[var(--cv-ink-muted)]"
              />
              <select
                aria-label="Lọc chủ đề giải đố"
                value={themeFilter}
                onChange={(e) => setThemeFilter(e.target.value as PuzzleTheme | 'all')}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                {(Object.keys(PUZZLE_THEME_LABELS) as Array<PuzzleTheme | 'all'>).map((k) => (
                  <option key={k} value={k}>
                    {PUZZLE_THEME_LABELS[k]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Sắp xếp câu đố"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PuzzleSort)}
                className="cv-panel-subtle h-10 px-2.5 rounded-xl text-xs text-[var(--cv-ink)] cursor-pointer"
              >
                <option value="elo_asc">Elo: Dễ → Khó</option>
                <option value="elo_desc">Elo: Khó → Dễ</option>
                <option value="unsolved_first">Chưa giải trước</option>
                <option value="title">Tên A → Z</option>
              </select>
            </div>

            <div className="max-h-[360px] overflow-y-auto space-y-1.5 pr-1">
              {filteredLibrary.map((p) => {
                const isDone = solvedSet.has(p.id);
                const isSelected = activePuzzle.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTab('library');
                      setRushActive(false);
                      loadPuzzle(p);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer card-virtual ${
                      isSelected
                        ? 'bg-[var(--cv-emerald-soft)] border-[var(--cv-emerald)]'
                        : 'bg-[var(--cv-surface-2)]/70 border-[var(--cv-border)] hover:border-[var(--cv-border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--cv-ink)] truncate flex items-center gap-1.5">
                        {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cv-emerald)] shrink-0" />}
                        <span>{p.title}</span>
                      </div>
                      <div className="text-[11px] text-[var(--cv-ink-muted)]">{p.themeVi}</div>
                    </div>
                    <span className="font-mono font-bold tabular-nums text-[var(--cv-gold)] shrink-0">
                      {p.rating}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
