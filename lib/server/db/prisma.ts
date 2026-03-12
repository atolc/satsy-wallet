import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import { getServerEnv } from '@/lib/server/config/env'

const env = getServerEnv()
const adapter = new PrismaPg(new Pool({ connectionString: env.DATABASE_URL }))

declare global {
  var prisma: PrismaClient | undefined
}

export const prisma =
  globalThis.prisma ??
  new PrismaClient({
    adapter,
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma
}
