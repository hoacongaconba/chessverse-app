import { Chess, type Square } from 'chess.js';
import { computeMaterialBalance } from './rules';

export type MoveQuality =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

export interface MoveQualityMeta {
  labelVi: string;
  symbol: string;
  colorClass: string;
  badgeBg: string;
  badgeText: string;
  order: number;
}

export const MOVE_QUALITY_ORDER: MoveQuality[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'miss',
  'blunder',
];

export const MOVE_QUALITY_META: Record<MoveQuality, MoveQualityMeta> = {
  brilliant: {
    labelVi: 'Thiên tài',
    symbol: '!!',
    colorClass: 'text-teal-400',
    badgeBg: '#1baca6',
    badgeText: '#ffffff',
    order: 0,
  },
  great: {
    labelVi: 'Tuyệt vời',
    symbol: '!',
    colorClass: 'text-sky-400',
    badgeBg: '#4f86c6',
    badgeText: '#ffffff',
    order: 1,
  },
  best: {
    labelVi: 'Tốt nhất',
    symbol: '★',
    colorClass: 'text-emerald-400',
    badgeBg: '#6ba83b',
    badgeText: '#ffffff',
    order: 2,
  },
  excellent: {
    labelVi: 'Xuất sắc',
    symbol: '✓',
    colorClass: 'text-lime-400',
    badgeBg: '#7fa650',
    badgeText: '#ffffff',
    order: 3,
  },
  good: {
    labelVi: 'Tốt',
    symbol: '✓',
    colorClass: 'text-emerald-300',
    badgeBg: '#7b9c72',
    badgeText: '#ffffff',
    order: 4,
  },
  book: {
    labelVi: 'Sách khai cuộc',
    symbol: 'B',
    colorClass: 'text-amber-300',
    badgeBg: '#a88865',
    badgeText: '#ffffff',
    order: 5,
  },
  inaccuracy: {
    labelVi: 'Chưa chuẩn',
    symbol: '?!',
    colorClass: 'text-amber-400',
    badgeBg: '#e0b03b',
    badgeText: '#141414',
    order: 6,
  },
  mistake: {
    labelVi: 'Sai lầm',
    symbol: '?',
    colorClass: 'text-orange-400',
    badgeBg: '#e58f2a',
    badgeText: '#ffffff',
    order: 7,
  },
  miss: {
    labelVi: 'Bỏ lỡ',
    symbol: '×',
    colorClass: 'text-rose-400',
    badgeBg: '#e85d56',
    badgeText: '#ffffff',
    order: 8,
  },
  blunder: {
    labelVi: 'Ngớ ngẩn',
    symbol: '??',
    colorClass: 'text-red-500',
    badgeBg: '#ca3431',
    badgeText: '#ffffff',
    order: 9,
  },
};

export interface MoveReviewInput {
  ply: number; // 1-based
  san: string;
  uci: string;
  from: Square;
  to: Square;
  fenBefore: string;
  fenAfter: string;
  moverColor: 'w' | 'b';
  bestMoveUci: string | null;
  bestMoveSan?: string | null;
  evalBeforeCp: number; // White POV
  evalBeforeMate: number | null;
  secondBestCp?: number | null; // White POV
  evalAfterCp: number; // White POV
  evalAfterMate: number | null;
  isBookMove?: boolean;
}

export interface AnalyzedMove {
  ply: number;
  san: string;
  uci: string;
  from: Square;
  to: Square;
  moverColor: 'w' | 'b';
  quality: MoveQuality;
  cpLoss: number;
  accuracy: number;
  evalAfterCp: number;
  evalAfterMate: number | null;
  bestMoveUci: string | null;
  bestMoveSan: string | null;
  commentVi: string;
}

export interface GameReviewSummary {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteCounts: Record<MoveQuality, number>;
  blackCounts: Record<MoveQuality, number>;
  totalCounts: Record<MoveQuality, number>;
}

export function classifyMoveDelta(cpLoss: number, isBestMove: boolean, isSacrifice = false): MoveQuality {
  if (isBestMove && isSacrifice) return 'brilliant';
  if (isBestMove || cpLoss <= 15) return 'best';
  if (cpLoss <= 50) return 'good';
  if (cpLoss <= 120) return 'inaccuracy';
  if (cpLoss <= 240) return 'mistake';
  return 'blunder';
}

function normalizeEvalForMover(scoreCp: number, mate: number | null, mover: 'w' | 'b'): number {
  const sign = mover === 'w' ? 1 : -1;
  if (mate !== null) {
    // Preserve mate direction for the mover
    const moverMate = mate * sign;
    return moverMate > 0 ? 1500 : -1500;
  }
  return Math.max(-1500, Math.min(1500, scoreCp * sign));
}

