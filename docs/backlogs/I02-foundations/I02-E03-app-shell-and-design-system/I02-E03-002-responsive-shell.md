# I02-E03-002 — Responsive shell

| Field | Value |
| --- | --- |
| ID | `I02-E03-002` |
| Parent | [I02-E03 — App shell and design system in code](I02-E03-app-shell-and-design-system-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The app shell with its navigation, phone first, with the tablet layout used on the web too, as the
UI page and the key mockups show (FND-1).

## Acceptance criteria

- The shell matches the UI page at the phone, tablet and desktop sizes.
- A Playwright test checks the navigation at each size.

## Dependencies

- [I02-E03-001 — Design tokens and Poppins bundled locally](I02-E03-001-design-tokens-and-poppins-bundled-locally.md)
- [I02-E02-001 — Layer folders and composition root](../I02-E02-architecture-skeleton/I02-E02-001-layer-folders-and-composition-root.md)
- [I02-E01-007 — Playwright in Chromium at phone, tablet and desktop sizes](../I02-E01-repository-and-tooling/I02-E01-007-playwright-in-chromium.md)

## Sources and evidence

- [Project foundation: FND-1](../../../design/decisions/project-foundation.md#fnd-1--product-and-platforms)
- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [UI shell and layout](../../../design/ui/README.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. Work started today, before I02-E03-001 and I02-E02-001 were Done.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
