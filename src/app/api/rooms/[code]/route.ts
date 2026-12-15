import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { serializePublicRoom } from '@/lib/server/rooms';

export const dynamic = 'force-dynamic';

const joinSchema = z.object({
  playerName: z.string().trim().min(1, 'Vui lòng nhập tên hiển thị').max(40),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const normalized = code.trim().toUpperCase();

  const room = await prisma.onlineRoom.findUnique({ where: { code: normalized } });
  if (!room) {
    return NextResponse.json({ error: 'Không tìm thấy phòng đấu với mã này.' }, { status: 404 });
  }

  return NextResponse.json(
    { room: serializePublicRoom(room) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const normalized = code.trim().toUpperCase();

  try {
    const body = await request.json();
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Tên không hợp lệ.' }, { status: 400 });
    }

    const room = await prisma.onlineRoom.findUnique({ where: { code: normalized } });
    if (!room) {
      return NextResponse.json({ error: 'Không tìm thấy phòng đấu.' }, { status: 404 });
    }
    if (room.blackToken || room.status !== 'waiting') {
      return NextResponse.json(
        { error: 'Phòng đấu đã đủ 2 kỳ thủ. Bạn có thể theo dõi ở chế độ Khán giả!' },
        { status: 409 },
      );
    }

    const blackToken = crypto.randomBytes(24).toString('hex');
    const updated = await prisma.onlineRoom.update({
      where: { id: room.id },
      data: {
        blackName: parsed.data.playerName,
        blackToken,
        status: 'active',
        lastMoveAt: new Date(),
        version: { increment: 1 },
      },
    });

    return NextResponse.json({
      room: serializePublicRoom(updated),
      playerToken: blackToken,
      color: 'b',
    });
  } catch {
    return NextResponse.json({ error: 'Không thể tham gia phòng lúc này.' }, { status: 500 });
  }
}
