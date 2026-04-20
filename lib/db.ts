import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import * as schema from "@/db/schema"

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined
}

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (!url || url.trim() === "") {
    throw new Error(
      "DATABASE_URL is missing. Copy .env.example to .env and configure PostgreSQL."
    )
  }
  return url
}

function getPool(): Pool {
  if (!globalForDb.pool) {
    globalForDb.pool = new Pool({ connectionString: requireDatabaseUrl() })
  }
  return globalForDb.pool
}

export const db = drizzle(getPool(), { schema })
