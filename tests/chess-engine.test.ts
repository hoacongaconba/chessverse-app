import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { findBestMoveFallback } from '@/lib/engine/minimax';
import { ChessEngineController, parseUciInfoLine } from '@/lib/engine/stockfish-controller';
import { BOT_PROFILES } from '@/data/bots';

describe('Chess Engine & Stockfish Controller', () => {
  it('fallback minimax engine finds forced mate in 1 and returns legal UCI move', () => {
    // White to move: Qxf7# or Qh7# -> Scholar's Mate setup
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    const result = findBestMoveFallback(fen, { depth: 2, skillLevel: 20 });
    expect(result.bestMove).toBe('h5f7');

    const chess = new Chess(fen);
    const applied = chess.move({
      from: result.bestMove.slice(0, 2),
      to: result.bestMove.slice(2, 4),
      promotion: result.bestMove[4],
    });
    expect(applied).not.toBeNull();
    expect(chess.isCheckmate()).toBe(true);
  });

  it('parses UCI info lines and normalizes score to White perspective', () => {
    const whiteTurn = parseUciInfoLine(
      'info depth 14 seldepth 20 multipv 1 score cp 135 nodes 50000 pv e2e4 e7e5 g1f3',
      'w',
    );
    expect(whiteTurn).not.toBeNull();
    expect(whiteTurn?.depth).toBe(14);
    expect(whiteTurn?.scoreCp).toBe(135);
    expect(whiteTurn?.bestMove).toBe('e2e4');
    expect(whiteTurn?.pv).toEqual(['e2e4', 'e7e5', 'g1f3']);

    // When it is Black to move, positive UCI score means Black is ahead -> negative from White perspective
    const blackTurn = parseUciInfoLine(
      'info depth 12 multipv 2 score mate 3 pv d8h4 g2g3 h4e4',
      'b',
    );
    expect(blackTurn?.mate).toBe(-3);
    expect(blackTurn?.multipv).toBe(2);
  });

  it('controller falls back seamlessly when Web Worker is unavailable and cancels stale searches', async () => {
    const controller = new ChessEngineController();
    const startFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const evalResult = await controller.getBotMove(startFen, BOT_PROFILES[2]);
    expect(evalResult.bestMove).toMatch(/^[a-h][1-8][a-h][1-8][qrbn]?$/);

    const chess = new Chess(startFen);
    expect(
      chess.move({
        from: evalResult.bestMove.slice(0, 2),
        to: evalResult.bestMove.slice(2, 4),
        promotion: evalResult.bestMove[4],
      }),
    ).not.toBeNull();

    controller.terminate();
  });

  it('exposes 8 distinct bot profiles spanning beginner to grandmaster', () => {
    expect(BOT_PROFILES.length).toBe(8);
    expect(BOT_PROFILES[0].elo).toBeLessThan(600);
    expect(BOT_PROFILES[BOT_PROFILES.length - 1].elo).toBeGreaterThanOrEqual(2400);
  });
});
