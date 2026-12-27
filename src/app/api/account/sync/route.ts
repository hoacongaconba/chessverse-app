import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { DEMO_EMAIL, getSessionPayloadFromRequest, getSessionUser } from '@/lib/server/auth';
import { guestSyncSchema } from '@/lib/validation/schemas';
import { createBlunderFingerprint } from '@/lib/chess/blunder-vault';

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

    const { solvedPuzzles, completedLessons, puzzleRushBest, coordBest, games, blunderCards } = parsed.data;

    const clientRefIds = games.map((g) => g.clientRefId).filter((id): id is string => Boolean(id));

    // Parallelize independent DB reads/upserts to eliminate N+1 Neon round-trips
    const [, , existingGames, existingPref] = await Promise.all([
      Promise.all(
        solvedPuzzles.map((pid) =>
          prisma.puzzleProgress.upsert({
            where: { userId_puzzleId: { userId: user.id, puzzleId: pid } },
            create: { userId: user.id, puzzleId: pid, solved: true },
            update: { solved: true },
          }),
        ),
      ),
      Promise.all(
        completedLessons.map((lid) =>
          prisma.lessonProgress.upsert({
            where: { userId_lessonId: { userId: user.id, lessonId: lid } },
            create: { userId: user.id, lessonId: lid, completed: true, stepsDone: 1, totalSteps: 1 },
            update: { completed: true },
          }),
        ),
      ),
      clientRefIds.length > 0
        ? prisma.gameRecord.findMany({
            where: { userId: user.id, clientRefId: { in: clientRefIds } },
            select: { clientRefId: true },
          })
        : Promise.resolve([]),
      puzzleRushBest !== undefined || coordBest !== undefined
        ? prisma.userPreference.findUnique({ where: { userId: user.id } })
        : Promise.resolve(null),
    ]);

    const existingRefs = new Set(existingGames.map((g) => g.clientRefId).filter(Boolean));
    const newGames = games.filter((g) => !g.clientRefId || !existingRefs.has(g.clientRefId));
    const syncedGames = newGames.length;

    await Promise.all([
      ...newGames.map((g) =>
        prisma.gameRecord.create({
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
        }),
      ),
      ...(blunderCards.map((c) => {
        const fingerprint = createBlunderFingerprint(c.fenBefore, c.bestMoveUci);
        return prisma.blunderCard.upsert({
          where: { userId_fingerprint: { userId: user.id, fingerprint } },
          create: {
            userId: user.id,
            fingerprint,
            fenBefore: c.fenBefore,
            moverColor: c.moverColor,
            playedSan: c.playedSan,
            playedQuality: c.playedQuality,
            bestMoveUci: c.bestMoveUci.toLowerCase(),
            bestMoveSan: c.bestMoveSan,
            cpLoss: c.cpLoss,
            openingName: c.openingName,
            sourceLabel: c.sourceLabel,
          },
          update: {},
        });
      })),
      ...(puzzleRushBest !== undefined || coordBest !== undefined
        ? [
            prisma.userPreference.upsert({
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
            }),
          ]
        : []),
    ]);

    return NextResponse.json({
      ok: true,
      synced: {
        puzzles: solvedPuzzles.length,
        lessons: completedLessons.length,
        games: syncedGames,
        blunderCards: blunderCards.length,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Không thể đồng bộ dữ liệu lúc này.' }, { status: 500 });
  }
}
