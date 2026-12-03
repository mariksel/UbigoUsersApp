# I03-E01-003 — Sign-in when placing an order

| Field | Value |
| --- | --- |
| ID | `I03-E01-003` |
| Parent | [I03-E01 — Sign-in and account](I03-E01-sign-in-and-account-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned |
| Created | 2026-12-03 |
| Last updated | 2026-12-03 |
| Completed | Not completed |

## Scope

Browsing, choosing an address and filling the cart work without sign-in; placing the order asks
for it and returns to the same checkout, where the customer taps "Place order" again (FND-14,
FND-38).

## Acceptance criteria

- Every screen before placing an order works without sign-in.
- Placing an order while signed out opens sign-in.
- After sign-in the customer is back at checkout with the cart unchanged.
- Signing in does not place the order; the code screen's button reads "Verify and continue",
  and the order is placed only when the customer taps "Place order" again.

## Dependencies

- [I03-E01-002 — Sign in with phone number and SMS code](I03-E01-002-sign-in-with-phone-number-and-sms-code.md)

## Sources and evidence

- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-38](../../../design/decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)
- [Requirements: Checkout](../../../design/requirements.md#checkout)

## Status history

- 2026-12-03 — Created as Proposed.
