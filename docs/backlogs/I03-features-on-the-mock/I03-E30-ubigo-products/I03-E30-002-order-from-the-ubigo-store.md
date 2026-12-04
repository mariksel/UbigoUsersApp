# I03-E30-002 — Order from the Ubigo store

| Field | Value |
| --- | --- |
| ID | `I03-E30-002` |
| Parent | [I03-E30 — Ubigo products](I03-E30-ubigo-products-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Ubigo's own store is browsed like any shop, and its products can be ordered on their own, without a
restaurant. Such an order pays a flat delivery fee of 100 ALL, free for members when the products
total more than 700 ALL, plus the service fee, and is served by the nearest warehouse with the
products in stock (FND-97). Needs the user's decision on what the store shows when no warehouse
serving the address has a product in stock.

## Acceptance criteria

- The Ubigo store is listed with the other shops in discovery and search, browsed like a shop, and
  open around the clock (FND-100, answering U197).
- An order of Ubigo products alone shows a delivery fee of 100 ALL, plus the service fee.
- For a member, the 100 ALL fee is free when the products total more than 700 ALL.
- The order is served by the warehouse the fake chooses as nearest with the products in stock.
- The warehouse is only a stop on the route: its stock is reserved when the order is placed, it
  neither accepts nor declines and has no status of its own, and the reserved stock goes back when
  an order or part does not go ahead (FND-100, answering U161 and U197).
- The user has decided what the store shows for products out of stock at the warehouses serving the
  address; the decision is recorded in the project foundation decisions and covered here.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E30-001 — Design the Ubigo products screens](I03-E30-001-design-the-ubigo-products-screens.md)
- [I03-E24-002 — Browse shops and their products](../I03-E24-shops-marketplace/I03-E24-002-browse-shops-and-their-products.md)
- [I03-E23-002 — Service fee in the price breakdown](../I03-E23-tips-and-service-fee/I03-E23-002-service-fee-in-the-price-breakdown.md)
- [I03-E21 — Membership](../I03-E21-membership/I03-E21-membership-backlog.md)
- [I02-E08-004 — Ubigo warehouses and products](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-004-ubigo-warehouses-and-products.md)

## Sources and evidence

- [Project foundation: FND-97](../../../design/decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)
- [Project foundation: FND-78](../../../design/decisions/project-foundation.md#fnd-78--paid-membership)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)
- [Requirements: Ubigo products](../../../design/requirements.md#ubigo-products)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Rules of FND-100 added (U161, U197).
