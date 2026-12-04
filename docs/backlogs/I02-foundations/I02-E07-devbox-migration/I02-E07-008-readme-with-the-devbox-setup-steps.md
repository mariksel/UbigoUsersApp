# I02-E07-008 — README with the devbox setup steps

| Field | Value |
| --- | --- |
| ID | `I02-E07-008` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

A `README.md` at the repository root, which does not exist yet (Observed), says what the app is and
how to set it up and work on it in the devbox (FND-94), under the MIT licence (FND-95). It links
the design entry point rather than repeating it.

## Acceptance criteria

- The README says what the app is and that it is under the MIT licence (FND-95).
- It lists what the devbox needs: Node 22.21 with npm, the offline package mirror, and Chrome; and
  says that nothing needs the internet (FND-94).
- It gives the setup steps from a clean clone: installing from the mirror, starting the app in
  Chrome, `npm run check`, the end-to-end tests, and mutation testing in the background (FND-94).
- It links `docs/README.md`, and every link resolves.
- Following the steps on a clean clone in the devbox works with no step missing.
- It holds no private paths, email addresses or secrets, and the public-safety check passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](I02-E07-002-playwright-1-56-1-in-chromium-only.md)
- [I02-E07-004 — Commands under 20 minutes, and Stryker in the background](I02-E07-004-commands-under-20-minutes-and-stryker-in-the-background.md)
- [I02-E07-005 — MIT licence and dependency licence audit](I02-E07-005-mit-licence-and-dependency-licence-audit.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-95](../../../design/decisions/project-foundation.md#fnd-95--mit-licence)
- [Design index](../../../design/README.md)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. `README.md` says what the app is and that it is under the MIT licence;
  lists Node 22.21 with npm, the offline mirror and Chrome; says the app and its tests run offline;
  gives the steps to install, run the app in Chrome, run `npm run check` and the end-to-end tests,
  and run mutation testing in the background; its links resolve, and the public-safety check
  passes. Missing: it links `docs/design/README.md`, not `docs/README.md`; it still says the
  customer pays the driver in cash, while FND-79 adds cards, and its demo page paragraph names only
  the first controls; and following it on a clean clone in the devbox is part of the devbox run
  (I02-E07-009), which awaits the user's decision at I02-E09.
- 2026-12-04 — Still In Progress. Closed: the README links `docs/README.md`; says the
  customer pays by card, in cash or with credits; names every Demo control briefly, with a link
  to the developer controls table of the fake backend page; adds `npm run report:versions` and
  `npm run check` to the setup steps; and describes the `.env` and agent-file checks, the list of
  shipped assets and their licences, and how a stopped mutation run resumes. Every link resolves,
  and the public-safety check passes. Remaining: following it on a clean clone in the devbox,
  part of the devbox run (I02-E07-009).
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The devbox run was simulated on this machine, Windows under Node 22.21.0, with a clean `npm ci`
  and `npm run check`, and was accepted by FND-102 in place of a run on the devbox itself. It
  stands for following the README on a clean clone in the devbox. The last full `npm run check`
  under Node 22.21.0 passed in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests
  passed, 25 skipped by viewport design; committed locally as `7b0fff5`.
