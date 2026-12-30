# Results

All results below were measured on 30 December 2026 in a Claude Code cloud session, against the local API and DynamoDB Local. None of them come from real AWS.

## Pricing tests and browser journey

**Target:** at least 15 pricing tests, and one full browser journey. **Result:** 24 pricing tests and the full journey pass.

| Command                                  | Date (UTC)       | Output                   |
| ---------------------------------------- | ---------------- | ------------------------ |
| `npx vitest run api/src/pricing.test.ts` | 2026-12-30 01:28 | `Tests 24 passed (24)`   |
| `npm test`                               | 2026-12-30 01:28 | `Tests 120 passed (120)` |
| `npm run test:e2e -- --trace off`        | 2026-12-30 01:28 | `6 passed (4.4s)`        |

The full journey is the test "get a price, save it and reopen it from the link" in `tests/e2e/quote.spec.ts`.

## Same price after a v2 rules file

**Target:** same price. **Result:** same price, £16.00.

1. Started the API with `node --env-file=.env.example api/src/local.ts` and saved a quote for maplewick: 8-year-old boiler, semi-detached, boiler and heating, £60 excess.
2. Added a temporary `api/rules/maplewick/v2.json` with the base price raised from 900 to 1400 pence, and restarted the API.
3. Asked for a new price with the same answers, and reopened the saved quote with `curl localhost:3000/quotes/<id>`.
4. Deleted the temporary file.

Output, 2026-12-30 01:28 UTC (prices in pence):

```
Rules files valid: 2
saved under v1: price 1600 rulesVersion 1
new price under v2: price 2100 rulesVersion -
reopened after v2: price 1600 rulesVersion 1
```

The test "a saved quote keeps its price after v2 rules are added" in `api/src/quotes.test.ts` checks this on every run.

## Second brand with rules files only

**Target:** only rules files change. **Result:** one rules file changed.

Command, 2026-12-30 01:28 UTC, run straight after the commit "feat: add a second brand, tindercove":

```
$ git diff --stat HEAD~1 HEAD
 api/rules/tindercove/v1.json | 26 ++++++++++++++++++++++++++
 1 file changed, 26 insertions(+)
```

With the same answers as above, the API then returned 1650 pence for tindercove. By hand: 1100 + 200 + 100 + 400 - 150 = 1650.

## Same request 20 times at once

**Target:** one saved quote. **Result:** one saved quote.

Command, 2026-12-30 01:28 UTC, where every request had the same key and answers:

```bash
KEY=$(cat /proc/sys/kernel/random/uuid)
B='"brand":"maplewick","answers":{"boilerAgeYears":8,"homeType":"semi-detached","coverLevel":"boiler-and-heating","excessPence":6000}'
seq 20 | xargs -P 20 -I{} curl -s -w '\n%{http_code}\n' localhost:3000/quotes -H 'content-type: application/json' -d "{\"requestKey\":\"$KEY\",$B}" -o r{}.json
```

Output: one `201` (created), nineteen `200` (already saved), and 1 different quote ID across all 20 answers. The test "20 identical requests at once create exactly one quote" also counts the items in the table.

DynamoDB Local may not handle collisions exactly as real AWS does.

## Response time of a price check on real AWS

**PENDING: Karthik to measure.** First deploy the API with [DEPLOY.md](DEPLOY.md).

1. Leave the API alone for at least 30 minutes, so that the first request is likely to be a cold start.
2. In the project folder, run this with your own API address:

   ```bash
   node scripts/measure-response-time.ts https://YOUR-API-ID.execute-api.eu-west-2.amazonaws.com
   ```

3. Copy the whole output here. It includes the date, the first request, the median and the slowest.
4. Write down where you ran it from, for example "home Wi-Fi in London", because distance changes the times.

The script times `POST /prices` only, so the result does not include the database. The first request also includes the time to open the connection, so it is a little longer than the cold start alone.
