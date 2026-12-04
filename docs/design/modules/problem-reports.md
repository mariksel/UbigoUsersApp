# Problem Reports

Owns reporting a problem with a delivered order, Ubigo's review of the report, and the refund
it leads to.

## Version and status

- **Design version:** `D0.3.3`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its domain, port and fake are Implemented in I02-E08
  (I02-E08-021); its screens are Planned for I03-E27
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves the problem reports and refunds section of the [requirements](../requirements.md)
(REQ-PROB).

- The report form, which Orders' order page shows for a delivered order through its slot
  ([UI](../ui/README.md#parts-from-other-modules)); the report's state while support reviews it;
  and the customer's choice of refund.
- It leaves the order to [Orders](orders.md), the credits to [Credits](credits.md), the card
  refund to [Payments](payments.md), and chat to [Support](support.md).

## Key business rules

- After delivery, the customer can report a problem from the order, up to 24 hours after
  delivery ([FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)).
- A report names the affected items and the problem: missing, wrong, damaged, or very late, which
  is more than 30 minutes past the latest estimate. There is one report per order, with up to 3
  photos ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- Missing items are refunded automatically at their price; Ubigo reviews any other problem and
  approves a full or partial amount
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- A refund is given as credits, or back to the card if the order was paid by card; the customer
  chooses when reporting, and a cash order is always refunded as credits
  ([FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  A card refund goes to the card first; credits come back only for any amount beyond what is left
  of the card payment ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- A report's outcome or refund notifies the customer with an in-app banner and an entry in the
  notifications list ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need));
  [Notifications](notifications.md) does not show it yet.
- Refund credits expire 12 months after they are given
  ([FND-68](../decisions/project-foundation.md#fnd-68--credits-expire-after-12-months)).
- A refund for an item covers what was paid for it: the line's price after any promotions on
  it, per unit, so one of several units can be reported; Ubigo's review can approve at most the
  order's food total plus its delivery fee
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U201).
  A pickup order can be reported once collected, within the same 24 hours, but never as very
  late (U209).
- Implemented in the fake: a report names each line once with how many of its units; missing
  units are refunded at once at what they were paid, the line's price less its share of the
  item-level deals (combos, percentages off dishes), by the terms valid when the order was
  placed, per unit and rounded down to the lek. Order-level deals and codes are not shared over
  lines; a deal on several dishes is shared over them in proportion to price. The review's cap
  is the food total and delivery fee after promotions, as now paid. Both readings were the
  builder's, now **Approved (FND-100)** (U213). Orders' `FakeCheckoutApi.paidFor` gives both,
  through the `IPaidOrders` seam. A very late report needs the order's latest estimate; Ubigo's
  review is a Demo hook. The failure codes are `problemReport.notFound`,
  `problemReport.notDelivered`, `problemReport.windowClosed`, `problemReport.alreadyReported`,
  `problemReport.noItems`, `problemReport.unknownItem`, `problemReport.unitsNotOrdered`,
  `problemReport.tooManyPhotos`, `problemReport.photoTooLarge`,
  `problemReport.photoUnreadable`, `problemReport.notVeryLate`,
  `problemReport.veryLateNotForPickup`, `problemReport.refundMethodFixed`,
  `problemReport.alreadyReviewed`, `problemReport.noRefundAmount` and
  `problemReport.overOrderTotal`; Payments' refund failures pass through. The `problem-reports`
  store is at schema version 2, which keeps each item's units; a version 1 item reads as one
  unit. It is seeded with one sample report waiting for review, the demo customer's damaged
  classic burger, so Demo's "Approve the refund" has a report to act on (I02-E08-026, the
  builder's call, **Approved (FND-102)**).
- A photo comes from the camera or the gallery and is shrunk on the phone to at most 1600 px
  and 1 MB (U209). Implemented in the fake: it refuses a photo that is not a readable JPEG or
  PNG (`problemReport.photoUnreadable`) or is over 1600 px on its longer side or 1,000,000 bytes
  (`problemReport.photoTooLarge`; 1 MB read so it holds either way). Picking and shrinking the
  photo is a device service, so a port with a fake
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)), for
  I03.
- Demo's controls stand for Ubigo's review and goodwill, through the fake's hooks, **Approved
  (FND-99)** ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features),
  U200).
- A refund chosen to the card goes to the card first, up to what is left of its payment; then
  the credits spent on the order come back, the latest-expiring first with their own expiry
  (U202); anything still left is granted as new refund credits
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer who reports), [Orders](orders.md) (the delivered
  order and its items), [Credits](credits.md) (a refund as credits), [Payments](payments.md) (a
  refund to the card), and [System](system.md).
- **Used by:** [Notifications](notifications.md) (report outcomes and refunds) and
  [Demo](demo.md) (reviews a report, grants goodwill), **Approved (FND-99)** (U199, U200);
  Orders' order page shows its report form through a slot.

**Approved (FND-99):** problem reports are their own module, and [Support](support.md) stays
chat only
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
Keeping reports in Support, which would then use Credits and Payments, was the other choice.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `ProblemReportsApi` (Approved (FND-102)) | The backend's problem reports: report, the report's state, and the refund | `FakeProblemReportsApi` (Implemented in I02-E08): keeps reports in the `problem-reports` store ([fake backend](../integrations/fake-backend.md#reviews-delivery-preferences-driver-chat-and-problem-reports)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

The port's calls, as built in I02-E08 (Implemented; their names **Approved (FND-102)**):

```ts
abstract class ProblemReportsApi {
    reportProblem(request: IReportProblemRequest): Promise<Result<ProblemReport, ReportProblemFailure>>;
    reportOf(orderId: OrderId): Promise<Result<ProblemReport | null, ReadReportFailure>>;
}
// IReportProblemRequest: orderId, idempotencyKey, kind, items (lineIndex, quantity), photos,
// refundMethod.
```

`FakeProblemReportsApi` also has hooks for Demo that stand for Ubigo: `reviewReport`, which
approves an amount and refunds it, and `grantGoodwill`, which grants goodwill credits
([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned)).

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/problem-reports/` | Reports, the kinds of problem, the 24-hour window, very late, photos, refunds and the failure codes | Implemented |
| `src/application-core/problem-reports/` | The `ProblemReportsApi` port | Implemented |
| `src/infrastructure/problem-reports/` | `FakeProblemReportsApi`, its Demo hooks, the `problem-reports` store and its sample report, and its seams to Orders' estimates and Payments' refunds | Implemented |
| `src/composition/fakes/problem-reports.providers.ts` | Binds the port to its fake and adds it to Account's deletion hooks | Implemented |
| `src/application/problem-reports/`, `src/ui/problem-reports/` | Use cases and the report form | Planned for I03-E27 |
