# I02-E07-003 — Everything offline

| Field | Value |
| --- | --- |
| ID | `I02-E07-003` |
| Parent | [I02-E07 — Devbox migration](I02-E07-devbox-migration-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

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

## Status history

- 2026-12-04 — Created as Proposed.
