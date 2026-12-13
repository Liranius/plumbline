import assert from 'node:assert/strict';
import test from 'node:test';
import { saveBook } from './books.mjs';

test('preserve the book id', () => {
  assert.deepEqual(saveBook(7), { id: 7, saved: true });
});
