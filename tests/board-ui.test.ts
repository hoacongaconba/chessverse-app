import { describe, expect, it } from 'vitest';
import {
  BOARD_THEMES,
  squareToCoords,
  coordsToSquare,
  arrowSvgLine,
} from '@/components/board/board-geometry';
import { mergeGuestProgress, createEmptyProgress } from '@/lib/chess/progress-store';

describe('Board Geometry & Local Progress Store', () => {
  it('maps board squares accurately for both White and Black orientations', () => {
    expect(squareToCoords('a8', 'w')).toEqual({ row: 0, col: 0 });
    expect(squareToCoords('h1', 'w')).toEqual({ row: 7, col: 7 });
    expect(squareToCoords('a8', 'b')).toEqual({ row: 7, col: 7 });
    expect(squareToCoords('h1', 'b')).toEqual({ row: 0, col: 0 });

    expect(coordsToSquare(0, 0, 'w')).toBe('a8');
    expect(coordsToSquare(0, 0, 'b')).toBe('h1');
  });

  it('projects arrow SVG coordinates cleanly inside 800x800 viewBox', () => {
    const line = arrowSvgLine('e2', 'e4', 'w');
    expect(line.x1).toBe(450);
    expect(line.y1).toBe(650);
    expect(line.x2).toBe(450);
    expect(line.y2).toBe(450);
    expect(Object.keys(BOARD_THEMES)).toEqual(['emerald', 'obsidian', 'walnut', 'arctic']);
  });

  it('deduplicates guest progress cleanly when merging', () => {
    const base = createEmptyProgress();
    const updated = mergeGuestProgress(base, {
      solvedPuzzles: ['p-1', 'p-1', 'p-2'],
      completedLessons: ['l-1'],
      puzzleRushBest: 12,
      coordBest: 19,
    });
    expect(updated.solvedPuzzles).toEqual(['p-1', 'p-2']);
    expect(updated.puzzleRushBest).toBe(12);
    expect(updated.coordBest).toBe(19);
  });
});
