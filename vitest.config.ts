import { defineConfig } from 'vitest/config';

// Unit tests sit beside the code as *.test.ts. Browser tests are *.spec.ts in tests/e2e.
export default defineConfig({
  test: { include: ['{shared,api,web}/src/**/*.test.{ts,tsx}'] },
});
