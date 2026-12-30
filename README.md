# Home Cover Quote Form

**Demo project. Not a real quote or insurance offer.** All brands and prices are invented.

A homeowner answers 4 short questions on a phone and gets a monthly price for boiler cover. They can save the quote and open it again from a link for 30 days, at the same price. Each brand has its own price rules.

<img src="docs/screenshot.png" alt="The price page on a phone: £16.00 a month, with a breakdown that adds up to the price and a button to save the quote" width="320">

**Web app:** <https://home-cover-quote-form.vercel.app>. The form opens, but it cannot show prices until the API is deployed to AWS.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer, and [Docker](https://www.docker.com) running. On Windows, use WSL.

```bash
npm run setup
```

Then start the API and the web app in two terminals:

```bash
npm run dev:api
```

```bash
npm run dev:web
```

Open <http://localhost:5173>. For the second brand, open <http://localhost:5173/?brand=tindercove>.

| Command             | What it does                                                   |
| ------------------- | -------------------------------------------------------------- |
| `npm test`          | Unit tests. They need the local database from `npm run setup`  |
| `npm run test:e2e`  | Browser tests. They expect Chrome at `/usr/bin/google-chrome`  |
| `npm run lint`      | Checks code style                                              |
| `npm run typecheck` | Checks types                                                   |
| `npm run build`     | Checks the rules files, then builds the Lambda and the web app |

To put it online, follow [docs/DEPLOY.md](docs/DEPLOY.md).

## How it works

```
Phone  ->  React app (Vercel)  ->  API Gateway  ->  one Lambda function  ->  DynamoDB
```

| Request            | What it does                                         |
| ------------------ | ---------------------------------------------------- |
| `POST /prices`     | Works out a price and saves nothing                  |
| `POST /quotes`     | Works out the price again on the server and saves it |
| `GET /quotes/{id}` | Returns the saved quote, or says that it has expired |

- **Prices** are whole pence. Each answer adds or takes off a fixed amount.
- **Rules are data.** Each brand has files such as `api/rules/maplewick/v1.json`. A new brand needs a new file and no code change.
- **Saved prices never change.** The quote keeps its price, breakdown and rules version.
- **Double clicks create one quote.** The browser sends a key with each submission, and a database transaction accepts each key once.

More detail: [decisions](docs/DECISIONS.md), [table design](docs/TABLE_DESIGN.md) and [interview questions](docs/INTERVIEW.md).

## Results

Measured on a local database, not on real AWS. The commands and outputs are in [docs/RESULTS.md](docs/RESULTS.md).

| Check                                         | Result                        |
| --------------------------------------------- | ----------------------------- |
| Pricing tests, with prices worked out by hand | 24 pass                       |
| All unit tests                                | 120 pass                      |
| Browser tests, including the full journey     | 6 pass                        |
| Reopen a quote after new price rules          | Same price                    |
| Add a second brand                            | 1 rules file changed, no code |
| Send the same request 20 times at once        | 1 saved quote                 |
| Response time of a price check on real AWS    | PENDING: Karthik to measure   |

## Limits

- The API has not been deployed to real AWS yet. It has only run against DynamoDB Local.
- Anyone with a quote's link can open it. The ID is random and hard to guess, and quotes hold no personal details.
- There are no accounts, and a lost link cannot be recovered.
- The "quote expired" page links to the default brand, because it does not know the quote's brand.
- It was tested in Chrome only, with a simulated phone. Nobody has tested it with a screen reader.
- The table's free capacity allows about 2 to 3 saves a second over a long time. This is a calculation, not a measurement.

## How this was built

This project was built with [Claude Code](https://claude.com/claude-code).

**What I decided and checked myself:**

<!-- Karthik: fill this in yourself. -->

_To be written by Karthik._
