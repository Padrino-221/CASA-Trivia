import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankScores } from '../lib/ranking';
test('points outrank speed, speed breaks ties, registration breaks remaining ties', () => {
  const scores = [
    { id: '3', username: 'c', points: 10, response_ms: 500 },
    { id: '2', username: 'b', points: 10, response_ms: 500 },
    { id: '1', username: 'a', points: 10, response_ms: 900 },
    { id: '4', username: 'd', points: 20, response_ms: 5000 },
  ];
  assert.deepEqual(
    rankScores(scores).map((s) => [s.id, s.position]),
    [
      ['4', 1],
      ['2', 2],
      ['3', 3],
      ['1', 4],
    ],
  );
  assert.equal(scores[0].id, '3');
});
test('empty and small rooms produce only actual players', () => {
  assert.deepEqual(rankScores([]), []);
  assert.equal(rankScores([{ id: '9007199254740993', username: 'solo', points: 0, response_ms: 0 }])[0].position, 1);
});
test('negative totals rank below zero and are never clamped', () => {
  const scores = [
    { id: '1', username: 'penalized', points: -7, response_ms: 0 },
    { id: '2', username: 'unanswered', points: 0, response_ms: 0 },
    { id: '3', username: 'lower', points: -14, response_ms: 0 },
  ];
  assert.deepEqual(
    rankScores(scores).map((s) => [s.username, s.points]),
    [
      ['unanswered', 0],
      ['penalized', -7],
      ['lower', -14],
    ],
  );
});
