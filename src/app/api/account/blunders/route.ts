import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';
import { blunderCardCreateSchema } from '@/lib/validation/schemas';
import { createBlunderFingerprint } from '@/lib/chess/blunder-vault';
import { safeCreateGame } from '@/lib/chess/rules';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  const cards = await prisma.blunderCard.findMany({
    where: { userId: user.id },
    orderBy: [{ nextReviewAt: 'asc' }, { createdAt: 'desc' }],
    take: 100,
  });

  return NextResponse.json({
    cards: cards.map((c) => ({
      ...c,
      nextReviewAt: c.nextReviewAt.toISOString(),
      createdAt: c.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const items = Array.isArray(body?.cards) ? body.cards.slice(0, 30) : [body];
    const createdCards = [];

    for (const raw of items) {
      const parsed = blunderCardCreateSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Dữ liệu thẻ sai lầm không hợp lệ.' },
          { status: 400 },
        );
      }

      const data = parsed.data;
      const validFen = safeCreateGame(data.fenBefore);
      if (!validFen.ok) {
        return NextResponse.json({ error: validFen.error }, { status: 400 });
      }

      const fingerprint = createBlunderFingerprint(data.fenBefore, data.bestMoveUci);
      const saved = await prisma.blunderCard.upsert({
        where: { userId_fingerprint: { userId: user.id, fingerprint } },
        create: {
          userId: user.id,
          fingerprint,
          fenBefore: data.fenBefore,
          moverColor: data.moverColor,
          playedSan: data.playedSan,
          playedQuality: data.playedQuality,
          bestMoveUci: data.bestMoveUci.toLowerCase(),
          bestMoveSan: data.bestMoveSan,
          cpLoss: data.cpLoss,
          openingName: data.openingName,
          sourceLabel: data.sourceLabel,
        },
        update: {
          sourceLabel: data.sourceLabel,
          openingName: data.openingName,
        },
      });
      createdCards.push({
        ...saved,
        nextReviewAt: saved.nextReviewAt.toISOString(),
        createdAt: saved.createdAt.toISOString(),
      });
    }

    return NextResponse.json({ ok: true, cards: createdCards }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu thẻ sai lầm.' }, { status: 500 });
  }
}
