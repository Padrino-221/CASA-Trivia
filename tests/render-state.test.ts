import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderState } from '../lib/render-state';
import type { Snapshot } from '../lib/render-state';

const snapshot: Snapshot = {
  serverTime: '2026-01-01T00:01:00.000Z',
  quizzes: [{ id: '1', title: 'Quiz', created_at: '2026-01-01T00:00:00.000Z', archived_at: null }],
  quiz: { id: '1', title: 'Quiz', created_at: '2026-01-01T00:00:00.000Z', archived_at: null },
  active: {
    id: '10',
    prompt: 'Who?',
    options: ['A', 'B', 'C', 'D'],
    marks: 10,
    wrong_penalty: 2,
    deadline: '2026-01-01T00:02:00.000Z',
    closed_at: null,
    correct_index: 2,
    scripture_reference: 'Genesis 1:1 (KJV)',
  },
  answers: [{ user_id: '7', option_index: 2, points: 10 }],
  questions: [],
  leaderboard: [
    { id: '7', username: 'player', points: 0, response_ms: 0, attempted: 0, correct: 0, incorrect: 0, position: 1 },
  ],
};

const player = { id: '7', username: 'player', role: 'player' as const };
const master = { id: '9', username: 'master', role: 'master' as const };

test('an open question hides the answer key, the reference and the awarded points', () => {
  const state = renderState(snapshot, player);
  assert.equal(state.active?.open, true);
  assert.equal('correct_index' in (state.active ?? {}), false);
  assert.equal('scripture_reference' in (state.active ?? {}), false);
  assert.deepEqual(state.active?.answer, { option_index: 2 });
  assert.equal(state.questions, undefined);
});

test('quiz masters always see the answer key, including while the question is open', () => {
  const state = renderState(snapshot, master);
  assert.equal(state.active?.correct_index, 2);
  assert.equal(state.active?.scripture_reference, 'Genesis 1:1 (KJV)');
  assert.deepEqual(state.questions, []);
});

test('a closed question reveals the solution and the awarded points', () => {
  const closed: Snapshot = { ...snapshot, serverTime: '2026-01-01T00:03:00.000Z' };
  const state = renderState(closed, player);
  assert.equal(state.active?.open, false);
  assert.equal(state.active?.correct_index, 2);
  assert.equal(state.active?.scripture_reference, 'Genesis 1:1 (KJV)');
  assert.deepEqual(state.active?.answer, { option_index: 2, points: 10 });
});

test('explicit closure wins even before the deadline', () => {
  const closedEarly: Snapshot = {
    ...snapshot,
    active: { ...snapshot.active!, closed_at: '2026-01-01T00:00:30.000Z' },
  };
  const state = renderState(closedEarly, player);
  assert.equal(state.active?.open, false);
  assert.equal(state.active?.correct_index, 2);
});

test('standing points at the requesting player only', () => {
  const state = renderState(snapshot, player);
  assert.equal(state.standing?.id, '7');
  assert.equal(renderState(snapshot, master).standing, null);
  assert.equal(state.playerCount, 1);
});