function moverWinPercent(scoreCp: number, mate: number | null, mover: 'w' | 'b'): number {
  const whitePct = evalToWhiteWinPercent(scoreCp, mate);
  return mover === 'w' ? whitePct : 100 - whitePct;
}

function winLossToAccuracy(winPctBefore: number, winPctAfter: number): number {
  const loss = Math.max(0, winPctBefore - winPctAfter);
  if (loss <= 0.5) return 100;
  const acc = 103.1668 * Math.exp(-0.04354 * loss) - 3.1669;
  return Math.max(0, Math.min(100, Math.round(acc)));
}

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

/**
 * Detects whether a move represents a genuine tactical sacrifice:
 * moving a non-pawn piece onto a square attacked by the opponent where
 * recapturing would cost material (or leaving material down right after the move)
 * while still maintaining a strong/winning evaluation.
 */
function isTacticalSacrifice(
  fenBefore: string,
  fenAfter: string,
  from: Square,
  to: Square,
  moverColor: 'w' | 'b',
): boolean {
  try {
    const before = new Chess(fenBefore);
    const after = new Chess(fenAfter);
    const movedPiece = before.get(from);
    if (!movedPiece || movedPiece.type === 'p' || movedPiece.type === 'k') return false;

    const capturedPiece = before.get(to);
    const movedVal = PIECE_VALUES[movedPiece.type] ?? 0;
    const capturedVal = capturedPiece ? PIECE_VALUES[capturedPiece.type] ?? 0 : 0;

    // 1. Direct sacrifice: moved higher-value piece onto a square the opponent can immediately capture
    const oppReplies = after.moves({ verbose: true }).filter((m) => m.to === to && m.captured);
    if (oppReplies.length > 0 && movedVal >= 3) {
      const cheapestAttacker = Math.min(
        ...oppReplies.map((m) => PIECE_VALUES[m.piece] ?? 9),
      );
      if (movedVal > capturedVal && (cheapestAttacker <= movedVal || oppReplies.length >= 2)) {
        return true;
      }
    }

    // 2. Positional/exchange sacrifice: mover's immediate material balance dropped vs opponent
    const matBefore = computeMaterialBalance(fenBefore).diff * (moverColor === 'w' ? 1 : -1);
    const matAfter = computeMaterialBalance(fenAfter).diff * (moverColor === 'w' ? 1 : -1);
    if (matAfter <= matBefore - 2) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export function classifyEvaluatedMove(input: MoveReviewInput): AnalyzedMove {
  const {
    ply,
    san,
    uci,
    from,
    to,
    fenBefore,
    fenAfter,
    moverColor,
    bestMoveUci,
    bestMoveSan = null,
    evalBeforeCp,
    evalBeforeMate,
    secondBestCp = null,
    evalAfterCp,
    evalAfterMate,
    isBookMove = false,
  } = input;

  const isExactBest = Boolean(bestMoveUci && uci.toLowerCase() === bestMoveUci.toLowerCase());
  const moverBefore = normalizeEvalForMover(evalBeforeCp, evalBeforeMate, moverColor);
  const moverAfter = normalizeEvalForMover(evalAfterCp, evalAfterMate, moverColor);
  const cpLoss = Math.max(0, Math.round(moverBefore - moverAfter));

  const winBefore = moverWinPercent(evalBeforeCp, evalBeforeMate, moverColor);
  const winAfter = moverWinPercent(evalAfterCp, evalAfterMate, moverColor);
  const accuracy = isBookMove ? 100 : isExactBest ? 100 : winLossToAccuracy(winBefore, winAfter);

  const sign = moverColor === 'w' ? 1 : -1;
  const secondMoverCp = secondBestCp !== null ? Math.max(-1500, Math.min(1500, secondBestCp * sign)) : null;
  const onlyMoveGap = secondMoverCp !== null ? moverBefore - secondMoverCp : 0;

  const sacrifice = isTacticalSacrifice(fenBefore, fenAfter, from, to, moverColor);

  let quality: MoveQuality;

  if (isBookMove && cpLoss <= 45) {
    quality = 'book';
  } else if (sacrifice && (isExactBest || cpLoss <= 25) && moverAfter >= -40) {
    quality = 'brilliant';
  } else if (
    (isExactBest || cpLoss <= 12) &&
    onlyMoveGap >= 150 &&
    moverBefore >= -120 &&
    moverAfter >= 40
  ) {
    quality = 'great';
  } else if (isExactBest || cpLoss <= 10) {
    quality = 'best';
  } else if (cpLoss <= 25) {
    quality = 'excellent';
  } else if (cpLoss <= 55) {
    quality = 'good';
  } else if (cpLoss <= 120) {
    quality = 'inaccuracy';
  } else {
    // Distinguish Miss (×) vs Mistake (?) vs Blunder (??)
    const hadWinningChance =
      (evalBeforeMate !== null && evalBeforeMate * sign > 0) || moverBefore >= 260;
    const droppedToNonWinning =
      !(evalAfterMate !== null && evalAfterMate * sign > 0) && moverAfter < 110;
    const walkedIntoMate = evalAfterMate !== null && evalAfterMate * sign < 0;

    if (!walkedIntoMate && hadWinningChance && droppedToNonWinning && moverAfter >= -80) {
      quality = 'miss';
    } else if (!walkedIntoMate && cpLoss <= 240) {
      quality = 'mistake';
    } else {
      quality = 'blunder';
    }
  }

  const altHint = bestMoveSan && !isExactBest ? ` Nước tốt nhất là ${bestMoveSan}.` : '';
  const pawnsLost = (cpLoss / 100).toFixed(1);

  const commentByQuality: Record<MoveQuality, string> = {
    brilliant: `Nước đi Thiên tài (!!)! ${san} là đòn thí quân sắc bén giữ nguyên ưu thế chiến thắng.`,
    great: `Nước đi Tuyệt vời (!)! ${san} là phương án duy nhất giữ ưu thế vượt trội trong thế cờ khó.`,
    best: `Nước đi Tốt nhất (★)! ${san} trùng khớp với lựa chọn tối ưu của Stockfish.`,
    excellent: `Nước đi Xuất sắc (✓). ${san} rất sát phương án tối ưu.${altHint}`,
    good: `Nước đi Tốt (✓). ${san} giữ thế trận ổn định.${altHint}`,
    book: `Nước đi theo Sách khai cuộc chuẩn (B).`,
    inaccuracy: `Chưa chuẩn (?!): ${san} làm mất ~${pawnsLost} điểm ưu thế.${altHint}`,
    mistake: `Sai lầm (?): ${san} làm mất ~${pawnsLost} điểm và trao cơ hội phản công.${altHint}`,
    miss: `Bỏ lỡ cơ hội (×): Bạn đã bỏ lỡ đòn đánh thắng quyết định với ${san}.${altHint}`,
    blunder: `Sai lầm nghiêm trọng / Ngớ ngẩn (??): ${san} làm sụt ~${pawnsLost} điểm ưu thế!${altHint}`,
  };

  return {
    ply,
    san,
    uci,
    from,
    to,
    moverColor,
    quality,
    cpLoss,
    accuracy,
    evalAfterCp,
    evalAfterMate,
    bestMoveUci,
    bestMoveSan,
    commentVi: commentByQuality[quality],
  };
}

function emptyCounts(): Record<MoveQuality, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    book: 0,
    inaccuracy: 0,
    mistake: 0,
    miss: 0,
    blunder: 0,
  };
}

