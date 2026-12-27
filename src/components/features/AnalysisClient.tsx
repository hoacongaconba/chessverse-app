'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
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
  Sparkles,
  Square as StopIcon,
  Radar,
  Archive,
  Focus,
  Target,
  PenSquare,
  CheckCircle2,
} from 'lucide-react';
import { ChessBoard, type BoardArrow } from '@/components/board/ChessBoard';
import { EvalBar } from '@/components/board/EvalBar';
import { MoveList, type DisplayMove } from '@/components/board/MoveList';
import { useChessEngine } from '@/hooks/useChessEngine';
import { useLocalProgress } from '@/hooks/useLocalProgress';
import { useAuth } from '@/hooks/useAuth';
import { useBoardContext } from '@/hooks/useBoardContext';
import { useZenMode } from '@/hooks/useZenMode';
import { useToast } from '@/components/ui/ToastProvider';
import { countPieces, safeCreateGame } from '@/lib/chess/rules';
import { safeLoadPgn, uciLineToSan, uciToMoveParts } from '@/lib/chess/notation';
import {
  MOVE_QUALITY_META,
  MOVE_QUALITY_ORDER,
  classifyEvaluatedMove,
  evalToWhiteWinPercent,
  formatEvalScore,
  summarizeGameReview,
  type AnalyzedMove,
  type MoveQuality,
} from '@/lib/chess/classifier';
import { createBlunderCard, type BlunderQuality } from '@/lib/chess/blunder-vault';
import { analyzeThreatRadar, buildNullMoveFen } from '@/lib/chess/threat-radar';
import { findBestMoveFallback } from '@/lib/engine/minimax';
import { OPENINGS_TREE, matchOpeningFromSanHistory } from '@/data/openings-tree';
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

interface MoveStep {
  san: string;
  uci: string;
  from: Square;
  to: Square;
  color: 'w' | 'b';
}

const SAMPLE_ENDGAME_FEN = '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1';

// Paul Morphy's Opera Game (1858) — showcases Book, Mistakes/Blunders, and Brilliant Queen/Rook sacrifices
const SAMPLE_REVIEW_PGN = `[Event "Ván Opera kinh điển (Thí Hậu Thiên tài)"]
[White "Paul Morphy"]
[Black "Công tước Karl"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#`;

function isOpeningBookPrefix(sans: string[]): boolean {
  if (sans.length === 0 || sans.length > 12) return false;
  return OPENINGS_TREE.some(
    (op) =>
      op.movesSan.length >= sans.length &&
      sans.every((san, idx) => op.movesSan[idx] === san),
  );
}

