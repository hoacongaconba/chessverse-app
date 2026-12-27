import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';
import { blunderCardReviewSchema } from '@/lib/validation/schemas';
import { applySpacedRepetitionResult, type BlunderQuality } from '@/lib/chess/blunder-vault';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.blunderCard.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Không tìm thấy thẻ ôn tập.' }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = blunderCardReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu đánh giá không hợp lệ.' }, { status: 400 });
    }

    const next = applySpacedRepetitionResult(
      {
        id: existing.id,
        fingerprint: existing.fingerprint,
        fenBefore: existing.fenBefore,
        moverColor: existing.moverColor === 'b' ? 'b' : 'w',
        playedSan: existing.playedSan,
        playedQuality: existing.playedQuality as BlunderQuality,
        bestMoveUci: existing.bestMoveUci,
        bestMoveSan: existing.bestMoveSan,
        cpLoss: existing.cpLoss,
        openingName: existing.openingName,
        sourceLabel: existing.sourceLabel,
        box: existing.box,
        nextReviewAt: existing.nextReviewAt.toISOString(),
        attempts: existing.attempts,
        solvedCount: existing.solvedCount,
        createdAt: existing.createdAt.toISOString(),
      },
      parsed.data.solvedCleanly,
    );

    const updated = await prisma.blunderCard.update({
      where: { id: existing.id },
      data: {
        box: next.box,
        nextReviewAt: new Date(next.nextReviewAt),
        attempts: next.attempts,
        solvedCount: next.solvedCount,
      },
    });

    return NextResponse.json({
      card: {
        ...updated,
        nextReviewAt: updated.nextReviewAt.toISOString(),
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ error: 'Không thể cập nhật tiến độ thẻ.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await prisma.blunderCard.deleteMany({
    where: { id, userId: user.id },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ error: 'Không tìm thấy thẻ ôn tập.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
