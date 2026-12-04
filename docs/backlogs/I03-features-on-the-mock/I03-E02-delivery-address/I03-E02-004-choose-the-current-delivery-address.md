# I03-E02-004 — Choose the current delivery address

| Field | Value |
| --- | --- |
| ID | `I03-E02-004` |
| Parent | [I03-E02 — Delivery address](I03-E02-delivery-address-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Choose which saved address is current; it drives discovery, delivery fees and times, and checkout.

The current address also decides which shops are shown (FND-86) and the delivery fee of a delivery
from several restaurants, which starts from the first restaurant's normal fee to that address
(FND-58).

## Acceptance criteria

- The current address is shown in the shell and can be changed.
- Changing it refreshes the list of restaurants and shops and the delivery fees, including the fee
  of a cart from several restaurants (FND-58, FND-86).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E02-003 — Save and manage addresses](I03-E02-003-save-and-manage-addresses.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-58 and FND-86 (FND-98).
