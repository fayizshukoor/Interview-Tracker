import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

const useSsl =
  env.nodeEnv === 'production' || env.databaseUrl.includes('sslmode=require');

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  max: 10,              // maximum number of connections in the pool
  idleTimeoutMillis: 30_000,  // close idle connections after 30 s
  connectionTimeoutMillis: 15_000, // allow time for cold/idle DB connections to wake up
  keepAlive: true,
});

// Surface connection errors early rather than silently at first query
pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});
