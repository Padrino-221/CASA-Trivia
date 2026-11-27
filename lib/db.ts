import { Pool } from 'pg';
import type { Pool as PoolType } from 'pg';
import { getEnv } from './env';

const globalDb = globalThis as unknown as { casaPool?: PoolType };

function createPool(): PoolType {
  const env = getEnv();
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: env.PG_POOL_MAX,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  // An idle client emitting an error must not take the whole process down.
  pool.on('error', (error) => console.error('Unexpected PostgreSQL pool error', error));
  return pool;
}

export function getPool(): PoolType {
  globalDb.casaPool ??= createPool();
  return globalDb.casaPool;
}

/**
 * A lazy proxy keeps the ergonomic `db.query(...)` call sites while deferring
 * pool creation, and therefore environment validation, until the first query.
 * One pool is shared by every route bundle in the process.
 */
export const db: PoolType = new Proxy({} as PoolType, {
  get(_target, property) {
    const pool = getPool();
    const value = Reflect.get(pool, property) as unknown;
    return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(pool) : value;
  },
});
