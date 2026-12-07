import { Chess } from 'chess.js';
import type { ChessPuzzleItem, PuzzleTheme } from '@/data/puzzles';

export type PuzzleSort = 'elo_asc' | 'elo_desc' | 'unsolved_first' | 'title';

export function filterAndSortPuzzles(
  puzzles: ChessPuzzleItem[],
  options: {
    theme?: PuzzleTheme | 'all';
    search?: string;
    sort?: PuzzleSort;
    solvedIds?: Set<string>;
  },
): ChessPuzzleItem[] {
  const { theme = 'all', search = '', sort = 'elo_asc', solvedIds = new Set() } = options;
  const q = search.trim().toLowerCase();

  const filtered = puzzles.filter((p) => {
    if (theme !== 'all' && p.theme !== theme) return false;
    if (q && !p.title.toLowerCase().includes(q) && !p.themeVi.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case 'elo_desc':
        return b.rating - a.rating;
      case 'unsolved_first': {
        const aSolved = solvedIds.has(a.id) ? 1 : 0;
        const bSolved = solvedIds.has(b.id) ? 1 : 0;
        if (aSolved !== bSolved) return aSolved - bSolved;
        return a.rating - b.rating;
      }
      case 'title':
        return a.title.localeCompare(b.title, 'vi');
      case 'elo_asc':
      default:
        return a.rating - b.rating;
    }
  });
}

export interface PuzzleAttemptResult {
  status: 'wrong' | 'continue' | 'solved';
  fen: string;
  nextIndex: number;
  lastMove?: { from: string; to: string };
}

export function evaluatePuzzleAttempt(
  currentFen: string,
  solutionUci: string[],
  stepIndex: number,
  playedUci: string,
): PuzzleAttemptResult {
  const expected = solutionUci[stepIndex]?.toLowerCase();
  if (!expected) {
    return { status: 'solved', fen: currentFen, nextIndex: stepIndex };
  }

  const normalized = playedUci.toLowerCase();
  const chess = new Chess(currentFen);

  let moveObj;
  try {
    moveObj = chess.move({
      from: normalized.slice(0, 2),
      to: normalized.slice(2, 4),
      promotion: normalized[4],
    });
  } catch {
    return { status: 'wrong', fen: currentFen, nextIndex: stepIndex };
  }
  if (!moveObj) {
    return { status: 'wrong', fen: currentFen, nextIndex: stepIndex };
  }

  const isCorrect = normalized === expected || chess.isCheckmate();
  if (!isCorrect) {
    return { status: 'wrong', fen: currentFen, nextIndex: stepIndex };
  }

  if (chess.isCheckmate() || stepIndex + 1 >= solutionUci.length) {
    return {
      status: 'solved',
      fen: chess.fen(),
      nextIndex: solutionUci.length,
      lastMove: { from: moveObj.from, to: moveObj.to },
    };
  }

  // Auto-play opponent's response move
  const replyUci = solutionUci[stepIndex + 1];
  const reply = chess.move({
    from: replyUci.slice(0, 2),
    to: replyUci.slice(2, 4),
    promotion: replyUci[4],
  });

  if (!reply || stepIndex + 2 >= solutionUci.length) {
    return {
      status: 'solved',
      fen: chess.fen(),
      nextIndex: solutionUci.length,
      lastMove: reply ? { from: reply.from, to: reply.to } : { from: moveObj.from, to: moveObj.to },
    };
  }

  return {
    status: 'continue',
    fen: chess.fen(),
    nextIndex: stepIndex + 2,
    lastMove: { from: reply.from, to: reply.to },
  };
}
