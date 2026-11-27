import { test } from 'node:test';
import assert from 'node:assert/strict';
import { credentialsSchema, questionSchema } from '../lib/schemas';

test('usernames are normalized and constrained', () => {
  assert.equal(
    credentialsSchema.parse({ username: '  QuizMaster_1 ', password: 'long-enough-password' }).username,
    'quizmaster_1',
  );
  for (const username of ['ab', 'a'.repeat(25), 'bad name', 'bad-name', 'üser']) {
    assert.throws(() => credentialsSchema.parse({ username, password: 'long-enough-password' }), username);
  }
});

test('passwords must stay between 10 and 128 characters', () => {
  assert.throws(() => credentialsSchema.parse({ username: 'player', password: 'short' }));
  assert.throws(() => credentialsSchema.parse({ username: 'player', password: 'x'.repeat(129) }));
  assert.equal(credentialsSchema.parse({ username: 'player', password: 'x'.repeat(128) }).password.length, 128);
});

const question = {
  prompt: 'Question',
  options: ['A', 'B', 'C', 'D'],
  correct_index: 0,
  marks: 10,
  duration: 30,
};

test('questions require exactly four options and a valid index', () => {
  assert.throws(() => questionSchema.parse({ ...question, options: ['A', 'B', 'C'] }));
  assert.throws(() => questionSchema.parse({ ...question, correct_index: 4 }));
  assert.throws(() => questionSchema.parse({ ...question, marks: 0 }));
  assert.throws(() => questionSchema.parse({ ...question, duration: 4 }));
  assert.throws(() => questionSchema.parse({ ...question, wrong_penalty: -1 }));
});

test('penalty and reference defaults apply to older clients', () => {
  const parsed = questionSchema.parse(question);
  assert.equal(parsed.wrong_penalty, 1);
  assert.equal(parsed.scripture_reference, '');
});
