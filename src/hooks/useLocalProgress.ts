'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  createEmptyProgress,
  mergeGuestProgress,
  type LocalGameRecord,
  type LocalProgress,
} from '@/lib/chess/progress-store';
import type { BoardThemeKey } from '@/components/board/board-geometry';

const STORAGE_KEY = 'chessverse_guest_progress_v1';

export function useLocalProgress() {
  const [progress, setProgress] = useState<LocalProgress>(() => createEmptyProgress());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalProgress>;
        setProgress(mergeGuestProgress(createEmptyProgress(), parsed));
      }
    } catch {
      // ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  const updateProgress = useCallback((updater: (prev: LocalProgress) => LocalProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const recordGame = useCallback(
    (game: LocalGameRecord) => {
      updateProgress((prev) =>
        mergeGuestProgress(prev, {
          eloRating: game.eloAfter,
          games: [game],
        }),
      );
    },
    [updateProgress],
  );

  const markPuzzleSolved = useCallback(
    (puzzleId: string, ratingDelta = 12) => {
      updateProgress((prev) =>
        mergeGuestProgress(prev, {
          solvedPuzzles: [puzzleId],
          puzzleRating: prev.solvedPuzzles.includes(puzzleId)
            ? prev.puzzleRating
            : prev.puzzleRating + ratingDelta,
        }),
      );
    },
    [updateProgress],
  );

  const markLessonCompleted = useCallback(
    (lessonId: string) => {
      updateProgress((prev) =>
        mergeGuestProgress(prev, {
          completedLessons: [lessonId],
        }),
      );
    },
    [updateProgress],
  );

  const updateBestScores = useCallback(
    (patch: { puzzleRushBest?: number; coordBest?: number }) => {
      updateProgress((prev) => mergeGuestProgress(prev, patch));
    },
    [updateProgress],
  );

  const updateBoardPrefs = useCallback(
    (patch: { boardTheme?: BoardThemeKey; soundEnabled?: boolean; showCoordinates?: boolean }) => {
      updateProgress((prev) => mergeGuestProgress(prev, patch));
    },
    [updateProgress],
  );

  const removeGame = useCallback(
    (clientRefId: string) => {
      updateProgress((prev) => ({
        ...prev,
        games: prev.games.filter((g) => g.clientRefId !== clientRefId),
      }));
    },
    [updateProgress],
  );

  return {
    progress,
    hydrated,
    recordGame,
    markPuzzleSolved,
    markLessonCompleted,
    updateBestScores,
    updateBoardPrefs,
    removeGame,
  };
}
