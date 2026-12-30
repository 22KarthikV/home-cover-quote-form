# Plan

Status is one of: to do, doing, done, blocked.

## Phase 0: skeleton

| Task                                   | Owner        | Status |
| -------------------------------------- | ------------ | ------ |
| Structure, config, shared types, stubs | orchestrator | done   |
| Table design and SAM template          | orchestrator | done   |
| `CLAUDE.md`, subagents, docs, CI       | orchestrator | done   |

## Phase 1: one price

| Task                                                       | Owner        | Status |
| ---------------------------------------------------------- | ------------ | ------ |
| Owner answers the open questions below                     | Karthik      | done   |
| Rules for one invented brand, `rules.ts`, `check-rules.ts` | api          | done   |
| `calculatePrice`                                           | api          | done   |
| Make the build run `check-rules`                           | orchestrator | done   |
| Form and price screen with a fixed response                | web          | done   |
| Pricing tests worked out by hand                           | tester       | done   |
| Review                                                     | reviewer     | done   |

## Phase 2: saving

| Task                                               | Owner    | Status |
| -------------------------------------------------- | -------- | ------ |
| Save and open quotes, request key, expiry check    | api      | done   |
| Local server, and table creation in `dev-setup.sh` | api      | done   |
| Connect the web app to the API, saved quote page   | web      | done   |
| Tests for saving, conflicts and expiry             | tester   | done   |
| Review                                             | reviewer | done   |

## Phase 3: proof

| Task                                                   | Owner        | Status |
| ------------------------------------------------------ | ------------ | ------ |
| At least 15 pricing tests and one full browser journey | tester       | done   |
| Reopen a quote after adding v2 rules                   | tester       | done   |
| Second brand in its own commit                         | api          | done   |
| Same request 20 times at once                          | tester       | done   |
| Response time script                                   | api          | done   |
| Response time on real AWS                              | Karthik      | to do  |
| Record results                                         | orchestrator | done   |

## Phase 4: finish

| Task                                | Owner        | Status                                         |
| ----------------------------------- | ------------ | ---------------------------------------------- |
| README, `DEPLOY.md`, `INTERVIEW.md` | orchestrator | done                                           |
| README part on own decisions        | Karthik      | to do                                          |
| Final review                        | reviewer     | to do                                          |
| Web app on Vercel                   | orchestrator | blocked: Vercel needs access to the repository |

## Answered questions

1. A price is shown before saving with `POST /prices`, which saves nothing.
2. The web app gets the brand from `?brand=<name>`, with a default in the settings.
3. The web app is hosted on Vercel, using free resources only.
