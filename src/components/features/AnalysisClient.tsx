'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Chess, DEFAULT_POSITION, type PieceSymbol, type Square } from 'chess.js';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlipVertical2,
  RotateCcw,
  Copy,
  Upload,
  AlertTriangle,
  Database,
} from 'lucide-react';
import { ChessBoard, type BoardArrow } from '@/components/board/ChessBoard';
import { EvalBar } from '@/components/board/EvalBar';
import { MoveList, type DisplayMove } from '@/components/board/MoveList';
import { useChessEngine } from '@/hooks/useChessEngine';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useToast } from '@/components/ui/ToastProvider';
import { countPieces, safeCreateGame } from '@/lib/chess/rules';
import { safeLoadPgn, uciLineToSan, uciToMoveParts } from '@/lib/chess/notation';
import { formatEvalScore } from '@/lib/chess/classifier';
import { matchOpeningFromSanHistory } from '@/data/openings-tree';
import { playChessSound } from '@/lib/chess/sound';
import type { EngineEval } from '@/lib/engine/types';

interface TablebaseData {
  available: boolean;
  pieces: number;
  category?: string;
  dtm?: number | null;
  dtz?: number | null;
  reason?: string;
  moves: Array<{ uci: string; san: string; category: string; dtm: number | null; dtz: number | null }>;
}

const SAMPLE_ENDGAME_FEN = '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1';

