# I03-E07-006 — Several orders in progress at once

| Field | Value |
| --- | --- |
| ID | `I03-E07-006` |
| Parent | [I03-E07 — Order tracking](I03-E07-order-tracking-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned; Undecided |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A customer can have up to five separate orders (deliveries) in progress at the same time, each
tracked on its own; a delivery from several restaurants counts as one (FND-64). Home, the order
strip and the order history lead to each of them. Refusing a sixth at checkout is I03-E06-003.

## Acceptance criteria

- With several orders in progress, each one can be opened from Home and the order history and is
  tracked on its own screen (FND-64).
- A delivery from several restaurants shows as one order in progress (FND-64).
- An order that is delivered, declined or cancelled no longer counts as in progress (FND-64).
- **Undecided**, for the user before this item is Ready: how the order strip over the bottom bar
  shows several orders in progress; the user settles it with the mockups of I03-E07-001.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E07-002 — Order status from waiting to delivered](I03-E07-002-order-status-from-waiting-to-delivered.md)
- [I03-E07-001 — Design the order tracking screens](I03-E07-001-design-the-order-tracking-screens.md)

## Sources and evidence

- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Requirements: Order tracking](../../../design/requirements.md#order-tracking)
- [UI shell and layout](../../../design/ui/README.md)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
