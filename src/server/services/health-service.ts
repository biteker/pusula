import { sql } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";

export async function checkDatabaseHealth(
  database: AppDatabase = db,
): Promise<{ ok: boolean; timestamp: string }> {
  await database.execute(sql`SELECT 1`);
  return {
    ok: true,
    timestamp: new Date().toISOString(),
  };
}
