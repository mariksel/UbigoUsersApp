# I02-E06-005 — Demo preview controls

| Field | Value |
| --- | --- |
| ID | `I02-E06-005` |
| Parent | [I02-E06 — Read-only key screens](I02-E06-read-only-key-screens-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

Developer controls that put the fake backend into states the read-only screens can show, since the
actions that would get there come in I03.

## Acceptance criteria

- The demo page can sign in as the demo customer and end the session.
- The demo page can place a sample order (the mockups' Pizzeria Vesa order), which then progresses
  on the simulated clock and can be advanced.
- The demo page can fill the cart with the mockups' sample cart and empty it.
- Every control follows the module graph.

## Dependencies

- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)

## Sources and evidence

- [Project foundation: FND-50](../../../design/decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)
- [Module: demo](../../../design/modules/demo.md)
- [Module: fake-backend](../../../design/integrations/fake-backend.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: the preview controls in `src/infrastructure/demo/`,
  `src/application/demo/` and the page at `/demo`. Not Done: the coordinator marks it Done after
  the full check for the I02 stage gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
