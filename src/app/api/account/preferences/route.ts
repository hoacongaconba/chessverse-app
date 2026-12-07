import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getSessionUser } from '@/lib/server/auth';
import { preferencesSchema } from '@/lib/validation/schemas';

export async function PATCH(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = preferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Tùy chọn không hợp lệ.' }, { status: 400 });
    }

    const existing = await prisma.userPreference.findUnique({ where: { userId: user.id } });
    const d = parsed.data;

    const updated = await prisma.userPreference.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        themeMode: d.themeMode ?? 'dark',
        boardTheme: d.boardTheme ?? 'emerald',
        soundEnabled: d.soundEnabled ?? true,
        showCoordinates: d.showCoordinates ?? true,
        puzzleRushBest: d.puzzleRushBest ?? 0,
        coordBest: d.coordBest ?? 0,
      },
      update: {
        ...(d.themeMode !== undefined ? { themeMode: d.themeMode } : {}),
        ...(d.boardTheme !== undefined ? { boardTheme: d.boardTheme } : {}),
        ...(d.soundEnabled !== undefined ? { soundEnabled: d.soundEnabled } : {}),
        ...(d.showCoordinates !== undefined ? { showCoordinates: d.showCoordinates } : {}),
        ...(d.puzzleRushBest !== undefined
          ? { puzzleRushBest: Math.max(existing?.puzzleRushBest ?? 0, d.puzzleRushBest) }
          : {}),
        ...(d.coordBest !== undefined
          ? { coordBest: Math.max(existing?.coordBest ?? 0, d.coordBest) }
          : {}),
      },
    });

    return NextResponse.json({ preferences: updated });
  } catch {
    return NextResponse.json({ error: 'Không thể cập nhật tùy chọn.' }, { status: 500 });
  }
}
