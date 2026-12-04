# I03-E27-004 — End-to-end test for problem reports and refunds

| Field | Value |
| --- | --- |
| ID | `I03-E27-004` |
| Parent | [I03-E27 — Problem reports and refunds](I03-E27-problem-reports-and-refunds-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the problem report and refund use cases against the fakes,
starting from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with
Playwright 1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- A report after 24 hours is not offered, and a cash order's refund arrives as credits.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E27-002 — Report a problem with a delivered order](I03-E27-002-report-a-problem-with-a-delivered-order.md)
- [I03-E27-003 — Report outcome and refund](I03-E27-003-report-outcome-and-refund.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-82](../../../design/decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)
- [Requirements: Problem reports and refunds](../../../design/requirements.md#problem-reports-and-refunds)

## Status history

- 2026-12-04 — Created as Proposed.
