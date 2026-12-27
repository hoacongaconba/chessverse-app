import { Chess, DEFAULT_POSITION, type Move, type PieceSymbol, type Square } from 'chess.js';

export type SafeGameResult =
  | { ok: true; game: Chess }
  | { ok: false; error: string };

export interface GameOutcome {
  over: boolean;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  reasonVi: string;
}

export interface MaterialBalance {
  white: number;
  black: number;
  diff: number; // positive = white ahead
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
}

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const INITIAL_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

export function safeCreateGame(fen?: string): SafeGameResult {
  try {
    const trimmed = fen?.trim();
    const game = trimmed ? new Chess(trimmed) : new Chess(DEFAULT_POSITION);
    return { ok: true, game };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'FEN không hợp lệ.';
    return {
      ok: false,
      error: `Chuỗi FEN không hợp lệ (${message}). Vui lòng kiểm tra lại định dạng 6 trường chuẩn.`,
    };
  }
}

export function getLegalTargets(fen: string, square: Square): Square[] {
  const created = safeCreateGame(fen);
  if (!created.ok) return [];
  const moves = created.game.moves({ square, verbose: true }) as Move[];
  return Array.from(new Set(moves.map((m) => m.to)));
}

export function isPromotionMove(fen: string, from: Square, to: Square): boolean {
  const created = safeCreateGame(fen);
  if (!created.ok) return false;
  const piece = created.game.get(from);
  if (!piece || piece.type !== 'p') return false;
  const targetRank = to[1];
  if ((piece.color === 'w' && targetRank !== '8') || (piece.color === 'b' && targetRank !== '1')) {
    return false;
  }
  const legal = created.game.moves({ square: from, verbose: true }) as Move[];
  return legal.some((m) => m.to === to && Boolean(m.promotion));
}

export function getGameOutcome(game: Chess): GameOutcome {
  if (game.isCheckmate()) {
    const winner = game.turn() === 'w' ? '0-1' : '1-0';
    return {
      over: true,
      result: winner,
      reasonVi: winner === '1-0' ? 'Chiếu hết — Trắng thắng' : 'Chiếu hết — Đen thắng',
    };
  }
  if (game.isStalemate()) {
    return { over: true, result: '1/2-1/2', reasonVi: 'Hòa cờ do hết nước đi (Stalemate)' };
  }
  if (game.isThreefoldRepetition()) {
    return { over: true, result: '1/2-1/2', reasonVi: 'Hòa cờ do lặp lại thế cờ 3 lần' };
  }
  if (game.isInsufficientMaterial()) {
    return { over: true, result: '1/2-1/2', reasonVi: 'Hòa cờ do không đủ lực lượng chiếu hết' };
  }
  if (game.isDraw()) {
    return { over: true, result: '1/2-1/2', reasonVi: 'Hòa cờ (luật 50 nước)' };
  }
  return { over: false, result: '*', reasonVi: '' };
}

export function countPieces(fen: string): number {
  const placement = fen.split(' ')[0] ?? '';
  let count = 0;
  for (const ch of placement) {
    if (/[prnbqkPRNBQK]/.test(ch)) count++;
  }
  return count;
}

export function computeMaterialBalance(fen: string): MaterialBalance {
  const created = safeCreateGame(fen);
  if (!created.ok) {
    return { white: 0, black: 0, diff: 0, capturedByWhite: [], capturedByBlack: [] };
  }
  const counts = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };
  let white = 0;
  let black = 0;

  for (const row of created.game.board()) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.color === 'w') {
        white += PIECE_VALUES[cell.type];
        if (cell.type !== 'k') counts.w[cell.type]++;
      } else {
        black += PIECE_VALUES[cell.type];
        if (cell.type !== 'k') counts.b[cell.type]++;
      }
    }
  }

  const order: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];

  for (const type of order) {
    const missingBlack = Math.max(0, INITIAL_COUNTS[type] - counts.b[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(type);
    const missingWhite = Math.max(0, INITIAL_COUNTS[type] - counts.w[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(type);
  }

  return {
    white,
    black,
    diff: white - black,
    capturedByWhite,
    capturedByBlack,
  };
}

/**
 * Checks whether a premove from -> to is geometrically possible for `pieceType`
 * of `color` (ignoring blocking pieces and check so players can anticipate captures).
 */
export function isPseudoLegalPremove(
  pieceType: PieceSymbol,
  color: 'w' | 'b',
  from: Square,
  to: Square,
): boolean {
  if (from === to) return false;
  const df = to.charCodeAt(0) - from.charCodeAt(0);
  const dr = Number(to[1]) - Number(from[1]);
  const adf = Math.abs(df);
  const adr = Math.abs(dr);

  switch (pieceType) {
    case 'p': {
      const dir = color === 'w' ? 1 : -1;
      const startRank = color === 'w' ? 2 : 7;
      if (dr === dir && adf <= 1) return true;
      if (dr === 2 * dir && adf === 0 && Number(from[1]) === startRank) return true;
      return false;
    }
    case 'n':
      return (adf === 1 && adr === 2) || (adf === 2 && adr === 1);
    case 'b':
      return adf === adr && adf > 0;
    case 'r':
      return (adf === 0 && adr > 0) || (adr === 0 && adf > 0);
    case 'q':
      return adf === adr || adf === 0 || adr === 0;
    case 'k':
      // Include 2-square castling premoves on home rank
      return (adf <= 1 && adr <= 1) || (adr === 0 && adf === 2 && (from === 'e1' || from === 'e8'));
  }
}
