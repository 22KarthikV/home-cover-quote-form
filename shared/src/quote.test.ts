import { expect, test } from 'vitest';
import { DISCLAIMER } from './index.ts';

test('the disclaimer uses the agreed wording', () => {
  expect(DISCLAIMER).toBe('Demo project. Not a real quote or insurance offer.');
});
