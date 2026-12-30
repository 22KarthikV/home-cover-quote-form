import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Rules } from '@home-cover/shared';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { calculatePrice } from './pricing.ts';
import { findLatestRules, loadAllRules } from './rules.ts';

function makeRules(brand: string, version: number): Rules {
  return {
    brand,
    version,
    baseMonthlyPence: 1000,
    boilerAgeBands: [{ maxAgeYears: 10, addPence: 0 }],
    homeTypeAddPence: { flat: 0, terraced: 1, 'semi-detached': 2, detached: 3 },
    coverLevelAddPence: { boiler: 0, 'boiler-and-heating': 1, 'full-home': 2 },
    excessAddPence: { '0': 0, '6000': -1, '10000': -2 },
  };
}

describe('loadAllRules', () => {
  let folder: string;
  let folderUrl: URL;

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'home-cover-rules-'));
    folderUrl = pathToFileURL(`${folder}/`);
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  async function addFile(path: string, content: unknown) {
    const file = join(folder, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content));
  }

  test('loads every version of every brand', async () => {
    const expected = [makeRules('brand-a', 1), makeRules('brand-a', 2), makeRules('brand-b', 1)];
    for (const rules of expected) await addFile(`${rules.brand}/v${rules.version}.json`, rules);

    const loaded = loadAllRules(folderUrl);
    expect(loaded).toHaveLength(3);
    expect(loaded).toEqual(expect.arrayContaining(expected));
  });

  test.each<[problem: string, path: string, content: unknown]>([
    ['broken JSON', 'brand-a/v2.json', '{ "brand": '],
    ['a decimal price', 'brand-a/v2.json', { ...makeRules('brand-a', 2), baseMonthlyPence: 9.5 }],
    ['a wrong file name', 'brand-a/version2.json', makeRules('brand-a', 2)],
    ['a brand that does not match its folder', 'brand-a/v2.json', makeRules('brand-b', 2)],
    ['a version that does not match its file', 'brand-a/v2.json', makeRules('brand-a', 3)],
  ])('rejects %s and names the file', async (_problem, path, content) => {
    await addFile('brand-a/v1.json', makeRules('brand-a', 1));
    await addFile(path, content);
    expect(() => loadAllRules(folderUrl)).toThrow(path);
  });

  test('rejects a folder with no rules', () => {
    expect(() => loadAllRules(folderUrl)).toThrow(Error);
  });

  test('loads the real rules files, including maplewick v1', () => {
    const loaded = loadAllRules(new URL('../rules/', import.meta.url));
    expect(loaded).toContainEqual(expect.objectContaining({ brand: 'maplewick', version: 1 }));
  });

  test('the real maplewick v1 file gives the price worked out by hand', () => {
    const loaded = loadAllRules(new URL('../rules/', import.meta.url));
    const v1 = loaded.find((rules) => rules.brand === 'maplewick' && rules.version === 1);
    const result = calculatePrice(
      {
        boilerAgeYears: 8,
        homeType: 'semi-detached',
        coverLevel: 'boiler-and-heating',
        excessPence: 6000,
      },
      v1!,
    );
    // 900 base + 250 boiler age + 150 home type + 500 cover level - 200 excess = 1600
    expect(result).toMatchObject({ status: 'offered', monthlyPricePence: 1600 });
  });
});

describe('findLatestRules', () => {
  const all = [
    makeRules('brand-a', 2),
    makeRules('brand-a', 10),
    makeRules('brand-a', 9),
    makeRules('brand-b', 11),
  ];

  test('compares versions as numbers, so v10 beats v9 and v2', () => {
    expect(findLatestRules(all, 'brand-a')).toEqual(makeRules('brand-a', 10));
  });

  test('returns undefined for an unknown brand', () => {
    expect(findLatestRules(all, 'no-such-brand')).toBeUndefined();
  });
});
