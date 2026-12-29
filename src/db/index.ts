import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

declare global {
  var __pusulaPgPool: Pool | undefined;
}

function getConnectionString(): string {
  const url =
    process.env.VITEST && process.env.TEST_DATABASE_URL
      ? process.env.TEST_DATABASE_URL
      : process.env.DATABASE_URL;
  if (!url) {
    return "postgresql://postgres:postgres@127.0.0.1:5432/pusula";
  }
  return url;
}

export function getPool(): Pool {
  if (!globalThis.__pusulaPgPool) {
    globalThis.__pusulaPgPool = new Pool({
      connectionString: getConnectionString(),
      max: 10,
    });
  }
  return globalThis.__pusulaPgPool;
}

export const db: AppDatabase = drizzle(getPool(), { schema });
