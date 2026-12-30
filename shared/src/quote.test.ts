import { describe, expect, test } from 'vitest';
import { createQuoteRequestSchema, DISCLAIMER, priceRequestSchema } from './index.ts';

test('the disclaimer uses the agreed wording', () => {
  expect(DISCLAIMER).toBe('Demo project. Not a real quote or insurance offer.');
});

const answers = {
  boilerAgeYears: 8,
  homeType: 'terraced',
  coverLevel: 'boiler',
  excessPence: 6000,
};
const priceRequest = { brand: 'example-brand', answers };
const quoteRequest = { ...priceRequest, requestKey: '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b' };

describe.each([
  { name: 'POST /prices body', schema: priceRequestSchema, valid: priceRequest },
  { name: 'POST /quotes body', schema: createQuoteRequestSchema, valid: quoteRequest },
])('$name', ({ schema, valid }) => {
  test('accepts a valid request', () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  test.each([0, 100])('accepts boiler age %i', (boilerAgeYears) => {
    const body = { ...valid, answers: { ...answers, boilerAgeYears } };
    expect(schema.safeParse(body).success).toBe(true);
  });

  test.each<[problem: string, change: object]>([
    ['a decimal age', { boilerAgeYears: 7.5 }],
    ['a negative age', { boilerAgeYears: -1 }],
    ['an age over 100', { boilerAgeYears: 101 }],
    ['an age sent as text', { boilerAgeYears: '8' }],
    ['an unknown home type', { homeType: 'castle' }],
    ['an unknown cover level', { coverLevel: 'everything' }],
    ['an excess that is not on the list', { excessPence: 5000 }],
    ['a missing answer', { homeType: undefined }],
    ['a price among the answers', { monthlyPricePence: 1 }],
  ])('rejects %s', (_problem, change) => {
    const body = { ...valid, answers: { ...answers, ...change } };
    expect(schema.safeParse(body).success).toBe(false);
  });

  test('rejects a price beside the answers', () => {
    expect(schema.safeParse({ ...valid, monthlyPricePence: 1 }).success).toBe(false);
  });

  test('rejects a brand that could be a file path', () => {
    expect(schema.safeParse({ ...valid, brand: '../secrets' }).success).toBe(false);
  });
});

test.each([
  ['missing', undefined],
  ['empty', ''],
  ['not a UUID', 'my-request-1'],
])('POST /quotes rejects a request key that is %s', (_problem, requestKey) => {
  expect(createQuoteRequestSchema.safeParse({ ...quoteRequest, requestKey }).success).toBe(false);
});
