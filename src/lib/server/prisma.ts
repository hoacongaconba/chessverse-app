import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __chessversePrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.__chessversePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__chessversePrisma = prisma;
}
