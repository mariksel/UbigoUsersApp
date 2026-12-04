# I03-E16-004 — The host places and pays for the group order

| Field | Value |
| --- | --- |
| ID | `I03-E16-004` |
| Parent | [I03-E16 — Group orders](I03-E16-group-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Only the host places the group order and pays for it; the order is one delivery under the
combined-delivery rules (FND-75, FND-55 to FND-63).

## Acceptance criteria

- Only the host can place the group order, and only the host pays.
- The group order is placed as one delivery, priced and tracked as a combined delivery when it
  holds several restaurants (FND-58, FND-62).
- Every friend's items, with their names, are in the placed order.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E16-003 — Join a group order and add your items](I03-E16-003-join-a-group-order-and-add-your-items.md)
- [I03-E13-003 — Delivery fee and checkout for a combined delivery](../I03-E13-combined-deliveries-and-add-ons/I03-E13-003-delivery-fee-and-checkout-for-a-combined-delivery.md)
- [I02-E08-018 — Group orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-018-group-orders.md)

## Sources and evidence

- [Project foundation: FND-75](../../../design/decisions/project-foundation.md#fnd-75--group-orders)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-62](../../../design/decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
