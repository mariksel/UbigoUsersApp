# I03-E16-002 — Start a group order and share its link

| Field | Value |
| --- | --- |
| ID | `I03-E16-002` |
| Parent | [I03-E16 — Group orders](I03-E16-group-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A host starts a group order and shares a link to it (FND-75).

The host must be signed in; a group order has up to 10 people in all, and its link works until the
host places or cancels the order (FND-100).

## Acceptance criteria

- The host starts a group order and gets a link that can be copied or shared.
- Only a signed-in host can start a group order (FND-100, answering U173).
- A group order has up to 10 people in all (FND-100, answering U173).
- The link works until the host places or cancels the order (FND-100, answering U173).
- The host's own items are in the shared cart, labelled with the host's name.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E16-001 — Design the group order screens](I03-E16-001-design-the-group-order-screens.md)
- [I03-E13-002 — Cart with items from up to three restaurants](../I03-E13-combined-deliveries-and-add-ons/I03-E13-002-cart-with-items-from-up-to-three-restaurants.md)
- [I02-E08-018 — Group orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-018-group-orders.md)

## Sources and evidence

- [Project foundation: FND-75](../../../design/decisions/project-foundation.md#fnd-75--group-orders)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Cart module](../../../design/modules/cart.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U173); criteria updated.
