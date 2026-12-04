# I03-E24-003 — Mix shops and restaurants in one delivery

| Field | Value |
| --- | --- |
| ID | `I03-E24-003` |
| Parent | [I03-E24 — Shops marketplace](I03-E24-shops-marketplace-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

One delivery can mix restaurants and shops, up to three stops under the combined-delivery rules of
FND-55 to FND-63, where "restaurant" means any restaurant or shop (FND-86).

## Acceptance criteria

- A cart with items from a restaurant and a shop is checked out as one delivery.
- A fourth stop, or a shop more than 2 km in a straight line from the first stop, cannot be added
  (FND-57).
- Each extra stop adds 100 ALL to the first stop's delivery fee (FND-58).
- A shop that declines is dropped as FND-59 says for a restaurant.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E24-002 — Browse shops and their products](I03-E24-002-browse-shops-and-their-products.md)
- [I03-E13 — Combined deliveries and add-ons](../I03-E13-combined-deliveries-and-add-ons/I03-E13-combined-deliveries-and-add-ons-backlog.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-55](../../../design/decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Shops](../../../design/requirements.md#shops)

## Status history

- 2026-12-04 — Created as Proposed.
