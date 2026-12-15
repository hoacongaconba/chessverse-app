import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { computeSwissStandings } from '@/lib/chess/swiss';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      players: true,
      matches: { orderBy: [{ round: 'asc' }, { boardNumber: 'asc' }] },
    },
  });

  if (!tournament) {
    return NextResponse.json({ error: 'Không tìm thấy giải đấu.' }, { status: 404 });
  }

  const standings = computeSwissStandings(tournament.players, tournament.matches);
  return NextResponse.json({ tournament, standings });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  await prisma.tournament.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
