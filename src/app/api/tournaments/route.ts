import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { computeSwissStandings, generateSwissRoundPairings } from '@/lib/chess/swiss';
import { getClientIp, rateLimiter } from '@/lib/server/rate-limit';

export const dynamic = 'force-dynamic';

const createTournamentSchema = z.object({
  name: z.string().trim().min(2, 'Tên giải đấu cần ít nhất 2 ký tự').max(80),
  variant: z.enum(['standard', 'chess960']).default('standard'),
  timeControl: z.string().max(20).default('10+0'),
  totalRounds: z.number().int().min(2).max(9).default(3),
  players: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        elo: z.number().int().min(200).max(3200).default(1200),
        isBot: z.boolean().default(false),
        botId: z.string().max(40).optional(),
      }),
    )
    .min(4, 'Giải Swiss cần ít nhất 4 kỳ thủ')
    .max(32, 'Tối đa 32 kỳ thủ'),
});

export async function GET() {
  const tournaments = await prisma.tournament.findMany({
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: {
      _count: { select: { players: true, matches: true } },
    },
  });

  return NextResponse.json({ tournaments });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = rateLimiter.check(`tournaments:create:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Bạn tạo giải đấu quá nhanh. Vui lòng thử lại sau.' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = createTournamentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Dữ liệu giải đấu không hợp lệ.' },
        { status: 400 },
      );
    }

    const { name, variant, timeControl, totalRounds, players } = parsed.data;
    const cappedRounds = Math.min(totalRounds, Math.max(2, players.length - 1));

    const tournament = await prisma.tournament.create({
      data: {
        name,
        variant,
        timeControl,
        totalRounds: cappedRounds,
        currentRound: 1,
        status: 'active',
        players: {
          create: players.map((p) => ({
            name: p.name,
            elo: p.elo,
            isBot: p.isBot,
            botId: p.botId ?? null,
          })),
        },
      },
      include: { players: true },
    });

    const standings = computeSwissStandings(tournament.players, []);
    const round1Pairings = generateSwissRoundPairings(standings, []);

    await prisma.tournamentMatch.createMany({
      data: round1Pairings.map((pair) => ({
        tournamentId: tournament.id,
        round: 1,
        boardNumber: pair.boardNumber,
        whitePlayerId: pair.whitePlayerId,
        blackPlayerId: pair.blackPlayerId,
        result: pair.isBye ? '1-0' : '*',
        isBye: pair.isBye,
      })),
    });

    const full = await prisma.tournament.findUnique({
      where: { id: tournament.id },
      include: {
        players: true,
        matches: { orderBy: [{ round: 'asc' }, { boardNumber: 'asc' }] },
      },
    });

    const updatedStandings = full ? computeSwissStandings(full.players, full.matches) : [];

    return NextResponse.json(
      { tournament: full, standings: updatedStandings },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: 'Không thể tạo giải đấu Swiss lúc này.' }, { status: 500 });
  }
}
