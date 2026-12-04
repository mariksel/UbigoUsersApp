# I03-E21-003 — Free delivery and member deals at checkout

| Field | Value |
| --- | --- |
| ID | `I03-E21-003` |
| Parent | [I03-E21 — Membership](I03-E21-membership-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A member gets free delivery on orders whose food total before discounts is above 700 ALL; only the
base delivery fee is free, and multi-restaurant surcharges still apply. Members also get
member-only deals (FND-78), which work as FND-65 settles.

## Acceptance criteria

- For a member whose food total before discounts is above 700 ALL, the base delivery fee is 0 and
  the multi-restaurant surcharges still apply.
- At 700 ALL or less, or for a customer who is not a member, the normal delivery fee applies.
- Ubigo products added to a restaurant or shop order count toward the member's 700 ALL (FND-100,
  answering U150).
- A member's free delivery earned when ordering stays free when a part later drops and the food
  total falls to 700 ALL or below (FND-100, answering U185).
- Member-only deals apply only to members.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E21-002 — Join with a free trial and pay monthly by card](I03-E21-002-join-with-a-free-trial-and-pay-monthly-by-card.md)
- [I03-E13-003 — Delivery fee and checkout for a combined delivery](../I03-E13-combined-deliveries-and-add-ons/I03-E13-003-delivery-fee-and-checkout-for-a-combined-delivery.md)
- [I03-E19-003 — Automatic promotions in the price](../I03-E19-promotions-and-the-offers-page/I03-E19-003-automatic-promotions-in-the-price.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)

## Sources and evidence

- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rules of FND-100 added (U150, U185).
