import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { hash } from 'argon2';
import { db } from '../lib/db';

/*
 * Database-backed suite. It starts a production server on port 3101, so run
 * `npm run build` first and point DATABASE_URL at a disposable, migrated
 * database. Never run it against production data.
 */

const ORIGIN = 'http://localhost:3101';
const PASSWORD = 'testing-password-123';
const SUFFIX = Date.now().toString(36);

// Responses are dynamic JSON from a live server.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

let server: ChildProcess;
let output = '';
let master = '';
let masterCookie = '';
let player = '';
let playerCookie = '';
let lateCookie = '';
let quizId = '';
let questionId = '';
let activationId = '';
let playerPoints = 0;

async function request(path: string, body?: unknown, cookie = '') {
  const response = await fetch(`${ORIGIN}/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { origin: ORIGIN, 'Content-Type': 'application/json', cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as Json;
  return {
    status: response.status,
    data,
    cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '',
  };
}

async function state(cookie = '') {
  return (await request('state', undefined, cookie)).data as Json;
}

before(
  async () => {
    server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '3101'], {
      stdio: 'pipe',
      env: { ...process.env },
    });
    server.stdout?.on('data', (chunk) => (output += chunk));
    server.stderr?.on('data', (chunk) => (output += chunk));

    let ready = false;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      try {
        await fetch(ORIGIN);
        ready = true;
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    assert.ok(ready, output);

    await db.query('DELETE FROM auth_attempts');

    master = `master_${SUFFIX}`;
    player = `player_${SUFFIX}`;
    await db.query("INSERT INTO users(username, password_hash, role) VALUES($1, $2, 'master')", [
      master,
      await hash(PASSWORD),
    ]);

    const masterLogin = await request('auth/login', { username: master, password: PASSWORD });
    assert.equal(masterLogin.status, 200, JSON.stringify(masterLogin.data));
    masterCookie = masterLogin.cookie;

    const registration = await request('auth/register', { username: player, password: PASSWORD });
    assert.equal(registration.status, 200, JSON.stringify(registration.data));
    playerCookie = registration.cookie;
  },
  { timeout: 120000 },
);

after(async () => {
  server?.kill();
  await db.end();
});

test('sessions, registration and role guards', async () => {
  assert.equal((await request('state')).status, 401);
  assert.equal((await request('auth/login', { username: player, password: 'wrong-password' })).status, 401);
  assert.equal((await request('auth/register', { username: player.toUpperCase(), password: PASSWORD })).status, 409);
  assert.equal((await request('auth/register', { username: 'ab', password: PASSWORD })).status, 400);
  assert.equal((await request('questions/save', {}, playerCookie)).status, 403);
  assert.equal((await request('questions/activate', { id: '1' }, playerCookie)).status, 403);
  assert.equal((await request('questions/close', {}, playerCookie)).status, 403);
  assert.equal((await request('quizzes/new', { title: 'Not allowed' }, playerCookie)).status, 403);
  assert.equal((await request('answer', { activation_id: '1', option_index: 0 }, masterCookie)).status, 403);
  assert.equal((await request('health')).status, 200);

  // Cross-origin mutations are rejected before authentication is considered.
  const crossOrigin = await fetch(`${ORIGIN}/api/questions/close`, {
    method: 'POST',
    headers: { origin: 'https://evil.example', 'Content-Type': 'application/json', cookie: masterCookie },
    body: '{}',
  });
  assert.equal(crossOrigin.status, 403);

  for (let index = 0; index < 5; index += 1) {
    assert.equal(
      (await request('auth/register', { username: `extra${index}_${SUFFIX}`, password: PASSWORD })).status,
      200,
    );
  }
});

test('the quiz master drives a live question from draft to closure', async () => {
  assert.equal((await request('quizzes/new', { title: `Integration ${SUFFIX}` }, masterCookie)).status, 200);
  assert.equal((await request('quizzes/new', { title: '' }, masterCookie)).status, 400);

  let snapshot = await state(masterCookie);
  quizId = snapshot.quiz.id;
  assert.equal(snapshot.quiz.title, `Integration ${SUFFIX}`);
  assert.equal(snapshot.questions.length, 0);

  const question = {
    prompt: 'Which answer is correct?',
    options: ['Correct', 'Wrong', 'Also wrong', 'No'],
    correct_index: 0,
    marks: 20,
    wrong_penalty: 7,
    duration: 30,
    scripture_reference: 'Genesis 1:1 (KJV)',
  };
  assert.equal((await request('questions/save', { ...question, wrong_penalty: -1 }, masterCookie)).status, 400);
  assert.equal((await request('questions/save', { ...question, wrong_penalty: 1.5 }, masterCookie)).status, 400);
  assert.equal((await request('questions/save', { ...question, wrong_penalty: 10001 }, masterCookie)).status, 400);
  assert.equal(
    (await request('questions/save', { ...question, scripture_reference: 'x'.repeat(201) }, masterCookie)).status,
    400,
  );
  assert.equal((await request('questions/save', question, masterCookie)).status, 200);

  snapshot = await state(masterCookie);
  questionId = snapshot.questions[0].id;
  assert.equal(snapshot.questions[0].wrong_penalty, 7);
  assert.equal(snapshot.questions[0].scripture_reference, question.scripture_reference);

  assert.equal(
    (
      await request(
        'questions/save',
        { ...question, id: questionId, scripture_reference: ' Genesis 1:1–2 (KJV) ' },
        masterCookie,
      )
    ).status,
    200,
  );
  assert.equal((await state(masterCookie)).questions[0].scripture_reference, 'Genesis 1:1–2 (KJV)');

  assert.equal((await request('questions/activate', { id: questionId }, masterCookie)).status, 200);

  snapshot = await state(playerCookie);
  activationId = snapshot.active.id;
  assert.equal(snapshot.active.open, true);
  assert.equal('correct_index' in snapshot.active, false);
  assert.equal('scripture_reference' in snapshot.active, false);
  assert.equal('questions' in snapshot, false);
  assert.equal(snapshot.active.wrong_penalty, 7);
  assert.equal(snapshot.leaderboard.length, snapshot.playerCount);
  assert.ok(snapshot.playerCount > 5);
  assert.equal(snapshot.leaderboard.length, snapshot.playerCount);

  // Masters see the solution while the room is still answering.
  assert.equal((await state(masterCookie)).active.scripture_reference, 'Genesis 1:1–2 (KJV)');

  const late = await request('auth/register', { username: `late_${SUFFIX}`, password: PASSWORD });
  lateCookie = late.cookie;
  const lateState = await state(lateCookie);
  assert.equal(lateState.active.deadline, snapshot.active.deadline);
  assert.equal(lateState.active.id, activationId);
  assert.equal((await request('answer', { activation_id: activationId, option_index: 2 }, lateCookie)).status, 200);

  // Activated questions are immutable and cannot be replayed.
  assert.equal((await request('questions/save', { ...question, id: questionId }, masterCookie)).status, 409);
  assert.equal((await request('questions/activate', { id: questionId }, masterCookie)).status, 409);

  const competing = await Promise.all([
    request('answer', { activation_id: activationId, option_index: 0 }, playerCookie),
    request('answer', { activation_id: activationId, option_index: 1 }, playerCookie),
  ]);
  assert.deepEqual(competing.map((result) => result.status).sort(), [200, 409]);

  snapshot = await state(playerCookie);
  assert.equal('points' in snapshot.active.answer, false);
  assert.equal(snapshot.standing.points, 0);
  assert.equal(snapshot.standing.attempted, 0);
  assert.equal(snapshot.standing.correct, 0);
  assert.equal(snapshot.standing.incorrect, 0);

  assert.equal((await request('questions/close', {}, masterCookie)).status, 200);

  snapshot = await state(playerCookie);
  assert.equal(snapshot.active.correct_index, 0);
  assert.equal(snapshot.active.open, false);
  assert.equal(snapshot.active.scripture_reference, 'Genesis 1:1–2 (KJV)');
  playerPoints = snapshot.standing.points;
  assert.equal(playerPoints, snapshot.active.answer.option_index === 0 ? 20 : -7);
  assert.equal(snapshot.standing.attempted, 1);
  assert.equal(snapshot.standing.correct, snapshot.active.answer.option_index === 0 ? 1 : 0);
  assert.equal(snapshot.standing.incorrect, snapshot.active.answer.option_index === 0 ? 0 : 1);

  const wrong = await state(lateCookie);
  assert.equal(wrong.active.answer.points, -7);
  assert.equal(wrong.standing.points, -7);
  assert.equal(wrong.standing.incorrect, 1);

  const unanswered = wrong.leaderboard.find((row: Json) => row.username === `extra0_${SUFFIX}`);
  assert.equal(unanswered.attempted, 0);
  assert.equal(unanswered.correct, 0);
  assert.equal(unanswered.incorrect, 0);
  assert.equal(unanswered.points, 0);

  assert.equal((await request('answer', { activation_id: activationId, option_index: 0 }, playerCookie)).status, 409);

  // A zero-deduction wrong answer still counts as incorrect.
  const { scripture_reference: omittedReference, ...legacyQuestion } = question;
  assert.ok(omittedReference);
  assert.equal(
    (await request('questions/save', { ...legacyQuestion, wrong_penalty: 0, prompt: 'Deadline test' }, masterCookie))
      .status,
    200,
  );
  snapshot = await state(masterCookie);
  assert.equal(snapshot.questions[1].scripture_reference, '');
  assert.equal((await request('questions/activate', { id: snapshot.questions[1].id }, masterCookie)).status, 200);

  snapshot = await state(playerCookie);
  const second = snapshot.active.id;
  assert.equal((await request('answer', { activation_id: second, option_index: 1 }, lateCookie)).status, 200);
  await db.query("UPDATE activations SET deadline = clock_timestamp() - interval '1 second' WHERE id = $1", [second]);
  assert.equal((await request('answer', { activation_id: second, option_index: 0 }, playerCookie)).status, 409);
  assert.equal((await state(playerCookie)).active.open, false);

  const zeroDeduction = await state(lateCookie);
  assert.equal(zeroDeduction.active.answer.points, 0);
  assert.equal(zeroDeduction.standing.attempted, 2);
  assert.equal(zeroDeduction.standing.correct, 0);
  assert.equal(zeroDeduction.standing.incorrect, 2);
});

test('archived quizzes keep their questions, standings and history', async () => {
  assert.equal((await request('quizzes/new', { title: `Fresh ${SUFFIX}` }, masterCookie)).status, 200);

  const current = await state(playerCookie);
  assert.equal(current.quiz.title, `Fresh ${SUFFIX}`);
  assert.equal(current.active, null);
  assert.equal(current.standing.points, 0);
  assert.equal(current.standing.attempted, 0);

  const archived = await state(playerCookie);
  assert.ok(archived.quizzes.some((quiz: Json) => quiz.id === quizId));

  const history = (await request(`state?quiz=${quizId}`, undefined, masterCookie)).data as Json;
  assert.ok(history.quiz.archived_at);
  assert.equal(history.standing, null);
  assert.equal(history.questions.length, 2);
  assert.equal(history.questions[0].correct_index, 0);

  const playerHistory = (await request(`state?quiz=${quizId}`, undefined, playerCookie)).data as Json;
  assert.equal(playerHistory.standing.points, playerPoints);
  assert.equal(playerHistory.quiz.archived_at, history.quiz.archived_at);
  assert.equal((await request('state?quiz=999999', undefined, playerCookie)).status, 404);

  assert.equal((await request('auth/logout', {}, playerCookie)).status, 200);
  assert.equal((await request('state', undefined, playerCookie)).status, 401);

  const login = await request('auth/login', { username: player, password: PASSWORD });
  assert.equal(login.status, 200);
  assert.equal((await request(`state?quiz=${quizId}`, undefined, login.cookie)).data.standing.points, playerPoints);
});

test('repeated login failures are rate limited and clear on success', async () => {
  const failures: number[] = [];
  for (let attempt = 0; attempt < 20; attempt += 1) {
    failures.push((await request('auth/login', { username: player, password: 'wrong-password-1' })).status);
  }
  assert.deepEqual([...new Set(failures)], [401]);

  // The failure budget is exhausted, so even the right password waits.
  assert.equal((await request('auth/login', { username: player, password: PASSWORD })).status, 429);

  // Clearing the budget restores immediate access; a success clears it too.
  await db.query('DELETE FROM auth_attempts WHERE key = $1', [`login:${player}`]);
  assert.equal((await request('auth/login', { username: player, password: PASSWORD })).status, 200);
  assert.equal((await request('auth/login', { username: player, password: PASSWORD })).status, 200);
  const { rows } = await db.query('SELECT attempts FROM auth_attempts WHERE key = $1', [`login:${player}`]);
  assert.equal(rows.length, 0);
});

test('correct answers earn descending marks, stop at zero, and serialize concurrent submissions', async () => {
  const login = await request('auth/login', { username: master, password: PASSWORD });
  const admin = login.cookie;
  assert.equal((await request('quizzes/new', { title: `Speed scoring ${SUFFIX}` }, admin)).status, 200);
  const players: string[] = [];
  for (let i = 0; i < 6; i++) {
    const result = await request('auth/register', { username: `speed${i}_${SUFFIX}`, password: PASSWORD });
    assert.equal(result.status, 200);
    players.push(result.cookie);
  }
  assert.equal(
    (
      await request(
        'questions/save',
        {
          prompt: 'Speed scoring check',
          options: ['Correct', 'Wrong', 'Other', 'Neither'],
          correct_index: 0,
          marks: 3,
          wrong_penalty: 7,
          duration: 60,
        },
        admin,
      )
    ).status,
    200,
  );
  const draft = (await state(admin)).questions[0];
  assert.equal((await request('questions/activate', { id: draft.id }, admin)).status, 200);
  const activation = (await state(admin)).active.id;
  const answer = (cookie: string, option_index = 0) =>
    request('answer', { activation_id: activation, option_index }, cookie);
  assert.equal((await answer(players[0], 1)).status, 200);
  assert.equal((await answer(players[1])).status, 200);
  assert.equal((await answer(players[1])).status, 409);
  assert.equal((await answer(players[2])).status, 200);
  const simultaneous = await Promise.all(players.slice(3).map((cookie) => answer(cookie)));
  assert.ok(simultaneous.every((result) => result.status === 200));
  assert.equal('points' in (await state(players[1])).active.answer, false);
  assert.equal((await request('questions/close', {}, admin)).status, 200);
  const results = await Promise.all(players.map((cookie) => state(cookie)));
  assert.equal(results[0].active.answer.points, -7);
  assert.equal(results[1].active.answer.points, 3);
  assert.equal(results[2].active.answer.points, 2);
  assert.deepEqual(
    results
      .slice(3)
      .map((result) => result.active.answer.points)
      .sort(),
    [0, 0, 1],
  );
  for (const result of results.slice(1)) {
    assert.equal(result.standing.correct, 1);
    assert.equal(result.standing.incorrect, 0);
    assert.equal(result.standing.attempted, 1);
  }
});
