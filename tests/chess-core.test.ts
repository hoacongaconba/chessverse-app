import { describe, expect, it } from 'vitest';
import {
  computeMaterialBalance,
  getGameOutcome,
  getLegalTargets,
  isPromotionMove,
  safeCreateGame,
} from '@/lib/chess/rules';
import { safeLoadPgn } from '@/lib/chess/notation';
import { classifyMoveDelta } from '@/lib/chess/classifier';

describe('Chess Core Rules & Safety', () => {
  it('loads valid FEN and rejects malformed FEN without throwing', () => {
    const valid = safeCreateGame();
    expect(valid.ok).toBe(true);

    const malformed = safeCreateGame('not-a-valid-fen-at-all');
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.error.length).toBeGreaterThan(5);
    }

    const missingKing = safeCreateGame('4k3/8/8/8/8/8/8/8 w - - 0 1');
    expect(missingKing.ok).toBe(false);
  });

  it('parses valid PGN into step-by-step FEN snapshots and rejects garbage PGN', () => {
    const samplePgn = `[Event "Test Game"]
[White "Carlsen"]
[Black "Nepo"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6`;
    const parsed = safeLoadPgn(samplePgn);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.headers.White).toBe('Carlsen');
      expect(parsed.moves.length).toBe(6);
      expect(parsed.fens.length).toBe(7); // initial + 6 plies
    }

    const badPgn = safeLoadPgn('1. Zz9 Qq10 ### invalid');
    expect(badPgn.ok).toBe(false);
  });

  it('detects pawn promotion moves accurately for white and black', () => {
    const whitePromoFen = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';
    expect(isPromotionMove(whitePromoFen, 'e7', 'e8')).toBe(true);
    expect(isPromotionMove(whitePromoFen, 'e1', 'e2')).toBe(false);

    const blackPromoFen = '4k3/8/8/8/8/8/p7/1N2K3 b - - 0 1';
    expect(isPromotionMove(blackPromoFen, 'a2', 'a1')).toBe(true);
    expect(isPromotionMove(blackPromoFen, 'a2', 'b1')).toBe(true);
  });

  it('returns legal targets and identifies checkmate and stalemate outcomes', () => {
    const targets = getLegalTargets(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      'e2',
    );
    expect(targets).toEqual(expect.arrayContaining(['e3', 'e4']));

    // Fool's mate
    const mateGame = safeCreateGame();
    if (mateGame.ok) {
      mateGame.game.move('f3');
      mateGame.game.move('e5');
      mateGame.game.move('g4');
      mateGame.game.move('Qh4#');
      const outcome = getGameOutcome(mateGame.game);
      expect(outcome.over).toBe(true);
      expect(outcome.result).toBe('0-1');
    }

    // Stalemate position
    const stalemate = safeCreateGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(stalemate.ok).toBe(true);
    if (stalemate.ok) {
      const outcome = getGameOutcome(stalemate.game);
      expect(outcome.over).toBe(true);
      expect(outcome.result).toBe('1/2-1/2');
    }
  });

  it('computes material balance and classifies centipawn loss accurately', () => {
    const balance = computeMaterialBalance(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    );
    expect(balance.diff).toBe(0);

    // White missing queen
    const downQueen = computeMaterialBalance(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1',
    );
    expect(downQueen.diff).toBe(-9);
    expect(downQueen.capturedByBlack).toContain('q');

    expect(classifyMoveDelta(0, true)).toBe('best');
    expect(classifyMoveDelta(25, false)).toBe('good');
    expect(classifyMoveDelta(85, false)).toBe('inaccuracy');
    expect(classifyMoveDelta(170, false)).toBe('mistake');
    expect(classifyMoveDelta(350, false)).toBe('blunder');
  });
});
