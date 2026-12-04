# I02-E06-003 — Orders, tracking and receipt screens

| Field | Value |
| --- | --- |
| ID | `I02-E06-003` |
| Parent | [I02-E06 — Read-only key screens](I02-E06-read-only-key-screens-backlog.md) |
| Status | Done |
| Priority | High |
| Evidence | Approved; Implemented |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | 2026-12-04 |

## Scope

The orders list, the tracking screen while an order is in progress (waiting and on the way, with
the moving driver on the synthetic map) and the receipt with the rating after delivery.

## Acceptance criteria

- The orders list shows orders in progress first, then history.
- Tracking shows the status stepper, the arrival time and, from driver assignment, the driver
  moving on the map, updating live as the simulated clock runs.
- A delivered order shows the receipt and the rating form, shown but inactive.
- Phone and tablet layouts match the approved mockups.

## Dependencies

- [I02-E03-004 — Core components](../I02-E03-app-shell-and-design-system/I02-E03-004-core-components.md)

## Sources and evidence

- [Project foundation: FND-50](../../../design/decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)
- [Mockups](../../../design/ui/mockups/README.md)
- [Module: orders](../../../design/modules/orders.md)
- [Module: tracking](../../../design/modules/tracking.md)
- [Module: ratings](../../../design/modules/ratings.md)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-03 — In Progress. The code is built: the orders list, the order page and the receipt in
  `src/ui/orders/`, the tracking panel in `src/ui/tracking/` and the rating form in
  `src/ui/ratings/`. Not Done: the coordinator marks it Done after the full check for the I02 stage
  gate.
- 2026-12-04 — Done; I02 stage gate passed (FND-53).
