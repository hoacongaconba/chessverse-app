export type MoveQuality =
  | 'brilliant'
  | 'best'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface MoveQualityMeta {
  labelVi: string;
  symbol: string;
  colorClass: string;
}

export const MOVE_QUALITY_META: Record<MoveQuality, MoveQualityMeta> = {
  brilliant: { labelVi: 'Xuất sắc', symbol: '!!', colorClass: 'text-sky-400' },
  best: { labelVi: 'Tốt nhất', symbol: '★', colorClass: 'text-emerald-400' },
  good: { labelVi: 'Tốt', symbol: '✓', colorClass: 'text-emerald-300' },
  inaccuracy: { labelVi: 'Chưa chuẩn', symbol: '?!', colorClass: 'text-amber-400' },
  mistake: { labelVi: 'Sai lầm', symbol: '?', colorClass: 'text-orange-400' },
  blunder: { labelVi: 'Ngớ ngẩn', symbol: '??', colorClass: 'text-red-400' },
};

export function classifyMoveDelta(cpLoss: number, isBestMove: boolean, isSacrifice = false): MoveQuality {
  if (isBestMove && isSacrifice) return 'brilliant';
  if (isBestMove || cpLoss <= 15) return 'best';
  if (cpLoss <= 50) return 'good';
  if (cpLoss <= 120) return 'inaccuracy';
  if (cpLoss <= 240) return 'mistake';
  return 'blunder';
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
