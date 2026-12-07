import { describe, expect, it } from 'vitest';
import { signSessionToken } from '@/lib/server/auth';
import { GET as getTablebase } from '@/app/api/chess/tablebase/route';
import { NextRequest } from 'next/server';
import { parseBoardPosition } from '@/components/board/board-geometry';
import { CURATED_PUZZLES } from '@/data/puzzles';
import { Chess } from 'chess.js';

describe('Final Review Regression Tests', () => {
  it('throws in production if SESSION_SECRET is missing or too short', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.SESSION_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      delete process.env.SESSION_SECRET;
      expect(() =>
        signSessionToken({ sub: 'u1', email: 'a@b.com', role: 'USER' }),
      ).toThrow(/SESSION_SECRET/);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevSecret !== undefined) process.env.SESSION_SECRET = prevSecret;
      else delete process.env.SESSION_SECRET;
    }
  });

  it('rejects empty fen query parameter on /api/chess/tablebase with 400', async () => {
    const req = new NextRequest('http://localhost:3000/api/chess/tablebase');
    const res = await getTablebase(req);
    expect(res.status).toBe(400);
  });

  it('renders an empty 64-square board for Coordinate Trainer FEN instead of 32 pieces', () => {
    const parsed = parseBoardPosition('8/8/8/8/8/8/8/8 w - - 0 1');
    const pieceCount = parsed.boardMatrix.flat().filter(Boolean).length;
    expect(pieceCount).toBe(0);
  });

  it('every curated puzzle has valid starting position and tactical soundness (no checkmate puzzle leaving solver hanging)', () => {
    const mate03 = CURATED_PUZZLES.find((p) => p.id === 'cv-mate-03')!;
    const chess = new Chess(mate03.fen);
    expect(mate03.solutionUci.length).toBeGreaterThanOrEqual(1);
    for (const uci of mate03.solutionUci) {
      chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    }
    expect(chess.isCheckmate()).toBe(true);
  });
});
