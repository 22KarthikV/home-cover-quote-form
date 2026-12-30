// Checks every rules file in api/rules.
import { loadAllRules } from '../api/src/rules.ts';

try {
  const allRules = loadAllRules(new URL('../api/rules/', import.meta.url));
  console.log(`Rules files valid: ${allRules.length}`);
} catch (error) {
  console.error(`Rules check failed. ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
