import type { Rules } from '@home-cover/shared';

/** Will read and check every rules file in a folder, and fail if any file is wrong. */
export function loadAllRules(_folder: URL): Rules[] {
  throw new Error('loadAllRules is not implemented yet');
}

/** Will return the newest version of a brand's rules, or undefined for an unknown brand. */
export function findLatestRules(_allRules: Rules[], _brand: string): Rules | undefined {
  throw new Error('findLatestRules is not implemented yet');
}
