# I02-E01-007 — Playwright in Chromium at phone, tablet and desktop sizes

| Field | Value |
| --- | --- |
| ID | `I02-E01-007` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Playwright end-to-end tests in Chromium only, with a project for each of the phone, tablet and
desktop sizes the UI page gives: 390 × 844, 1366 × 1024 (the mockups' tablet size) and
1440 × 900 (FND-32, FND-44).

## Acceptance criteria

- A smoke test opens the app at the phone, tablet and desktop sizes.
- Only Chromium is installed and run.
- The tests run headless from one npm script.

## Dependencies

- [I02-E01-001 — Package and build with Vite and Analog](I02-E01-001-package-and-build-with-vite-and-analog.md)

## Sources and evidence

- [Project foundation: FND-1](../../../design/decisions/project-foundation.md#fnd-1--product-and-platforms)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [UI shell and layout](../../../design/ui/README.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependency, I02-E01-001, is Done.
- 2026-12-03 — In Progress. Work started.
- 2026-12-03 — Done. `npm run test:e2e` runs the smoke test headless in Chromium only, at 390 ×
  844, 1366 × 1024 and 1440 × 900, and it passes. Only Chromium is installed.
