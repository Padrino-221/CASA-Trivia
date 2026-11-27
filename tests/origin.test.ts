import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedOrigin } from '../lib/origin';

test('accepts the browser-facing host for both loopback addresses', () => {
  assert.equal(isAllowedOrigin('http://127.0.0.1:4317', '127.0.0.1:4317', 'http:'), true);
  assert.equal(isAllowedOrigin('http://localhost:4317', 'localhost:4317', 'http:'), true);
});

test('rejects different origins and malformed or missing headers', () => {
  for (const origin of [
    null,
    'null',
    'https://evil.example',
    'http://127.0.0.1:3000',
    'http://localhost:4317',
    'http://127.0.0.1:4317.evil.example',
    'http://127.0.0.1:4317/path',
  ]) {
    assert.equal(isAllowedOrigin(origin, '127.0.0.1:4317', 'http:'), false, String(origin));
  }
  assert.equal(isAllowedOrigin('http://localhost:4317', null, 'http:'), false);
  assert.equal(isAllowedOrigin('http://evil.example', 'localhost@evil.example', 'http:'), false);
});

test('an explicit deployment origin pins external HTTPS identity', () => {
  assert.equal(isAllowedOrigin('https://quiz.example.com', 'internal:3000', 'http:', 'https://quiz.example.com'), true);
  assert.equal(isAllowedOrigin('https://evil.example', 'evil.example', 'https:', 'https://quiz.example.com'), false);
  assert.equal(isAllowedOrigin('https://quiz.example.com', 'internal:3000', 'http:', 'invalid'), false);
});
