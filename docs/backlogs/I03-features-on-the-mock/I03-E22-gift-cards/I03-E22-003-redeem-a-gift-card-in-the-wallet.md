# I03-E22-003 — Redeem a gift card in the wallet

| Field | Value |
| --- | --- |
| ID | `I03-E22-003` |
| Parent | [I03-E22 — Gift cards](I03-E22-gift-cards-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The recipient types a gift card code in the wallet, and its amount is added to their account as
credits that expire as FND-68 says (FND-93). A code can be redeemed once, an unredeemed code
expires 12 months after purchase, and the credits' 12 months start at redemption (FND-100).

## Acceptance criteria

- Redeeming a valid code adds its amount as a credit grant to the signed-in customer's balance,
  shown in the wallet.
- The grant expires 12 months after it was earned, and is shown among the credits that expire soon
  when its time comes (FND-68).
- An unknown code is refused with a message that says so, and adds nothing.
- A code already redeemed is refused with a message that says it has been redeemed
  (`giftCard.alreadyRedeemed`), and adds nothing (FND-100, answering U172).
- An expired code is refused with a message that says it has expired (`giftCard.expired`), and
  adds nothing (FND-100, answering U172).
- A code can be redeemed once, by anyone, the buyer included (FND-100, answering U172).
- An unredeemed code expires 12 months after purchase (FND-100, answering U172).
- The credits' own 12 months start at redemption (FND-100, answering U172).
- The buyer sees the gift cards they bought and whether each was redeemed (FND-100, answering
  U172).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E22-001 — Design the gift card screens](I03-E22-001-design-the-gift-card-screens.md)
- [I03-E20 — Credits and wallet](../I03-E20-credits-and-wallet/I03-E20-credits-and-wallet-backlog.md)
- [I02-E08-010 — Gift cards](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-010-gift-cards.md)

## Sources and evidence

- [Project foundation: FND-93](../../../design/decisions/project-foundation.md#fnd-93--gift-cards)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Gift cards](../../../design/requirements.md#gift-cards)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U172); criteria updated.
- 2026-12-04 — Criteria added for the messages for a code already redeemed and an expired code,
  as the fake refuses them (FND-100, U172).
