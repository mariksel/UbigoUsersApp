# I03-E19-004 — Promo codes at checkout

| Field | Value |
| --- | --- |
| ID | `I03-E19-004` |
| Parent | [I03-E19 — Promotions and the Offers page](I03-E19-promotions-and-the-offers-page-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The customer types a promo code at checkout; at most one code applies per order, on top of the
automatic promotions (FND-70). The app checks each of the code's conditions and tells the customer
which one stops the code from applying (FND-71).

A code becomes one of the customer's own saved codes (FND-72) by being typed in the wallet or at
checkout, or by Ubigo adding it, and its use is given back when the order does not go ahead
(FND-100).

## Acceptance criteria

- A valid code applies on top of the automatic promotions, and a second code cannot be added to the
  same order.
- The app checks the start and end dates, the total uses and the uses per customer, the minimum
  food total, where it applies (certain restaurants, categories or cities, or the delivery fee
  only) and who can use it (new customers only, or the customers it was sent to).
- A code that does not apply names the condition that stops it; an unknown code is reported as
  unknown.
- When a change to the cart breaks a condition of the applied code, the code is taken off and the
  customer is told which condition.
- A code reaches the customer's saved codes by being typed in the wallet or at checkout, or by
  Ubigo adding it (campaigns, support goodwill) (FND-100, answering U167).
- When an order is declined or cancelled, its code's use is given back (FND-100, answering U167).
- A code matches regardless of case and surrounding spaces (FND-100, answering U190).
- The order's code extends to items added to the placed order when its conditions allow (FND-100,
  answering U163).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E19-003 — Automatic promotions in the price](I03-E19-003-automatic-promotions-in-the-price.md)
- [I02-E08-006 — Promotions engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-006-promotions-engine.md)

## Sources and evidence

- [Project foundation: FND-71](../../../design/decisions/project-foundation.md#fnd-71--promo-code-conditions)
- [Project foundation: FND-70](../../../design/decisions/project-foundation.md#fnd-70--combining-promotions)
- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U167); criteria updated, with the rules of U163 and
  U190 for codes.
