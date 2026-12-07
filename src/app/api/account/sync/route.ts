import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { DEMO_EMAIL, getSessionPayloadFromRequest, getSessionUser } from '@/lib/server/auth';
import { guestSyncSchema } from '@/lib/validation/schemas';

export async function POST(request: NextRequest) {
  const payload = getSessionPayloadFromRequest(request);
  if (!payload) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập để đồng bộ.' }, { status: 401 });
  }

  // Guard shared Demo account from guest data pollution (Review Focus #5)
  if (payload.email === DEMO_EMAIL) {
    return NextResponse.json(
      { error: 'Tài khoản Demo dùng chung không hỗ trợ gộp dữ liệu khách. Hãy đăng ký tài khoản riêng miễn phí!' },
      { status: 403 },
    );
  }

  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Phiên đăng nhập không hợp lệ.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = guestSyncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu đồng bộ không hợp lệ.' }, { status: 400 });
    }

    const { solvedPuzzles, completedLessons, puzzleRushBest, coordBest, games } = parsed.data;
    let syncedGames = 0;

    for (const pid of solvedPuzzles) {
      await prisma.puzzleProgress.upsert({
        where: { userId_puzzleId: { userId: user.id, puzzleId: pid } },
        create: { userId: user.id, puzzleId: pid, solved: true },
        update: { solved: true },
      });
    }

    for (const lid of completedLessons) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: user.id, lessonId: lid } },
        create: { userId: user.id, lessonId: lid, completed: true, stepsDone: 1, totalSteps: 1 },
        update: { completed: true },
      });
    }

    for (const g of games) {
      if (g.clientRefId) {
        const existing = await prisma.gameRecord.findUnique({
          where: { userId_clientRefId: { userId: user.id, clientRefId: g.clientRefId } },
        });
        if (existing) continue;
      }
      await prisma.gameRecord.create({
        data: {
          userId: user.id,
          clientRefId: g.clientRefId,
          mode: g.mode,
          opponentName: g.opponentName,
          opponentElo: g.opponentElo,
          playerColor: g.playerColor,
          result: g.result,
          outcome: g.outcome,
          timeControl: g.timeControl,
          openingName: g.openingName,
          movesCount: g.movesCount,
          pgn: g.pgn,
          finalFen: g.finalFen,
          accuracy: g.accuracy ?? null,
          eloAfter: g.eloAfter,
        },
      });
      syncedGames++;
    }

    if (puzzleRushBest !== undefined || coordBest !== undefined) {
      const existingPref = await prisma.userPreference.findUnique({ where: { userId: user.id } });
      await prisma.userPreference.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          puzzleRushBest: puzzleRushBest ?? 0,
          coordBest: coordBest ?? 0,
        },
        update: {
          puzzleRushBest: Math.max(existingPref?.puzzleRushBest ?? 0, puzzleRushBest ?? 0),
          coordBest: Math.max(existingPref?.coordBest ?? 0, coordBest ?? 0),
        },
      });
    }

    return NextResponse.json({
      ok: true,
      synced: {
        puzzles: solvedPuzzles.length,
        lessons: completedLessons.length,
        games: syncedGames,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Không thể đồng bộ dữ liệu lúc này.' }, { status: 500 });
  }
}
