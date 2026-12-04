# I03-E13-003 — Delivery fee and checkout for a combined delivery

| Field | Value |
| --- | --- |
| ID | `I03-E13-003` |
| Parent | [I03-E13 — Combined deliveries and add-ons](I03-E13-combined-deliveries-and-add-ons-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Price and place a delivery from several restaurants: the first restaurant's normal delivery fee to
the customer's address plus 100 ALL for each extra restaurant (FND-58), placed once as one order
that counts as one of the five orders in progress (FND-64). One driver collects every part, and
each restaurant's preparation is timed by the fake so its food is ready when the driver arrives
(FND-56).

## Acceptance criteria

- The delivery fee is the first restaurant's normal delivery fee to the current address plus 100
  ALL for each extra restaurant, so three restaurants add 200 ALL.
- The cart and checkout show the delivery fee and the multi-restaurant surcharges in the price
  breakdown (FND-81).
- Pressing place order twice creates one order, and the combined delivery counts as one of the five
  orders in progress (FND-64).
- A closed restaurant or an unavailable item in any part refuses the order with a reason that names
  the restaurant.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E13-002 — Cart with items from up to three restaurants](I03-E13-002-cart-with-items-from-up-to-three-restaurants.md)
- [I03-E06-002 — Order summary and price breakdown](../I03-E06-checkout/I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)
- [I02-E08-013 — Multi-stop route and timed preparation](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-013-multi-stop-route-and-timed-preparation.md)
- [I02-E08-017 — Five orders in progress at once](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-017-five-orders-in-progress-at-once.md)

## Sources and evidence

- [Project foundation: FND-56](../../../design/decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Orders module](../../../design/modules/orders.md)

## Status history

- 2026-12-04 — Created as Proposed.
