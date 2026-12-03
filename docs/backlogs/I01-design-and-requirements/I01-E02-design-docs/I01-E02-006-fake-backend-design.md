# I01-E02-006 — Fake backend design

| Field | Value |
| --- | --- |
| ID | `I01-E02-006` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the integrations page and the fake backend page: every port the features need, its fake, the
sample data, the simulated clock and progress (accept, decline, driver movement, chat replies),
the SMS code on screen, banners for push, and the developer controls (FND-21, FND-22, FND-27).

## Acceptance criteria

- Every port the I03 features need is listed with its fake (FND-22).
- An order's simulated progress is described step by step, including decline and cancel (FND-15,
  FND-16).
- Nothing besides the app needs to run, and it works offline (FND-21).

## Dependencies

- [I01-E02-004 — Module map and dependency graph](I01-E02-004-module-map-and-dependency-graph.md)

## Sources and evidence

- [Project foundation: FND-15](../../../design/decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)
- [Project foundation: FND-16](../../../design/decisions/project-foundation.md#fnd-16--customer-cancellation)
- [Project foundation: FND-17](../../../design/decisions/project-foundation.md#fnd-17--contact-and-support)
- [Project foundation: FND-21](../../../design/decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)
- [Project foundation: FND-22](../../../design/decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Requirements: Demo and fake backend](../../../design/requirements.md#demo-and-fake-backend)
- [Integrations](../../../design/integrations/README.md)
- [Fake backend](../../../design/integrations/fake-backend.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44.
