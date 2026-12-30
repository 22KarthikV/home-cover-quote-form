// Makes 50 requests to the API, one after another, and prints the response times.
// Run it with: node scripts/measure-response-time.ts <api address> [brand]
import { setTimeout as wait } from 'node:timers/promises';
import type { PriceRequest } from '@home-cover/shared';

const REQUEST_COUNT = 50;
// The API allows 10 requests a second. This wait keeps us below 7 a second.
const WAIT_MS = 150;

/** Sends one POST /prices request, which saves nothing, and returns its time in ms. */
async function timeOneRequest(url: string, body: string): Promise<number> {
  const start = performance.now();
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
  const responseText = await response.text(); // Wait for the whole body before stopping the clock.
  const time = performance.now() - start;
  if (response.status !== 200) {
    throw new Error(`the API returned ${response.status}: ${responseText}`);
  }
  return time;
}

/** The middle value, or halfway between the two middle values when the count is even. */
function median(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

async function measure(address: string, brand: string): Promise<void> {
  const url = `${address.replace(/\/+$/, '')}/prices`;
  const request: PriceRequest = {
    brand,
    answers: { boilerAgeYears: 5, homeType: 'terraced', coverLevel: 'boiler', excessPence: 6000 },
  };
  const body = JSON.stringify(request);
  const startedAt = new Date().toISOString();

  const times: number[] = [];
  for (let number = 1; number <= REQUEST_COUNT; number++) {
    if (number > 1) await wait(WAIT_MS);
    try {
      times.push(await timeOneRequest(url, body));
    } catch (error) {
      // When the network fails, fetch puts the real reason in "cause".
      const reason = error instanceof Error ? (error.cause ?? error.message) : error;
      throw new Error(`Request ${number} to ${url} failed: ${String(reason)}`, { cause: error });
    }
  }

  const [first, ...rest] = times;
  console.log(`- Date (UTC): ${startedAt}`);
  console.log(`- Address: POST ${url}`);
  console.log(`- Brand: ${brand}`);
  console.log(`- Requests: ${times.length}, one after another`);
  console.log(`- First request (likely a cold start): ${first!.toFixed(1)} ms`);
  console.log(`- Median of the other ${rest.length}: ${median(rest).toFixed(1)} ms`);
  console.log(`- Slowest of the other ${rest.length}: ${Math.max(...rest).toFixed(1)} ms`);
}

// The default brand is a setting, so no brand name is written in the code.
process.loadEnvFile(new URL('../.env.example', import.meta.url));
const [address, brand = process.env.VITE_DEFAULT_BRAND] = process.argv.slice(2);

if (!address || !/^https?:\/\//.test(address) || !URL.canParse(address) || !brand) {
  console.error('Usage: node scripts/measure-response-time.ts <api address> [brand]');
  console.error('The address must start with http:// or https://');
  process.exitCode = 1;
} else {
  try {
    await measure(address, brand);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
