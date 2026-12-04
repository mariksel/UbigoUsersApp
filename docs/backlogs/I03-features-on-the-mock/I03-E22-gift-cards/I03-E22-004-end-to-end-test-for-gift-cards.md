# I03-E22-004 — End-to-end test for gift cards

| Field | Value |
| --- | --- |
| ID | `I03-E22-004` |
| Parent | [I03-E22 — Gift cards](I03-E22-gift-cards-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the gift card use cases against the fakes, starting from reset
demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with Playwright 1.56.1 and
no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- A gift card bought by one customer is redeemed by another, whose balance grows by its amount.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E22-002 — Buy a gift card by card](I03-E22-002-buy-a-gift-card-by-card.md)
- [I03-E22-003 — Redeem a gift card in the wallet](I03-E22-003-redeem-a-gift-card-in-the-wallet.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-93](../../../design/decisions/project-foundation.md#fnd-93--gift-cards)
- [Requirements: Gift cards](../../../design/requirements.md#gift-cards)

## Status history

- 2026-12-04 — Created as Proposed.
