# I02-E07-004 — Commands under 20 minutes, and Stryker in the background

| Field | Value |
| --- | --- |
| ID | `I02-E07-004` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

No single command takes more than 20 minutes in the devbox (Linux, 4 CPU cores, 16 GB RAM), and
longer jobs such as mutation testing can run in the background (FND-94). Covers every npm script
and the install, and how Stryker is started, followed and resumed.

## Acceptance criteria

- `npm ci`, `npm run build`, `npm test`, `npm run test:coverage`, `npm run test:e2e` and `npm run
  check` each finish in under 20 minutes on 4 CPU cores and 16 GB of RAM, and the measured times
  are recorded in this item's history (FND-94).
- Test runners use no more workers than the devbox has cores, so a run does not fail for lack of
  memory.
- Mutation testing can be started in the background with one documented command that returns at
  once, writes its progress to a log file and its report to `reports/mutation/`, and can be
  followed while it runs (FND-94).
- Mutation testing stays out of `npm run check`, so the check stays under 20 minutes.
- Whether an interrupted mutation run resumes where it stopped is decided by the user before this
  item is Ready.
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](I02-E07-002-playwright-1-56-1-in-chromium-only.md)
- [I02-E01-008 — Stryker mutation testing](../I02-E01-repository-and-tooling/I02-E01-008-stryker-mutation-testing.md)
- [I02-E01-010 — npm run check](../I02-E01-repository-and-tooling/I02-E01-010-npm-run-check.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Measured on Windows, on 20 cores (40 logical processors) and 128 GB,
  not the devbox's 4 cores and 16 GB: `npm ci` 71 s; `npm run check` 413 s, its steps public safety
  3 s, offline 3 s, licences 2 s, format 23 s, styles 4 s, lint 85 s, architecture 16 s, types
  38 s, `npm run test:coverage` 164 s and `npm run test:e2e` 72 s, the production build (about
  33 s) included. Each is far under 20 minutes; `npm run build` and `npm test` were not timed on
  their own. No worker limit is set, so Vitest and Playwright size their workers from the cores
  they see. `npm run test:mutation:background` starts Stryker detached and returns at once, logging
  to `reports/mutation-background/stryker.log`, with the report in `reports/mutation/`;
  `npm run test:mutation:status` follows it; mutation testing is not in `npm run check`. Still to
  do: the times on 4 cores and 16 GB, from the devbox run (I02-E07-009), which awaits the user's
  decision at I02-E09; and the user's answer, asked at I02-E09, on whether an interrupted mutation
  run resumes where it stopped.
- 2026-12-04 — Still In Progress. Settled by U231, a builder's call listed at the gate: an
  interrupted mutation run resumes where it stopped. Built: Stryker runs in incremental mode
  (`incremental`, with `reports/stryker-incremental.json`, in `stryker.config.json`). It keeps
  each mutant's result there, saving those so far when stopped by a signal such as SIGTERM
  (`kill -- -<pid>` on Linux), and the next run tests only the mutants with none kept;
  `npm run test:mutation:status` says a stopped run resumes when started again.
  `scripts/mutation-background.spec.mjs` tests the setting and the message; the README and the
  code style page describe it. A trial in the background on one file,
  `src/domain/system/money/money.ts`, kept its 15 results (10 min 12 s), and a second run reused
  all 15 (7 min 25 s, mostly the checkers and the initial test run). A stop by signal could not
  be tried on Windows, where `taskkill` ends a process without one. Timed on their own under
  Node 22.21.0, on the same Windows machine: `npm run build` 29 s and `npm test` 130 s (4,970
  tests in 288 files). The full
  `npm run check` passes in 438 s: public safety 5 s, offline 2 s, licences 4 s, format 24 s,
  styles 3 s, lint 87 s, architecture 17 s, types 39 s, unit tests with coverage 169 s and
  end-to-end tests 87 s. Remaining: the times on 4 cores and 16 GB, from the devbox run
  (I02-E07-009).
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The devbox run was simulated on this machine, Windows under Node 22.21.0, with a clean `npm ci`
  and `npm run check`, and was accepted by FND-102 in place of a run on the devbox itself. It
  stands for the times on 4 cores and 16 GB. The last full `npm run check` under Node 22.21.0
  passed in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests passed, 25 skipped by
  viewport design; committed locally as `7b0fff5`. No command came near 20 minutes.
