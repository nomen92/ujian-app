import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'
import { createClient } from '@libsql/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient() {
  const databaseUrl = process.env.DATABASE_URL || ''

  // If using Turso (cloud), use the libsql adapter
  if (databaseUrl.startsWith('libsql://') || databaseUrl.startsWith('http://') || databaseUrl.startsWith('https://')) {
    const authToken = process.env.TURSO_AUTH_TOKEN || ''

    const libsql = createClient({
      url: databaseUrl,
      authToken: authToken || undefined,
    })
    const adapter = new PrismaLibSQL(libsql)
    return new PrismaClient({ adapter })
  }

  // Local development: use regular SQLite file
  const localUrl = databaseUrl.startsWith('file:') ? databaseUrl : 'file:./db/custom.db'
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
