import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  __munshiPgPool?: Pool;
  __munshiDb?: NodePgDatabase<typeof schema>;
};

function getPool(): Pool {
  if (!globalForDb.__munshiPgPool) {
    globalForDb.__munshiPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
  }
  return globalForDb.__munshiPgPool;
}

export const db: NodePgDatabase<typeof schema> =
  globalForDb.__munshiDb ?? (globalForDb.__munshiDb = drizzle(getPool(), { schema }));
