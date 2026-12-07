import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';
import { saveGameSchema } from '@/lib/validation/schemas';

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = saveGameSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu ván cờ không hợp lệ.' }, { status: 400 });
    }

    const d = parsed.data;
    const record = await prisma.gameRecord.create({
      data: {
        userId: user.id,
        clientRefId: d.clientRefId,
        mode: d.mode,
        opponentName: d.opponentName,
        opponentElo: d.opponentElo,
        playerColor: d.playerColor,
        result: d.result,
        outcome: d.outcome,
        timeControl: d.timeControl,
        openingName: d.openingName,
        movesCount: d.movesCount,
        pgn: d.pgn,
        finalFen: d.finalFen,
        accuracy: d.accuracy ?? null,
        eloAfter: d.eloAfter,
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { eloRating: d.eloAfter, lastActiveAt: new Date() },
    });

    return NextResponse.json({ game: record }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu ván cờ.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const gameId = searchParams.get('id');
  if (!gameId) {
    return NextResponse.json({ error: 'Thiếu mã ván cờ.' }, { status: 400 });
  }

  await prisma.gameRecord.deleteMany({
    where: { id: gameId, userId: user.id },
  });

  return NextResponse.json({ ok: true });
}
