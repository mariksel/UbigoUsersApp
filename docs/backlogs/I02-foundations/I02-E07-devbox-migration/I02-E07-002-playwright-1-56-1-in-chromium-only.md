# I02-E07-002 — Playwright 1.56.1 in Chromium only

| Field | Value |
| --- | --- |
| ID | `I02-E07-002` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Pins Playwright to 1.56.1, as the devbox requires, in place of the version pinned in I02 (1.64.1,
Observed), and keeps the end-to-end tests in Chromium only, at phone, tablet and desktop sizes
(FND-94, FND-32). Playwright drives the Chrome installed on the machine, the `chrome` channel, as
the devbox has no internet (FND-101, U171).

## Acceptance criteria

- `@playwright/test` is pinned to exactly 1.56.1, and no other Playwright version is installed
  (FND-94).
- The Playwright configuration has Chromium projects only, at the phone, tablet (1366×1024) and
  desktop sizes (FND-32, FND-44).
- `npm run test:e2e` passes in the devbox with no browser download.
- The Playwright projects use the `chrome` channel, the Chrome installed on the machine, not a
  downloaded Chromium build (FND-101, U171).
- Every existing end-to-end test still passes; any change to a test needed by the older Playwright
  API is listed in this item's history.
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E01-007 — Playwright in Chromium at phone, tablet and desktop sizes](../I02-E01-repository-and-tooling/I02-E01-007-playwright-in-chromium.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-101](../../../design/decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Blocked. `@playwright/test` is pinned to 1.56.1 (FND-101), and `playwright` and
  `playwright-core` 1.56.1 are the only Playwright packages in the lockfile. The configuration
  keeps its three Chromium projects. The web server's start timeout is raised to
  240 seconds, as the production build under Node 22.21 can take longer than the default 60. No
  end-to-end test needed a change: all 83 pass under Node 22.21 in Chromium build 1194, and 25
  skip by design. Where that Chromium build comes from in the devbox, which this item needs
  decided before it is Ready, is not decided; it is in
  [open decisions](../../../design/governance/open-decisions.md#platforms-and-release).
- 2026-12-04 — Back to Proposed: the blocker is resolved. The user decided that Playwright drives
  the Chrome installed on the machine, the `chrome` channel (U171), as recorded in
  [FND-101](../../../design/decisions/project-foundation.md#fnd-101--package-versions-for-the-devbox).
  The configuration now uses it, and the criteria say so. The end-to-end run in the devbox is
  still to be checked.
- 2026-12-04 — In Progress. Every criterion holds on this machine: `@playwright/test`, `playwright`
  and `playwright-core` are 1.56.1 only; the three Chromium projects use the `chrome` channel at
  the phone, tablet (1366×1024) and desktop sizes; no test needed a change; and in the clean
  `npm run check` 110 end-to-end tests pass in the installed Chrome in 72 s, with no browser
  download, 25 skipped by viewport design. Simulated: Node 22.21.0 on Windows, clean `npm ci` and
  `npm run check` pass; the run on the devbox itself awaits the user's decision at I02-E09.
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The devbox run was simulated on this machine, Windows under Node 22.21.0, with a clean `npm ci`
  and `npm run check`, and was accepted by FND-102 in place of a run on the devbox itself. It
  stands for `npm run test:e2e` in the devbox. The last full `npm run check` under Node 22.21.0
  passed in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests passed, 25 skipped by
  viewport design; committed locally as `7b0fff5`.
