import pg from "pg";

const { Pool } = pg;

declare global {
  // eslint-disable-next-line no-var
  var __mdgPool: pg.Pool | undefined;
}

export function isUndefinedTableError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "42P01"
  );
}

export function getDb(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set in environment. Set it in .env or your deployment environment."
    );
  }

  if (!globalThis.__mdgPool) {
    globalThis.__mdgPool = new Pool({ connectionString });
  }

  return globalThis.__mdgPool;
}
