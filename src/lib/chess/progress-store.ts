import type { BoardThemeKey } from '@/components/board/board-geometry';
import { mergeBlunderCards, type BlunderCardItem } from './blunder-vault';

export interface LocalGameRecord {
  clientRefId: string;
  mode: 'bot' | 'local' | 'analysis';
  opponentName: string;
  opponentElo: number;
  playerColor: 'w' | 'b';
  result: '1-0' | '0-1' | '1/2-1/2';
  outcome: 'win' | 'loss' | 'draw';
  timeControl: string;
  openingName: string;
  movesCount: number;
  pgn: string;
  finalFen: string;
  eloAfter: number;
  createdAt: string;
}

export interface LocalProgress {
  eloRating: number;
  puzzleRating: number;
  streakDays: number;
  solvedPuzzles: string[];
  completedLessons: string[];
  puzzleRushBest: number;
  coordBest: number;
  memoryBest: number;
  blindfoldWins: number;
  boardTheme: BoardThemeKey;
  soundEnabled: boolean;
  showCoordinates: boolean;
  games: LocalGameRecord[];
  blunderCards: BlunderCardItem[];
}

export function createEmptyProgress(): LocalProgress {
  return {
    eloRating: 1200,
    puzzleRating: 1200,
    streakDays: 1,
    solvedPuzzles: [],
    completedLessons: [],
    puzzleRushBest: 0,
    coordBest: 0,
    memoryBest: 0,
    blindfoldWins: 0,
    boardTheme: 'emerald',
    soundEnabled: true,
    showCoordinates: true,
    games: [],
    blunderCards: [],
  };
}

export function mergeGuestProgress(
  base: LocalProgress,
  patch: Partial<LocalProgress>,
): LocalProgress {
  const solvedPuzzles = Array.from(
    new Set([...base.solvedPuzzles, ...(patch.solvedPuzzles ?? [])]),
  );
  const completedLessons = Array.from(
    new Set([...base.completedLessons, ...(patch.completedLessons ?? [])]),
  );
  const seenGames = new Set<string>();
  const mergedGames: LocalGameRecord[] = [];
  for (const g of [...(patch.games ?? []), ...base.games]) {
    if (seenGames.has(g.clientRefId)) continue;
    seenGames.add(g.clientRefId);
    mergedGames.push(g);
  }

  return {
    eloRating: patch.eloRating ?? base.eloRating,
    puzzleRating: patch.puzzleRating ?? base.puzzleRating,
    streakDays: Math.max(base.streakDays, patch.streakDays ?? 0),
    solvedPuzzles,
    completedLessons,
    puzzleRushBest: Math.max(base.puzzleRushBest, patch.puzzleRushBest ?? 0),
    coordBest: Math.max(base.coordBest, patch.coordBest ?? 0),
    memoryBest: Math.max(base.memoryBest, patch.memoryBest ?? 0),
    blindfoldWins: Math.max(base.blindfoldWins, patch.blindfoldWins ?? 0),
    boardTheme: patch.boardTheme ?? base.boardTheme,
    soundEnabled: patch.soundEnabled ?? base.soundEnabled,
    showCoordinates: patch.showCoordinates ?? base.showCoordinates,
    games: mergedGames.slice(0, 50),
    blunderCards: mergeBlunderCards(base.blunderCards, patch.blunderCards ?? []),
  };
}
