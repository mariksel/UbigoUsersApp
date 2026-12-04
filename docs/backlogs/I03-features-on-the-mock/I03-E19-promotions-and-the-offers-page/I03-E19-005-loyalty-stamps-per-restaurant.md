# I03-E19-005 — Loyalty stamps per restaurant

| Field | Value |
| --- | --- |
| ID | `I03-E19-005` |
| Parent | [I03-E19 — Promotions and the Offers page](I03-E19-promotions-and-the-offers-page-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-04 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Customers collect loyalty stamps per restaurant, and every Nth order earns a reward (FND-65). A
reward of credits is a credit grant (FND-66).

Each restaurant sets N and the reward; a stamp is earned when an order is delivered, stamps do not
expire, and a free-dish reward is valid for 30 days after it is earned (FND-100).

## Acceptance criteria

- A restaurant with loyalty stamps shows the customer's stamps there.
- The Nth counted order at that restaurant earns its reward, and the stamps start again.
- Each restaurant sets how many orders earn its reward and what the reward is, for example a free
  dish or credits (FND-100, answering U165).
- A stamp is earned when an order from that restaurant is delivered, and stamps do not expire
  (FND-100, answering U165).
- A free-dish reward is offered at checkout when ordering from that restaurant, as "Add your free
  dish" at 0 ALL, and is valid for 30 days after it is earned (FND-100, answering U189).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try
  again.
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E19-001 — Design the promotions and Offers page screens](I03-E19-001-design-the-promotions-and-offers-page-screens.md)
- [I03-E04-002 — Restaurant page and menu by category](../I03-E04-restaurant-and-menu/I03-E04-002-restaurant-page-and-menu-by-category.md)
- [I02-E08-006 — Promotions engine](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-006-promotions-engine.md)

## Sources and evidence

- [Project foundation: FND-65](../../../design/decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits)
- [Project foundation: FND-66](../../../design/decisions/project-foundation.md#fnd-66--how-credits-are-earned)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-100](../../../design/decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-04 — Created as Proposed.
- 2026-12-04 — Question answered by FND-100 (U165, U189); criteria updated.
