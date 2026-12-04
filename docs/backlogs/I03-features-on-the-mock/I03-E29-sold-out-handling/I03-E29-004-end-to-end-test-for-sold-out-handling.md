# I03-E29-004 — End-to-end test for sold-out handling

| Field | Value |
| --- | --- |
| ID | `I03-E29-004` |
| Parent | [I03-E29 — Sold-out handling](I03-E29-sold-out-handling-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the sold-out use cases against the fakes, starting from reset
demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with Playwright 1.56.1 and
no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- Each of the three answers, and the 5-minute timeout, is walked through.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E29-002 — Answer a sold-out prompt](I03-E29-002-answer-a-sold-out-prompt.md)
- [I03-E29-003 — No answer within 5 minutes](I03-E29-003-no-answer-within-5-minutes.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-77](../../../design/decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)
- [Requirements: Sold-out items](../../../design/requirements.md#sold-out-items)

## Status history

- 2026-12-04 — Created as Proposed.
