// Checks every rules file in api/rules, or in the folder given as the first argument.
import { pathToFileURL } from 'node:url';
import { loadAllRules } from '../api/src/rules.ts';

const folderArgument = process.argv[2];
const folder = folderArgument
  ? pathToFileURL(folderArgument)
  : new URL('../api/rules/', import.meta.url);

try {
  const allRules = loadAllRules(folder);
  console.log(`Rules files valid: ${allRules.length}`);
} catch (error) {
  console.error(`Rules check failed. ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
