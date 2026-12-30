import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { CreateQuoteRequest, PriceResult, Rules } from '@home-cover/shared';
import { describe, expect, test } from 'vitest';
import { getItem } from '../../tests/table.ts';
import { calculatePrice } from './pricing.ts';
import { readQuote, saveQuote } from './quotes.ts';
import { findLatestRules, loadAllRules } from './rules.ts';

type OfferedPrice = Extract<PriceResult, { status: 'offered' }>;

const realRulesFolder = new URL('../rules/', import.meta.url);

// 900 base + 250 boiler age + 150 home type + 500 cover level - 200 excess = 1600
const price: OfferedPrice = {
  status: 'offered',
  monthlyPricePence: 1600,
  breakdown: [
    { label: 'Base price', amountPence: 900 },
    { label: 'Boiler age', amountPence: 250 },
    { label: 'Home type', amountPence: 150 },
    { label: 'Cover level', amountPence: 500 },
    { label: 'Excess', amountPence: -200 },
  ],
};

/** Every request has a new random key, so tests never share a quote. */
function makeRequest(): CreateQuoteRequest {
  return {
    requestKey: randomUUID(),
    brand: 'maplewick',
    answers: {
      boilerAgeYears: 8,
      homeType: 'semi-detached',
      coverLevel: 'boiler-and-heating',
      excessPence: 6000,
    },
  };
}

async function saveNew(request: CreateQuoteRequest, now: Date) {
  const result = await saveQuote(request, price, 1, now);
  if (result.status !== 'created') throw new Error(`Expected a new quote, got ${result.status}`);
  return result.quote;
}

describe('saveQuote', () => {
  test('returns the quote, and reading it gives the same quote', async () => {
    const request = makeRequest();
    const now = new Date();
    const quote = await saveNew(request, now);

    // toEqual fails on any extra field, so this also shows that pk is not returned.
    expect(quote).toEqual({
      id: expect.any(String),
      brand: 'maplewick',
      answers: request.answers,
      monthlyPricePence: 1600,
      breakdown: price.breakdown,
      rulesVersion: 1,
      expiresAt: expect.any(String),
    });
    expect(await readQuote(quote.id, now)).toEqual({ status: 'found', quote });
  });

  test('makes a different random ID each time', async () => {
    const now = new Date();
    const quotes = await Promise.all(Array.from({ length: 10 }, () => saveNew(makeRequest(), now)));
    for (const quote of quotes) expect(quote.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(new Set(quotes.map((quote) => quote.id)).size).toBe(10);
  });

  test('the same key and answers return the first quote, even if the price has changed', async () => {
    const request = makeRequest();
    const now = new Date();
    const quote = await saveNew(request, now);

    const newPrice: OfferedPrice = {
      status: 'offered',
      monthlyPricePence: 9999,
      breakdown: [{ label: 'Base price', amountPence: 9999 }],
    };
    const again = await saveQuote(request, newPrice, 2, now);
    expect(again).toEqual({ status: 'already_saved', quote });
  });

  test.each<[name: string, change: (request: CreateQuoteRequest) => CreateQuoteRequest]>([
    ['answers', (r) => ({ ...r, answers: { ...r.answers, boilerAgeYears: 9 } })],
    ['brand', (r) => ({ ...r, brand: 'another-brand' })],
  ])('the same key with different %s is a conflict', async (_name, change) => {
    const request = makeRequest();
    const now = new Date();
    const quote = await saveNew(request, now);

    expect(await saveQuote(change(request), price, 1, now)).toEqual({ status: 'key_conflict' });
    // The first quote has not been changed.
    expect(await readQuote(quote.id, now)).toEqual({ status: 'found', quote });
  });
});

describe('readQuote', () => {
  test('a quote lasts exactly 30 days', async () => {
    // Saved at the start of this minute. The dates are worked out from today, because
    // DynamoDB could delete an item with an expiry date that is really in the past.
    const minute = 60 * 1000;
    const savedAt = new Date(Math.floor(Date.now() / minute) * minute);
    // 30 days x 24 hours x 60 minutes x 60 seconds x 1000 = 2,592,000,000 milliseconds
    const expiry = new Date(savedAt.getTime() + 2_592_000_000);
    const justBefore = new Date(expiry.getTime() - 1);

    const quote = await saveNew(makeRequest(), savedAt);
    expect(new Date(quote.expiresAt)).toEqual(expiry);

    expect(await readQuote(quote.id, justBefore)).toEqual({ status: 'found', quote });
    expect(await readQuote(quote.id, expiry)).toEqual({ status: 'expired' });

    // It is still in the table, so the date check gave that answer, not a missing item.
    expect(await getItem(`QUOTE#${quote.id}`)).toMatchObject({
      expiresAt: expiry.getTime() / 1000,
    });
  });

  test('an unknown ID is not found', async () => {
    expect(await readQuote('A'.repeat(22), new Date())).toEqual({ status: 'not_found' });
  });
});

test('a saved quote keeps its price after v2 rules are added', async () => {
  const request = makeRequest();
  const now = new Date();
  const rulesV1 = loadAllRules(realRulesFolder).find(
    (rules) => rules.brand === 'maplewick' && rules.version === 1,
  )!;
  const priceV1 = calculatePrice(request.answers, rulesV1) as OfferedPrice;
  const saved = await saveQuote(request, priceV1, rulesV1.version, now);
  if (saved.status !== 'created') throw new Error(`Expected a new quote, got ${saved.status}`);

  // Copy only v1, so this test still works if the project gains a real v2 file.
  const folder = await mkdtemp(join(tmpdir(), 'home-cover-rules-'));
  try {
    await cp(
      fileURLToPath(new URL('maplewick/v1.json', realRulesFolder)),
      join(folder, 'maplewick', 'v1.json'),
    );
    const v2: Rules = { ...rulesV1, version: 2, baseMonthlyPence: 1200 };
    await writeFile(join(folder, 'maplewick', 'v2.json'), JSON.stringify(v2));

    const latest = findLatestRules(loadAllRules(pathToFileURL(`${folder}/`)), 'maplewick')!;
    expect(latest.version).toBe(2);
    // 1200 base + 250 + 150 + 500 - 200 = 1900
    expect(calculatePrice(request.answers, latest)).toMatchObject({ monthlyPricePence: 1900 });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }

  // The saved quote still has the v1 price: 900 + 250 + 150 + 500 - 200 = 1600
  expect(await readQuote(saved.quote.id, now)).toMatchObject({
    status: 'found',
    quote: { monthlyPricePence: 1600, breakdown: price.breakdown, rulesVersion: 1 },
  });
});
