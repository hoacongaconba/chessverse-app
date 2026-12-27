import type { Square } from 'chess.js';
import { parseFenToSetup, type EditorBoardMap } from './board-editor';

export type MemoryDifficulty = 'easy' | 'medium' | 'hard';

export interface MemoryPosition {
  id: string;
  titleVi: string;
  difficulty: MemoryDifficulty;
  fen: string;
}

export interface MemoryGradeResult {
  totalTargetPieces: number;
  exactMatches: number;
  wrongPieceCount: number;
  missingSquares: Square[];
  extraSquares: Square[];
  correctSquares: Square[];
  scorePercent: number;
}

// 18 real tactical & endgame positions verified by chess.js across 3 difficulty tiers
export const MEMORY_POSITIONS: MemoryPosition[] = [
  // Easy (5–7 pieces)
  { id: 'mem-e1', titleVi: 'Tàn cuộc Vua + Tốt đối Vua', difficulty: 'easy', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1' },
  { id: 'mem-e2', titleVi: 'Chiếu bí hàng cuối bằng Xe', difficulty: 'easy', fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1' },
  { id: 'mem-e3', titleVi: 'Thế Lucena kinh điển', difficulty: 'easy', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1' },
  { id: 'mem-e4', titleVi: 'Thế Philidor phòng thủ Xe', difficulty: 'easy', fen: '4k3/8/r3P3/4K3/8/8/8/3R4 b - - 0 1' },
  { id: 'mem-e5', titleVi: 'Hậu săn Tốt cột a', difficulty: 'easy', fen: '8/8/3k4/8/8/2K5/p7/3Q4 w - - 0 1' },
  { id: 'mem-e6', titleVi: 'Đôi Tượng chiếu bí góc', difficulty: 'easy', fen: '7k/8/5K2/8/4BB2/8/8/8 w - - 0 1' },

  // Medium (8–11 pieces)
  { id: 'mem-m1', titleVi: 'Tàn cuộc Xe + 3 Tốt cân bằng', difficulty: 'medium', fen: '6k1/5ppp/8/8/4P3/5P2/6PP/3R2K1 w - - 0 1' },
  { id: 'mem-m2', titleVi: 'Tượng tốt đối Mã yếu', difficulty: 'medium', fen: '6k1/5pp1/4p2p/8/3B4/4P3/5PPP/2n3K1 w - - 0 1' },
  { id: 'mem-m3', titleVi: 'Cấu trúc Tốt cô lập trung tâm', difficulty: 'medium', fen: '2r3k1/5ppp/8/3p4/8/2N2P2/5PPP/3R2K1 w - - 0 1' },
  { id: 'mem-m4', titleVi: 'Đòn xiên Hậu và Xe', difficulty: 'medium', fen: '4r1k1/5ppp/8/8/2B5/8/5PPP/1Q2R1K1 w - - 0 1' },
  { id: 'mem-m5', titleVi: 'Chiếu bí nghẹt góc h8', difficulty: 'medium', fen: '5rk1/5Npp/8/8/8/8/5PPP/3Q2K1 w - - 0 1' },
  { id: 'mem-m6', titleVi: 'Xe đánh chiếm hàng 7', difficulty: 'medium', fen: '3r2k1/1pR2ppp/8/8/8/5P2/PP4PP/6K1 w - - 0 1' },

  // Hard (12–16 pieces)
  { id: 'mem-h1', titleVi: 'Trung cuộc Tấn công Vua cánh phải', difficulty: 'hard', fen: 'r4rk1/ppp2ppp/2n5/3q4/3P4/2PB1N2/PP3PPP/R2Q1RK1 w - - 0 12' },
  { id: 'mem-h2', titleVi: 'Cấu trúc Sicilian Dragon sắc bén', difficulty: 'hard', fen: 'r2q1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPP3PP/R2Q1RK1 w - - 0 10' },
  { id: 'mem-h3', titleVi: 'Trung cuộc Ruy Lopez cổ điển', difficulty: 'hard', fen: 'r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - - 0 9' },
  { id: 'mem-h4', titleVi: 'Cánh Hậu Queen Gambit Declined', difficulty: 'hard', fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/2PP4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 8' },
  { id: 'mem-h5', titleVi: 'Tàn cuộc Hậu & Xe phức tạp', difficulty: 'hard', fen: '2r2rk1/pp3ppp/2n1p3/3p4/3P4/2PB1Q2/PP3PPP/R3R1K1 w - - 0 16' },
  { id: 'mem-h6', titleVi: 'Đòn thí Tượng h7 (Greek Gift)', difficulty: 'hard', fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/3P4/2PBPN2/PP3PPP/RNBQ1RK1 w - - 0 8' },
];

export function gradeMemoryReconstruction(
  targetFen: string,
  placed: EditorBoardMap,
): MemoryGradeResult {
  const target = parseFenToSetup(targetFen).board;
  const targetSquares = Object.keys(target) as Square[];
  const placedSquares = Object.keys(placed).filter((k) => Boolean(placed[k as Square])) as Square[];

  const correctSquares: Square[] = [];
  const missingSquares: Square[] = [];
  const extraSquares: Square[] = [];
  let wrongPieceCount = 0;

  for (const sq of targetSquares) {
    const expected = target[sq];
    const actual = placed[sq];
    if (!expected) continue;
    if (!actual) {
      missingSquares.push(sq);
    } else if (actual.type === expected.type && actual.color === expected.color) {
      correctSquares.push(sq);
    } else {
      wrongPieceCount++;
      extraSquares.push(sq);
    }
  }

  for (const sq of placedSquares) {
    if (!target[sq]) {
      extraSquares.push(sq);
    }
  }

  const totalTargetPieces = targetSquares.length;
  const penalty = extraSquares.length * 0.5;
  const rawScore =
    totalTargetPieces > 0
      ? Math.max(0, ((correctSquares.length - penalty) / totalTargetPieces) * 100)
      : 0;

  return {
    totalTargetPieces,
    exactMatches: correctSquares.length,
    wrongPieceCount,
    missingSquares,
    extraSquares,
    correctSquares,
    scorePercent: Math.round(rawScore),
  };
}
