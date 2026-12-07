import { describe, expect, it } from 'vitest';
import { filterAndSortPuzzles, evaluatePuzzleAttempt } from '@/lib/chess/puzzle-logic';
import { CURATED_PUZZLES } from '@/data/puzzles';

describe('Puzzle Logic, Filtering & Sorting', () => {
  it('filters puzzles by theme and sorts by Elo ascending/descending', () => {
    const mates = filterAndSortPuzzles(CURATED_PUZZLES, { theme: 'mate', sort: 'elo_asc' });
    expect(mates.length).toBeGreaterThanOrEqual(4);
    expect(mates.every((p) => p.theme === 'mate')).toBe(true);
    for (let i = 1; i < mates.length; i++) {
      expect(mates[i].rating).toBeGreaterThanOrEqual(mates[i - 1].rating);
    }

    const hardFirst = filterAndSortPuzzles(CURATED_PUZZLES, { theme: 'all', sort: 'elo_desc' });
    expect(hardFirst[0].rating).toBeGreaterThanOrEqual(hardFirst[hardFirst.length - 1].rating);
  });

  it('evaluates player puzzle moves, advances opponent reply, and detects completion or wrong move', () => {
    const puzzle = CURATED_PUZZLES.find((p) => p.solutionUci.length === 3)!;
    const wrong = evaluatePuzzleAttempt(puzzle.fen, puzzle.solutionUci, 0, 'a2a3');
    expect(wrong.status).toBe('wrong');

    const firstGood = evaluatePuzzleAttempt(puzzle.fen, puzzle.solutionUci, 0, puzzle.solutionUci[0]);
    expect(firstGood.status).toBe('continue');
    expect(firstGood.nextIndex).toBe(2); // auto-played opponent reply at index 1

    const finalGood = evaluatePuzzleAttempt(firstGood.fen, puzzle.solutionUci, 2, puzzle.solutionUci[2]);
    expect(finalGood.status).toBe('solved');
  });
});
