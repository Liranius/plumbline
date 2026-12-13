import { expect, test } from 'vitest';
import { next } from '../count';
test('counts one step', () => { expect(next(0)).toBe(1); });
