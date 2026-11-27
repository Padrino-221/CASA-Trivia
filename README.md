# CASA Trivia

A shared Bible trivia quiz with username/password accounts, quiz-master tools, server-enforced deadlines, quiz history, and a leaderboard of all players. Built with Next.js, TypeScript, Tailwind CSS, and PostgreSQL.

For the preview already configured on this workstation, see [LOCAL_SETUP.md](LOCAL_SETUP.md), including the quiz-master account command.

## Run locally

Requires Node.js 22+ and PostgreSQL 15+. Use an existing PostgreSQL server or start the included development database with `docker compose up -d` (requires Docker).

1. Run `npm install`.
2. Copy `.env.example` to `.env` and configure `DATABASE_URL`. The database must already exist.
3. Run `npm run db:migrate`.
4. Create a quiz master in PowerShell:

```powershell
$env:MASTER_USERNAME = 'quizmaster'
$env:MASTER_PASSWORD = Read-Host 'Choose a password (10+ characters)'
npm run master:create
Remove-Item Env:MASTER_PASSWORD
```

5. Run `npm run dev` and open http://localhost:4317.

Sign in as the master, create a four-option question, choose the correct answer, set marks and duration, then select **Activate**. Players create accounts from the welcome screen. Use separate browsers or private windows for separate accounts.

## Roles and screens

Accounts open distinct workspaces automatically. Players see only the live question, answer choices, countdown, submission feedback, and sign-out. Quiz masters land on **Questions & activation**, with question creation, editing, activation, and early closure controls; they never see an answer-submission interface.

The master's **Results** view contains the leaderboard, the quiz history list, and the new-quiz control:

- **Start new quiz** asks for a title and explicit confirmation. The running quiz is archived (closing any live question) and a fresh, empty quiz becomes current.
- **Quiz history** lists the current quiz and the 100 most recent archived quizzes. Selecting an archived quiz shows its final leaderboard and a read-only list of its questions with correct answers and Scripture references. **Back to current quiz** returns.

Questions are Bible-based and entered by the quiz master. Add an optional Scripture reference (up to 200 characters), including the Bible translation when relevant. The reference is hidden from players while answering and revealed after the question closes. The app does not assume a denomination or translation, and does not automatically generate or verify Biblical answers.

## Rules

- Usernames are case-insensitive, 3–24 letters, numbers, or underscores. Passwords contain 10–128 characters.
- Public registration always creates players. Only the setup command creates masters.
- One active question, one immutable submission per player, descending marks for correct answers, the quiz master's configured deduction for wrong answers, and zero for missed answers. Scores may be negative. Activated questions cannot be changed or replayed.
- The PostgreSQL clock controls deadlines and response times. Reloading or joining late does not restart the timer. After the deadline the question is closed immediately for reads and submissions, even if the stored closure timestamp is materialized by the next mutation.
- Rank by total points, cumulative milliseconds on correct answers, then registration ID. All registered players appear in standings, including those with zero points.
- Previous quizzes and results remain in history. There is no CSV import, password recovery, or email verification.
- Answer points and correct options stay hidden until closure; the API omits them from player payloads entirely.

## Live updates

Open pages receive state over server-sent events (`/api/events`). The server evaluates each quiz once per tick and fans the result out to every connected browser, so a full room costs one query set per tick rather than one per player. Mutations push immediately. A browser that cannot hold the stream (proxying layer, older network) automatically falls back to three-second polling, paused while the tab is hidden. `/api/state` remains available for polling and for tests.

## Scoring details

Each new question defaults to a 1-point wrong-answer deduction. The quiz master can set any whole number from 0 to 10,000; 0 disables deductions for that question. The first correct submission earns the configured marks; each following correct submission earns one less, stopping at zero. Wrong answers do not consume a correct-answer position. Simultaneous submissions are ordered by the database transaction lock. Existing saved scores are not recalculated. Players see both values before submitting. Scoring becomes visible when the question closes. Existing questions keep their original deduction of 0, and existing answers are not rescored; edit unplayed drafts to set a deduction.

The leaderboard also shows attempted, correct, and incorrect counts for each player in the selected quiz. Unanswered questions are excluded; correctness is determined from the selected option, so a wrong answer with a zero deduction still counts as incorrect.

## Security

