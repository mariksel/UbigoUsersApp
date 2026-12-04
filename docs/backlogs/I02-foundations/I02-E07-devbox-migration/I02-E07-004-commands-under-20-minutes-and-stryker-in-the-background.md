# I02-E07-004 — Commands under 20 minutes, and Stryker in the background

| Field | Value |
| --- | --- |
| ID | `I02-E07-004` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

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

## Status history

- 2026-12-04 — Created as Proposed.
