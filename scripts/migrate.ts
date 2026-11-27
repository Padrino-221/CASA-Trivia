import { readFileSync, readdirSync } from 'node:fs';
import { db } from '../lib/db';

const client = await db.connect();
try {
  await client.query('BEGIN');
  // Only one migration process may run at a time.
  await client.query('SELECT pg_advisory_xact_lock(92151)');
  await client.query(readFileSync('db/schema.sql', 'utf8'));

  const applied = new Set(
    (await client.query('SELECT filename FROM schema_migrations')).rows.map(
      (row: { filename: string }) => row.filename,
    ),
  );

  for (const file of readdirSync('db/migrations')
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    if (applied.has(file)) {
      console.log(`skip  ${file}`);
      continue;
    }
    await client.query(readFileSync(`db/migrations/${file}`, 'utf8'));
    await client.query('INSERT INTO schema_migrations(filename) VALUES($1)', [file]);
    console.log(`apply ${file}`);
  }

  await client.query('COMMIT');
  console.log('Database ready.');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await db.end();
}
