# Decisions

## A price check that saves nothing

- **Problem:** the homeowner must see a price before deciding to save it, but the brief had only a route to save a quote and a route to open one.
- **Options:** save every price check, work out the price in the browser, or add `POST /prices`.
- **Choice:** `POST /prices`, which returns a price and saves nothing.
- **Why:** the server stays the only place that works out prices, and the table holds only quotes that someone chose to keep.
- **Gave up:** one more route, and the price is worked out twice when a quote is saved.

## Zod for input checks and the rules schema

- **Problem:** both the requests and the rules files must be checked, and TypeScript types disappear when the code runs.
- **Options:** checks written by hand, JSON Schema with a library such as Ajv, or Zod.
- **Choice:** Zod.
- **Why:** one definition gives both the check and the TypeScript type, so they cannot drift apart. The browser and the server share it.
- **Gave up:** one extra library in the browser download and the Lambda.

## Adding up whole pence instead of using percentages

- **Problem:** prices must never be decimals.
- **Options:** multiply by percentages and round, or add a fixed amount for each answer.
- **Choice:** each answer adds or takes off a whole number of pence.
- **Why:** nothing is ever rounded, the breakdown always adds up to the price, and a rules file can be checked by hand.
- **Gave up:** rules such as "10% off". They would need a rounding rule.

## Rules files are found in folders

- **Problem:** adding a brand must not need a code change.
- **Options:** a list of brands in code, rules in the database, or one JSON file per brand and version.
- **Choice:** the code reads every `api/rules/<brand>/v<number>.json` file, and the highest version number wins.
- **Why:** Git keeps the history of every price change, and the build checks each file.
- **Gave up:** changing a price needs a new deployment.

## One DynamoDB table with two kinds of item

- **Problem:** the server must find a quote by its ID, and also by the request key that created it.
- **Options:** a second table, an index on the request key, or a second small item in the same table.
- **Choice:** a second item.
- **Why:** an index cannot stop two items having the same value, but an item's own key is always unique.
- **Gave up:** each save writes two items. The full design is in [TABLE_DESIGN.md](TABLE_DESIGN.md).

## A transaction to stop duplicate quotes

- **Problem:** two clicks at the same moment must create one quote.
- **Options:** look first and then save, save with a condition, or a transaction with conditions.
- **Choice:** a transaction that saves both items only if neither key exists.
- **Why:** looking first is not enough, because both requests can look before either saves. With the transaction, one wins and the other is told it lost, then reads the winner's quote.
- **Gave up:** a transaction costs twice as much as a normal write, and needs a short retry when requests collide.

## Provisioned table capacity

- **Problem:** use free resources only.
- **Options:** pay for each request, or reserve a fixed capacity.
- **Choice:** 10 read and 10 write units.
- **Why:** the AWS free allowance covers up to 25 units of reserved capacity, but not pay-per-request.
- **Gave up:** more than 2 to 3 saves a second for a long time would be refused.

## Bundling the Lambda with esbuild instead of `sam build`

- **Problem:** the Lambda needs the code and the rules files together. SAM's own esbuild step only bundles code.
- **Options:** import each rules file in code, or build the folder ourselves.
- **Choice:** `npm run build` bundles the code, copies the rules, and SAM uploads that folder.
- **Why:** importing each file would mean a code change for each new brand. The same build also runs in GitHub Actions.
- **Gave up:** you must run `npm run build` before deploying.

## Page addresses without a routing library

- **Problem:** a saved quote needs its own link.
- **Options:** a routing library, or a value in the address such as `?quote=<id>`.
- **Choice:** `?quote=<id>` and `?brand=<name>`.
- **Why:** there are only two kinds of page, and any web host can serve them with no special setup.
- **Gave up:** neater addresses such as `/quotes/<id>`.

## Web app on Vercel, API on AWS

- **Problem:** the brief did not say where the web app is hosted.
- **Options:** AWS Amplify, or S3 with CloudFront, or Vercel.
- **Choice:** Vercel's free plan.
- **Why:** it is free for a personal project and deploys from GitHub on each push.
- **Gave up:** two accounts to look after. The API must be told the web address (CORS), and the web app must be told the API address.

## TypeScript 6 instead of 7

- **Problem:** use current versions, but every tool must work together.
- **Options:** TypeScript 7 without type-aware linting tools, or TypeScript 6.
- **Choice:** TypeScript 6.0.3.
- **Why:** on 30 December 2026, `typescript-eslint` supported versions below 6.1 only.
- **Gave up:** the faster compiler in version 7, for now.
