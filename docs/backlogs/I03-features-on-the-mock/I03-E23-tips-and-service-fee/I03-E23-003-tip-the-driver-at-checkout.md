# I03-E23-003 — Tip the driver at checkout

| Field | Value |
| --- | --- |
| ID | `I03-E23-003` |
| Parent | [I03-E23 — Tips and service fee](I03-E23-tips-and-service-fee-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

At checkout the customer may tip the driver with a quick choice of 5, 10 or 15% of the food total
or a custom amount; the whole tip goes to the driver (FND-80). The percentages are taken from the
food total after promotions and rounded up to the next 10 ALL; on a cash order the tip is added to
the cash handed to the driver; a pickup order offers no tip (FND-100). Needs the user's decision on
whether a custom tip has limits.

## Acceptance criteria

- Tipping is optional, and the quick choices show their amounts in ALL.
- The chosen tip is a separate line in the price breakdown and on the receipt.
- The tip is recorded as going wholly to the driver.
- The quick choices are 5, 10 and 15% of the food total after promotions, each rounded up to the
  next 10 ALL (FND-100, answering U149), or a custom amount (FND-80).
- Ubigo products added to a restaurant or shop order count toward the food total the percentages
  use (FND-100, answering U150).
- On a cash order, a tip chosen at checkout is added to the cash handed to the driver, unless
  credits cover it (FND-100, answering U151).
- A pickup order offers no tip (FND-100, answering U150).
- The user has decided whether a custom tip has limits; the decision is recorded in the project
  foundation decisions and covered here.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E23-002 — Service fee in the price breakdown](I03-E23-002-service-fee-in-the-price-breakdown.md)
- [I03-E06-003 — Place the order](../I03-E06-checkout/I03-E06-003-place-the-order.md)
- [I03-E15-002 — Choose pickup at checkout](../I03-E15-pickup/I03-E15-002-choose-pickup-at-checkout.md)
- [I02-E08-005 — Pricing engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-005-pricing-engine.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)

## Sources and evidence

- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Service fee](../../../design/requirements.md#service-fee)
- [Requirements: Tips](../../../design/requirements.md#tips)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U149, U150, U151); criteria updated, and I03-E15-002
  added as a dependency for the pickup rule. The tip choices shared with I03-E06-005 now live here
  only.
