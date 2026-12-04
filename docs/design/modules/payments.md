# Payments

Owns the customer's saved cards and paying by card in the app.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its fake is Implemented in I02-E08 (I02-E08-008) and its
  screens are Planned for I03-E18
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves the card payments section of the [requirements](../requirements.md) (REQ-PAY).

- The customer's saved cards, and paying with one in the app.
- Card payments for orders, for a tip added after delivery, for the membership and for gift
  cards, and refunds back to the card.
- It leaves what is charged, and when, to [Orders](orders.md), [Membership](membership.md) and
  [Gift Cards](gift-cards.md), and the decision to refund to [Problem Reports](problem-reports.md).

## Key business rules

- At checkout the customer pays by card, with a saved card paid in the app, or cash on delivery;
  credits work with both. This replaces cash only
  ([FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash),
  [FND-8](../decisions/project-foundation.md#fnd-8--payment)).
- The membership is paid by card
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)), and so are gift cards
  ([FND-93](../decisions/project-foundation.md#fnd-93--gift-cards)).
- A tip added after delivery is paid by card or credits
  ([FND-80](../decisions/project-foundation.md#fnd-80--tipping-the-driver)).
- A card-paid order's refund goes back to the card, in a few days, when the customer chooses the
  card over credits
  ([FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds));
  a few days is 5 days on the clock (U216).
- A card is charged in full when the order is placed; any later drop in the total is refunded
  to the card. On a card-and-credits order the card is refunded first. Items added to a placed
  card order are charged to the same card. A pickup order can be paid by card too, which amends
  [FND-74](../decisions/project-foundation.md#fnd-74--pickup)
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- A saved card keeps only its brand, its last four digits and its expiry, never its number; the
  fake accepts only the payment industry's well-known test numbers
  ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)).
- The card payment provider is chosen with the other real providers in I05; until then it is a
  fake inside the app
  ([FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)).
- Each failure has a dotted code: `payment.cardNumberInvalid`, `payment.cardNotFound`,
  `payment.cardRefused`, `payment.cardExpired`, `payment.notFound`, `payment.refundTooLarge`
  and, for Demo's control, `payment.refundNotFound`; with `session.ended` and
  `network.unavailable` as every backend port has them
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  One idempotency key never saves, charges or refunds twice
  ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).
- Deleting an account deletes its saved cards and keeps its past payments and refunds,
  anonymised, for accounting: the fake replaces the customer with the fixed ID `anonymised`
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U191,
  U209).
- An expired saved card is shown as expired and cannot be charged: a charge to a card whose
  expiry month has ended in Tirana is refused as `payment.cardExpired`, and `SavedCard.isExpiredAt`
  tells the screen (U209). Showing it is for I03. A card already expired is not saved: `saveCard`
  refuses it as `payment.cardExpired` (U223); one that expires after it was saved stays listed,
  marked expired. Rejoining the membership with an expired card, which charges the first month
  at once, is refused as `payment.cardExpired` too ([membership](membership.md)). The sample
  data gives the demo customer the test Visa ending 4242 and three payments for the sample gift
  cards ([fake backend](../integrations/fake-backend.md#sample-data)).
- A card refund shows as on its way, then counts as arrived 5 days after it was made, on the
  simulated clock (U216, refining U209's 5 to 10 days). `CardRefund` keeps `arrivedAt`, null
  while on its way, and `dueAt()`, 5 days (`CARD_REFUND_ARRIVAL`) after `refundedAt`.
  `FakeCardPaymentsApi.start()`, run by the app initializer, marks every refund due by now as
  arrived at its due moment and has the Scheduler wake it at the next one; each new refund and a
  reset arm it again. Demo makes a refund arrive at once with `arriveRefundNow(refundId)`,
  refusing an unknown one as `payment.refundNotFound`. The screen's wording is for I03.
- Joining the membership with an expired card is refused as `payment.cardExpired`, trial or
  not, though the trial charges nothing, to match saving a card (U223): the builder's reading,
  changed and **Approved (U227)** ([Membership](membership.md#key-business-rules)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer and their saved cards), and
  [System](system.md).
- **Used by:** [Orders](orders.md), [Membership](membership.md), [Gift Cards](gift-cards.md),
  [Problem Reports](problem-reports.md) and [Demo](demo.md) (refuses the next card charge,
  makes a refund arrive now),
  **Approved (FND-99)** for Demo (U200).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `CardPaymentsApi` (Approved (FND-102)): `listCards`, `saveCard`, `removeCard`, `charge`, `refund`, `paymentOf` | The card payment provider and the backend's saved cards and payments | `FakeCardPaymentsApi` (Implemented): keeps saved cards, payments and refunds in the `saved-cards`, `card-payments` and `card-refunds` stores ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)); other fakes charge and refund with its session-free `chargeCustomer` and `refundCustomer`; its behaviour is on the [fake backend](../integrations/fake-backend.md#extended-features-i02-e08) page | Provider chosen in I05 ([FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)); the backend's side in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/payments/` | Saved cards, card payments and refunds, and what is left to refund | Implemented |
| `src/application-core/payments/` | The `CardPaymentsApi` port and its requests | Implemented |
| `src/infrastructure/payments/` | `FakeCardPaymentsApi`, its stores, the test cards and the sample card | Implemented |
| `src/application/payments/`, `src/ui/payments/` | Use cases and screens: saved cards, choosing a card | Planned for I03-E18 |
