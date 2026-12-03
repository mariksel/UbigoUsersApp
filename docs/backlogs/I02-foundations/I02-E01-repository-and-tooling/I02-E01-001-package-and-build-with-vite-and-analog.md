# I02-E01-001 — Package and build with Vite and Analog

| Field | Value |
| --- | --- |
| ID | `I02-E01-001` |
| Parent | [I02-E01 — Repository and tooling](I02-E01-repository-and-tooling-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Create the package with the versions DeliveriesSimulator pins, Angular 22.2.4 and the Analog Vite
plugin 2.9.5, pinned exactly (FND-31). Build with Vite and the Analog plugin, not the Angular CLI,
and bootstrap a zoneless standalone app with dev-server and production-build scripts (O-1).

## Acceptance criteria

- `npm run dev` serves an empty app in Chrome.
- `npm run build` writes the production bundle.
- Every dependency version is pinned exactly and matches FND-31.
- No Capacitor or native dependency is added (FND-33).

## Dependencies

- [I01-E05-001 — I01 stage gate](../../I01-design-and-requirements/I01-E05-stage-gate/I01-E05-001-i01-stage-gate.md)

## Sources and evidence

- [Project foundation: FND-2](../../../design/decisions/project-foundation.md#fnd-2--stack-and-architecture-style)
- [Project foundation: FND-26](../../../design/decisions/project-foundation.md#fnd-26--source-repository)
- [Project foundation: FND-31](../../../design/decisions/project-foundation.md#fnd-31--package-versions)
- [Project foundation: FND-33](../../../design/decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)
- [Project foundation: O-1](../../../design/decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)
- [Code style](../../../design/governance/code-style.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Its dependency, the I01 stage gate, is Done.
- 2026-12-03 — In Progress. Work started.
- 2026-12-03 — Done. Every version in `package.json` is pinned exactly and matches
  DeliveriesSimulator's (FND-31), with no Capacitor or native package (FND-33). `npm run dev`
  serves the app, and `npm run build` writes the production bundle that the Playwright smoke test
  opens in Chromium.
