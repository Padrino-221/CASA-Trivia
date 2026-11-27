import { hash, argon2id } from 'argon2';
import { db } from '../lib/db';
const username = process.env.MASTER_USERNAME?.trim().toLowerCase();
const password = process.env.MASTER_PASSWORD;
try {
  if (!username || !/^[a-z0-9_]{3,24}$/.test(username) || !password || password.length < 10 || password.length > 128)
    throw new Error(
      'Set MASTER_USERNAME (3–24 letters, numbers, underscores) and MASTER_PASSWORD (10–128 characters).',
    );
  await db.query("INSERT INTO users(username,password_hash,role) VALUES($1,$2,'master')", [
    username,
    await hash(password, { type: argon2id }),
  ]);
  console.log('Quiz master created.');
} finally {
  await db.end();
}
