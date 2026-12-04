# I02-E07-009 — Clean run in the devbox

| Field | Value |
| --- | --- |
| ID | `I02-E07-009` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Observed |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Proves the migration end to end: a clean clone, on Linux with no internet, installs, builds and
passes every check under the devbox limits (FND-94). The project has been developed on Windows
until now, so scripts must also work on Linux.

## Acceptance criteria

- On a clean clone in the devbox, following the README, `npm ci`, `npm run build`, `npm run check`
  and a background mutation run all succeed with no network (FND-94).
- Every npm script and helper script works on Linux: no Windows-only shell syntax, path separator
  or line-ending assumption.
- Each command's measured time is under 20 minutes and is recorded in this item's history (FND-94).
- The app runs in Chrome from the dev server and from the production build.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](I02-E07-002-playwright-1-56-1-in-chromium-only.md)
- [I02-E07-003 — Everything offline](I02-E07-003-everything-offline.md)
- [I02-E07-004 — Commands under 20 minutes, and Stryker in the background](I02-E07-004-commands-under-20-minutes-and-stryker-in-the-background.md)
- [I02-E07-005 — MIT licence and dependency licence audit](I02-E07-005-mit-licence-and-dependency-licence-audit.md)
- [I02-E07-006 — No secrets or real personal data](I02-E07-006-no-secrets-or-real-personal-data.md)
- [I02-E07-007 — CLAUDE.md stays; no other agent or workflow files](I02-E07-007-claude-md-stays-no-other-agent-or-workflow-files.md)
- [I02-E07-008 — README with the devbox setup steps](I02-E07-008-readme-with-the-devbox-setup-steps.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-96](../../../design/decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Simulated: Node 22.21.0 on Windows, clean `npm ci` and `npm run check`
  pass; the run on the devbox itself awaits the user's decision at I02-E09. From a clean `npm ci`
  (71 s), `npm run check` passed in 413 s, the production build inside its end-to-end step. The
  helper scripts start Node directly, with no shell syntax, but have not run on Linux. Still to do
  in the devbox, on a clean clone, following the README, with no network: `npm ci` from the mirror,
  `npm run build`, `npm run check` and a background mutation run, each timed, and the app in Chrome
  from the dev server and the production build.
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The devbox run was simulated on this machine, Windows under Node 22.21.0, with a clean `npm ci`
  and `npm run check`, and was accepted by FND-102 in place of a run on the devbox itself. It
  stands for the clean clone in the devbox with no network, the scripts on Linux, and the times on
  4 cores and 16 GB. The last full `npm run check` under Node 22.21.0 passed in 603 s: 4,971 unit
  tests in 288 files, and 113 end-to-end tests passed, 25 skipped by viewport design; committed
  locally as `7b0fff5`.
