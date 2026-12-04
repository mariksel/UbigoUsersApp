# I03-E08-002 — Order history and receipt

| Field | Value |
| --- | --- |
| ID | `I03-E08-002` |
| Parent | [I03-E08 — After delivery](I03-E08-after-delivery-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

The order history, active orders first, then past ones newest first, and a receipt for each past
order (FND-8).

The receipt shows how the order was paid, by card, in cash or with credits (FND-67, FND-79), each
restaurant's items in a delivery from several restaurants, the surcharges, the service fee and the
tip (FND-58, FND-80, FND-81). It is the app's own receipt summary: the restaurant's or shop's paper
fiscal receipt comes with the order, and the app does not show, download or email fiscal invoices
(FND-92).

## Acceptance criteria

- The history lists orders in the order the requirements give.
- The receipt shows every field the requirements list, with how the order was paid: by card, in
  cash, with credits, or credits with one of the others (FND-67, FND-79).
- The receipt of a delivery from several restaurants lists each restaurant's items, and shows the
  delivery fee with its surcharges, the service fee and the tip (FND-58, FND-80, FND-81).
- No fiscal invoice is shown, offered for download or emailed (FND-92).
- The history shows every order in progress, up to five, before the past ones (FND-64).
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E08-001 — Design the after delivery screens](I03-E08-001-design-the-after-delivery-screens.md)
- [I02-E04-008 — Orders fake with accept, decline, cancel and progress](../../I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md)
- [I02-E08-011 — Checkout quote and placing with the new price parts](../../I02-foundations/I02-E08-fakes-for-the-extended-features/I02-E08-011-checkout-quote-and-placing-with-the-new-price-parts.md)

## Sources and evidence

- [Project foundation: FND-7](../../../design/decisions/project-foundation.md#fnd-7--first-release-scope)
- [Project foundation: FND-8](../../../design/decisions/project-foundation.md#fnd-8--payment)
- [Project foundation: FND-11](../../../design/decisions/project-foundation.md#fnd-11--launch-market)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-58](../../../design/decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)
- [Project foundation: FND-64](../../../design/decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once)
- [Project foundation: FND-67](../../../design/decisions/project-foundation.md#fnd-67--spending-credits-at-checkout)
- [Project foundation: FND-79](../../../design/decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)
- [Project foundation: FND-80](../../../design/decisions/project-foundation.md#fnd-80--tipping-the-driver)
- [Project foundation: FND-81](../../../design/decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees)
- [Project foundation: FND-92](../../../design/decisions/project-foundation.md#fnd-92--fiscal-receipts-on-paper)
- [Requirements: After delivery](../../../design/requirements.md#after-delivery)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54, FND-58, FND-64, FND-67, FND-79, FND-80, FND-81 and FND-92
  (FND-98).
