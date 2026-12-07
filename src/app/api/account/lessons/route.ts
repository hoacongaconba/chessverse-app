import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';
import { lessonProgressSchema } from '@/lib/validation/schemas';

export async function POST(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = lessonProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu bài học không hợp lệ.' }, { status: 400 });
    }

    const { lessonId, completed, stepsDone, totalSteps } = parsed.data;
    const record = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId } },
      create: { userId: user.id, lessonId, completed, stepsDone, totalSteps },
      update: { completed: completed || undefined, stepsDone, totalSteps },
    });

    return NextResponse.json({ lesson: record });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu tiến độ bài học.' }, { status: 500 });
  }
}
