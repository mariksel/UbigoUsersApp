# I01-E05-001 — I01 stage gate

| Field | Value |
| --- | --- |
| ID | `I01-E05-001` |
| Parent | [I01-E05 — Stage gate](I01-E05-stage-gate-backlog.md) |
| Status | Done |
| Priority | Critical |
| Evidence | Approved |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

The stage gate for I01. No code exists yet, so there is no `npm run check`, and the "docs match
the code" part of FND-28 applies from the I02 gate onward; the docs are validated by hand instead
(FND-34). When it passes, I02 can start.

## Acceptance criteria

- The user has approved the design docs, the key screen mockups and the backlog.
- U30 is answered, and P-2 and P-3 are recorded as decisions or changed.
- Manual doc validation passes: every relative link resolves, tables are well formed, lines stay
  under 100 characters, and no private path or email address appears.
- Every builder's call in the docs is approved or changed by a decision record (FND-36 to
  FND-44), and the open-decisions page lists only what is still open.

## Dependencies

- [I01-E01-001 — Record the project foundation decisions](../I01-E01-requirements-and-decisions/I01-E01-001-record-the-project-foundation-decisions.md)
- [I01-E01-002 — Write the requirements page](../I01-E01-requirements-and-decisions/I01-E01-002-write-the-requirements-page.md)
- [I01-E01-003 — Write the open-decisions page](../I01-E01-requirements-and-decisions/I01-E01-003-write-the-open-decisions-page.md)
- [I01-E02-001 — Docs entry point and governance pages](../I01-E02-design-docs/I01-E02-001-docs-entry-point-and-governance-pages.md)
- [I01-E02-002 — System overview](../I01-E02-design-docs/I01-E02-002-system-overview.md)
- [I01-E02-003 — Architecture and layers](../I01-E02-design-docs/I01-E02-003-architecture-and-layers.md)
- [I01-E02-004 — Module map and dependency graph](../I01-E02-design-docs/I01-E02-004-module-map-and-dependency-graph.md)
- [I01-E02-005 — UI shell and responsive layout](../I01-E02-design-docs/I01-E02-005-ui-shell-and-responsive-layout.md)
- [I01-E02-006 — Fake backend design](../I01-E02-design-docs/I01-E02-006-fake-backend-design.md)
- [I01-E02-007 — Device persistence](../I01-E02-design-docs/I01-E02-007-device-persistence.md)
- [I01-E02-008 — Implementation roadmap](../I01-E02-design-docs/I01-E02-008-implementation-roadmap.md)
- [I01-E03-001 — Design system](../I01-E03-visual-design/I01-E03-001-design-system.md)
- [I01-E03-002 — Key screen mockups on phone and tablet](../I01-E03-visual-design/I01-E03-002-key-screen-mockups-on-phone-and-tablet.md)
- [I01-E04-001 — Lighter backlog guide and templates](../I01-E04-backlog/I01-E04-001-lighter-backlog-guide-and-templates.md)
- [I01-E04-002 — Create the initiatives and the I02 and I03 backlogs](../I01-E04-backlog/I01-E04-002-create-the-initiatives-and-the-i02-and-i03-backlogs.md)

## Sources and evidence

- [Project foundation: FND-19](../../../design/decisions/project-foundation.md#fnd-19--dates-and-urgency)
- [Project foundation: FND-28](../../../design/decisions/project-foundation.md#fnd-28--stage-gates)
- [Project foundation: FND-34](../../../design/decisions/project-foundation.md#fnd-34--how-the-design-initiative-closes)
- [Project foundation: P-2](../../../design/decisions/project-foundation.md#p-2--brand-colours)
- [Project foundation: P-3](../../../design/decisions/project-foundation.md#p-3--lighter-backlog-shape)
- [Project foundation: P-4](../../../design/decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)
- [Project foundation: FND-36](../../../design/decisions/project-foundation.md#fnd-36--key-screen-mockups-approved)
- [Project foundation: FND-42](../../../design/decisions/project-foundation.md#fnd-42--brand-colours)
- [Project foundation: FND-43](../../../design/decisions/project-foundation.md#fnd-43--backlog-shape)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Backlog system guide](../../../backlogs/system/backlog-system-guide.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — Ready. Every dependency is Done.
- 2026-12-03 — In Progress. The user reviewed the docs, mockups and backlog at the gate.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. U30 is answered (FND-42, FND-43), every builder's call is
  approved (FND-44) or changed (FND-36 to FND-41), and the open-decisions page lists only what is
  still open. I02 can start.