export function AnalysisClient() {
  const searchParams = useSearchParams();
  const { progress } = useLocalProgress();
  const { analyze, stop } = useChessEngine();
  const { setBoardState } = useBoardContext();
  const { pushToast } = useToast();

  const [fens, setFens] = useState<string[]>([DEFAULT_POSITION]);
  const [movesSan, setMovesSan] = useState<string[]>([]);
  const [currentPly, setCurrentPly] = useState(0);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [engineEnabled, setEngineEnabled] = useState(true);
  const [evalLines, setEvalLines] = useState<EngineEval[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  const [fenInput, setFenInput] = useState(DEFAULT_POSITION);
  const [pgnInput, setPgnInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [tablebase, setTablebase] = useState<TablebaseData | null>(null);

  // Load initial URL ?pgn=... or ?fen=... safely (Review Focus #1)
  useEffect(() => {
    const qPgn = searchParams.get('pgn');
    const qFen = searchParams.get('fen');
    if (qPgn) {
      const parsed = safeLoadPgn(qPgn);
      if (parsed.ok) {
        setFens(parsed.fens);
        setMovesSan(parsed.moves.map((m) => m.san));
        setCurrentPly(parsed.fens.length - 1);
        setPgnInput(qPgn);
        setImportError(null);
      } else {
        setImportError(parsed.error);
      }
    } else if (qFen) {
      const created = safeCreateGame(qFen);
      if (created.ok) {
        const cleanFen = created.game.fen();
        setFens([cleanFen]);
        setMovesSan([]);
        setCurrentPly(0);
        setFenInput(cleanFen);
        setImportError(null);
      } else {
        setImportError(created.error);
      }
    }
  }, [searchParams]);

  const currentFen = fens[currentPly] ?? DEFAULT_POSITION;
  const pieceCount = useMemo(() => countPieces(currentFen), [currentFen]);
  const opening = useMemo(() => matchOpeningFromSanHistory(movesSan.slice(0, currentPly)), [movesSan, currentPly]);

  useEffect(() => {
    setFenInput(currentFen);
  }, [currentFen]);

  // Trigger Stockfish analysis whenever currentFen changes
  useEffect(() => {
    if (!engineEnabled) {
      stop();
      setAnalyzing(false);
      return;
    }

    let cancelled = false;
    setAnalyzing(true);
    const timer = setTimeout(() => {
      void analyze(currentFen, {
        depth: 14,
        multipv: 3,
        onUpdate: (lines) => {
          if (!cancelled) setEvalLines(lines);
        },
      }).then((finalLines) => {
        if (!cancelled) {
          setEvalLines(finalLines);
          setAnalyzing(false);
        }
      });
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop();
    };
  }, [currentFen, engineEnabled, analyze, stop]);

  // Share active board state with AI Coach
  useEffect(() => {
    const top = evalLines[0];
    setBoardState({
      fen: currentFen,
      movesSan: movesSan.slice(0, currentPly),
      lastEvalCp: top?.scoreCp ?? null,
      bestMoveUci: top?.bestMove ?? null,
      pageLabel: 'Bàn cờ phân tích Stockfish',
    });
  }, [currentFen, movesSan, currentPly, evalLines, setBoardState]);

  // Query Syzygy Tablebase automatically when <= 7 pieces remain
  useEffect(() => {
    if (pieceCount > 7) {
      setTablebase(null);
      return;
    }
    let cancelled = false;
    void fetch(`/api/chess/tablebase?fen=${encodeURIComponent(currentFen)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: TablebaseData | null) => {
        if (!cancelled && data) setTablebase(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentFen, pieceCount]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') setCurrentPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setCurrentPly((p) => Math.min(fens.length - 1, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fens.length]);

  const handleBoardMove = (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) => {
    const chess = new Chess(currentFen);
    let moved = null;
    try {
      moved = chess.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!moved) return false;

    const nextFens = [...fens.slice(0, currentPly + 1), chess.fen()];
    const nextMoves = [...movesSan.slice(0, currentPly), moved.san];
    setFens(nextFens);
    setMovesSan(nextMoves);
    setCurrentPly(nextFens.length - 1);
    setImportError(null);
    playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
    return true;
  };

  const applyFenImport = () => {
    const created = safeCreateGame(fenInput);
    if (!created.ok) {
      setImportError(created.error);
      return;
    }
    setImportError(null);
    setFens([created.game.fen()]);
    setMovesSan([]);
    setCurrentPly(0);
    pushToast('Đã nạp thế cờ FEN thành công.', 'success');
  };

  const applyPgnImport = () => {
    const parsed = safeLoadPgn(pgnInput);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return;
    }
    setImportError(null);
    setFens(parsed.fens);
    setMovesSan(parsed.moves.map((m) => m.san));
    setCurrentPly(parsed.fens.length - 1);
    pushToast(`Đã nạp PGN (${parsed.moves.length} nước đi).`, 'success');
  };

  const topEval = evalLines[0];
  const bestMoveArrows: BoardArrow[] = useMemo(() => {
    if (!engineEnabled || !topEval?.bestMove) return [];
    const parts = uciToMoveParts(topEval.bestMove);
    if (!parts) return [];
    return [{ from: parts.from as Square, to: parts.to as Square, color: 'rgba(16, 185, 129, 0.88)' }];
  }, [engineEnabled, topEval]);

  const displayMoves: DisplayMove[] = movesSan.map((san, idx) => ({ san, ply: idx + 1 }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Bàn Cờ Phân Tích Stockfish
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            {opening ? `${opening.eco} — ${opening.nameVi}` : 'Đánh giá thời gian thực MultiPV Top 3, nhập/xuất FEN & PGN và tự động tra Syzygy Tablebase ≤ 7 quân.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEngineEnabled((e) => !e)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
              engineEnabled ? 'cv-btn-primary' : 'cv-btn-secondary'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Stockfish: {engineEnabled ? 'BẬT' : 'TẮT'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFens([SAMPLE_ENDGAME_FEN]);
              setMovesSan([]);
              setCurrentPly(0);
              setImportError(null);
            }}
            className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
          >
            Thử tàn cuộc Tablebase
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,580px)_1fr] gap-6 items-start">
        {/* Left: Eval Bar + Board + Stepper */}
        <div className="space-y-3">
          <div className="flex gap-2.5 items-stretch">
            <EvalBar
              scoreCp={topEval?.scoreCp ?? 0}
              mate={topEval?.mate ?? null}
              orientation={orientation}
              depth={topEval?.depth}
            />
            <div className="flex-1 min-w-0">
              <ChessBoard
                fen={currentFen}
                orientation={orientation}
                theme={progress.boardTheme}
                showCoordinates={progress.showCoordinates}
                arrows={bestMoveArrows}
                onMove={handleBoardMove}
              />
            </div>
          </div>

          <div className="cv-panel rounded-xl p-2 flex items-center justify-between gap-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPly(0)}
                disabled={currentPly === 0}
                aria-label="Về nước đầu"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly((p) => Math.max(0, p - 1))}
                disabled={currentPly === 0}
                aria-label="Lùi 1 nước"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly((p) => Math.min(fens.length - 1, p + 1))}
                disabled={currentPly >= fens.length - 1}
                aria-label="Tiến 1 nước"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPly(fens.length - 1)}
                disabled={currentPly >= fens.length - 1}
                aria-label="Đến nước cuối"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                aria-label="Xoay bàn cờ"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <FlipVertical2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFens([DEFAULT_POSITION]);
                  setMovesSan([]);
                  setCurrentPly(0);
                  setImportError(null);
                }}
                aria-label="Đặt lại bàn cờ"
                className="cv-btn-secondary w-11 h-11 rounded-lg flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: MultiPV Engine Lines + Tablebase + Moves + FEN/PGN */}
        <div className="space-y-4">
          {/* Engine Lines */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[var(--cv-emerald)]" />
                <span>Phân tích Stockfish (Top 3 nhánh)</span>
              </h2>
              <span className="font-mono text-xs text-[var(--cv-ink-muted)] tabular-nums">
                {analyzing ? 'Đang tính...' : topEval ? `Độ sâu ${topEval.depth}` : 'Sẵn sàng'}
              </span>
            </div>

            {evalLines.length === 0 ? (
              <p className="text-xs text-[var(--cv-ink-muted)]">
                {engineEnabled ? 'Đang khởi chạy Stockfish WASM...' : 'Bật Stockfish để xem phân tích chi tiết.'}
              </p>
            ) : (
              <div className="space-y-2">
                {evalLines.map((line) => {
                  const sanMoves = uciLineToSan(currentFen, line.pv, 6);
                  return (
                    <button
                      key={line.multipv}
                      type="button"
                      onClick={() => {
                        const parts = uciToMoveParts(line.bestMove);
                        if (parts) {
                          handleBoardMove(
                            parts.from as Square,
                            parts.to as Square,
                            parts.promotion as Exclude<PieceSymbol, 'p' | 'k'> | undefined,
                          );
                        }
                      }}
                      className="w-full text-left cv-panel-subtle rounded-xl px-3 py-2 hover:border-[var(--cv-emerald)] transition-colors flex items-center gap-3 cursor-pointer"
                    >
                      <span className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded bg-[var(--cv-surface)] text-[var(--cv-gold)] shrink-0">
                        {formatEvalScore(line.scoreCp, line.mate)}
                      </span>
                      <span className="font-mono text-xs text-[var(--cv-ink)] truncate">
                        {sanMoves.join(' ') || line.bestMove}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Automatic Syzygy Endgame Tablebase */}
          {pieceCount <= 7 && (
            <div className="cv-panel rounded-2xl p-4 space-y-2.5 border-[var(--cv-info)]/50">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm flex items-center gap-2 text-[var(--cv-info)]">
                  <Database className="w-4 h-4" />
                  <span>Syzygy Endgame Tablebase ({pieceCount} quân)</span>
                </h2>
                {tablebase?.category && (
                  <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-[var(--cv-info-soft)] text-[var(--cv-info)]">
                    {tablebase.category}
                  </span>
                )}
              </div>
              {tablebase?.available && tablebase.moves.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {tablebase.moves.map((m) => (
                    <button
                      key={m.uci}
                      type="button"
                      onClick={() => {
                        const parts = uciToMoveParts(m.uci);
                        if (parts) handleBoardMove(parts.from as Square, parts.to as Square, parts.promotion as Exclude<PieceSymbol, 'p' | 'k'> | undefined);
                      }}
                      className="cv-panel-subtle px-2.5 py-1.5 rounded-lg font-mono text-xs hover:border-[var(--cv-emerald)] cursor-pointer"
                    >
                      <strong>{m.san}</strong> <span className="text-[var(--cv-ink-muted)]">({m.category})</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--cv-ink-muted)]">
                  {tablebase?.reason || 'Đang truy vấn cơ sở dữ liệu tàn cuộc Syzygy...'}
                </p>
              )}
            </div>
          )}

          {/* Move List */}
          <div className="cv-panel rounded-2xl p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--cv-ink-muted)] mb-2">
              Danh sách nước đi ({movesSan.length})
            </h2>
            <MoveList moves={displayMoves} currentPly={currentPly} onSelectPly={setCurrentPly} maxHeightClass="max-h-[180px]" />
          </div>

          {/* FEN & PGN Import/Export */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            {importError && (
              <div
                role="alert"
                className="rounded-xl p-3 text-xs flex items-start gap-2 bg-[var(--cv-danger-soft)] text-[var(--cv-danger)]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{importError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="cv-fen-input" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
                Chuỗi FEN hiện tại
              </label>
              <div className="flex gap-2">
                <input
                  id="cv-fen-input"
                  type="text"
                  value={fenInput}
                  onChange={(e) => setFenInput(e.target.value)}
                  className="cv-panel-subtle flex-1 h-10 px-3 rounded-xl font-mono text-xs text-[var(--cv-ink)]"
                />
                <button
                  type="button"
                  onClick={applyFenImport}
                  className="cv-btn-primary px-3.5 h-10 rounded-xl text-xs cursor-pointer"
                >
                  Nạp FEN
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(currentFen);
                      pushToast('Đã sao chép FEN.', 'success');
                    } catch {
                      pushToast('Không thể sao chép FEN.', 'error');
                    }
                  }}
                  aria-label="Sao chép FEN"
                  className="cv-btn-secondary w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cv-pgn-input" className="text-xs font-medium text-[var(--cv-ink-muted)] block">
                Nhập biên bản PGN
              </label>
              <textarea
                id="cv-pgn-input"
                rows={3}
                value={pgnInput}
                onChange={(e) => setPgnInput(e.target.value)}
                placeholder="Ví dụ: 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6..."
                className="cv-panel-subtle w-full p-3 rounded-xl font-mono text-xs text-[var(--cv-ink)]"
              />
              <button
                type="button"
                onClick={applyPgnImport}
                className="cv-btn-secondary px-4 py-2 rounded-xl text-xs min-h-[40px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Nạp &amp; Phân tích PGN</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
