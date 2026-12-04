# I03-E19-003 — Automatic promotions in the price

| Field | Value |
| --- | --- |
| ID | `I03-E19-003` |
| Parent | [I03-E19 — Promotions and the Offers page](I03-E19-promotions-and-the-offers-page-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Restaurant deals, combo and bundle deals, free or cheaper delivery, the automatic first-order
offer, spend-X-save-Y discounts and time-limited campaigns (platform-wide or by category or time of
day) apply on their own and together (FND-65, FND-70).

FND-100 settles how the promotions apply together, the first-order reward, free delivery,
rounding, restaurant-limited promotions in a combined delivery, campaign categories and deals on
items added to a placed order. Not decided, so this item needs the user's decision before it is
Ready: what counts as a first order, and how a combo is chosen.

## Acceptance criteria

- Every automatic promotion an order qualifies for applies without a code, together with the
  others.
- The cart and checkout price breakdown shows each discount applied.
- Promotions apply in order: item-level deals first (combos, percentages off dishes), then
  order-level deals (spend X, save Y), then the promo code on what is left; the food total never
  goes below zero, and delivery discounts only lower the delivery fee (FND-100, answering U166).
- Each first-order campaign gives its own reward: free delivery, a percentage off the food or a
  fixed amount (FND-100, answering U164).
- A free-delivery promotion removes only the base delivery fee; the 100 ALL surcharges for extra
  restaurants still apply (FND-100, answering U186).
- A percentage promotion is rounded to the nearest 10 ALL, a half rounding up (45 becomes 50, 44
  becomes 40) (FND-100, answering U187).
- In a delivery from several restaurants, a code or deal limited to certain restaurants applies
  only to those restaurants' items (FND-100, answering U188).
- A campaign by category applies by the restaurant's main cuisine (FND-100, answering U190).
- When items from another restaurant are added to a placed order, that restaurant's automatic
  deals apply (FND-100, answering U163).
- When a change to the cart means a promotion no longer applies, it is taken off and the total
  follows.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E19-001 — Design the promotions and Offers page screens](I03-E19-001-design-the-promotions-and-offers-page-screens.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E13-006 — Add a restaurant to a placed order](../I03-E13-combined-deliveries-and-add-ons/I03-E13-006-add-a-restaurant-to-a-placed-order.md)
- [I02-E08-006 — Promotions engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-006-promotions-engine.md)

## Sources and evidence

- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-70](../../../design/decisions/project-foundation.md#fnd-70--combining-promotions)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Cart module](../../../design/modules/cart.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question partly answered by FND-100 (U163, U164, U166, U186, U187, U188, U190);
  criteria updated, and I03-E13-006 added as a dependency. What counts as a first order and how a
  combo is chosen stay open.