export function summarizeGameReview(reviews: AnalyzedMove[]): GameReviewSummary {
  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  const totalCounts = emptyCounts();
  let whiteAccSum = 0;
  let whiteMoves = 0;
  let blackAccSum = 0;
  let blackMoves = 0;

  for (const r of reviews) {
    totalCounts[r.quality]++;
    if (r.moverColor === 'w') {
      whiteCounts[r.quality]++;
      whiteAccSum += r.accuracy;
      whiteMoves++;
    } else {
      blackCounts[r.quality]++;
      blackAccSum += r.accuracy;
      blackMoves++;
    }
  }

  return {
    whiteAccuracy: whiteMoves > 0 ? Math.round((whiteAccSum / whiteMoves) * 10) / 10 : 0,
    blackAccuracy: blackMoves > 0 ? Math.round((blackAccSum / blackMoves) * 10) / 10 : 0,
    whiteCounts,
    blackCounts,
    totalCounts,
  };
}

export function formatEvalScore(scoreCp: number, mate: number | null): string {
  if (mate !== null) {
    return mate > 0 ? `+M${mate}` : `-M${Math.abs(mate)}`;
  }
  const pawns = scoreCp / 100;
  const sign = pawns > 0 ? '+' : '';
  return `${sign}${pawns.toFixed(1)}`;
}

export function evalToWhiteWinPercent(scoreCp: number, mate: number | null): number {
  if (mate !== null) return mate > 0 ? 98 : 2;
  // Smooth logistic curve matching Lichess/Stockfish winning chances
  const clamped = Math.max(-1000, Math.min(1000, scoreCp));
  const winProb = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
  return Math.max(4, Math.min(96, Math.round(winProb)));
}
