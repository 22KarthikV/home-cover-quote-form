# Home Cover Quote Form

A homeowner on a phone answers 4 questions, gets a monthly price for boiler cover, saves the quote and reopens it from a link for 30 days at the same price. Each brand has its own price rules.

This is a small portfolio project. Its owner must be able to explain every part in a job interview.

## Rules for every agent

- Use the simplest code that works. Do not add features, services or libraries that the brief did not ask for. If something seems missing, ask.
- Every page says: "Demo project. Not a real quote or insurance offer." Use `DISCLAIMER` from `shared`.
- Never collect names, emails, addresses or postcodes. Use invented brands and sample data only.
- **No invented results.** A number goes in `docs/RESULTS.md` only if a command in this session produced it. Record the command, date and output beside it. Targets are goals, not results. If we miss one, write the real number.
- Mark numbers that need a person "PENDING: Karthik to measure" and write the exact steps. Never simulate a human trial.
- Never weaken, skip or delete a test to make it pass.
- No secrets in the repository. `.env.example` holds fake values.
- Use free resources only. The web app is hosted on Vercel's free plan and only the orchestrator deploys it. The API is for the owner to deploy to AWS. Do not ask for AWS keys.

## Behaviour

- **Questions:** boiler age, home type, cover level, excess amount.
- **Money** is whole pence, never decimals.
- **Pricing:** `api/src/pricing.ts` is pure: answers and rules in, price and breakdown out. Say clearly when cover cannot be offered.
- **Rules are data.** The code finds brands and versions from `api/rules/<brand>/v<number>.json`. A new brand needs new rules files only. Each file is checked against `rulesSchema`, and a wrong file fails the build.
- **Brand:** the web app reads it from `?brand=<name>`, or uses `VITE_DEFAULT_BRAND`. A saved quote opens at `?quote=<id>`.
- **POST /prices:** returns the price and saves nothing.
- **POST /quotes:** the server works out the price and never trusts one from the browser. The quote ID is random. The same request key with the same answers returns the first quote; with different answers it returns 409. Two clicks at the same moment create one quote.
- **GET /quotes/{id}:** show the saved price and never recalculate it. Check the expiry date on every read, because DynamoDB can delete items late.
- **Safety:** check all input on the server, limit CORS to the web address, limit request rates, and give Lambda only the DynamoDB permissions it needs.

## Commands

| Command               | What it does                                                   |
| --------------------- | -------------------------------------------------------------- |
| `npm run setup`       | Installs packages, starts Docker and DynamoDB Local            |
| `npm run lint`        | ESLint and a Prettier check. `npm run format` fixes layout     |
| `npm run typecheck`   | Strict TypeScript check                                        |
| `npm test`            | Unit tests (`*.test.ts` beside the code). Needs DynamoDB Local |
| `npm run test:e2e`    | Browser tests (`tests/e2e/*.spec.ts`)                          |
| `npm run build`       | Bundles the Lambda into `api/dist` and the web app             |
| `npm run check-rules` | Checks the rules files. `build` runs this first                |
| `npm run dev:web`     | Web app on port 5173                                           |
| `npm run dev:api`     | Local API on port 3000                                         |

Node runs the `.ts` files directly, so imports include the `.ts` ending. Playwright uses the Chrome at `/usr/bin/google-chrome`. Do not download a browser.

## Who owns what

| Files                                                                                            | Owner        |
| ------------------------------------------------------------------------------------------------ | ------------ |
| `api/`, `infra/`, `scripts/`                                                                     | api          |
| `web/`                                                                                           | web          |
| `tests/` and `*.test.ts` beside the code                                                         | tester       |
| nothing (read-only)                                                                              | reviewer     |
| `shared/`, table design, every `package.json`, `CLAUDE.md`, `docs/PLAN.md`, root config, `docs/` | orchestrator |

A subagent that needs a change outside its own files asks the orchestrator.

## Orchestrator

- Give each subagent a full written task: goal, files it may change, types to use, how to prove it is done.
- Run at most 3 subagents at once, and only when their files do not overlap.
- Read each diff and run the checks yourself before accepting "done". Commit after each finished task and update `docs/PLAN.md`.
- After each phase, send the diff to `reviewer`. Allow at most 2 rounds of fixes per problem, then ask the owner.
- End each phase with an explanation under 200 words and 3 questions for the owner. Start the next phase only when they say "continue".
