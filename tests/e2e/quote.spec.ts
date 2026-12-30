import { randomUUID } from 'node:crypto';
import { DISCLAIMER } from '@home-cover/shared';
import { expect, test, type Page } from '@playwright/test';
import { saveQuote } from '../../api/src/quotes.ts';
import { getItem } from '../table.ts';

// These tests use the real web app, API and local DynamoDB table. Playwright starts the servers.

async function fillInForm(page: Page, boilerAge: string) {
  await page.getByLabel('How old is your boiler, in years?').fill(boilerAge);
  await choose(page, 'What type of home do you have?', 'Semi-detached house');
  await choose(page, 'What level of cover do you want?', 'Boiler and heating');
  await choose(page, 'How much excess would you pay per claim?', '£60');
}

/** Some choices have a description after the name, so this matches the start of the text. */
async function choose(page: Page, question: string, answer: string) {
  await page
    .getByRole('radiogroup', { name: question })
    .getByRole('radio', { name: new RegExp(`^${answer}`) })
    .check();
}

/** Checks the heading of the current page, and that the disclaimer is on it. */
async function expectPage(page: Page, heading: string) {
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  await expect(page.getByText(DISCLAIMER)).toBeVisible();
}

/** 900 base + 250 boiler age + 150 home type + 500 cover level - 200 excess = 1600 pence */
async function expectPriceOf16Pounds(page: Page) {
  await expect(page.getByText('£16.00 a month')).toBeVisible();
  const breakdown = page.locator('dl', { hasText: 'Total each month' });
  await expect(breakdown.getByRole('definition')).toHaveText([
    '£9.00',
    '£2.50',
    '£1.50',
    '£5.00',
    '-£2.00',
    '£16.00',
  ]);
}

test('get a price, save it and reopen it from the link', async ({ page, browser }) => {
  await page.goto('/?brand=maplewick');
  await expectPage(page, 'Home Cover Quote');
  await fillInForm(page, '8');
  await page.getByRole('button', { name: 'Get my price' }).click();

  await expectPage(page, 'Your price');
  await expectPriceOf16Pounds(page);

  await page.getByRole('button', { name: 'Save this quote' }).click();
  await expectPage(page, 'Your saved quote');
  await expectPriceOf16Pounds(page);
  await expect(page).toHaveURL(/\?quote=[A-Za-z0-9_-]{22}$/);

  // A new context has no cookies or storage from the first one, like another phone.
  const otherPhone = await browser.newContext();
  const otherPage = await otherPhone.newPage();
  await otherPage.goto(page.url());
  await expectPage(otherPage, 'Your saved quote');
  await expectPriceOf16Pounds(otherPage);
  await otherPhone.close();
});

test('a double tap on save creates one quote', async ({ page }) => {
  const requestKeys = new Set<string>();
  page.on('request', (request) => {
    if (request.method() !== 'POST' || !request.url().endsWith('/quotes')) return;
    requestKeys.add((request.postDataJSON() as { requestKey: string }).requestKey);
  });

  await page.goto('/?brand=maplewick');
  await fillInForm(page, '8');
  await page.getByRole('button', { name: 'Get my price' }).click();
  await page.getByRole('button', { name: 'Save this quote' }).dblclick();
  await expectPage(page, 'Your saved quote');

  // One key can only ever make one quote, and it is the one on the screen.
  expect(requestKeys.size).toBe(1);
  const [requestKey] = requestKeys;
  const quoteId = new URL(page.url()).searchParams.get('quote');
  expect(await getItem(`REQUEST#${requestKey}`)).toMatchObject({ quoteId });
});

test('an empty form shows an error for each question', async ({ page }) => {
  await page.goto('/?brand=maplewick');
  await page.getByRole('button', { name: 'Get my price' }).click();

  await expectPage(page, 'Home Cover Quote');
  await expect(page.getByLabel('How old is your boiler, in years?')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  for (const question of [
    'What type of home do you have?',
    'What level of cover do you want?',
    'How much excess would you pay per claim?',
  ]) {
    await expect(page.getByRole('radiogroup', { name: question })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  }
  await expect(page.locator('.error')).toHaveCount(4);
});

test('a 16-year-old boiler is declined and a 15-year-old one is not', async ({ page }) => {
  await page.goto('/?brand=maplewick');
  await fillInForm(page, '16');
  await page.getByRole('button', { name: 'Get my price' }).click();
  await expectPage(page, 'We cannot offer you cover');
  await expect(page.getByRole('button', { name: 'Save this quote' })).toHaveCount(0);

  // The other answers are kept, so only the age needs to change.
  await page.getByRole('button', { name: 'Change my answers' }).click();
  await page.getByLabel('How old is your boiler, in years?').fill('15');
  await page.getByRole('button', { name: 'Get my price' }).click();
  await expectPage(page, 'Your price');
  // 900 base + 600 boiler age + 150 home type + 500 cover level - 200 excess = 1950 pence
  await expect(page.getByText('£19.50 a month')).toBeVisible();
});

test('an unknown quote link says that the quote cannot be found', async ({ page }) => {
  await page.goto(`/?quote=${'A'.repeat(22)}`);
  await expectPage(page, 'We cannot find this quote');
});

test('an expired quote link says that the quote has expired', async ({ page }) => {
  const savedAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000); // 31 days ago
  const saved = await saveQuote(
    {
      requestKey: randomUUID(),
      brand: 'maplewick',
      answers: {
        boilerAgeYears: 8,
        homeType: 'semi-detached',
        coverLevel: 'boiler-and-heating',
        excessPence: 6000,
      },
    },
    { status: 'offered', monthlyPricePence: 1600, breakdown: [] },
    1,
    savedAt,
  );
  if (saved.status !== 'created') throw new Error(`Expected a new quote, got ${saved.status}`);

  await page.goto(`/?quote=${saved.quote.id}`);
  await expectPage(page, 'This quote has expired');
  await expect(page.getByText('£16.00')).toHaveCount(0);
});
