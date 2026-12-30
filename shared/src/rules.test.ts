import { expect, test } from 'vitest';
import { rulesSchema } from './index.ts';

const validRules = {
  brand: 'example-brand',
  version: 1,
  baseMonthlyPence: 1000,
  boilerAgeBands: [
    { maxAgeYears: 5, addPence: 0 },
    { maxAgeYears: 10, addPence: 200 },
  ],
  homeTypeAddPence: { flat: 0, terraced: 100, 'semi-detached': 150, detached: 300 },
  coverLevelAddPence: { boiler: 0, 'boiler-and-heating': 500, 'full-home': 900 },
  excessAddPence: { '0': 0, '6000': -200, '10000': -400 },
};

test('accepts valid rules', () => {
  expect(rulesSchema.safeParse(validRules).success).toBe(true);
});

test.each<[problem: string, change: object, path: PropertyKey[]]>([
  ['a decimal base price', { baseMonthlyPence: 999.5 }, ['baseMonthlyPence']],
  [
    'a decimal amount for an answer',
    { excessAddPence: { '0': 0, '6000': -0.5, '10000': -400 } },
    ['excessAddPence', '6000'],
  ],
  [
    'a missing home type',
    { homeTypeAddPence: { flat: 0, terraced: 100, 'semi-detached': 150 } },
    ['homeTypeAddPence', 'detached'],
  ],
  [
    'a missing cover level',
    { coverLevelAddPence: { boiler: 0, 'boiler-and-heating': 500 } },
    ['coverLevelAddPence', 'full-home'],
  ],
  [
    'a missing excess option',
    { excessAddPence: { '0': 0, '6000': -200 } },
    ['excessAddPence', '10000'],
  ],
  ['no boiler age bands', { boilerAgeBands: [] }, ['boilerAgeBands']],
  [
    'bands from oldest to youngest',
    { boilerAgeBands: [...validRules.boilerAgeBands].reverse() },
    ['boilerAgeBands'],
  ],
  [
    'two bands with the same age',
    {
      boilerAgeBands: [
        { maxAgeYears: 5, addPence: 0 },
        { maxAgeYears: 5, addPence: 200 },
      ],
    },
    ['boilerAgeBands'],
  ],
  ['an extra field', { discountCode: 'SAVE10' }, []],
])('rejects %s', (_problem, change, path) => {
  const result = rulesSchema.safeParse({ ...validRules, ...change });
  // The path shows that the rules failed for this reason and no other.
  expect(result.error?.issues.map((issue) => issue.path)).toEqual([path]);
});

test('the cheapest possible price must be above zero', () => {
  // The cheapest price is the base plus the biggest discount: base + 0 + 0 + 0 - 400.
  const withBase = (baseMonthlyPence: number) =>
    rulesSchema.safeParse({ ...validRules, baseMonthlyPence }).success;
  expect(withBase(401)).toBe(true); // 401 - 400 = 1
  expect(withBase(400)).toBe(false); // 400 - 400 = 0
  expect(withBase(399)).toBe(false); // 399 - 400 = -1
});
