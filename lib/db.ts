import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured. Add your Neon pooled connection string.");
}

// Server-only Neon SQL client. Never import this module into a Client Component.
export const sql = neon(databaseUrl);

export async function checkDatabaseConnection() {
  const rows = await sql`select current_database() as database_name, now() as connected_at`;
  return rows[0];
}
