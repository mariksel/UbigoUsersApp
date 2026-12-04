# I03-E19-007 — End-to-end test for promotions and the Offers page

| Field | Value |
| --- | --- |
| ID | `I03-E19-007` |
| Parent | [I03-E19 — Promotions and the Offers page](I03-E19-promotions-and-the-offers-page-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the promotions and the Offers page items against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E19-002 — Promotion badges and Home banners](I03-E19-002-promotion-badges-and-home-banners.md)
- [I03-E19-003 — Automatic promotions in the price](I03-E19-003-automatic-promotions-in-the-price.md)
- [I03-E19-004 — Promo codes at checkout](I03-E19-004-promo-codes-at-checkout.md)
- [I03-E19-005 — Loyalty stamps per restaurant](I03-E19-005-loyalty-stamps-per-restaurant.md)
- [I03-E19-006 — The Offers page](I03-E19-006-the-offers-page.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)

## Status history

- 2026-12-04 — Created as Proposed.
