# I03-E24-004 — Age-restricted products

| Field | Value |
| --- | --- |
| ID | `I03-E24-004` |
| Parent | [I03-E24 — Shops marketplace](I03-E24-shops-marketplace-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Alcohol and tobacco are marked 18+; the customer confirms being 18 or over when ordering, and the
driver checks ID at handover, without which those items are not handed over. Pharmacies list
over-the-counter products only (FND-87). 18+ items not handed over for want of ID are taken off the
order (FND-100). Needs the user's decision on how the customer is told when 18+ items are not
handed over.

## Acceptance criteria

- Alcohol and tobacco products show an 18+ mark in lists, details and the cart.
- The 18+ mark also shows on the checkout's lines and the placed order's lines (FND-87).
- An order holding 18+ items cannot be placed until the customer confirms being 18 or over.
- The customer is told before placing the order that the driver will check ID at handover.
- No prescription medicine is listed by any pharmacy.
- 18+ items not handed over for want of ID are taken off the order: refunded on a card order and
  not collected on a cash order; the driver takes them back (FND-100, answering U176).
- The user has decided how the customer is told when 18+ items are not handed over; the decision
  is recorded in the project foundation decisions and covered here.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E24-002 — Browse shops and their products](I03-E24-002-browse-shops-and-their-products.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Shops](../../../design/requirements.md#shops)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question partly answered by FND-100 (U176); criteria updated. How the customer is
  told stays open.
- 2026-12-04 — Criterion added from I02-E08-002: the 18+ mark on the checkout's and the order's
  lines, which needs these screens.
