# I03-E20-005 — Credits come back when an order does not go ahead

| Field | Value |
| --- | --- |
| ID | `I03-E20-005` |
| Parent | [I03-E20 — Credits and wallet](I03-E20-credits-and-wallet-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Credits spent on an order that is declined or cancelled return to the balance with their original
expiry dates; when only part of a combined delivery drops, the cash due goes down first (FND-69).

When the total of an order paid by card and credits drops, the card is refunded first, and credits
come back only for any amount beyond what the card paid (FND-100).

## Acceptance criteria

- Credits spent on a declined or cancelled order return to the balance with their original expiry
  dates, as if never spent.
- A returned grant whose expiry has passed in the meantime is expired.
- When only part of a combined delivery drops, the cash due goes down first; credits stay applied
  and come back only for the amount by which they exceed the new total.
- When the total of an order paid by card and credits drops, the card is refunded first; credits
  come back, with their expiry dates, only for any amount beyond what the card paid (FND-100,
  answering U148).
- When only part of the credits spent comes back, the latest-expiring credits are returned first,
  each with its own expiry date (FND-100, answering U202).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E20-004 — Use credits at checkout](I03-E20-004-use-credits-at-checkout.md)
- [I03-E13-004 — One restaurant declines while the others accept](../I03-E13-combined-deliveries-and-add-ons/I03-E13-004-one-restaurant-declines-while-the-others-accept.md)
- [I03-E13-005 — Cancel one part of a combined delivery](../I03-E13-combined-deliveries-and-add-ons/I03-E13-005-cancel-one-part-of-a-combined-delivery.md)
- [I02-E08-007 — Credits ledger](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-007-credits-ledger.md)

## Sources and evidence

- [Project foundation: FND-69](../../../design/decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)
- [Project foundation: FND-59](../../../design/decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)
- [Project foundation: FND-61](../../../design/decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U148); criteria updated. The credit rules shared with
  I03-E07-002 and I03-E07-003 now live here only.
- 2026-12-04 — Rule of FND-100 added (U202).
