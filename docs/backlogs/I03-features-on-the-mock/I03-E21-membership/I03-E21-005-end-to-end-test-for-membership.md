# I03-E21-005 — End-to-end test for membership

| Field | Value |
| --- | --- |
| ID | `I03-E21-005` |
| Parent | [I03-E21 — Membership](I03-E21-membership-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the membership items against the fakes, starting from reset
demo data, in Chromium at the phone, tablet and desktop sizes (FND-32, FND-94).

## Acceptance criteria

- Each acceptance criterion of the epic's use-case items is covered by a step of the test,
  including the refusals, error states and empty states.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E21-002 — Join with a free trial and pay monthly by card](I03-E21-002-join-with-a-free-trial-and-pay-monthly-by-card.md)
- [I03-E21-003 — Free delivery and member deals at checkout](I03-E21-003-free-delivery-and-member-deals-at-checkout.md)
- [I03-E21-004 — Renew or cancel the membership](I03-E21-004-renew-or-cancel-the-membership.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)

## Status history

- 2026-12-04 — Created as Proposed.
