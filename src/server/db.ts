import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const existingPrisma = globalForPrisma.prisma;
const isStaleClient = existingPrisma && typeof (existingPrisma as any).ulasan === 'undefined';

export const prisma =
  (!isStaleClient && existingPrisma) ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
