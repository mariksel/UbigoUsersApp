# I02-E05-001 — I02 stage gate

| Field | Value |
| --- | --- |
| ID | `I02-E05-001` |
| Parent | [I02-E05 — Stage gate](I02-E05-stage-gate-backlog.md) |
| Status | Done |
| Priority | Critical |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The stage gate for I02: the foundations are in place for the feature initiative. Evidence changes
to Implemented only where code exists.

## Acceptance criteria

- The user has run the app in Chrome and approved the stage.
- The design pages match the code, with Implemented evidence where code exists.
- `npm run check` passes.
- Every port the I03 features need has its fake (FND-22).

## Dependencies

- [I02-E01-010 — npm run check](../I02-E01-repository-and-tooling/I02-E01-010-npm-run-check.md)
- [I02-E01-008 — Stryker mutation testing](../I02-E01-repository-and-tooling/I02-E01-008-stryker-mutation-testing.md)
- [I02-E02-004 — Core purity spec scripts](../I02-E02-architecture-skeleton/I02-E02-004-core-purity-spec-scripts.md)
- [I02-E03-003 — Lazy routes per section](../I02-E03-app-shell-and-design-system/I02-E03-003-lazy-routes-per-section.md)
- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)
- [I02-E04-010 — Ratings fake](../I02-E04-fake-backend/I02-E04-010-ratings-fake.md)
- [I02-E04-012 — Notifications as in-app banners](../I02-E04-fake-backend/I02-E04-012-notifications-as-in-app-banners.md)
- [I02-E04-013 — Developer controls](../I02-E04-fake-backend/I02-E04-013-developer-controls.md)

## Sources and evidence

- [Project foundation: FND-19](../../../design/decisions/project-foundation.md#fnd-19--dates-and-urgency)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Project foundation: P-4](../../../design/decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)
- [Implementation roadmap](../../../design/roadmap/implementation-roadmap.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
  The user ran the app in Chrome and approved the stage (U49); `npm run check` passes, and every
  builder's call pending the gate is approved as built. I03 can start.
