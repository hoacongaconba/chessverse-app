import { Chess, type Move, type PieceSymbol } from 'chess.js';
import type { EngineEval } from './types';

const PIECE_SCORE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Simplified Piece-Square Tables (White perspective, index 0 = a8 .. 63 = h1)
const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const QUEEN_PST = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const KING_PST = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const PST: Record<PieceSymbol, number[]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_PST,
};

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const idx = r * 8 + c;
      const mirrorIdx = (7 - r) * 8 + c;
      const base = PIECE_SCORE[piece.type];
      const positional = piece.color === 'w' ? PST[piece.type][idx] : PST[piece.type][mirrorIdx];
      score += piece.color === 'w' ? base + positional : -(base + positional);
    }
  }
  return score;
}

function scoreMoveOrdering(move: Move): number {
  let score = 0;
  if (move.captured) {
    score += 10 * PIECE_SCORE[move.captured] - PIECE_SCORE[move.piece];
  }
  if (move.promotion) {
    score += PIECE_SCORE[move.promotion];
  }
  if (move.san.includes('+')) score += 40;
  return score;
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = (chess.moves({ verbose: true }) as Move[]).sort(
    (a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a),
  );

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of moves) {
    chess.move(move);
    const val = alphaBeta(chess, depth - 1, alpha, beta, true);
    chess.undo();
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

function moveToUci(m: Move): string {
  return `${m.from}${m.to}${m.promotion ?? ''}`;
}

export function findBestMoveFallback(
  fen: string,
  options: { depth?: number; skillLevel?: number } = {},
): EngineEval {
  const chess = new Chess(fen);
  const moves = (chess.moves({ verbose: true }) as Move[]).sort(
    (a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a),
  );

  if (moves.length === 0) {
    return {
      depth: 0,
      scoreCp: evaluateBoard(chess),
      mate: chess.isCheckmate() ? (chess.turn() === 'w' ? -0 : 0) : null,
      bestMove: '',
      pv: [],
      multipv: 1,
      source: 'fallback',
    };
  }

  const searchDepth = Math.max(1, Math.min(3, options.depth ?? 2));
  const skill = Math.max(0, Math.min(20, options.skillLevel ?? 15));
  const maximizing = chess.turn() === 'w';

  const scored: Array<{ move: Move; score: number; isMateInOne: boolean }> = [];

  for (const move of moves) {
    chess.move(move);
    const isMateInOne = chess.isCheckmate();
    const score = isMateInOne
      ? maximizing
        ? 99999
        : -99999
      : alphaBeta(chess, searchDepth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();
    scored.push({ move, score, isMateInOne });
  }

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));

  // If forced mate in 1 exists and skill >= 8, always play it
  let chosen = scored[0];
  if (!chosen.isMateInOne && skill < 16 && scored.length > 1) {
    const poolSize = skill <= 4 ? Math.min(5, scored.length) : skill <= 10 ? Math.min(3, scored.length) : 2;
    const jitterIdx = Math.floor(Math.random() * poolSize);
    chosen = scored[jitterIdx];
  }

  const uci = moveToUci(chosen.move);
  const mate = chosen.isMateInOne ? (maximizing ? 1 : -1) : null;

  return {
    depth: searchDepth,
    scoreCp: mate !== null ? (mate > 0 ? 10000 : -10000) : Math.round(chosen.score),
    mate,
    bestMove: uci,
    pv: [uci],
    multipv: 1,
    source: 'fallback',
  };
}

export function evaluatePositionStatic(fen: string): number {
  try {
    const chess = new Chess(fen);
    return Math.round(evaluateBoard(chess));
  } catch {
    return 0;
  }
}
