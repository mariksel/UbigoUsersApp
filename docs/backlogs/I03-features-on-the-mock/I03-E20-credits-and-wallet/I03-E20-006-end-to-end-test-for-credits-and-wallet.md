# I03-E20-006 — End-to-end test for credits and wallet

| Field | Value |
| --- | --- |
| ID | `I03-E20-006` |
| Parent | [I03-E20 — Credits and wallet](I03-E20-credits-and-wallet-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the credits and wallet items against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E20-002 — Earn credits that expire after 12 months](I03-E20-002-earn-credits-that-expire-after-12-months.md)
- [I03-E20-003 — The wallet in the profile](I03-E20-003-the-wallet-in-the-profile.md)
- [I03-E20-004 — Use credits at checkout](I03-E20-004-use-credits-at-checkout.md)
- [I03-E20-005 — Credits come back when an order does not go ahead](I03-E20-005-credits-come-back-when-an-order-does-not-go-ahead.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)

## Status history

- 2026-12-04 — Created as Proposed.
