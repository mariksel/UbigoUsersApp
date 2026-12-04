# I03-E09-004 — Delete account

| Field | Value |
| --- | --- |
| ID | `I03-E09-004` |
| Parent | [I03-E09 — Profile](I03-E09-profile-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Delete the account after confirming: sign out and remove the profile, addresses and chat from the
device; refused while an order is active.

## Acceptance criteria

- Deleting asks to confirm, then signs out and removes the customer's data.
- Deleting is refused while any of the customer's orders is in progress (FND-64).
- Before deleting, the app warns that remaining credits and the membership will be lost (FND-100,
  answering U191).
- On deletion the membership is cancelled at once, and the saved cards and credits are deleted;
  gift card codes the customer already bought stay valid for whoever holds them (FND-100,
  answering U191).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E09-002 — Account details](I03-E09-002-account-details.md)
- [I02-E04-004 — Account fake with the SMS code on screen](../../I02-foundations/I02-E04-fake-backend/I02-E04-004-account-fake.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Profile](../../../design/requirements.md#profile)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-64, FND-67, FND-78 and FND-79 (FND-98).
- 2026-12-04 — Question answered by FND-100 (U191); criteria updated.
