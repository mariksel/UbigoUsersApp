# I02-E07-003 — Everything offline

| Field | Value |
| --- | --- |
| ID | `I02-E07-003` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The app and every test run fully offline: no external API, CDN, cloud service or remote font;
backends are fakes (FND-94, FND-21, FND-27). Poppins is already bundled locally (I02-E03-001); this
item proves the whole app and its tooling need no network, and keeps it so.

## Acceptance criteria

- An end-to-end test fails when the app, on any route, requests anything outside the local server
  (FND-94).
- No source file, style sheet or `index.html` refers to a remote URL for a script, style, font,
  image or API; a check in `npm run check` fails if one is added.
- `npm run build`, `npm test`, `npm run test:e2e`, `npm run test:mutation` and `npm run check` pass
  with the network turned off.
- The fakes stay the only backends: no HTTP adapter or third-party SDK is bound (FND-21, FND-27).
- The design pages that describe the tooling, including the roadmap, say what was built, and the
  manual validation of the backlog system guide passes.

## Dependencies

- [I02-E07-001 — Pinned stack that runs on Node 22.21](I02-E07-001-pinned-stack-that-runs-on-node-22-21.md)
- [I02-E07-002 — Playwright 1.56.1 in Chromium only](I02-E07-002-playwright-1-56-1-in-chromium-only.md)
- [I02-E03-001 — Design tokens and Poppins bundled locally](../I02-E03-app-shell-and-design-system/I02-E03-001-design-tokens-and-poppins-bundled-locally.md)

## Sources and evidence

- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Fake backend](../../../design/integrations/fake-backend.md)
- [Project foundation: FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — In Progress. Built: `npm run check:offline` (`scripts/check-offline.mjs`, with its
  spec) fails on a remote URL in the app, its tests or their configs, and runs in `npm run check`
  (1,210 files, no remote URL); no HTTP client or third-party SDK is used, the fakes being the only
  backends; and an end-to-end test aborts every request outside the local server while Poppins
  loads. Missing: that test covers the home page only, not every route; and the runs with the
  network turned off, part of the devbox run (I02-E07-009), which awaits the user's decision at
  I02-E09.
- 2026-12-04 — Still In Progress. Closed: `e2e/offline.spec.ts` takes the routes from
  `src/ui/shell/routes.ts` itself, 16 with the catch-all, places the sample order, opens each
  route at the phone, tablet and desktop sizes, and aborts and records any request outside the
  local server, failing on it. It passes at all three sizes in the passing `npm run check`
  (438 s), and failed as it should when local SVG files were counted as outside for a trial
  run. The code style page and the roadmap say what was built. Remaining: the runs with the
  network turned off, part of the devbox run (I02-E07-009).
- 2026-12-04 — Done; the second I02 stage gate passed, answering U234, as recorded in
  [FND-102](../../../design/decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed).
  The devbox run was simulated on this machine, Windows under Node 22.21.0, with a clean `npm ci`
  and `npm run check`, and was accepted by FND-102 in place of a run on the devbox itself. It
  stands for the runs with the network turned off. The last full `npm run check` under Node 22.21.0
  passed in 603 s: 4,971 unit tests in 288 files, and 113 end-to-end tests passed, 25 skipped by
  viewport design; committed locally as `7b0fff5`.