- Passwords are hashed with argon2id. Sessions are random 256-bit tokens stored only as SHA-256 digests, expire after seven days, and are deleted on sign-out. Cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Login failures are rate limited per username (20 per 15 minutes). Successful sign-ins do not consume the budget, so ordinary use cannot lock an account out. Unknown usernames still perform a hash verification so account existence is not measurable by latency.
- Sign-ups are capped per client network (100 per 15 minutes) to discourage scripted bulk account creation. Behind a reverse proxy, ensure `X-Forwarded-For` or `X-Real-IP` is set by the proxy only.
- Every mutation requires an allowed `Origin`, checked against the incoming Host header or `APP_ORIGIN`. Requests above 20 KB are rejected.
- Responses carry `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and HSTS, and the framework banner is disabled. The CSP allows inline scripts because Next.js injects its bootstrap inline; nonce-based CSP is the next hardening step.
- All SQL is parameterized and database errors are mapped to safe messages.

## Verification

CASA Trivia uses port **4317** by default to avoid colliding with other local projects. Open http://127.0.0.1:4317/ at the root path; `/attend` belongs to ClassPulse, not this application. If the browser requests `/src/main.jsx`, `/@vite/client`, or Workbox resources, it is loading an older Vite app. The recovery scripts remove stale service-worker registrations and offline Cache Storage without touching account cookies or database data.

```powershell
npm run verify        # lint, typecheck, unit tests
npm run build
npm run test:integration   # needs a migrated disposable database and a prior build
```

`npm run test:integration` starts its own production server on port 3101 and covers authentication, role guards, the full question lifecycle, deadlines, archived history, and the login limiter. It creates accounts and quizzes; never point it at a production database.

CI runs formatting, lint, typecheck, unit tests, migration, build, and the integration suite against a PostgreSQL service container (`.github/workflows/ci.yml`).

## Operations

- `GET /api/health` returns `200` with `{ "ok": true }` after a database round trip; point your load balancer or uptime monitor at it.
- `npm run db:migrate` applies `db/schema.sql` and then only the migration files not yet recorded in `schema_migrations`. It is safe to run on every deployment.
- `npm run db:prune` deletes sessions and rate-limit rows older than a day. Schedule it (cron, systemd timer, or your platform's scheduler); nothing else removes those rows.
- `PG_POOL_MAX` (default 10) bounds each server process's connection pool. Size it below the database's connection limit when running several instances.
- Back up the database; sessions and quiz records live there, not in browser storage. Keep `.env` and master credentials outside source control.

## Deploy

Deploy to a Node.js host with a persistent PostgreSQL service. Set `DATABASE_URL`, apply `npm run db:migrate` before serving traffic, run `npm run build`, then `npm start`. Serve through HTTPS; production session cookies are always Secure. Behind a reverse proxy, set `APP_ORIGIN` to the external origin (for example `https://quiz.example.com`) for origin checks. Direct local requests validate against the incoming Host header, including the port, so both localhost and 127.0.0.1 work without allowing cross-origin submissions. Use a PostgreSQL connection URL with your provider's TLS settings. Do not expose the development database or reuse its sample password in production.

For large audiences, measure PostgreSQL contention: quiz mutations deliberately serialize on the current quiz row to ensure activation, closure, reset, and submissions have a consistent ordering. Live reads are shared per quiz, not per client.

## Mobile and interface

Players select one large answer card and tap **Submit answer**. The countdown stays visible as they scroll long questions, and only the countdown re-renders each tick. Quiz masters use **Questions** and **Results** tabs. Tap **Add question** to open the modal editor; saving closes it and returns to the question lineup, where **Activate** starts the shared countdown. Optional Scripture references are tucked into an expandable section. Mobile inputs use 16px text, answer choices form a single column, and key controls have at least 44px tap targets.

The interface uses a compact desktop sidebar for quiz-master navigation, soft glass surfaces, pill-shaped cards and controls, and a single-column player view. On mobile the sidebar becomes two compact navigation buttons. Development uses `.next-dev/`, while production builds use `.next/`, so build checks do not overwrite a running development preview.

Navigation and controls use Tabler outline icons. The question editor and the new-quiz confirmation are native modal dialogs, which contain focus natively; Escape and Cancel dismiss them. Correct-answer selection uses a reusable custom dropdown styled to match the pill controls, with Tabler icons, selected-option checkmarks, arrow/Home/End navigation, type-ahead, Enter/Space selection, outside-click dismissal, and Escape handling that leaves the question modal open.

Englebert is the display font and Inter Tight the body font. Both are served locally.

On the participant screen, a closed question remains visible for five seconds after the server reveals its result, then clears to the waiting screen. A newly activated question appears immediately. Quiz-master controls and archived question views are not automatically dismissed.
