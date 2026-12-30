import {
  answersSchema,
  COVER_LEVELS,
  EXCESS_OPTIONS_PENCE,
  HOME_TYPES,
  type Answers,
  type Rules,
} from '@home-cover/shared';
import { describe, expect, test } from 'vitest';
import { calculatePrice } from './pricing.ts';

const rules: Rules = {
  brand: 'maplewick',
  version: 1,
  baseMonthlyPence: 900,
  boilerAgeBands: [
    { maxAgeYears: 5, addPence: 0 },
    { maxAgeYears: 10, addPence: 250 },
    { maxAgeYears: 15, addPence: 600 },
  ],
  homeTypeAddPence: { flat: 0, terraced: 100, 'semi-detached': 150, detached: 300 },
  coverLevelAddPence: { boiler: 0, 'boiler-and-heating': 500, 'full-home': 1100 },
  excessAddPence: { '0': 0, '6000': -200, '10000': -350 },
};

/** Different numbers, bands and age limit, to show that nothing is fixed in the code. */
const otherRules: Rules = {
  brand: 'other-brand',
  version: 7,
  baseMonthlyPence: 2000,
  boilerAgeBands: [
    { maxAgeYears: 2, addPence: 11 },
    { maxAgeYears: 20, addPence: 70 },
  ],
  homeTypeAddPence: { flat: -30, terraced: 5, 'semi-detached': 6, detached: 7 },
  coverLevelAddPence: { boiler: 40, 'boiler-and-heating': 41, 'full-home': 42 },
  excessAddPence: { '0': 9, '6000': 8, '10000': -100 },
};

/** Every answer here adds nothing under `rules`, so each test changes only what it is about. */
const plainAnswers: Answers = {
  boilerAgeYears: 3,
  homeType: 'flat',
  coverLevel: 'boiler',
  excessPence: 0,
};

const tooOld = {
  status: 'declined',
  reason: 'boiler-too-old',
  message: 'Sorry, we cannot offer cover because your boiler is more than 15 years old.',
};

function offeredPrice(answers: Answers, withRules = rules) {
  const result = calculatePrice(answers, withRules);
  if (result.status !== 'offered') throw new Error('Expected an offer');
  return result;
}

describe('monthly price', () => {
  // Hand sums are base + age + home + cover + excess, in pence.
  test.each<[name: string, change: Partial<Answers>, handSum: string, expected: number]>([
    ['age 0, start of band 1', { boilerAgeYears: 0 }, '900+0+0+0+0', 900],
    ['age 5, end of band 1', { boilerAgeYears: 5 }, '900+0+0+0+0', 900],
    ['age 6, start of band 2', { boilerAgeYears: 6 }, '900+250+0+0+0', 1150],
    ['age 10, end of band 2', { boilerAgeYears: 10 }, '900+250+0+0+0', 1150],
    ['age 11, start of band 3', { boilerAgeYears: 11 }, '900+600+0+0+0', 1500],
    ['age 15, last age covered', { boilerAgeYears: 15 }, '900+600+0+0+0', 1500],
    ['terraced home', { homeType: 'terraced' }, '900+0+100+0+0', 1000],
    ['semi-detached home', { homeType: 'semi-detached' }, '900+0+150+0+0', 1050],
    ['detached home', { homeType: 'detached' }, '900+0+300+0+0', 1200],
    ['boiler and heating', { coverLevel: 'boiler-and-heating' }, '900+0+0+500+0', 1400],
    ['full home', { coverLevel: 'full-home' }, '900+0+0+1100+0', 2000],
    ['£60 excess', { excessPence: 6000 }, '900+0+0+0-200', 700],
    ['£100 excess, the cheapest price', { excessPence: 10000 }, '900+0+0+0-350', 550],
    [
      'the dearest price',
      { boilerAgeYears: 15, homeType: 'detached', coverLevel: 'full-home' },
      '900+600+300+1100+0',
      2900,
    ],
    [
      'a mix with £60 excess',
      {
        boilerAgeYears: 8,
        homeType: 'semi-detached',
        coverLevel: 'boiler-and-heating',
        excessPence: 6000,
      },
      '900+250+150+500-200',
      1600,
    ],
    [
      'a mix with £100 excess',
      {
        boilerAgeYears: 12,
        homeType: 'terraced',
        coverLevel: 'full-home',
        excessPence: 10000,
      },
      '900+600+100+1100-350',
      2350,
    ],
  ])('%s', (_name, change, _handSum, expected) => {
    expect(offeredPrice({ ...plainAnswers, ...change }).monthlyPricePence).toBe(expected);
  });
});

