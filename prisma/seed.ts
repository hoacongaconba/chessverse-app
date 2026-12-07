import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashPasswordSync(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function main() {
  const demoEmail = 'demo@chessverse.local';
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });

  const user =
    existing ??
    (await prisma.user.create({
      data: {
        email: demoEmail,
        name: 'Kỳ Thủ Demo',
        passwordHash: hashPasswordSync('Demo@123456'),
        role: 'USER',
        eloRating: 1380,
        puzzleRating: 1465,
        streakDays: 5,
        preferences: {
          create: {
            themeMode: 'dark',
            boardTheme: 'emerald',
            soundEnabled: true,
            showCoordinates: true,
            puzzleRushBest: 14,
            coordBest: 22,
          },
        },
      },
    }));

  const gameCount = await prisma.gameRecord.count({ where: { userId: user.id } });
  if (gameCount === 0) {
    await prisma.gameRecord.createMany({
      data: [
        {
          userId: user.id,
          clientRefId: 'seed-game-1',
          mode: 'bot',
          opponentName: 'Chiến Thuật Gia (1300)',
          opponentElo: 1300,
          playerColor: 'w',
          result: '1-0',
          outcome: 'win',
          timeControl: '10+0',
          openingName: 'Italian Game (C50)',
          movesCount: 16,
          pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O 12. Rfe1 c6 13. Ne4 Rb8 14. Nc5 Bf5 15. Re5 Bg6 16. Rae1 1-0',
          finalFen: '1r1q1rk1/pp2nppp/2p3b1/2NnR3/2BP4/1Q3N2/PP3PPP/4R1K1 b - - 5 16',
          accuracy: 86.4,
          eloAfter: 1345,
        },
        {
          userId: user.id,
          clientRefId: 'seed-game-2',
          mode: 'bot',
          opponentName: 'Câu Lạc Bộ (900)',
          opponentElo: 900,
          playerColor: 'b',
          result: '0-1',
          outcome: 'win',
          timeControl: '5+0',
          openingName: 'Sicilian Defense (B20)',
          movesCount: 12,
          pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Bc4 e6 7. O-O Be7 8. Bb3 O-O 9. f4 Qc7 10. Kh1 Nc6 11. Be3 Bd7 12. Qf3 Rac8 0-1',
          finalFen: '2r2rk1/1pqbbppp/p1nppn2/8/3NPP2/1BN1BQ2/PPP3PP/R4R1K w - - 6 13',
          accuracy: 89.2,
          eloAfter: 1380,
        },
      ],
    });
  }

  console.log('[seed] ChessVerse database ready. Demo user:', user.email);
}

main()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
