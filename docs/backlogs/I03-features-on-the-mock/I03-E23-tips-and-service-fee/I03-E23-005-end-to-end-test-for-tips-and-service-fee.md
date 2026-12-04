# I03-E23-005 — End-to-end test for tips and service fee

| Field | Value |
| --- | --- |
| ID | `I03-E23-005` |
| Parent | [I03-E23 — Tips and service fee](I03-E23-tips-and-service-fee-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the tip and service fee use cases against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with Playwright
1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- Orders with food totals below 1,000 ALL, between 1,000 and 4,000 ALL, and above 4,000 ALL show
  the 50 ALL floor, 5%, and the 200 ALL cap.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E23-002 — Service fee in the price breakdown](I03-E23-002-service-fee-in-the-price-breakdown.md)
- [I03-E23-003 — Tip the driver at checkout](I03-E23-003-tip-the-driver-at-checkout.md)
- [I03-E23-004 — Tip the driver after delivery](I03-E23-004-tip-the-driver-after-delivery.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Requirements: Service fee](../../../design/requirements.md#service-fee)
- [Requirements: Tips](../../../design/requirements.md#tips)

## Status history

- 2026-12-04 — Created as Proposed.
