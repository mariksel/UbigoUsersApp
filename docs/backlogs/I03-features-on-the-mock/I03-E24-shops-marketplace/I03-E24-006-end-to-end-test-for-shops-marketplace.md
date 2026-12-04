# I03-E24-006 — End-to-end test for shops marketplace

| Field | Value |
| --- | --- |
| ID | `I03-E24-006` |
| Parent | [I03-E24 — Shops marketplace](I03-E24-shops-marketplace-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the shops marketplace use cases against the fakes, starting
from reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32), with Playwright
1.56.1 and no network (FND-94).

## Acceptance criteria

- Each acceptance criterion of this epic's use-case items is covered by a step of the test,
  including its error and empty states (FND-54).
- One delivery mixes a restaurant and a shop, and an order with an 18+ item asks for the age
  confirmation.
- The test finds controls by their accessible role and name (REQ-PLAT-13).
- The test passes at the phone, tablet and desktop sizes, offline, and runs in `npm run check`
  (FND-94).

## Dependencies

- [I03-E24-002 — Browse shops and their products](I03-E24-002-browse-shops-and-their-products.md)
- [I03-E24-003 — Mix shops and restaurants in one delivery](I03-E24-003-mix-shops-and-restaurants-in-one-delivery.md)
- [I03-E24-004 — Age-restricted products](I03-E24-004-age-restricted-products.md)
- [I03-E24-005 — Weighed goods as fixed packs](I03-E24-005-weighed-goods-as-fixed-packs.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Project foundation: FND-94](../../../design/decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-86](../../../design/decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)
- [Project foundation: FND-87](../../../design/decisions/project-foundation.md#fnd-87--age-restricted-products)
- [Project foundation: FND-88](../../../design/decisions/project-foundation.md#fnd-88--weighed-goods-only-as-fixed-packs)
- [Requirements: Shops](../../../design/requirements.md#shops)

## Status history

- 2026-12-04 — Created as Proposed.
