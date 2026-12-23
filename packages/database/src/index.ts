import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

const { Pool } = pg;

export * from './schema.js';
export { and, asc, desc, eq, gte, isNotNull, isNull, sql } from 'drizzle-orm';

export type Database = ReturnType<typeof createDatabase>;

export function createDatabase(connectionString: string) {
  const pool = new Pool({
    connectionString,
  });

  const db = drizzle(pool, { schema });
  return { db, pool };
}
