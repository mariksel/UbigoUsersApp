# I03-E20-003 — The wallet in the profile

| Field | Value |
| --- | --- |
| ID | `I03-E20-003` |
| Parent | [I03-E20 — Credits and wallet](I03-E20-credits-and-wallet-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A wallet in the profile shows the credit balance, credits that expire soon, saved promo codes and
loyalty stamps per restaurant (FND-72, FND-68).

Credits expiring within 30 days count as expiring soon (FND-100).

## Acceptance criteria

- The wallet shows the credit balance and the credits that expire soon, with their expiry dates.
- Credits expiring within 30 days are shown as expiring soon (FND-100, answering U169); the
  reminder notifications 30 and 7 days before they expire are in
  [I03-E11-001 — Design the notifications screens](../I03-E11-notifications/I03-E11-001-design-the-notifications-screens.md).
- The wallet shows the saved promo codes and the loyalty stamps per restaurant.
- With no credits, codes or stamps, each part shows its empty state.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E20-002 — Earn credits that expire after 12 months](I03-E20-002-earn-credits-that-expire-after-12-months.md)
- [I03-E19-004 — Promo codes at checkout](../I03-E19-promotions-and-the-offers-page/I03-E19-004-promo-codes-at-checkout.md)
- [I03-E19-005 — Loyalty stamps per restaurant](../I03-E19-promotions-and-the-offers-page/I03-E19-005-loyalty-stamps-per-restaurant.md)
- [I03-E09-003 — Profile menu and settings](../I03-E09-profile/I03-E09-003-profile-menu-and-settings.md)

## Sources and evidence

- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-68](../../../design/decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U169); criteria updated, with the expiry reminders in
  I03-E11-001.
