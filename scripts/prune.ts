import { db } from '../lib/db';

// Run on a schedule (cron, systemd timer, or the host's job runner). Nothing
// else deletes these rows, so an unpruned table grows for the life of the app.
const sessions = await db.query("DELETE FROM sessions WHERE expires_at < clock_timestamp() - interval '1 day'");
const attempts = await db.query("DELETE FROM auth_attempts WHERE window_start < clock_timestamp() - interval '1 day'");

console.log(`Removed ${sessions.rowCount} expired sessions and ${attempts.rowCount} stale rate-limit rows.`);
await db.end();
