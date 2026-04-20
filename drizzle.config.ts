import "dotenv/config"

import { defineConfig } from "drizzle-kit"

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl || databaseUrl.trim() === "") {
  throw new Error(
    "DATABASE_URL must be set. Copy .env.example to .env after configuring PostgreSQL."
  )
}

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
})
