# I03-E26-004 — End-to-end test for public reviews

| Field | Value |
| --- | --- |
| ID | `I03-E26-004` |
| Parent | [I03-E26 — Public reviews](I03-E26-public-reviews-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the public review use cases against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with Playwright
1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- A review posted from a rating appears on the restaurant page, and a private comment does not.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E26-002 — Post a rating comment as a public review](I03-E26-002-post-a-rating-comment-as-a-public-review.md)
- [I03-E26-003 — Read reviews on the restaurant page](I03-E26-003-read-reviews-on-the-restaurant-page.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-85](../../../design/decisions/project-foundation.md#fnd-85--public-written-reviews)
- [Requirements: Public reviews](../../../design/requirements.md#public-reviews)

## Status history

- 2026-12-04 — Created as Proposed.
