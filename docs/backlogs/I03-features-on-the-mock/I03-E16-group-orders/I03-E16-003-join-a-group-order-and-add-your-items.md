# I03-E16-003 — Join a group order and add your items

| Field | Value |
| --- | --- |
| ID | `I03-E16-003` |
| Parent | [I03-E16 — Group orders](I03-E16-group-orders-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Friends open the link, join, and add their own items to the one shared cart, each item labelled
with their name. Only signed-in app users can join (FND-75).

Each person edits only their own items, and the host can remove anyone's; once the host places or
cancels the order, friends see its status, read-only (FND-100).

## Acceptance criteria

- Opening the link signed out asks the user to sign in before joining; signed in, the user joins
  the group order.
- Each friend's items join the one shared cart, labelled with that friend's name, and everyone in
  the group sees the shared cart as it changes.
- Each person can change or remove only their own items, and the host can remove anyone's items
  (FND-100, answering U173).
- After the host places or cancels the order, friends see its status, read-only (FND-100,
  answering U173).
- The shared cart follows the combined-delivery limits: at most three restaurants, each within 2 km
  of the first (FND-57).
- A link to a group order that has been placed or no longer exists says so.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E16-002 — Start a group order and share its link](I03-E16-002-start-a-group-order-and-share-its-link.md)
- [I03-E01-002 — Sign in with phone number and SMS code](../I03-E01-sign-in-and-account/I03-E01-002-sign-in-with-phone-number-and-sms-code.md)
- [I02-E08-018 — Group orders](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-018-group-orders.md)

## Sources and evidence

- [Project foundation: FND-75](../../../design/decisions/project-foundation.md#fnd-75--group-orders)
- [Project foundation: FND-57](../../../design/decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Cart module](../../../design/modules/cart.md)
- [Account module](../../../design/modules/account.md)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Questions answered by FND-100 (U173); criteria updated.
