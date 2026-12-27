import { Chess, DEFAULT_POSITION, type Color, type PieceSymbol, type Square } from 'chess.js';

interface EditorPiece {
  type: PieceSymbol;
  color: Color;
}

export type EditorBoardMap = Partial<Record<Square, EditorPiece>>;

export interface CastlingFlags {
  K: boolean;
  Q: boolean;
  k: boolean;
  q: boolean;
}

export interface EditorSetup {
  board: EditorBoardMap;
  turn: Color;
  castling: CastlingFlags;
  enPassant: string;
}

export interface EditorPreset {
  id: string;
  labelVi: string;
  fen: string;
}

export const EDITOR_PRESETS: EditorPreset[] = [
  { id: 'start', labelVi: 'Thế cờ khởi đầu', fen: DEFAULT_POSITION },
  { id: 'kings-only', labelVi: 'Chỉ giữ 2 Vua', fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1' },
  { id: 'kp-endgame', labelVi: 'Tàn cuộc Vua + Tốt', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1' },
  { id: 'rook-endgame', labelVi: 'Tàn cuộc Xe', fen: '6k1/5p2/6p1/8/8/6P1/5P1P/3R2K1 w - - 0 1' },
  { id: 'mate-drill', labelVi: 'Thế chiếu bí cơ bản', fen: '6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1' },
];

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function parseFenToSetup(fen: string): EditorSetup {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] ?? '8/8/8/8/8/8/8/8';
  const rows = placement.split('/');
  const board: EditorBoardMap = {};

  for (let r = 0; r < 8; r++) {
    const rankStr = rows[r] ?? '8';
    const rankNum = 8 - r;
    let col = 0;
    for (const ch of rankStr) {
      if (ch >= '1' && ch <= '8') {
        col += Number(ch);
      } else if (col < 8) {
        const lower = ch.toLowerCase() as PieceSymbol;
        if (['p', 'n', 'b', 'r', 'q', 'k'].includes(lower)) {
          const sq = `${FILES[col]}${rankNum}` as Square;
          board[sq] = {
            type: lower,
            color: ch === ch.toUpperCase() ? 'w' : 'b',
          };
        }
        col++;
      }
    }
  }

  const turn: Color = parts[1] === 'b' ? 'b' : 'w';
  const castleStr = parts[2] ?? '-';
  const castling: CastlingFlags = {
    K: castleStr.includes('K'),
    Q: castleStr.includes('Q'),
    k: castleStr.includes('k'),
    q: castleStr.includes('q'),
  };
  const enPassant = parts[3] && /^[a-h][36]$/.test(parts[3]) ? parts[3] : '-';

  return { board, turn, castling, enPassant };
}

export function buildFenFromSetup(
  board: EditorBoardMap,
  turn: Color,
  castling: CastlingFlags,
  enPassant = '-',
): string {
  const ranks: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (const f of FILES) {
      const sq = `${f}${r}` as Square;
      const p = board[sq];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) row += String(empty);
    ranks.push(row);
  }

  // Only keep castling rights if corresponding King & Rook are actually on home squares
  let castle = '';
  if (castling.K && board.e1?.type === 'k' && board.e1.color === 'w' && board.h1?.type === 'r' && board.h1.color === 'w') castle += 'K';
  if (castling.Q && board.e1?.type === 'k' && board.e1.color === 'w' && board.a1?.type === 'r' && board.a1.color === 'w') castle += 'Q';
  if (castling.k && board.e8?.type === 'k' && board.e8.color === 'b' && board.h8?.type === 'r' && board.h8.color === 'b') castle += 'k';
  if (castling.q && board.e8?.type === 'k' && board.e8.color === 'b' && board.a8?.type === 'r' && board.a8.color === 'b') castle += 'q';
  if (!castle) castle = '-';

  const ep = /^[a-h][36]$/.test(enPassant) ? enPassant : '-';
  return `${ranks.join('/')} ${turn} ${castle} ${ep} 0 1`;
}

export function validateEditorPosition(fen: string): { valid: boolean; errors: string[] } {
  const setup = parseFenToSetup(fen);
  const errors: string[] = [];
  let whiteKings = 0;
  let blackKings = 0;
  let invalidPawns = 0;

  for (const [sq, piece] of Object.entries(setup.board)) {
    if (!piece) continue;
    if (piece.type === 'k') {
      if (piece.color === 'w') whiteKings++;
      else blackKings++;
    }
    if (piece.type === 'p' && (sq[1] === '1' || sq[1] === '8')) {
      invalidPawns++;
    }
  }

  if (whiteKings !== 1) errors.push(`Cần đúng 1 Vua Trắng (hiện có ${whiteKings}).`);
  if (blackKings !== 1) errors.push(`Cần đúng 1 Vua Đen (hiện có ${blackKings}).`);
  if (invalidPawns > 0) errors.push('Không được đặt quân Tốt ở hàng 1 hoặc hàng 8.');

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  try {
    const chess = new Chess(fen);
    // Verify the side NOT to move is not currently in check
    const oppColor: Color = setup.turn === 'w' ? 'b' : 'w';
    let oppKingSq: Square | null = null;
    for (const [sq, p] of Object.entries(setup.board)) {
      if (p?.type === 'k' && p.color === oppColor) {
        oppKingSq = sq as Square;
        break;
      }
    }
    if (oppKingSq && chess.isAttacked(oppKingSq, setup.turn)) {
      errors.push('Phe không đến lượt đang bị chiếu — thế cờ không hợp lệ.');
      return { valid: false, errors };
    }
    return { valid: true, errors: [] };
  } catch {
    errors.push('Chuỗi FEN không hợp lệ theo luật cờ vua chuẩn.');
    return { valid: false, errors };
  }
}
