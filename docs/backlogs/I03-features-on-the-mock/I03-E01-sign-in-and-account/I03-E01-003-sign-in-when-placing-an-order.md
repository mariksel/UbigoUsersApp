# I03-E01-003 — Sign-in when placing an order

| Field | Value |
| --- | --- |
| ID | `I03-E01-003` |
| Parent | [I03-E01 — Sign-in and account](I03-E01-sign-in-and-account-backlog.md) |
| Status | Proposed |
| Priority | High |
| Evidence | Approved; Planned; Undecided |
| Created | 2026-12-03 |
| Last updated | 2026-12-04 |
| Completed | Not completed |

## Scope

Browsing, choosing an address and filling the cart work without sign-in; placing the order asks
for it and returns to the same checkout, where the customer taps "Place order" again (FND-14,
FND-38).

Joining a group order through a shared link also needs sign-in, because only signed-in app users
can join (FND-75); the group order itself is built in I03-E16.

## Acceptance criteria

- Every screen before placing an order works without sign-in, except joining a group order through
  a shared link, which asks for sign-in first (FND-75).
- Placing an order while signed out opens sign-in.
- After sign-in the customer is back at checkout with the cart unchanged.
- Signing in does not place the order; the code screen's button reads "Verify and continue",
  and the order is placed only when the customer taps "Place order" again.
- **Undecided**, for the user before this item is Ready: which checkout choices made before
  sign-in, such as delivery or pickup, the time slot, the way of paying and the tip, are kept when
  the customer comes back to checkout, and what a signed-out customer sees of credits and saved
  cards, which belong to an account; FND-38 settles only that the cart is unchanged.
- Loading and error states are shown, and empty states where a list can be empty; when a call
  fails, as the fake's "fail the next call" switch makes it, the customer is told and can try again
  (FND-54).
- The screens work at the phone and tablet sizes, meet WCAG 2.2 AA, give every control an
  accessible name (REQ-PLAT-13), and take their words from the text catalogue.

## Dependencies

- [I03-E01-002 — Sign in with phone number and SMS code](I03-E01-002-sign-in-with-phone-number-and-sms-code.md)

## Sources and evidence

- [Project foundation: FND-14](../../../design/decisions/project-foundation.md#fnd-14--when-sign-in-is-required)
- [Project foundation: FND-38](../../../design/decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout)
- [Project foundation: FND-54](../../../design/decisions/project-foundation.md#fnd-54--the-finished-app-has-more-features-all-production-ready)
- [Project foundation: FND-75](../../../design/decisions/project-foundation.md#fnd-75--group-orders)
- [Requirements: Sign-in and account](../../../design/requirements.md#sign-in-and-account)
- [Requirements: Checkout](../../../design/requirements.md#checkout)
- [Requirements: Platforms and layout](../../../design/requirements.md#platforms-and-layout)

## Status history

- 2026-12-03 — Created as Proposed.
- 2026-12-04 — Scope updated for FND-54 and FND-75 (FND-98).
