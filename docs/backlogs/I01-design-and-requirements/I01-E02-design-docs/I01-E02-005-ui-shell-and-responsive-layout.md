# I01-E02-005 — UI shell and responsive layout

| Field | Value |
| --- | --- |
| ID | `I01-E02-005` |
| Parent | [I01-E02 — Design docs](I01-E02-design-docs-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | 2026-12-03 |

## Scope

Write the UI page: the app shell, navigation between sections, the phone-first layout and the
tablet layout the web also uses, lazy routes, and where sign-in interrupts the flow (FND-1,
FND-14).

## Acceptance criteria

- It gives the phone, tablet and desktop sizes the layout and the Playwright tests use (FND-32).
- It names every section and how the customer reaches it.
- It keeps to a light theme with colour tokens (FND-29) and text from one catalogue (FND-10).

## Dependencies

- [I01-E01-002 — Write the requirements page](../I01-E01-requirements-and-decisions/I01-E01-002-write-the-requirements-page.md)

## Sources and evidence

- [Project foundation: FND-1](../../../design/decisions/project-foundation.md#fnd-1--product-and-platforms)
- [Project foundation: FND-10](../../../design/decisions/project-foundation.md#fnd-10--languages)
- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-29](../../../design/decisions/project-foundation.md#fnd-29--theme)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-44](../../../design/decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [UI shell and layout](../../../design/ui/README.md)

## Status history

- 2026-12-03 — Created as In Progress.
- 2026-12-03 — Done. The user approved the docs, mockups and backlog at the I01 stage gate (FND-34
  to FND-44); the doc checks pass. Its builder's calls are approved by FND-44, including the 1366 ×
  1024 tablet size.
