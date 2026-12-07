import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  const [games, puzzles, lessons, preferences] = await Promise.all([
    prisma.gameRecord.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.puzzleProgress.findMany({
      where: { userId: user.id, solved: true },
      select: { puzzleId: true, rating: true, theme: true },
    }),
    prisma.lessonProgress.findMany({
      where: { userId: user.id, completed: true },
      select: { lessonId: true },
    }),
    prisma.userPreference.findUnique({ where: { userId: user.id } }),
  ]);

  const wins = games.filter((g) => g.outcome === 'win').length;
  const draws = games.filter((g) => g.outcome === 'draw').length;
  const losses = games.filter((g) => g.outcome === 'loss').length;

  return NextResponse.json({
    user,
    stats: {
      totalGames: games.length,
      wins,
      draws,
      losses,
      winRate: games.length > 0 ? Math.round((wins / games.length) * 100) : 0,
      puzzlesSolved: puzzles.length,
      lessonsCompleted: lessons.length,
      puzzleRushBest: preferences?.puzzleRushBest ?? 0,
      coordBest: preferences?.coordBest ?? 0,
    },
    solvedPuzzleIds: puzzles.map((p) => p.puzzleId),
    completedLessonIds: lessons.map((l) => l.lessonId),
    preferences: preferences ?? {
      themeMode: 'dark',
      boardTheme: 'emerald',
      soundEnabled: true,
      showCoordinates: true,
      puzzleRushBest: 0,
      coordBest: 0,
    },
    games,
  });
}
