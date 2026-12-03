# I02-E01-010 — npm run check

| Field | Value |
| --- | --- |
| ID | `I02-E01-010` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

One `npm run check` that runs the format check, the style lint, ESLint, the type checks, the
architecture checks, the unit tests with coverage, the Playwright tests and the public-safety
check (O-1, FND-28).

## Acceptance criteria

- Any failing step fails `npm run check`.
- `npm run check` passes on the repository.
- The code-style page lists what it runs.

## Dependencies

- [I02-E01-003 — Prettier, EditorConfig and Stylelint](I02-E01-003-prettier-editorconfig-and-stylelint.md)
- [I02-E01-004 — ESLint rules from the code style](I02-E01-004-eslint-rules-from-the-code-style.md)
- [I02-E01-005 — Architecture checks](I02-E01-005-architecture-checks.md)
- [I02-E01-006 — Vitest projects and coverage](I02-E01-006-vitest-projects-and-coverage.md)
- [I02-E01-007 — Playwright in Chromium at phone, tablet and desktop sizes](I02-E01-007-playwright-in-chromium.md)
- [I02-E01-009 — Public-safety check](I02-E01-009-public-safety-check.md)

## Sources and evidence

- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Code style](../../../design/governance/code-style.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started, before I02-E01-005 was Done.
- 2026-12-03 — Done. `npm run check` passes on the tooling. It runs public safety, Prettier,
  Stylelint, ESLint, dependency-cruiser and the core `tsc`, the `ngc` type check, Vitest with
  coverage 95/90/90, and Playwright in Chromium at 390 × 844, 1366 × 1024 and 1440 × 900, with the
  versions pinned as in DeliveriesSimulator (FND-31). Its steps are joined by `&&`, so any failing
  step fails it. The code-style page now lists them, in
  [What `npm run check` runs](../../../design/governance/code-style.md#what-npm-run-check-runs).