export function AnalysisClient() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { progress, saveBlunderCards } = useLocalProgress();
  const { analyze, stop } = useChessEngine();
  const { setBoardState } = useBoardContext();
  const { zen, toggleZen } = useZenMode();
  const { pushToast } = useToast();

  const [fens, setFens] = useState<string[]>([DEFAULT_POSITION]);
  const [moves, setMoves] = useState<MoveStep[]>([]);
  const [currentPly, setCurrentPly] = useState(0);
  const [orientation, setOrientation] = useState<'w' | 'b'>('w');
  const [engineEnabled, setEngineEnabled] = useState(true);
  const [radarEnabled, setRadarEnabled] = useState(false);
  const [evalLines, setEvalLines] = useState<EngineEval[]>([]);
  const [analyzing, setAnalyzing] = useState(false);

  // Retry Mistakes interactive drill state
  const [retryActive, setRetryActive] = useState(false);
  const [retryIndex, setRetryIndex] = useState(0);
  const [retrySolved, setRetrySolved] = useState(false);
  const [retryReveal, setRetryReveal] = useState(false);

  // Full Game Review & Per-Ply Classification state
  const [reviewMap, setReviewMap] = useState<Record<number, AnalyzedMove>>({});
  const [plyEvalCache, setPlyEvalCache] = useState<Record<number, { top: EngineEval; secondCp: number | null }>>({});
  const [reviewingGame, setReviewingGame] = useState(false);
  const [reviewProgress, setReviewProgress] = useState<{ done: number; total: number } | null>(null);
  const reviewCancelRef = useRef(false);

  const [fenInput, setFenInput] = useState(DEFAULT_POSITION);
  const [pgnInput, setPgnInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [tablebase, setTablebase] = useState<TablebaseData | null>(null);

  const movesSan = useMemo(() => moves.map((m) => m.san), [moves]);

  const loadParsedGame = useCallback((pgn: string): { fens: string[]; moves: MoveStep[] } | null => {
    const parsed = safeLoadPgn(pgn);
    if (!parsed.ok) {
      setImportError(parsed.error);
      return null;
    }
    const steps: MoveStep[] = parsed.moves.map((m) => ({
      san: m.san,
      uci: `${m.from}${m.to}${m.promotion ?? ''}`,
      from: m.from,
      to: m.to,
      color: m.color,
    }));
    reviewCancelRef.current = true;
    setReviewingGame(false);
    setReviewProgress(null);
    setReviewMap({});
    setPlyEvalCache({});
    setFens(parsed.fens);
    setMoves(steps);
    setCurrentPly(parsed.fens.length - 1);
    setPgnInput(pgn);
    setImportError(null);
    return { fens: parsed.fens, moves: steps };
  }, []);

  // Load initial URL ?pgn=... or ?fen=... safely
  useEffect(() => {
    const qPgn = searchParams.get('pgn');
    const qFen = searchParams.get('fen');
    if (qPgn) {
      loadParsedGame(qPgn);
    } else if (qFen) {
      const created = safeCreateGame(qFen);
      if (created.ok) {
        const cleanFen = created.game.fen();
        setFens([cleanFen]);
        setMoves([]);
        setReviewMap({});
        setPlyEvalCache({});
        setCurrentPly(0);
        setFenInput(cleanFen);
        setImportError(null);
      } else {
        setImportError(created.error);
      }
    }
  }, [searchParams, loadParsedGame]);

  const currentFen = fens[currentPly] ?? DEFAULT_POSITION;
  const pieceCount = useMemo(() => countPieces(currentFen), [currentFen]);
  const opening = useMemo(() => matchOpeningFromSanHistory(movesSan.slice(0, currentPly)), [movesSan, currentPly]);

  useEffect(() => {
    setFenInput(currentFen);
  }, [currentFen]);

  // Run full game review across every ply using Stockfish MultiPV 2
  const runFullGameReview = useCallback(
    async (targetFens?: string[], targetMoves?: MoveStep[]) => {
      const useFens = targetFens ?? fens;
      const useMoves = targetMoves ?? moves;
      if (useMoves.length === 0) {
        pushToast('Hãy đi cờ hoặc nạp PGN trước khi đánh giá toàn ván.', 'info');
        return;
      }

      reviewCancelRef.current = false;
      stop();
      setReviewingGame(true);
      setReviewProgress({ done: 0, total: useMoves.length });

      const evalsByPly: Array<{ top: EngineEval; secondCp: number | null }> = [];
      const nextReviewMap: Record<number, AnalyzedMove> = {};
      const nextCache: Record<number, { top: EngineEval; secondCp: number | null }> = {};

      for (let i = 0; i < useFens.length; i++) {
        if (reviewCancelRef.current) break;

        const fenAtPly = useFens[i];
        const gameAtPly = new Chess(fenAtPly);
        let topEval: EngineEval;
        let secondCp: number | null = null;

        if (gameAtPly.isCheckmate()) {
          const loser = gameAtPly.turn();
          topEval = {
            depth: 12,
            scoreCp: loser === 'b' ? 10000 : -10000,
            mate: loser === 'b' ? 0 : -0,
            bestMove: '',
            pv: [],
            multipv: 1,
            source: 'stockfish',
          };
          // Mate delivered by previous move: positive mate for winner
          topEval.mate = loser === 'b' ? 1 : -1;
        } else if (gameAtPly.isDraw()) {
          topEval = {
            depth: 12,
            scoreCp: 0,
            mate: null,
            bestMove: '',
            pv: [],
            multipv: 1,
            source: 'stockfish',
          };
        } else {
          const lines = await analyze(fenAtPly, { depth: 10, multipv: 2 });
          topEval = lines[0] ?? {
            depth: 1,
            scoreCp: 0,
            mate: null,
            bestMove: '',
            pv: [],
            multipv: 1,
            source: 'fallback',
          };
          secondCp = lines[1]?.scoreCp ?? null;
        }

        if (reviewCancelRef.current) break;

        evalsByPly.push({ top: topEval, secondCp });
        nextCache[i] = { top: topEval, secondCp };

        if (i > 0) {
          const step = useMoves[i - 1];
          const prevEval = evalsByPly[i - 1];
          const bestMoveUci = prevEval.top.bestMove || null;
          const bestMoveSan = bestMoveUci ? uciLineToSan(useFens[i - 1], [bestMoveUci], 1)[0] ?? null : null;
          const isBook =
            useFens[0] === DEFAULT_POSITION &&
            isOpeningBookPrefix(useMoves.slice(0, i).map((m) => m.san));

          const reviewed = classifyEvaluatedMove({
            ply: i,
            san: step.san,
            uci: step.uci,
            from: step.from,
            to: step.to,
            fenBefore: useFens[i - 1],
            fenAfter: fenAtPly,
            moverColor: step.color,
            bestMoveUci,
            bestMoveSan,
            evalBeforeCp: prevEval.top.scoreCp,
            evalBeforeMate: prevEval.top.mate,
            secondBestCp: prevEval.secondCp,
            evalAfterCp: topEval.scoreCp,
            evalAfterMate: topEval.mate,
            isBookMove: isBook,
          });

          nextReviewMap[i] = reviewed;
          setReviewMap({ ...nextReviewMap });
          setReviewProgress({ done: i, total: useMoves.length });
        }
      }

      setPlyEvalCache((prev) => ({ ...prev, ...nextCache }));
      setReviewingGame(false);
      setReviewProgress(null);

      if (!reviewCancelRef.current) {
        pushToast(`Đã hoàn tất đánh giá ${useMoves.length} nước đi!`, 'success');
      }
    },
    [fens, moves, analyze, stop, pushToast],
  );

  // Trigger live Stockfish analysis for currentFen (skipped while full game review is running)
  useEffect(() => {
    if (reviewingGame) return;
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
        if (cancelled) return;
        setEvalLines(finalLines);
        setAnalyzing(false);

        const top = finalLines[0];
        if (!top) return;
        const secondCp = finalLines[1]?.scoreCp ?? null;
        setPlyEvalCache((prev) => {
          const next = { ...prev, [currentPly]: { top, secondCp } };

          // Live auto-classify the move that reached currentPly if we already have ply-1 evaluated
          if (currentPly > 0 && prev[currentPly - 1] && moves[currentPly - 1]) {
            const step = moves[currentPly - 1];
            const beforeEval = prev[currentPly - 1];
            const bestMoveUci = beforeEval.top.bestMove || null;
            const bestMoveSan = bestMoveUci ? uciLineToSan(fens[currentPly - 1], [bestMoveUci], 1)[0] ?? null : null;
            const isBook =
              fens[0] === DEFAULT_POSITION &&
              isOpeningBookPrefix(moves.slice(0, currentPly).map((m) => m.san));

            const classified = classifyEvaluatedMove({
              ply: currentPly,
              san: step.san,
              uci: step.uci,
              from: step.from,
              to: step.to,
              fenBefore: fens[currentPly - 1],
              fenAfter: currentFen,
              moverColor: step.color,
              bestMoveUci,
              bestMoveSan,
              evalBeforeCp: beforeEval.top.scoreCp,
              evalBeforeMate: beforeEval.top.mate,
              secondBestCp: beforeEval.secondCp,
              evalAfterCp: top.scoreCp,
              evalAfterMate: top.mate,
              isBookMove: isBook,
            });

            setReviewMap((rm) => (rm[currentPly] ? rm : { ...rm, [currentPly]: classified }));
          }

          return next;
        });
      });
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop();
    };
  }, [currentFen, currentPly, engineEnabled, reviewingGame, analyze, stop, fens, moves]);

  // Share active board state with AI Coach
  useEffect(() => {
    const top = evalLines[0] ?? plyEvalCache[currentPly]?.top;
    setBoardState({
      fen: currentFen,
      movesSan: movesSan.slice(0, currentPly),
      lastEvalCp: top?.scoreCp ?? null,
      bestMoveUci: top?.bestMove ?? null,
      pageLabel: 'Bàn cờ phân tích Stockfish',
    });
  }, [currentFen, movesSan, currentPly, evalLines, plyEvalCache, setBoardState]);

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

  useEffect(() => {
    return () => {
      reviewCancelRef.current = true;
    };
  }, []);

  const playMoveAtPly = (
    plyIndex: number,
    from: Square,
    to: Square,
    promotion?: Exclude<PieceSymbol, 'p' | 'k'>,
  ) => {
    const baseFen = fens[plyIndex];
    if (!baseFen) return false;
    const chess = new Chess(baseFen);
    let moved = null;
    try {
      moved = chess.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!moved) return false;

    const nextFens = [...fens.slice(0, plyIndex + 1), chess.fen()];
    const nextStep: MoveStep = {
      san: moved.san,
      uci: `${moved.from}${moved.to}${moved.promotion ?? ''}`,
      from: moved.from,
      to: moved.to,
      color: moved.color,
    };
    const nextMoves = [...moves.slice(0, plyIndex), nextStep];

    // Prune stale reviews beyond the branched ply
    setReviewMap((prev) => {
      const cleaned: Record<number, AnalyzedMove> = {};
      for (const [k, v] of Object.entries(prev)) {
        const n = Number(k);
        if (n <= plyIndex) cleaned[n] = v;
      }
      return cleaned;
    });
    setPlyEvalCache((prev) => {
      const cleaned: Record<number, { top: EngineEval; secondCp: number | null }> = {};
      for (const [k, v] of Object.entries(prev)) {
        const n = Number(k);
        if (n <= plyIndex) cleaned[n] = v;
      }
      return cleaned;
    });

    setFens(nextFens);
    setMoves(nextMoves);
    setCurrentPly(nextFens.length - 1);
    setImportError(null);
    playChessSound(moved.captured ? 'capture' : 'move', progress.soundEnabled);
    return true;
  };

  const handleBoardMove = (from: Square, to: Square, promotion?: Exclude<PieceSymbol, 'p' | 'k'>) =>
    playMoveAtPly(currentPly, from, to, promotion);

  const applyFenImport = () => {
    const created = safeCreateGame(fenInput);
    if (!created.ok) {
      setImportError(created.error);
      return;
    }
    reviewCancelRef.current = true;
    setReviewingGame(false);
    setReviewProgress(null);
    setImportError(null);
    setFens([created.game.fen()]);
    setMoves([]);
    setReviewMap({});
    setPlyEvalCache({});
    setCurrentPly(0);
    pushToast('Đã nạp thế cờ FEN thành công.', 'success');
  };

  const applyPgnImport = () => {
    const loaded = loadParsedGame(pgnInput);
    if (loaded) {
      pushToast(`Đã nạp PGN (${loaded.moves.length} nước đi). Bấm "Đánh giá toàn ván" để xem Thiên tài/Sai lầm!`, 'success');
    }
  };

  const topEval = evalLines[0] ?? plyEvalCache[currentPly]?.top;
  const activeMove = currentPly > 0 ? moves[currentPly - 1] : null;
  const activeReview = currentPly > 0 ? reviewMap[currentPly] ?? null : null;

  const reviewedList = useMemo(
    () => Object.values(reviewMap).sort((a, b) => a.ply - b.ply),
    [reviewMap],
  );

  const mistakeList = useMemo(
    () =>
      reviewedList.filter(
        (r) =>
          (r.quality === 'mistake' || r.quality === 'miss' || r.quality === 'blunder') &&
          Boolean(r.bestMoveUci && r.bestMoveSan),
      ),
    [reviewedList],
  );

  const activeRetryItem = retryActive ? mistakeList[retryIndex] ?? null : null;
  const displayFen = activeRetryItem ? fens[activeRetryItem.ply - 1] ?? currentFen : currentFen;

  const radarData = useMemo(
    () => (radarEnabled && !retryActive ? analyzeThreatRadar(currentFen) : null),
    [radarEnabled, retryActive, currentFen],
  );

  const threatMove = useMemo(() => {
    if (!radarEnabled || retryActive) return null;
    const nullFen = buildNullMoveFen(currentFen);
    if (!nullFen) return null;
    const evalRes = findBestMoveFallback(nullFen, { depth: 2 });
    if (!evalRes.bestMove) return null;
    const parts = uciToMoveParts(evalRes.bestMove);
    if (!parts) return null;
    const san = uciLineToSan(nullFen, [evalRes.bestMove], 1)[0] ?? evalRes.bestMove;
    return { from: parts.from as Square, to: parts.to as Square, san };
  }, [radarEnabled, retryActive, currentFen]);

  const boardArrows: BoardArrow[] = useMemo(() => {
    if (retryActive) {
      if (retryReveal && activeRetryItem?.bestMoveUci) {
        const parts = uciToMoveParts(activeRetryItem.bestMoveUci);
        if (parts) {
          return [{ from: parts.from as Square, to: parts.to as Square, color: 'rgba(16, 185, 129, 0.9)' }];
        }
      }
      return [];
    }
    const list: BoardArrow[] = [];
    if (engineEnabled && topEval?.bestMove) {
      const parts = uciToMoveParts(topEval.bestMove);
      if (parts) {
        list.push({ from: parts.from as Square, to: parts.to as Square, color: 'rgba(16, 185, 129, 0.88)' });
      }
    }
    if (radarEnabled && threatMove) {
      list.push({ from: threatMove.from, to: threatMove.to, color: 'rgba(239, 68, 68, 0.9)' });
    }
    return list;
  }, [retryActive, retryReveal, activeRetryItem, engineEnabled, topEval, radarEnabled, threatMove]);

  const saveMistakesToVault = (items: AnalyzedMove[]) => {
    const cards = items
      .filter((r) => Boolean(r.bestMoveUci && r.bestMoveSan && fens[r.ply - 1]))
      .map((r) =>
        createBlunderCard({
          fenBefore: fens[r.ply - 1],
          moverColor: r.moverColor,
          playedSan: r.san,
          playedQuality: (r.quality === 'mistake' || r.quality === 'miss' || r.quality === 'blunder'
            ? r.quality
            : 'blunder') as BlunderQuality,
          bestMoveUci: r.bestMoveUci!,
          bestMoveSan: r.bestMoveSan!,
          cpLoss: r.cpLoss,
          openingName: opening ? `${opening.eco} — ${opening.nameVi}` : 'Phân tích ván đấu',
          sourceLabel: `Nước ${Math.ceil(r.ply / 2)}${r.moverColor === 'w' ? '.' : '...'} ${r.san}`,
        }),
      );
    if (cards.length === 0) return;

    saveBlunderCards(cards);
    if (user) {
      void fetch('/api/account/blunders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ cards }),
      }).catch(() => {});
    }
    pushToast(`Đã lưu ${cards.length} thẻ vào Sổ Sai Lầm (/vault)!`, 'success');
  };

  const handleRetryBoardMove = (
    from: Square,
    to: Square,
    promotion?: Exclude<PieceSymbol, 'p' | 'k'>,
  ) => {
    if (!activeRetryItem || retrySolved) return false;
    const baseFen = fens[activeRetryItem.ply - 1];
    if (!baseFen) return false;
    const chess = new Chess(baseFen);
    let moved = null;
    try {
      moved = chess.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!moved) return false;

    const uci = `${moved.from}${moved.to}${moved.promotion ?? ''}`.toLowerCase();
    let accepted =
      uci === activeRetryItem.bestMoveUci?.toLowerCase() || chess.isCheckmate();

    if (!accepted && activeRetryItem.bestMoveUci) {
      // Allow near-equal alternatives within <= 25 cp via fast local evaluation
      const bestChess = new Chess(baseFen);
      const bestParts = uciToMoveParts(activeRetryItem.bestMoveUci);
      if (bestParts) {
        try {
          bestChess.move({
            from: bestParts.from as Square,
            to: bestParts.to as Square,
            promotion: (bestParts.promotion as Exclude<PieceSymbol, 'p' | 'k'>) ?? 'q',
          });
          const sign = activeRetryItem.moverColor === 'w' ? 1 : -1;
          const bestEval = findBestMoveFallback(bestChess.fen(), { depth: 2 }).scoreCp * sign;
          const userEval = findBestMoveFallback(chess.fen(), { depth: 2 }).scoreCp * sign;
          if (bestEval - userEval <= 25) accepted = true;
        } catch {
          // keep strict match
        }
      }
    }

    if (accepted) {
      playChessSound('capture', progress.soundEnabled);
      setRetrySolved(true);
      setRetryReveal(true);
      pushToast(`Chính xác! Bạn đã sửa thành công sai lầm (${moved.san}).`, 'success');
      return true;
    }

    playChessSound('check', progress.soundEnabled);
    pushToast(`Chưa tối ưu (${moved.san}). Hãy thử tìm nước mạnh hơn!`, 'error');
    return false;
  };

  const displayMoves: DisplayMove[] = useMemo(
    () =>
      moves.map((m, idx) => ({
        san: m.san,
        ply: idx + 1,
        quality: reviewMap[idx + 1]?.quality,
      })),
    [moves, reviewMap],
  );

  const reviewSummary = useMemo(
    () => (reviewedList.length > 0 ? summarizeGameReview(reviewedList) : null),
    [reviewedList],
  );

  const jumpToQuality = (quality: MoveQuality, color?: 'w' | 'b') => {
    const matches = reviewedList.filter(
      (r) => r.quality === quality && (!color || r.moverColor === color),
    );
    if (matches.length === 0) return;
    const next = matches.find((m) => m.ply > currentPly) ?? matches[0];
    setCurrentPly(next.ply);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--cv-ink)]">
            Bàn Cờ Phân Tích &amp; Đánh Giá Nước Đi
          </h1>
          <p className="text-sm text-[var(--cv-ink-muted)]">
            {opening
              ? `${opening.eco} — ${opening.nameVi}`
              : 'Phân loại 10 cấp nước đi (Thiên tài !!, Tuyệt vời !, Tốt nhất, Sách, Chưa chuẩn, Sai lầm, Bỏ lỡ, Ngớ ngẩn ??), Stockfish MultiPV & Syzygy Tablebase.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reviewingGame ? (
            <button
              type="button"
              onClick={() => {
                reviewCancelRef.current = true;
                stop();
                setReviewingGame(false);
                setReviewProgress(null);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 bg-[var(--cv-danger)] text-white cursor-pointer"
            >
              <StopIcon className="w-3.5 h-3.5 fill-current" />
              <span>
                Dừng ({reviewProgress?.done ?? 0}/{reviewProgress?.total ?? 0})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void runFullGameReview()}
              disabled={moves.length === 0}
              className="cv-btn-primary px-4 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Đánh giá toàn ván ({moves.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const loaded = loadParsedGame(SAMPLE_REVIEW_PGN);
              if (loaded) {
                void runFullGameReview(loaded.fens, loaded.moves);
              }
            }}
            className="cv-btn-secondary px-3 py-2 rounded-xl text-xs font-medium min-h-[44px] cursor-pointer"
          >
            Ván mẫu Thiên tài !!
          </button>

          <button
            type="button"
            onClick={() => setRadarEnabled((r) => !r)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
              radarEnabled ? 'bg-[var(--cv-danger)] text-white' : 'cv-btn-secondary'
            }`}
          >
            <Radar className="w-4 h-4" />
            <span>Radar Đe Dọa</span>
          </button>

          {mistakeList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (retryActive) {
                  setRetryActive(false);
                } else {
                  setRetryActive(true);
                  setRetryIndex(0);
                  setRetrySolved(false);
                  setRetryReveal(false);
                  setOrientation(mistakeList[0].moverColor);
                }
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
                retryActive ? 'cv-btn-primary' : 'cv-btn-secondary border-[var(--cv-gold)]/50 text-[var(--cv-gold)]'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>{retryActive ? 'Thoát sửa sai' : `Luyện lại sai lầm (${mistakeList.length})`}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setEngineEnabled((e) => !e)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
              engineEnabled ? 'cv-btn-secondary border-[var(--cv-emerald)]/60 text-[var(--cv-emerald)]' : 'cv-btn-secondary'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Stockfish: {engineEnabled ? 'BẬT' : 'TẮT'}</span>
          </button>

          <button
            type="button"
            onClick={toggleZen}
            className={`px-3 py-2 rounded-xl text-xs font-semibold min-h-[44px] inline-flex items-center gap-1.5 cursor-pointer ${
              zen ? 'cv-btn-primary' : 'cv-btn-secondary'
            }`}
          >
            <Focus className="w-4 h-4" />
            <span>Zen</span>
          </button>

          <Link
            href="/editor"
            className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Xếp cờ</span>
          </Link>

          <Link
            href="/vault"
            className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[44px] inline-flex items-center gap-1.5"
          >
            <Archive className="w-3.5 h-3.5 text-[var(--cv-gold)]" />
            <span>Sổ Sai Lầm</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              reviewCancelRef.current = true;
              setReviewingGame(false);
              setReviewProgress(null);
              setFens([SAMPLE_ENDGAME_FEN]);
              setMoves([]);
              setReviewMap({});
              setPlyEvalCache({});
              setCurrentPly(0);
              setImportError(null);
            }}
            className="cv-btn-secondary px-3 py-2 rounded-xl text-xs min-h-[44px] cursor-pointer"
          >
            Thử Tablebase
          </button>
        </div>
      </div>

      {/* Review progress bar */}
      {reviewingGame && reviewProgress && (
        <div className="cv-panel rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--cv-emerald)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              Đang phân tích &amp; chấm điểm từng nước đi bằng Stockfish...
            </span>
            <span className="font-mono tabular-nums text-[var(--cv-ink-muted)]">
              {reviewProgress.done} / {reviewProgress.total}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--cv-surface-2)] overflow-hidden">
            <div
              className="h-full bg-[var(--cv-emerald)] transition-all duration-200"
              style={{
                width: `${Math.round((reviewProgress.done / Math.max(1, reviewProgress.total)) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,580px)_1fr] gap-6 items-start">
        {/* Left: Eval Bar + Board + Move Review Banner + Stepper */}
        <div className="space-y-3">
          <div className="flex gap-2.5 items-stretch">
            {!retryActive && (
              <EvalBar
                scoreCp={topEval?.scoreCp ?? 0}
                mate={topEval?.mate ?? null}
                orientation={orientation}
                depth={topEval?.depth}
              />
            )}
            <div className="flex-1 min-w-0">
              <ChessBoard
                fen={displayFen}
                orientation={orientation}
                theme={progress.boardTheme}
                showCoordinates={progress.showCoordinates}
                lastMove={!retryActive && activeMove ? { from: activeMove.from, to: activeMove.to } : null}
                moveBadge={
                  !retryActive && activeReview
                    ? { square: activeReview.to, quality: activeReview.quality }
                    : null
                }
                heatmap={radarData?.controlMap ?? null}
                hangingSquares={radarData?.hangingPieces.map((h) => h.square) ?? []}
                arrows={boardArrows}
                onMove={retryActive ? handleRetryBoardMove : handleBoardMove}
              />
            </div>
          </div>

          {/* Retry Mistakes Interactive Banner */}
          {retryActive && activeRetryItem && (
            <div className="cv-panel rounded-xl p-3.5 border-[var(--cv-gold)]/60 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--cv-gold)] flex items-center gap-1.5">
                  <Target className="w-4 h-4" />
                  Luyện lại sai lầm {retryIndex + 1}/{mistakeList.length} • Lượt{' '}
                  {activeRetryItem.moverColor === 'w' ? 'Trắng' : 'Đen'}
                </span>
                <span className="font-mono text-[var(--cv-danger)]">
                  Lúc trước đã đi: {activeRetryItem.san} ({MOVE_QUALITY_META[activeRetryItem.quality].symbol})
                </span>
              </div>

              {retrySolved ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cv-emerald)] font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Chính xác! Đáp án tối ưu: {activeRetryItem.bestMoveSan}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (retryIndex + 1 < mistakeList.length) {
                        const next = retryIndex + 1;
                        setRetryIndex(next);
                        setRetrySolved(false);
                        setRetryReveal(false);
                        setOrientation(mistakeList[next].moverColor);
                      } else {
                        setRetryActive(false);
                        pushToast('Hoàn thành luyện lại toàn bộ sai lầm trong ván!', 'success');
                      }
                    }}
                    className="cv-btn-primary px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                  >
                    {retryIndex + 1 < mistakeList.length ? 'Sai lầm tiếp theo →' : 'Hoàn tất ✓'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRetryReveal(true)}
                    className="cv-btn-secondary px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                  >
                    {retryReveal ? `Đáp án: ${activeRetryItem.bestMoveSan}` : 'Xem gợi ý mũi tên'}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveMistakesToVault([activeRetryItem])}
                    className="cv-btn-secondary px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5 text-[var(--cv-gold)]" />
                    <span>Lưu vào Sổ Sai Lầm</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Threat Radar Summary Box */}
          {radarEnabled && radarData && !retryActive && (
            <div className="cv-panel rounded-xl p-3 space-y-2 border-[var(--cv-danger)]/40">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[var(--cv-danger)] flex items-center gap-1.5">
                  <Radar className="w-4 h-4" />
                  Radar Mối Đe Dọa &amp; Kiểm Soát Ô
                </span>
                <span className="font-mono text-[11px] text-[var(--cv-ink-muted)]">
                  Trắng: {radarData.whiteControlledCount} • Đen: {radarData.blackControlledCount} • Tranh chấp: {radarData.contestedCount}
                </span>
              </div>
              {threatMove && (
                <div className="text-xs text-[var(--cv-danger)] font-medium">
                  Mũi tên đỏ — Mối đe dọa kế tiếp nếu đối thủ đi ngay: <strong className="font-mono">{threatMove.san}</strong>
                </div>
              )}
              {radarData.hangingPieces.length > 0 ? (
                <ul className="space-y-1 text-xs text-[var(--cv-ink-secondary)]">
                  {radarData.hangingPieces.slice(0, 4).map((h) => (
                    <li key={`${h.square}-${h.piece}`}>• {h.reasonVi}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-xs text-[var(--cv-emerald)]">
                  Chưa phát hiện quân treo không người bảo vệ trong thế cờ hiện tại.
                </div>
              )}
            </div>
          )}

          {/* Active Move Classification Banner */}
          {!retryActive && activeReview && (
            <div className="cv-panel rounded-xl p-3 flex items-start gap-3">
              <span
                className="inline-flex items-center justify-center min-w-[34px] h-[34px] px-1.5 rounded-full text-sm font-extrabold shadow-sm shrink-0 mt-0.5"
                style={{
                  backgroundColor: MOVE_QUALITY_META[activeReview.quality].badgeBg,
                  color: MOVE_QUALITY_META[activeReview.quality].badgeText,
                }}
              >
                {MOVE_QUALITY_META[activeReview.quality].symbol}
              </span>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-[var(--cv-ink)]">
                      {Math.ceil(activeReview.ply / 2)}
                      {activeReview.moverColor === 'w' ? '. ' : '... '}
                      {activeReview.san}
                    </span>
                    <span
                      className={`text-xs font-bold ${MOVE_QUALITY_META[activeReview.quality].colorClass}`}
                    >
                      {MOVE_QUALITY_META[activeReview.quality].labelVi}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--cv-ink-muted)]">
                    Chính xác: {activeReview.accuracy}%
                  </span>
                </div>
                <p className="text-xs text-[var(--cv-ink-secondary)] leading-relaxed">
                  {activeReview.commentVi}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {activeReview.bestMoveUci &&
                    activeReview.bestMoveSan &&
                    activeReview.quality !== 'best' &&
                    activeReview.quality !== 'brilliant' &&
                    activeReview.quality !== 'great' &&
                    activeReview.quality !== 'book' && (
                      <button
                        type="button"
                        onClick={() => {
                          const prevPly = activeReview.ply - 1;
                          const parts = uciToMoveParts(activeReview.bestMoveUci!);
                          if (!parts) return;
                          playMoveAtPly(
                            prevPly,
                            parts.from as Square,
                            parts.to as Square,
                            parts.promotion as Exclude<PieceSymbol, 'p' | 'k'> | undefined,
                          );
                        }}
                        className="text-xs font-semibold text-[var(--cv-emerald)] hover:underline cursor-pointer"
                      >
                        → Thử đi nước tốt nhất ({activeReview.bestMoveSan})
                      </button>
                    )}

                  {(activeReview.quality === 'mistake' ||
                    activeReview.quality === 'miss' ||
                    activeReview.quality === 'blunder') &&
                    activeReview.bestMoveUci &&
                    activeReview.bestMoveSan && (
                      <button
                        type="button"
                        onClick={() => saveMistakesToVault([activeReview])}
                        className="text-xs font-semibold text-[var(--cv-gold)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Lưu vào Sổ Sai Lầm</span>
                      </button>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* Stepper controls */}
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
                  reviewCancelRef.current = true;
                  setReviewingGame(false);
                  setReviewProgress(null);
                  setFens([DEFAULT_POSITION]);
                  setMoves([]);
                  setReviewMap({});
                  setPlyEvalCache({});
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

        {/* Right: Game Review Scorecard + MultiPV Engine Lines + Tablebase + Moves + FEN/PGN */}
        <div className="space-y-4">
          {/* Game Review Summary Scorecard & 10 Move Categories */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--cv-gold)]" />
                <span>Phân loại nước đi (Game Review)</span>
              </h2>
              {reviewSummary && (
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className="px-2 py-0.5 rounded bg-[var(--cv-surface-2)] text-[var(--cv-ink)] font-bold">
                    Trắng: {reviewSummary.whiteAccuracy}%
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--cv-surface-2)] text-[var(--cv-ink)] font-bold">
                    Đen: {reviewSummary.blackAccuracy}%
                  </span>
                </div>
              )}
            </div>

            {/* Inline SVG Eval Swing Graph when game has reviewed moves */}
            {reviewedList.length >= 2 && (
              <div className="cv-panel-subtle rounded-xl p-2">
                <svg
                  viewBox="0 0 320 58"
                  className="w-full h-14 overflow-visible"
                  role="img"
                  aria-label="Biểu đồ ưu thế theo nước đi"
                >
                  <line x1="0" y1="29" x2="320" y2="29" stroke="var(--cv-border-strong)" strokeDasharray="3 3" />
                  <polyline
                    fill="none"
                    stroke="var(--cv-emerald)"
                    strokeWidth="2"
                    points={reviewedList
                      .map((r, idx) => {
                        const x = (idx / Math.max(1, reviewedList.length - 1)) * 312 + 4;
                        const pct = evalToWhiteWinPercent(r.evalAfterCp, r.evalAfterMate);
                        const y = 54 - (pct / 100) * 50;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  {reviewedList.map((r, idx) => {
                    const x = (idx / Math.max(1, reviewedList.length - 1)) * 312 + 4;
                    const pct = evalToWhiteWinPercent(r.evalAfterCp, r.evalAfterMate);
                    const y = 54 - (pct / 100) * 50;
                    const isNotable =
                      r.quality === 'brilliant' ||
                      r.quality === 'great' ||
                      r.quality === 'blunder' ||
                      r.quality === 'miss' ||
                      r.ply === currentPly;
                    if (!isNotable) return null;
                    return (
                      <circle
                        key={r.ply}
                        cx={x}
                        cy={y}
                        r={r.ply === currentPly ? 4.5 : 3.2}
                        fill={MOVE_QUALITY_META[r.quality].badgeBg}
                        stroke="#ffffff"
                        strokeWidth={r.ply === currentPly ? 1.5 : 0.8}
                        className="cursor-pointer"
                        onClick={() => setCurrentPly(r.ply)}
                      >
                        <title>
                          {r.san} — {MOVE_QUALITY_META[r.quality].labelVi} ({MOVE_QUALITY_META[r.quality].symbol})
                        </title>
                      </circle>
                    );
                  })}
                </svg>
              </div>
            )}

            {/* Full 10 Move Categories Grid (Click to jump to move) */}
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {MOVE_QUALITY_ORDER.map((q) => {
                const meta = MOVE_QUALITY_META[q];
                const wCount = reviewSummary?.whiteCounts[q] ?? 0;
                const bCount = reviewSummary?.blackCounts[q] ?? 0;
                const hasAny = wCount + bCount > 0;
                return (
                  <button
                    key={q}
                    type="button"
                    disabled={!hasAny}
                    onClick={() => jumpToQuality(q)}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 border border-[var(--cv-border)] text-left transition-colors ${
                      hasAny
                        ? 'bg-[var(--cv-surface-2)]/70 hover:border-[var(--cv-emerald)] cursor-pointer'
                        : 'bg-[var(--cv-surface)]/40 opacity-65 cursor-default'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-extrabold shrink-0"
                        style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                      >
                        {meta.symbol}
                      </span>
                      <span className="truncate font-medium text-[var(--cv-ink)]">{meta.labelVi}</span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--cv-ink-muted)] shrink-0">
                      {wCount} / {bCount}
                    </span>
                  </button>
                );
              })}
            </div>

            {mistakeList.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--cv-border)]">
                <span className="text-[11px] text-[var(--cv-ink-muted)]">
                  Phát hiện {mistakeList.length} sai lầm có thể lưu ôn tập Spaced Repetition:
                </span>
                <button
                  type="button"
                  onClick={() => saveMistakesToVault(mistakeList)}
                  className="cv-btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5 text-[var(--cv-gold)]" />
                  <span>Lưu tất cả vào Sổ ({mistakeList.length})</span>
                </button>
              </div>
            )}

            {!reviewSummary && (
              <p className="text-[11px] text-[var(--cv-ink-muted)]">
                Đi quân trên bàn cờ hoặc bấm <strong>Ván mẫu Thiên tài !!</strong> / <strong>Đánh giá toàn ván</strong> để chấm điểm tự động từng nước đi (Trắng / Đen).
              </p>
            )}
          </div>

          {/* Engine Lines */}
          <div className="cv-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[var(--cv-emerald)]" />
                <span>Phân tích Stockfish (Top 3 nhánh)</span>
              </h2>
              <span className="font-mono text-xs text-[var(--cv-ink-muted)] tabular-nums">
                {reviewingGame
                  ? 'Đang đánh giá toàn ván...'
                  : analyzing
                    ? 'Đang tính...'
                    : topEval
                      ? `Độ sâu ${topEval.depth}`
                      : 'Sẵn sàng'}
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
                        if (parts)
                          handleBoardMove(
                            parts.from as Square,
                            parts.to as Square,
                            parts.promotion as Exclude<PieceSymbol, 'p' | 'k'> | undefined,
                          );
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
              Danh sách nước đi ({moves.length})
            </h2>
            <MoveList moves={displayMoves} currentPly={currentPly} onSelectPly={setCurrentPly} maxHeightClass="max-h-[200px]" />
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
