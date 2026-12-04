# I03-E02-002 — Pick a location on the synthetic map

| Field | Value |
| --- | --- |
| ID | `I03-E02-002` |
| Parent | [I03-E02 — Delivery address](I03-E02-delivery-address-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Set the address from the fake device location or by placing a pin on the synthetic map, refused
outside the 16 cities (FND-11, FND-25, FND-27).

## Acceptance criteria

- The fake device location places the pin.
- Moving the pin sets the position; a position outside the 16 cities is refused.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E02-001 — Design the delivery address screens](I03-E02-001-design-the-delivery-address-screens.md)
- [I02-E04-006 — Addresses and location fake](../../I02-foundations/I02-E04-fake-backend/I02-E04-006-addresses-and-location-fake.md)

## Sources and evidence

- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-25](../../../design/decisions/project-foundation.md#fnd-25--maps)
- [Project foundation: FND-27](../../../design/decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 (FND-98).
