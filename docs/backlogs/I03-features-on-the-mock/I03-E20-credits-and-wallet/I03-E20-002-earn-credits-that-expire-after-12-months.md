# I03-E20-002 — Earn credits that expire after 12 months

| Field | Value |
| --- | --- |
| ID | `I03-E20-002` |
| Parent | [I03-E20 — Credits and wallet](I03-E20-credits-and-wallet-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Credits are earned as cashback on delivered orders when a promotion offers it, at that promotion's
own rate; as refunds or goodwill from support; and as rewards from promotions such as campaigns and
loyalty stamps. There is no standing cashback and no referral credit (FND-66). Each grant expires
12 months after it was earned (FND-68).

Cashback is a percentage of the food total after promotions, rounded to the nearest 10 ALL and
added as credits when the order is delivered (FND-100).

## Acceptance criteria

- A delivered order earns cashback only when a promotion offers it, at that promotion's rate.
- Cashback is a percentage of the food total after promotions, added as credits when the order is
  delivered (FND-100, answering U168).
- Cashback is rounded to the nearest 10 ALL, a half rounding up (45 becomes 50, 44 becomes 40)
  (FND-100, answering U187).
- Refunds and goodwill from support and promotion rewards add credit grants.
- Each grant expires 12 months after it was earned, whatever its source, and expired credits leave
  the balance.
- 12 months are calendar months, so a grant of 29 February expires on 28 February (FND-100,
  answering U190).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E20-001 — Design the credits and wallet screens](I03-E20-001-design-the-credits-and-wallet-screens.md)
- [I03-E19-003 — Automatic promotions in the price](../I03-E19-promotions-and-the-offers-page/I03-E19-003-automatic-promotions-in-the-price.md)
- [I02-E08-007 — Credits ledger](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-007-credits-ledger.md)

## Sources and evidence

- [Project foundation: FND-66](../../../design/decisions/project-foundation.md#fnd-66--how-credits-are-earned)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U168, U187); criteria updated.
- 2026-12-04 — Rule of FND-100 added (U190).
