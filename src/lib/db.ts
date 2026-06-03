import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'
import { createClient } from '@libsql/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient() {
  // Check if we should use Turso (cloud database)
  // Priority: TURSO_DATABASE_URL > VERCEL env detection
  const tursoUrl = process.env.TURSO_DATABASE_URL || ''
  const tursoToken = process.env.TURSO_AUTH_TOKEN || ''
  const isVercel = !!process.env.VERCEL

  // Use Turso if we have the URL, or if we're on Vercel (which requires cloud DB)
  if (tursoUrl.startsWith('libsql://') || tursoUrl.startsWith('http')) {
    console.log('[DB] Using Turso cloud database:', tursoUrl.substring(0, 30) + '...')
    try {
      const libsql = createClient({
        url: tursoUrl,
        authToken: tursoToken || undefined,
      })
      const adapter = new PrismaLibSQL(libsql)
      return new PrismaClient({ adapter })
    } catch (error) {
      console.error('[DB] Failed to create Turso adapter:', error)
      throw error
    }
  }

  // If on Vercel but no Turso URL configured, throw a helpful error
  if (isVercel) {
    throw new Error(
      'TURSO_DATABASE_URL environment variable is required on Vercel. ' +
      'Please add it in Vercel Dashboard > Settings > Environment Variables.'
    )
  }

  // Local development: use regular SQLite file
  const localUrl = process.env.DATABASE_URL || 'file:./db/custom.db'
  console.log('[DB] Using local SQLite:', localUrl)
  return new PrismaClient({
    datasources: {
      db: {
        url: localUrl,
      },
    },
  })
}

export const db = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
