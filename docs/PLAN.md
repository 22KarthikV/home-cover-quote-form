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
| Rules for one invented brand, `rules.ts`, `check-rules.ts` | api          | to do  |
| `calculatePrice`                                           | api          | to do  |
| Make the build run `check-rules`                           | orchestrator | to do  |
| Form and price screen with a fixed response                | web          | to do  |
| Pricing tests worked out by hand                           | tester       | to do  |
| Review                                                     | reviewer     | to do  |

## Phase 2: saving

| Task                                               | Owner    | Status |
| -------------------------------------------------- | -------- | ------ |
| Save and open quotes, request key, expiry check    | api      | to do  |
| Local server, and table creation in `dev-setup.sh` | api      | to do  |
| Connect the web app to the API, saved quote page   | web      | to do  |
| Tests for saving, conflicts and expiry             | tester   | to do  |
| Review                                             | reviewer | to do  |

## Phase 3: proof

| Task                                                   | Owner        | Status |
| ------------------------------------------------------ | ------------ | ------ |
| At least 15 pricing tests and one full browser journey | tester       | to do  |
| Reopen a quote after adding v2 rules                   | tester       | to do  |
| Second brand in its own commit                         | api          | to do  |
| Same request 20 times at once                          | tester       | to do  |
| Response time script                                   | api          | to do  |
| Response time on real AWS                              | Karthik      | to do  |
| Record results                                         | orchestrator | to do  |

## Phase 4: finish

| Task                                | Owner        | Status |
| ----------------------------------- | ------------ | ------ |
| README, `DEPLOY.md`, `INTERVIEW.md` | orchestrator | to do  |
| README part on own decisions        | Karthik      | to do  |
| Final review                        | reviewer     | to do  |

## Answered questions

1. A price is shown before saving with `POST /prices`, which saves nothing.
2. The web app gets the brand from `?brand=<name>`, with a default in the settings.
3. The web app is hosted on Vercel, using free resources only.
