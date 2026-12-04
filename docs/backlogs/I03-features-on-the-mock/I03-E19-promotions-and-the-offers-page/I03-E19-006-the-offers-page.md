# I03-E19-006 — The Offers page

| Field | Value |
| --- | --- |
| ID | `I03-E19-006` |
| Parent | [I03-E19 — Promotions and the Offers page](I03-E19-promotions-and-the-offers-page-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

An Offers page lists every current deal and campaign, with the customer's own codes and stamps
(FND-72).

## Acceptance criteria

- The Offers page lists every current deal and campaign.
- It shows the customer's own promo codes and loyalty stamps.
- With no current offers, the page shows its empty state.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E19-002 — Promotion badges and Home banners](I03-E19-002-promotion-badges-and-home-banners.md)
- [I03-E19-004 — Promo codes at checkout](I03-E19-004-promo-codes-at-checkout.md)
- [I03-E19-005 — Loyalty stamps per restaurant](I03-E19-005-loyalty-stamps-per-restaurant.md)

## Sources and evidence

- [Project foundation: FND-72](../../../design/decisions/project-foundation.md#fnd-72--where-promotions-are-shown)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
