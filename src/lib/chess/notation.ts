import { Chess, DEFAULT_POSITION, type Move } from 'chess.js';

export type SafePgnResult =
  | {
      ok: true;
      game: Chess;
      headers: Record<string, string>;
      fens: string[];
      moves: Move[];
    }
  | { ok: false; error: string };

export function safeLoadPgn(rawPgn: string): SafePgnResult {
  const pgn = rawPgn.trim();
  if (!pgn) {
    return { ok: false, error: 'Nội dung PGN đang trống.' };
  }
  try {
    const game = new Chess();
    game.loadPgn(pgn);
    const verboseMoves = game.history({ verbose: true }) as Move[];
    if (verboseMoves.length === 0 && !pgn.includes('[FEN')) {
      return { ok: false, error: 'Không tìm thấy nước đi hợp lệ trong PGN.' };
    }
    const headers: Record<string, string> = {};
    const rawHeaders = game.getHeaders();
    for (const [key, val] of Object.entries(rawHeaders)) {
      if (typeof val === 'string') headers[key] = val;
    }

    const startFen = headers.FEN || DEFAULT_POSITION;
    const fens: string[] = [startFen];
    for (const move of verboseMoves) {
      fens.push(move.after);
    }

    return {
      ok: true,
      game,
      headers,
      fens,
      moves: verboseMoves,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Định dạng PGN sai.';
    return {
      ok: false,
      error: `Không thể đọc PGN (${message}). Vui lòng kiểm tra lại ký hiệu nước đi chuẩn (SAN).`,
    };
  }
}

export function uciToMoveParts(uci: string): { from: string; to: string; promotion?: string } | null {
  const clean = uci.trim().toLowerCase();
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(clean)) return null;
  return {
    from: clean.slice(0, 2),
    to: clean.slice(2, 4),
    promotion: clean[4],
  };
}

export function uciLineToSan(fen: string, uciMoves: string[], maxMoves = 8): string[] {
  try {
    const chess = new Chess(fen);
    const out: string[] = [];
    for (const uci of uciMoves.slice(0, maxMoves)) {
      const parts = uciToMoveParts(uci);
      if (!parts) break;
      const moved = chess.move(parts);
      if (!moved) break;
      out.push(moved.san);
    }
    return out;
  } catch {
    return [];
  }
}
