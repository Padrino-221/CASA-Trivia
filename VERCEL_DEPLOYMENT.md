# Vercel deployment

The local preview database is not reachable from Vercel. Provision a hosted PostgreSQL database before deployment. Use its pooled connection URL with the TLS settings required by the provider. Choose a Vercel function region near the database.

## Environment variables

Set these in Vercel Settings → Environment Variables:

- `DATABASE_URL`: hosted PostgreSQL pooled URL. Never use the local `.env` URL.
- `APP_ORIGIN`: exact production HTTPS origin, without a trailing slash. For example, `https://your-project.vercel.app`. Set a different value for a custom domain if it becomes the canonical address.
- `PG_POOL_MAX`: `3` initially; tune against your database connection limit and measured load.
- `COOKIE_SECURE`: `true` (production already enforces Secure cookies).

Use a separate database for Preview deployments and set `APP_ORIGIN` to their actual origin, or leave it unset to validate incoming Host/protocol. Do not point untrusted preview deployments at production data.

## Prepare and deploy

1. Set Node.js to **22.x** in Vercel project settings. Import this repository with the Next.js framework preset. The checked-in `vercel.json` supplies install and build commands; Vercel manages serving, so the local `npm start` port is irrelevant.
2. In a trusted local shell or release job, set `DATABASE_URL` to the hosted database URL and run `npm ci` then `npm run db:migrate`. Use a direct database URL for this step if the provider requires it for migrations. Do not run migrations against production from every preview build.
3. Create a fresh production quiz master using `MASTER_USERNAME`, `MASTER_PASSWORD`, and `npm run master:create`, with `DATABASE_URL` targeting production. Local accounts and questions are not automatically copied. Do not reuse the development password shared in chat. Remove the master credential environment variables afterward.
4. Deploy on Vercel. Set the production `APP_ORIGIN` to the assigned URL and redeploy if needed.
5. Verify `/api/health` returns HTTP 200. In separate browsers, register a player and sign in as master, create and activate a question, submit a correct and incorrect answer, verify deductions and leaderboard counts after closure, then verify logout. Check mobile layout and refresh during a live question.

## Runtime behavior

API handlers use Node.js, supporting PostgreSQL and Argon2. Pools are limited to three connections per Vercel process by default; use a provider-side pooler to bound aggregate connections across instances. On Vercel, the events endpoint returns 204 and the existing client switches to three-second polling instead of holding persistent server-sent event subscriptions. Authentication and all scoring remain database-backed.

Back up PostgreSQL. Run `npm run db:prune` periodically from a trusted scheduler with access to the database. Apply future migrations before promoting a new deployment. Run the integration suite against a migrated disposable database, never production. The application has not been deployed until the hosted database, environment variables, production master account, and live smoke checks above are completed.