describe('boiler too old', () => {
  test.each([16, 100])('age %i is declined with a clear reason and no price', (boilerAgeYears) => {
    expect(calculatePrice({ ...plainAnswers, boilerAgeYears }, rules)).toEqual(tooOld);
  });
});

describe('breakdown', () => {
  test('shows all 5 lines in order, with the discount as a negative amount', () => {
    const answers: Answers = {
      boilerAgeYears: 8,
      homeType: 'semi-detached',
      coverLevel: 'boiler-and-heating',
      excessPence: 6000,
    };
    expect(calculatePrice(answers, rules)).toEqual({
      status: 'offered',
      monthlyPricePence: 1600, // 900 + 250 + 150 + 500 - 200
      breakdown: [
        { label: 'Base price', amountPence: 900 },
        { label: 'Boiler age', amountPence: 250 },
        { label: 'Home type', amountPence: 150 },
        { label: 'Cover level', amountPence: 500 },
        { label: 'Excess', amountPence: -200 },
      ],
    });
  });

  test('keeps the lines that add nothing', () => {
    expect(offeredPrice(plainAnswers).breakdown).toEqual([
      { label: 'Base price', amountPence: 900 },
      { label: 'Boiler age', amountPence: 0 },
      { label: 'Home type', amountPence: 0 },
      { label: 'Cover level', amountPence: 0 },
      { label: 'Excess', amountPence: 0 },
    ]);
  });

  test('adds up to the price for every combination, always between 550 and 2900', () => {
    const prices: number[] = [];
    for (const boilerAgeYears of [5, 10, 15])
      for (const homeType of HOME_TYPES)
        for (const coverLevel of COVER_LEVELS)
          for (const excessPence of EXCESS_OPTIONS_PENCE) {
            const answers = answersSchema.parse({
              boilerAgeYears,
              homeType,
              coverLevel,
              excessPence,
            });
            const { monthlyPricePence, breakdown } = offeredPrice(answers);
            const total = breakdown.reduce((sum, line) => sum + line.amountPence, 0);
            expect(total).toBe(monthlyPricePence);
            prices.push(monthlyPricePence);
          }

    expect(prices).toHaveLength(108); // 3 bands x 4 homes x 3 covers x 3 excesses
    expect(Math.min(...prices)).toBe(550); // 900 + 0 + 0 + 0 - 350
    expect(Math.max(...prices)).toBe(2900); // 900 + 600 + 300 + 1100 + 0
  });
});

describe('a brand with different rules', () => {
  test('uses that brand’s amounts', () => {
    const answers: Answers = { ...plainAnswers, excessPence: 10000 };
    // 2000 + 70 - 30 + 40 - 100 = 1980
    expect(offeredPrice(answers, otherRules).monthlyPricePence).toBe(1980);
  });

  test('uses that brand’s age limit', () => {
    // 2000 + 70 - 30 + 40 + 9 = 2089
    const lastCovered = { ...plainAnswers, boilerAgeYears: 20 };
    expect(offeredPrice(lastCovered, otherRules).monthlyPricePence).toBe(2089);

    expect(calculatePrice({ ...plainAnswers, boilerAgeYears: 21 }, otherRules)).toEqual({
      ...tooOld,
      message: 'Sorry, we cannot offer cover because your boiler is more than 20 years old.',
    });
  });
});

test('does not change the answers or the rules', () => {
  const answers = { ...plainAnswers, excessPence: 6000 as const };
  const answersBefore = structuredClone(answers);
  const rulesBefore = structuredClone(rules);
  calculatePrice(answers, rules);
  expect(answers).toEqual(answersBefore);
  expect(rules).toEqual(rulesBefore);
});
