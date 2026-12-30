import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig, devices } from '@playwright/test';

// The two servers below inherit these fake local settings. DynamoDB Local must be running.
Object.assign(process.env, parseEnv(readFileSync('.env.example', 'utf8')));

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:5173',
    // Use the Chrome that is already installed instead of downloading one.
    launchOptions: { executablePath: '/usr/bin/google-chrome' },
  },
  webServer: [
    {
      command: 'node api/src/local.ts',
      port: 3000,
      reuseExistingServer: true,
    },
    { command: 'npm run dev:web', url: 'http://localhost:5173', reuseExistingServer: true },
  ],
});
