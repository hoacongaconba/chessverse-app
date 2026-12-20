import { describe, expect, it } from 'vitest';
import {
  computeMaterialBalance,
  getGameOutcome,
  getLegalTargets,
  isPromotionMove,
  safeCreateGame,
} from '@/lib/chess/rules';
import { safeLoadPgn } from '@/lib/chess/notation';
import {
  MOVE_QUALITY_META,
  MOVE_QUALITY_ORDER,
  classifyEvaluatedMove,
  classifyMoveDelta,
  summarizeGameReview,
} from '@/lib/chess/classifier';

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

  it('classifies all 10 Chess.com-style move categories including Brilliant, Great, Book, Miss, and Blunder', () => {
    expect(MOVE_QUALITY_ORDER).toHaveLength(10);
    for (const q of MOVE_QUALITY_ORDER) {
      expect(MOVE_QUALITY_META[q].labelVi.length).toBeGreaterThan(0);
      expect(MOVE_QUALITY_META[q].symbol.length).toBeGreaterThan(0);
    }

    // 1. Morphy's Opera Game 16. Qb8+!! (Queen sacrifice forcing 16...Nxb8 17. Rd8#)
    const morphyBefore = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16';
    const morphyAfter = '1Q2kb1r/p2n1ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 b k - 2 16';
    const brilliant = classifyEvaluatedMove({
      ply: 31,
      san: 'Qb8+',
      uci: 'b3b8',
      from: 'b3',
      to: 'b8',
      fenBefore: morphyBefore,
      fenAfter: morphyAfter,
      moverColor: 'w',
      bestMoveUci: 'b3b8',
      bestMoveSan: 'Qb8+',
      evalBeforeCp: 10000,
      evalBeforeMate: 2,
      secondBestCp: 100,
      evalAfterCp: 10000,
      evalAfterMate: 1,
    });
    expect(brilliant.quality).toBe('brilliant');
    expect(brilliant.accuracy).toBe(100);

    // 2. Book move
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const book = classifyEvaluatedMove({
      ply: 1,
      san: 'e4',
      uci: 'e2e4',
      from: 'e2',
      to: 'e4',
      fenBefore: startFen,
      fenAfter: afterE4,
      moverColor: 'w',
      bestMoveUci: 'e2e4',
      evalBeforeCp: 20,
      evalBeforeMate: null,
      evalAfterCp: 20,
      evalAfterMate: null,
      isBookMove: true,
    });
    expect(book.quality).toBe('book');

    // 3. Great move (only winning move with >= 150 cp gap over 2nd best)
    const great = classifyEvaluatedMove({
      ply: 5,
      san: 'e4',
      uci: 'e2e4',
      from: 'e2',
      to: 'e4',
      fenBefore: startFen,
      fenAfter: afterE4,
      moverColor: 'w',
      bestMoveUci: 'e2e4',
      evalBeforeCp: 220,
      evalBeforeMate: null,
      secondBestCp: 20,
      evalAfterCp: 220,
      evalAfterMate: null,
    });
    expect(great.quality).toBe('great');

    // 4. Miss (had winning advantage >= 260 cp, dropped to equality ~20 cp)
    const miss = classifyEvaluatedMove({
      ply: 7,
      san: 'e4',
      uci: 'e2e4',
      from: 'e2',
      to: 'e4',
      fenBefore: startFen,
      fenAfter: afterE4,
      moverColor: 'w',
      bestMoveUci: 'd2d4',
      bestMoveSan: 'd4',
      evalBeforeCp: 340,
      evalBeforeMate: null,
      evalAfterCp: 20,
      evalAfterMate: null,
    });
    expect(miss.quality).toBe('miss');

    // 5. Blunder (black drops from equal to -400 cp)
    const blunder = classifyEvaluatedMove({
      ply: 8,
      san: 'e5',
      uci: 'e7e5',
      from: 'e7',
      to: 'e5',
      fenBefore: afterE4,
      fenAfter: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
      moverColor: 'b',
      bestMoveUci: 'c7c5',
      bestMoveSan: 'c5',
      evalBeforeCp: 10,
      evalBeforeMate: null,
      evalAfterCp: 420,
      evalAfterMate: null,
    });
    expect(blunder.quality).toBe('blunder');

    const summary = summarizeGameReview([book, great, brilliant, miss, blunder]);
    expect(summary.whiteCounts.brilliant).toBe(1);
    expect(summary.whiteCounts.book).toBe(1);
    expect(summary.whiteCounts.great).toBe(1);
    expect(summary.whiteCounts.miss).toBe(1);
    expect(summary.blackCounts.blunder).toBe(1);
    expect(summary.whiteAccuracy).toBeGreaterThan(summary.blackAccuracy);
  });
});
