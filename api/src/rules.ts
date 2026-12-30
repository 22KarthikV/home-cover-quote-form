import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rulesSchema, type Rules } from '@home-cover/shared';

/** Reads and checks every <brand>/v<number>.json file in a folder. Throws if any file is wrong. */
export function loadAllRules(folder: URL): Rules[] {
  const folderPath = fileURLToPath(folder);
  const allRules: Rules[] = [];

  for (const entry of readdirSync(folderPath, { withFileTypes: true })) {
    const brandPath = join(folderPath, entry.name);
    if (!entry.isDirectory()) {
      throw new Error(`${brandPath}: rules files must be inside a brand folder`);
    }
    for (const fileName of readdirSync(brandPath)) {
      allRules.push(loadRulesFile(join(brandPath, fileName), entry.name, fileName));
    }
  }

  if (allRules.length === 0) {
    throw new Error(`${folderPath}: no rules files found`);
  }
  return allRules;
}

/** Returns the newest version of a brand's rules, or undefined for an unknown brand. */
export function findLatestRules(allRules: Rules[], brand: string): Rules | undefined {
  return allRules.filter((rules) => rules.brand === brand).sort((a, b) => b.version - a.version)[0];
}

/** Reads one rules file and checks that its contents match the schema, its folder and its name. */
function loadRulesFile(path: string, brand: string, fileName: string): Rules {
  if (!/^v[1-9]\d*\.json$/.test(fileName)) {
    throw new Error(`${path}: the file name must be v<number>.json`);
  }

  const text = readFileSync(path, 'utf8');
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    throw new Error(`${path}: not valid JSON`, { cause: error });
  }

  const result = rulesSchema.safeParse(json);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.') || 'file'}: ${issue.message}`,
    );
    throw new Error(`${path}: ${problems.join('; ')}`);
  }

  const rules = result.data;
  if (rules.brand !== brand) {
    throw new Error(`${path}: brand "${rules.brand}" does not match the folder "${brand}"`);
  }
  if (`v${rules.version}.json` !== fileName) {
    throw new Error(`${path}: version ${rules.version} does not match the file name`);
  }
  return rules;
}
