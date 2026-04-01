// lib/prisma.ts
import { PrismaClient } from '@prisma/client'

declare global {
  var prisma: PrismaClient | undefined
}

// Singleton pour éviter plusieurs instances en dev
export const prisma =
  global.prisma ??
  new PrismaClient({
    log: ['query', 'info', 'warn', 'error'], // optionnel
  })

if (process.env.NODE_ENV !== 'production') global.prisma = prisma