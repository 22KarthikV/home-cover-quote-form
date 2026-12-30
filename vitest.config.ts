import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vitest/config';

// Tests always use the fake local settings, never a real AWS account.
Object.assign(process.env, parseEnv(readFileSync('.env.example', 'utf8')));

// Unit tests sit beside the code as *.test.ts. Browser tests are *.spec.ts in tests/e2e.
export default defineConfig({
  test: { include: ['{shared,api,web}/src/**/*.test.{ts,tsx}'] },
});
