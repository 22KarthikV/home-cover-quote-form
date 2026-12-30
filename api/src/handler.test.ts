import { randomUUID } from 'node:crypto';
import type { Answers, CreateQuoteRequest, Quote } from '@home-cover/shared';
import type { APIGatewayProxyEventV2 } from 'aws-lambda';
import { describe, expect, test } from 'vitest';
import { findQuoteIds, getItem } from '../../tests/table.ts';
import { handler } from './handler.ts';
import { saveQuote } from './quotes.ts';

const answers: Answers = {
  boilerAgeYears: 8,
  homeType: 'semi-detached',
  coverLevel: 'boiler-and-heating',
  excessPence: 6000,
};
// 900 base + 250 boiler age + 150 home type + 500 cover level - 200 excess = 1600
const breakdown = [
  { label: 'Base price', amountPence: 900 },
  { label: 'Boiler age', amountPence: 250 },
  { label: 'Home type', amountPence: 150 },
  { label: 'Cover level', amountPence: 500 },
  { label: 'Excess', amountPence: -200 },
];

/** Calls the handler with the parts of an API Gateway event that it uses. */
async function call(routeKey: string, event: { body?: string; id?: string }) {
  const response = await handler({
    routeKey,
    body: event.body,
    pathParameters: event.id === undefined ? undefined : { id: event.id },
    isBase64Encoded: false,
  } as unknown as APIGatewayProxyEventV2);
  return { status: response.statusCode, body: JSON.parse(response.body ?? 'null') };
}
const post = (path: string, body: unknown) => call(`POST ${path}`, { body: JSON.stringify(body) });
const getQuote = (id: string) => call('GET /quotes/{id}', { id });

function makeRequest(changes: Partial<Answers> = {}): CreateQuoteRequest {
  return {
    requestKey: randomUUID(),
    brand: 'maplewick',
    answers: { ...answers, ...changes },
  };
}

function expectError(response: { status?: number; body: unknown }, status: number, error: string) {
  expect(response).toEqual({ status, body: { error, message: expect.any(String) } });
}

describe('POST /prices', () => {
  test('returns the price and breakdown', async () => {
    expect(await post('/prices', { brand: 'maplewick', answers })).toEqual({
      status: 200,
      body: { status: 'offered', monthlyPricePence: 1600, breakdown },
    });
  });

  test('saves nothing', async () => {
    // Only this test uses these answers.
    const unusual: Answers = { ...answers, boilerAgeYears: 1, homeType: 'flat' };
    const before = await findQuoteIds('maplewick', unusual);
    expect((await post('/prices', { brand: 'maplewick', answers: unusual })).status).toBe(200);
    expect(await findQuoteIds('maplewick', unusual)).toEqual(before);
  });

  test('covers a 15-year-old boiler and declines a 16-year-old one', async () => {
    const priceForAge = (boilerAgeYears: number) =>
      post('/prices', { brand: 'maplewick', answers: { ...answers, boilerAgeYears } });

    // 900 base + 600 boiler age + 150 home type + 500 cover level - 200 excess = 1950
    expect(await priceForAge(15)).toMatchObject({
      status: 200,
      body: { status: 'offered', monthlyPricePence: 1950 },
    });
    expect(await priceForAge(16)).toEqual({
      status: 200,
      body: { status: 'declined', reason: 'boiler-too-old', message: expect.any(String) },
    });
  });
});

