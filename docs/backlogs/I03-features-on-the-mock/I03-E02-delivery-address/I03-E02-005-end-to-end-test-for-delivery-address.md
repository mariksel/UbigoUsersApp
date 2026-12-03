# I03-E02-005 — End-to-end test for delivery address

| Field | Value |
| --- | --- |
| ID | `I03-E02-005` |
| Parent | [I03-E02 — Delivery address](I03-E02-delivery-address-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the delivery address requirements against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the delivery address section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E02-002 — Pick a location on the synthetic map](I03-E02-002-pick-a-location-on-the-synthetic-map.md)
- [I03-E02-003 — Save and manage addresses](I03-E02-003-save-and-manage-addresses.md)
- [I03-E02-004 — Choose the current delivery address](I03-E02-004-choose-the-current-delivery-address.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Delivery address](../../../design/requirements.md#delivery-address)

## Status history

- 2026-12-03 — Created as Proposed.
