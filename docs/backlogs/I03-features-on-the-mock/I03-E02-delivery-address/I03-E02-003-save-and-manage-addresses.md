# I03-E02-003 — Save and manage addresses

| Field | Value |
| --- | --- |
| ID | `I03-E02-003` |
| Parent | [I03-E02 — Delivery address](I03-E02-delivery-address-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Complete the address details and label, save several addresses, edit and delete them; addresses
saved before sign-in join the account at sign-in.

Each saved address can hold free-text instructions for the driver (FND-89). How they reach the
driver, and the "leave at the door" choice, are built in I03-E28.

## Acceptance criteria

- An address holds the fields the requirements list.
- Saved addresses can be edited and deleted and survive a restart.
- Addresses saved before sign-in belong to the account after sign-in.
- A saved address can hold free-text instructions for the driver, which can be added, changed and
  removed and are kept with the address (FND-89).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E02-002 — Pick a location on the synthetic map](I03-E02-002-pick-a-location-on-the-synthetic-map.md)
- [I02-E08-024 — Delivery instructions, leave at the door and the 18+ handover](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-024-delivery-instructions-leave-at-the-door-and-the-18-handover.md)

## Sources and evidence

- [Project foundation: FND-30](../../../design/decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-89](../../../design/decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-89 (FND-98).