describe('POST /quotes', () => {
  test('saves a quote that GET /quotes/{id} returns', async () => {
    const created = await post('/quotes', makeRequest());
    expect(created).toEqual({
      status: 201,
      body: {
        id: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
        brand: 'maplewick',
        answers,
        monthlyPricePence: 1600,
        breakdown,
        rulesVersion: expect.any(Number),
        expiresAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/),
      },
    });
    expect(await getQuote(created.body.id)).toEqual({ status: 200, body: created.body });
  });

  test('the same key and answers return the first quote', async () => {
    const request = makeRequest();
    const first = await post('/quotes', request);
    expect(first.status).toBe(201);
    expect(await post('/quotes', request)).toEqual({ status: 200, body: first.body });

    // The same answers in a different order are still the same answers.
    const reversed = Object.fromEntries(Object.entries(request.answers).reverse());
    expect(await post('/quotes', { ...request, answers: reversed })).toEqual({
      status: 200,
      body: first.body,
    });
  });

  test('the same key with different answers is a conflict', async () => {
    const request = makeRequest();
    expect((await post('/quotes', request)).status).toBe(201);
    const changed = { ...request, answers: { ...answers, excessPence: 0 } };
    expectError(await post('/quotes', changed), 409, 'request_key_conflict');
  });

  test('the same key with a different brand is a conflict', async () => {
    // Saved directly under another brand, because this test must not need a second rules folder.
    const request = makeRequest();
    const price = { status: 'offered' as const, monthlyPricePence: 1600, breakdown };
    await saveQuote({ ...request, brand: 'another-brand' }, price, 1, new Date());
    expectError(await post('/quotes', request), 409, 'request_key_conflict');
  });

  test('a boiler that is too old gives 422 and saves nothing', async () => {
    const request = makeRequest({ boilerAgeYears: 16 });
    expectError(await post('/quotes', request), 422, 'cover_not_offered');
    expect(await getItem(`REQUEST#${request.requestKey}`)).toBeUndefined();
  });

  test('a repeated request gets its first quote even if the rules now decline it', async () => {
    // Saved directly, as if older rules had still covered a 16-year-old boiler.
    const request = makeRequest({ boilerAgeYears: 16 });
    const price = { status: 'offered' as const, monthlyPricePence: 1600, breakdown };
    const first = await saveQuote(request, price, 1, new Date());
    if (first.status !== 'created') throw new Error('Expected a new quote');
    expect(await post('/quotes', request)).toMatchObject({ status: 200, body: first.quote });
  });

  test('20 identical requests at once create exactly one quote', async () => {
    // Only this test uses these answers, so every new quote with them came from here.
    const request = makeRequest({ boilerAgeYears: 3, homeType: 'detached' });
    const before = await findQuoteIds('maplewick', request.answers);

    const responses = await Promise.all(Array.from({ length: 20 }, () => post('/quotes', request)));

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([...Array(19).fill(200), 201]);
    const ids = new Set(responses.map((response) => (response.body as Quote).id));
    expect(ids.size).toBe(1);

    const after = await findQuoteIds('maplewick', request.answers);
    expect(after.filter((id) => !before.includes(id))).toEqual([...ids]);
  });
});

describe.each(['/prices', '/quotes'])('wrong input to POST %s', (path) => {
  const valid = (): Record<string, unknown> => {
    const { requestKey, ...rest } = makeRequest();
    return path === '/quotes' ? { requestKey, ...rest } : rest;
  };

  test.each<[problem: string, body: () => string | undefined]>([
    ['a missing body', () => undefined],
    ['an empty body', () => ''],
    ['broken JSON', () => '{ "brand": '],
    ['JSON that is not an object', () => 'null'],
    ['a missing answer', () => JSON.stringify({ ...valid(), answers: { boilerAgeYears: 8 } })],
    ['a price beside the answers', () => JSON.stringify({ ...valid(), monthlyPricePence: 1 })],
    [
      'a price among the answers',
      () => JSON.stringify({ ...valid(), answers: { ...answers, monthlyPricePence: 1 } }),
    ],
    ['a brand that is a file path', () => JSON.stringify({ ...valid(), brand: '../maplewick' })],
  ])('%s gives 400 invalid_input', async (_problem, body) => {
    expectError(await call(`POST ${path}`, { body: body() }), 400, 'invalid_input');
  });

  test('an unknown brand gives 400 unknown_brand', async () => {
    const response = await post(path, { ...valid(), brand: 'no-such-brand' });
    expectError(response, 400, 'unknown_brand');
  });
});

test('POST /quotes without a request key gives 400 invalid_input', async () => {
  expectError(await post('/quotes', { brand: 'maplewick', answers }), 400, 'invalid_input');
});

describe('GET /quotes/{id}', () => {
  test.each([
    ['unknown', 'A'.repeat(22)],
    ['too short', 'abc'],
    ['made of characters that are not allowed', '../../etc/passwd!!!!!!'],
  ])('an ID that is %s gives 404', async (_problem, id) => {
    expectError(await getQuote(id), 404, 'not_found');
  });

  // DynamoDB Local may delete an expired item at any time. In the rare case that it does so
  // between the save and the read, this gives 404 instead of 410.
  test('an expired quote gives 410', async () => {
    const savedAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000); // 31 days ago
    const price = { status: 'offered' as const, monthlyPricePence: 1600, breakdown };
    const saved = await saveQuote(makeRequest(), price, 1, savedAt);
    if (saved.status !== 'created') throw new Error(`Expected a new quote, got ${saved.status}`);
    expectError(await getQuote(saved.quote.id), 410, 'quote_expired');
  });
});

test('an unknown route gives 404', async () => {
  expectError(await call('DELETE /quotes/{id}', { id: 'A'.repeat(22) }), 404, 'not_found');
});
