# I03-E06-004 — End-to-end test for checkout

| Field | Value |
| --- | --- |
| ID | `I03-E06-004` |
| Parent | [I03-E06 — Checkout](I03-E06-checkout-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

A Playwright test that walks through the checkout requirements against the fakes, starting from
reset demo data, in Chromium at the phone, tablet and desktop sizes (FND-32).

## Acceptance criteria

- Each requirement in the checkout section is covered by a step of the test.
- The test passes at the phone, tablet and desktop sizes and runs in `npm run check`.

## Dependencies

- [I03-E06-002 — Order summary and price breakdown](I03-E06-002-order-summary-and-price-breakdown.md)
- [I03-E06-003 — Place the order](I03-E06-003-place-the-order.md)

## Sources and evidence

- [Project foundation: FND-32](../../../design/decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)
- [Requirements: Checkout](../../../design/requirements.md#checkout)

## Status history

- 2026-12-03 — Created as Proposed.
