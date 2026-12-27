import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

interface SquareControl {
  white: number;
  black: number;
}

interface HangingPieceInfo {
  square: Square;
  color: Color;
  piece: PieceSymbol;
  attackers: number;
  defenders: number;
  reasonVi: string;
}

export interface ThreatRadarResult {
  controlMap: Record<Square, SquareControl>;
  hangingPieces: HangingPieceInfo[];
  whiteControlledCount: number;
  blackControlledCount: number;
  contestedCount: number;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 99,
};

const PIECE_NAMES_VI: Record<PieceSymbol, string> = {
  p: 'Tốt',
  n: 'Mã',
  b: 'Tượng',
  r: 'Xe',
  q: 'Hậu',
  k: 'Vua',
};

function allSquares(): Square[] {
  const list: Square[] = [];
  for (const r of RANKS) {
    for (const f of FILES) {
      list.push(`${f}${r}` as Square);
    }
  }
  return list;
}

const ALL_SQUARES = allSquares();

/**
 * Computes how many White and Black pieces attack/defend each of the 64 squares,
 * and flags hanging or under-defended pieces in plain Vietnamese.
 */
export function analyzeThreatRadar(fen: string): ThreatRadarResult | null {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return null;
  }

  const controlMap = {} as Record<Square, SquareControl>;
  const hangingPieces: HangingPieceInfo[] = [];
  let whiteControlledCount = 0;
  let blackControlledCount = 0;
  let contestedCount = 0;

  for (const sq of ALL_SQUARES) {
    const wAttackers = chess.attackers(sq, 'w');
    const bAttackers = chess.attackers(sq, 'b');
    const white = wAttackers.length;
    const black = bAttackers.length;
    controlMap[sq] = { white, black };

    if (white > black) whiteControlledCount++;
    else if (black > white) blackControlledCount++;
    else if (white > 0 && black > 0) contestedCount++;

    const piece = chess.get(sq);
    if (!piece || piece.type === 'k') continue;

    const enemyAttackers = piece.color === 'w' ? bAttackers : wAttackers;
    const ownDefenders = piece.color === 'w' ? wAttackers : bAttackers;
    if (enemyAttackers.length === 0) continue;

    const pieceVal = PIECE_VALUES[piece.type];
    const cheapestAttackerVal = Math.min(
      ...enemyAttackers.map((attSq) => {
        const p = chess.get(attSq);
        return p ? PIECE_VALUES[p.type] : 99;
      }),
    );

    const sideVi = piece.color === 'w' ? 'Trắng' : 'Đen';
    const pieceVi = PIECE_NAMES_VI[piece.type];

    if (ownDefenders.length === 0) {
      hangingPieces.push({
        square: sq,
        color: piece.color,
        piece: piece.type,
        attackers: enemyAttackers.length,
        defenders: 0,
        reasonVi: `${pieceVi} ${sideVi} tại ${sq} đang bị treo (không có quân bảo vệ).`,
      });
    } else if (cheapestAttackerVal < pieceVal) {
      hangingPieces.push({
        square: sq,
        color: piece.color,
        piece: piece.type,
        attackers: enemyAttackers.length,
        defenders: ownDefenders.length,
        reasonVi: `${pieceVi} ${sideVi} tại ${sq} bị quân giá trị nhỏ hơn tấn công.`,
      });
    } else if (enemyAttackers.length > ownDefenders.length) {
      hangingPieces.push({
        square: sq,
        color: piece.color,
        piece: piece.type,
        attackers: enemyAttackers.length,
        defenders: ownDefenders.length,
        reasonVi: `${pieceVi} ${sideVi} tại ${sq} thiếu quân bảo vệ (${enemyAttackers.length} công / ${ownDefenders.length} thủ).`,
      });
    }
  }

  return {
    controlMap,
    hangingPieces,
    whiteControlledCount,
    blackControlledCount,
    contestedCount,
  };
}

/**
 * Builds a legal null-move FEN (flipping side-to-move) so the engine can find
 * what the opponent threatens to play if we do nothing.
 * Returns null if the side to move is currently in check (flipping turn would be illegal).
 */
export function buildNullMoveFen(fen: string): string | null {
  try {
    const chess = new Chess(fen);
    if (chess.inCheck() || chess.isGameOver()) return null;
    const parts = chess.fen().split(/\s+/);
    if (parts.length < 4) return null;
    const flippedTurn = parts[1] === 'w' ? 'b' : 'w';
    const candidate = `${parts[0]} ${flippedTurn} ${parts[2]} - 0 ${parts[5] ?? '1'}`;
    // Validate candidate FEN with chess.js before returning
    const check = new Chess(candidate);
    if (check.isGameOver()) return null;
    return check.fen();
  } catch {
    return null;
  }
}
