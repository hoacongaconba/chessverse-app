import { NextRequest, NextResponse } from 'next/server';
import { Chess } from 'chess.js';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { getGameOutcome } from '@/lib/chess/rules';
import { serializePublicRoom } from '@/lib/server/rooms';

const movePayloadSchema = z.object({
  playerToken: z.string().min(10).max(128),
  action: z.enum(['move', 'resign', 'draw']).default('move'),
  from: z.string().regex(/^[a-h][1-8]$/).optional(),
  to: z.string().regex(/^[a-h][1-8]$/).optional(),
  promotion: z.enum(['q', 'r', 'b', 'n']).optional(),
  expectedVersion: z.number().int().min(0).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  const normalized = code.trim().toUpperCase();

  try {
    const body = await request.json();
    const parsed = movePayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Yêu cầu nước đi không hợp lệ.' }, { status: 400 });
    }

    const room = await prisma.onlineRoom.findUnique({ where: { code: normalized } });
    if (!room) {
      return NextResponse.json({ error: 'Không tìm thấy phòng đấu.' }, { status: 404 });
    }
    if (room.status !== 'active') {
      return NextResponse.json({ error: 'Phòng chưa bắt đầu hoặc ván đấu đã kết thúc.' }, { status: 400 });
    }

    const { playerToken, action, from, to, promotion, expectedVersion } = parsed.data;
    const isWhite = playerToken === room.whiteToken;
    const isBlack = room.blackToken !== null && playerToken === room.blackToken;

    if (!isWhite && !isBlack) {
      return NextResponse.json({ error: 'Bạn đang ở chế độ Khán giả và không có quyền đi quân.' }, { status: 403 });
    }

    if (expectedVersion !== undefined && expectedVersion !== room.version) {
      return NextResponse.json(
        { error: 'Thế cờ vừa được cập nhật mới hơn.', room: serializePublicRoom(room) },
        { status: 409 },
      );
    }

    if (action === 'resign') {
      const updated = await prisma.onlineRoom.update({
        where: { id: room.id },
        data: {
          status: 'finished',
          result: isWhite ? '0-1' : '1-0',
          reasonVi: isWhite ? `${room.whiteName} đầu hàng — Đen thắng` : `${room.blackName ?? 'Đen'} đầu hàng — Trắng thắng`,
          version: { increment: 1 },
        },
      });
      return NextResponse.json({ room: serializePublicRoom(updated) });
    }

    if (action === 'draw') {
      const updated = await prisma.onlineRoom.update({
        where: { id: room.id },
        data: {
          status: 'finished',
          result: '1/2-1/2',
          reasonVi: 'Hai kỳ thủ thỏa thuận hòa cờ',
          version: { increment: 1 },
        },
      });
      return NextResponse.json({ room: serializePublicRoom(updated) });
    }

    if (!from || !to) {
      return NextResponse.json({ error: 'Thiếu ô xuất phát hoặc ô đích.' }, { status: 400 });
    }

    const chess = new Chess(room.fen);
    const turn = chess.turn();
    if ((turn === 'w' && !isWhite) || (turn === 'b' && !isBlack)) {
      return NextResponse.json({ error: 'Chưa đến lượt đi của bạn.' }, { status: 403 });
    }

    // Reconstruct full PGN when possible so history stays intact
    const fullGame = new Chess(room.startFen);
    if (room.pgn) {
      try {
        fullGame.loadPgn(room.pgn);
      } catch {
        fullGame.load(room.fen);
      }
    }

    let moved;
    try {
      moved = fullGame.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return NextResponse.json({ error: 'Nước đi không hợp lệ theo luật cờ vua.' }, { status: 400 });
    }
    if (!moved) {
      return NextResponse.json({ error: 'Nước đi không hợp lệ.' }, { status: 400 });
    }

    // Update clocks
    const now = new Date();
    let whiteMs = room.whiteMs;
    let blackMs = room.blackMs;
    if (room.initialMs > 0 && room.lastMoveAt) {
      const elapsed = Math.max(0, now.getTime() - room.lastMoveAt.getTime());
      if (turn === 'w') {
        whiteMs = Math.max(0, whiteMs - elapsed);
        if (whiteMs > 0) whiteMs += room.incMs;
      } else {
        blackMs = Math.max(0, blackMs - elapsed);
        if (blackMs > 0) blackMs += room.incMs;
      }
    }

    let status = 'active';
    let result = '*';
    let reasonVi = '';

    if (room.initialMs > 0 && whiteMs === 0) {
      status = 'finished';
      result = '0-1';
      reasonVi = 'Trắng hết giờ — Đen thắng';
    } else if (room.initialMs > 0 && blackMs === 0) {
      status = 'finished';
      result = '1-0';
      reasonVi = 'Đen hết giờ — Trắng thắng';
    } else {
      const outcome = getGameOutcome(fullGame);
      if (outcome.over) {
        status = 'finished';
        result = outcome.result;
        reasonVi = outcome.reasonVi;
      }
    }

    const updated = await prisma.onlineRoom.update({
      where: { id: room.id },
      data: {
        fen: fullGame.fen(),
        pgn: fullGame.pgn(),
        whiteMs,
        blackMs,
        lastMoveAt: now,
        status,
        result,
        reasonVi,
        version: { increment: 1 },
      },
    });

    return NextResponse.json({ room: serializePublicRoom(updated) });
  } catch {
    return NextResponse.json({ error: 'Không thể gửi nước đi lúc này.' }, { status: 500 });
  }
}
