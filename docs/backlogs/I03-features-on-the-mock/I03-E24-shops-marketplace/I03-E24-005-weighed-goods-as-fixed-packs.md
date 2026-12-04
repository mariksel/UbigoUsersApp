# I03-E24-005 — Weighed goods as fixed packs

| Field | Value |
| --- | --- |
| ID | `I03-E24-005` |
| Parent | [I03-E24 — Shops marketplace](I03-E24-shops-marketplace-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Goods normally sold by weight are listed only as fixed packs at a fixed price, such as "Apples, 1
kg bag"; there is no ordering by estimated weight and no price change after weighing (FND-88).

## Acceptance criteria

- Weighed goods show their pack size and a fixed price, and are ordered by count of packs.
- No screen asks for a weight or shows an estimated price.
- The price of a delivered order is the price shown when it was placed, with no change for
  weighing.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E24-002 — Browse shops and their products](I03-E24-002-browse-shops-and-their-products.md)
- [I02-E08-002 — Shops catalogue: kinds, packs, 18+, over the counter, dietary tags and price levels](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-002-shops-catalogue.md)

## Sources and evidence

- [Project foundation: FND-88](../../../design/decisions/project-foundation.md#fnd-88--weighed-goods-only-as-fixed-packs)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Shops](../../../design/requirements.md#shops)

## Status history

- 2026-12-04 — Created as Proposed.
