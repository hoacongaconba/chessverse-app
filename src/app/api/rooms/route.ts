import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_POSITION } from 'chess.js';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { getClientIp, rateLimiter } from '@/lib/server/rate-limit';
import { generateChess960Position, randomChess960Id } from '@/lib/chess/chess960';
import { serializePublicRoom } from '@/lib/server/rooms';

export const dynamic = 'force-dynamic';

const TIME_PRESETS: Record<string, { initialMs: number; incMs: number }> = {
  '1+0': { initialMs: 60_000, incMs: 0 },
  '3+2': { initialMs: 180_000, incMs: 2_000 },
  '5+0': { initialMs: 300_000, incMs: 0 },
  '10+0': { initialMs: 600_000, incMs: 0 },
  '15+10': { initialMs: 900_000, incMs: 10_000 },
  unlimited: { initialMs: 0, incMs: 0 },
};

const createRoomSchema = z.object({
  playerName: z.string().trim().min(1, 'Vui lòng nhập tên hiển thị').max(40),
  variant: z.enum(['standard', 'chess960']).default('standard'),
  chess960Id: z.number().int().min(0).max(959).optional(),
  timeControl: z.enum(['1+0', '3+2', '5+0', '10+0', '15+10', 'unlimited']).default('10+0'),
});

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export async function GET() {
  const rooms = await prisma.onlineRoom.findMany({
    where: { status: { in: ['waiting', 'active'] } },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  });

  return NextResponse.json({ rooms: rooms.map(serializePublicRoom) });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = rateLimiter.check(`rooms:create:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Bạn tạo phòng quá nhanh. Vui lòng thử lại sau giây lát.' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = createRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Dữ liệu tạo phòng không hợp lệ.' }, { status: 400 });
    }

    const { playerName, variant, timeControl } = parsed.data;
    const tc = TIME_PRESETS[timeControl] ?? TIME_PRESETS['10+0'];

    let startFen = DEFAULT_POSITION;
    let chess960Id: number | null = null;
    if (variant === 'chess960') {
      chess960Id = parsed.data.chess960Id ?? randomChess960Id();
      startFen = generateChess960Position(chess960Id).fen;
    }

    const code = generateRoomCode();
    const whiteToken = crypto.randomBytes(24).toString('hex');

    const room = await prisma.onlineRoom.create({
      data: {
        code,
        variant,
        chess960Id,
        startFen,
        fen: startFen,
        timeControl,
        initialMs: tc.initialMs,
        incMs: tc.incMs,
        whiteName: playerName,
        whiteToken,
        whiteMs: tc.initialMs,
        blackMs: tc.initialMs,
        status: 'waiting',
      },
    });

    return NextResponse.json(
      {
        room: serializePublicRoom(room),
        playerToken: whiteToken,
        color: 'w',
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: 'Không thể tạo phòng đấu lúc này.' }, { status: 500 });
  }
}
