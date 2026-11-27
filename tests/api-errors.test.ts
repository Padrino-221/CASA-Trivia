import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorResponse, HttpError } from '../lib/api';

function codeError(code: string) {
  return Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:55432'), { code });
}

test('a database outage reports 503 with an availability message', async () => {
  const original = console.error;
  console.error = () => {};
  try {
    for (const code of ['ECONNREFUSED', 'ETIMEDOUT', '57P03', '53300']) {
      const response = errorResponse(codeError(code));
      assert.equal(response.status, 503, code);
      const body = (await response.json()) as { error: string };
      assert.match(body.error, /database is unavailable/i, code);
    }
  } finally {
    console.error = original;
  }
});

test('unexpected errors still answer a generic 500', async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const response = errorResponse(new Error('something else broke'));
    assert.equal(response.status, 500);
    const body = (await response.json()) as { error: string };
    assert.doesNotMatch(body.error, /database is unavailable/i);
  } finally {
    console.error = original;
  }
});

test('intentional HTTP errors keep their own status and message', async () => {
  const response = errorResponse(new HttpError(403, 'Quiz master access required.'));
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'Quiz master access required.' });
});
