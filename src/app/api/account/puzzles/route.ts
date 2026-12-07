import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';
import { puzzleProgressSchema } from '@/lib/validation/schemas';

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = puzzleProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu câu đố không hợp lệ.' }, { status: 400 });
    }

    const { puzzleId, solved, rating, theme, ratingDelta } = parsed.data;
    const progress = await prisma.puzzleProgress.upsert({
      where: { userId_puzzleId: { userId: user.id, puzzleId } },
      create: { userId: user.id, puzzleId, solved, rating, theme, attempts: 1 },
      update: { solved: solved || undefined, attempts: { increment: 1 } },
    });

    if (solved && ratingDelta) {
      await prisma.user.update({
        where: { id: user.id },
        data: { puzzleRating: Math.max(400, user.puzzleRating + ratingDelta) },
      });
    }

    return NextResponse.json({ progress });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu tiến độ câu đố.' }, { status: 500 });
  }
}
