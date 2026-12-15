import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/server/prisma';
import { computeSwissStandings, generateSwissRoundPairings } from '@/lib/chess/swiss';

const matchResultSchema = z.object({
  matchId: z.string().min(1),
  result: z.enum(['1-0', '0-1', '1/2-1/2']),
  pgn: z.string().max(20000).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const body = await request.json();
    const parsed = matchResultSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Kết quả ván đấu không hợp lệ.' }, { status: 400 });
    }

    const { matchId, result, pgn } = parsed.data;

    const match = await prisma.tournamentMatch.findFirst({
      where: { id: matchId, tournamentId: id },
    });
    if (!match) {
      return NextResponse.json({ error: 'Không tìm thấy cặp đấu.' }, { status: 404 });
    }

    await prisma.tournamentMatch.update({
      where: { id: match.id },
      data: { result, ...(pgn !== undefined ? { pgn } : {}) },
    });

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

    // Sync computed scores/tiebreaks onto TournamentPlayer rows
    await Promise.all(
      standings.map((s) =>
        prisma.tournamentPlayer.update({
          where: { id: s.id },
          data: {
            score: s.score,
            buchholz: s.buchholz,
            sb: s.sb,
            hadBye: s.hadBye,
            colorsHistory: s.colorsHistory,
          },
        }),
      ),
    );

    // Check if all matches in currentRound are finished
    const currentRoundMatches = tournament.matches.filter(
      (m) => m.round === tournament.currentRound,
    );
    const roundCompleted =
      currentRoundMatches.length > 0 && currentRoundMatches.every((m) => m.result !== '*');

    if (roundCompleted) {
      if (tournament.currentRound < tournament.totalRounds) {
        const nextRound = tournament.currentRound + 1;
        const nextPairings = generateSwissRoundPairings(standings, tournament.matches);

        await prisma.tournament.update({
          where: { id: tournament.id },
          data: { currentRound: nextRound },
        });
        await prisma.tournamentMatch.createMany({
          data: nextPairings.map((pair) => ({
            tournamentId: tournament.id,
            round: nextRound,
            boardNumber: pair.boardNumber,
            whitePlayerId: pair.whitePlayerId,
            blackPlayerId: pair.blackPlayerId,
            result: pair.isBye ? '1-0' : '*',
            isBye: pair.isBye,
          })),
        });
      } else {
        await prisma.tournament.update({
          where: { id: tournament.id },
          data: { status: 'finished' },
        });
      }
    }

    const refreshed = await prisma.tournament.findUnique({
      where: { id },
      include: {
        players: true,
        matches: { orderBy: [{ round: 'asc' }, { boardNumber: 'asc' }] },
      },
    });
    const finalStandings = refreshed
      ? computeSwissStandings(refreshed.players, refreshed.matches)
      : standings;

    return NextResponse.json({ tournament: refreshed, standings: finalStandings });
  } catch {
    return NextResponse.json({ error: 'Không thể cập nhật kết quả trận đấu.' }, { status: 500 });
  }
}
