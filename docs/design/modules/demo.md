# Demo

Owns the developer controls of the fake backend: resetting the demo data, moving an order on, and
the clock's speed.

## Version and status

- **Design version:** `D0.2.6`.
- **Status:** Implemented in I02
  ([I02-E04-013](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-013-developer-controls.md)):
  the port, its fake, the use cases and the demo page. Reset of the demo data is approved in
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device),
  and the developer controls to advance an order are in the approved fake-backend epic of
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives); the other
  controls are Approved (FND-44). The decline control arms the next order
  ([FND-46](../decisions/project-foundation.md#fnd-46--the-demo-decline-control-arms-the-next-order)),
  and the advance control moves an order to its next status
  ([FND-47](../decisions/project-foundation.md#fnd-47--the-demo-advance-control-moves-to-the-next-status)).
  The preview controls that put the fakes into states the read-only key screens can show (sign
  in as the demo customer, place the sample order, fill and empty the cart) come with those
  screens
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-005](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-005-demo-preview-controls.md))
  and are Implemented; the sample order keeps the opening-hours rule
  ([FND-51](../decisions/project-foundation.md#fnd-51--the-demo-sample-order-keeps-the-opening-hours-rule)).
  Built in the foundations initiative (I02)
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Extended features:** the controls for the fakes of I02-E08 are Implemented in I02-E08-025,
  with their port, fake, use cases and a section of the demo page; which controls there are was
  the builder's call and is **Approved (FND-102)**: the user approved them at the second I02
  stage gate
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [demo and fake backend](../requirements.md#demo-and-fake-backend).

- The demo controls page, and a way to reach it.
- Each control's action on the fakes.
- It leaves the fakes themselves, and their rules, to each module, and the database and its reset
  to [System](system.md).

## Key business rules

- "Reset demo data" restores the sample data
  ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
- The developer can advance an order
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives), I02 fake
  backend epic). One press moves it to its next visible status, bringing along any step with no
  status of its own, such as assigning the driver, and moving every later step by the same
  amount
  ([FND-47](../decisions/project-foundation.md#fnd-47--the-demo-advance-control-moves-to-the-next-status),
  [REQ-DEMO-6](../requirements.md#demo-and-fake-backend)).
- The decline control makes the restaurant decline the next order placed, when it answers; it
  does not decline an order already waiting
  ([FND-46](../decisions/project-foundation.md#fnd-46--the-demo-decline-control-arms-the-next-order),
  [REQ-DEMO-7](../requirements.md#demo-and-fake-backend)).
- The fakes' progress runs on a simulated clock
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)); its speed is
  a control here, as the module list says.
- The preview controls
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  sign in as the demo customer (a dummy number ending 0001) with no SMS code; place the mockups' sample
  order; keep the mockups' sample cart on the device; empty the cart. The sample order is 2×
  Pepperoni pizza (Medium, Extra mozzarella) and a Caesar salad from Pizzeria Vesa, 3,400 ALL, to
  the demo Home address, paid in cash. It goes through the normal rules, so it is refused with
  `restaurant.closed` while Pizzeria Vesa is closed; the clock-speed control is the way to reach
  opening time
  ([FND-51](../decisions/project-foundation.md#fnd-51--the-demo-sample-order-keeps-the-opening-hours-rule)).
  The page then says so in plain words, from `TEXT.demo.outcome.sampleClosed`, rather than
  showing the failure code.
- **Approved (FND-44):**
  - The controls exist only while the fakes are bound: a build against the real backend has no Demo
    module ([layers](../architecture/layers.md#composition-root)).
  - Controls: reset demo data; clock speed (1×, 2×, 5×, 10×, 30×); advance an order to its next
    status; cancel an accepted order as support would; make the next order be declined; move the
    driver to the next stop; send a support reply now; show the last SMS code; end the session;
    fail the next backend call, to see the error screens. Reset and the failed call go through
    System's fake backend, which every fake uses, since Demo does not use every module.
  - Reset asks for confirmation, restores the sample data of every fake, and also clears the device
    data ([persistence](../data/persistence.md)), so the app starts as on first launch.
  - The controls are reached from the profile and from a small "Demo" badge in the shell
    ([UI](../ui/README.md#demo-controls)). The profile's read-only screen, built in I02, links
    to `/demo`.
- **Approved (FND-53):**
  - The "decline the next order" request is kept in memory only: a reset, or closing and
    reopening the app, forgets it.
  - The order controls act on the signed-in customer's orders in progress, which the page lists,
    newest first, each by its number as the orders screens write it, such as `UB-2`, with Orders'
    `orderNumberText` (Demo ──> Orders), then its restaurant and status. A control that cannot
    act returns the module's own failure code, such as `order.nothingToAdvance`,
    `order.cannotCancel` or `tracking.noDriverRiding`, and the page shows it.
  - The controls reach the Orders, Tracking, Support and Account fakes through demo hooks, abstract
    classes in `src/infrastructure/demo/` that the composition root binds to those fakes, for
    controls the backend's API does not have. No hook asks the "fail the next call" switch, so a
    control never uses up a failure meant for the screens.
  - The design system's component gallery is a developer page at `/demo/components`. It shows
    no map, since Demo may not use Maps. Adding a Demo ──> Maps edge or moving the gallery to
    the shell were the other choices; the user kept the gallery without a map at the I02 stage
    gate.
  - After a reset, the page goes to Home and loads the app again (`AppReload`), so nothing the
    app held in memory, such as the session or the cart, outlives the reset.
  - The sample order is placed for whoever is signed in; only when nobody is does the page sign
    the demo customer in first.
  - Signing in as the demo customer and placing the sample order use fake-only calls,
    `FakeAuthApi.signInWithoutCode` and `FakeOrdersApi.placeOrderWithoutFailure`, so neither
    sends an SMS or uses up the "fail the next call" switch.
  - The cart controls reach the cart kept on the device through `DemoCartHooks`, an abstract
    class in `src/infrastructure/demo/` that the composition root binds with `CartDemoHooks`
    (`src/composition/fakes/`), so Demo needs no Demo ──> Cart edge.
- **Approved (FND-99)**: Demo reaches Payments, Credits, Promotions, Membership, Restaurants,
  Group Orders and Problem Reports to drive their fakes
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features),
  U200). The controls for the extended features are Implemented in I02-E08-025, the builder's
  call, **Approved (FND-102)** at the second I02 stage gate: place a sample combined,
  scheduled or pickup order; have a chosen part accepted or declined; make a delivery late;
  find an item sold out; mark a pickup order collected; fail an order's ID check; write as the
  driver; refuse the next card charge; start, end or renew a membership now; expire a credit
  grant and grant goodwill; add a code to the wallet and a stamp to a card; list the sample
  shops or not; set a warehouse's stock; reply to a review and hide one; act as a friend in a
  group order (join, add an item, change its quantity, remove it); and approve a full or
  partial problem refund. Making a card refund arrive now is **Approved (FND-100)**, U216
  ([fake backend](../integrations/fake-backend.md#developer-controls)). Not built: moving a
  combined delivery on stop by stop, since "Advance an order" and "Move the driver on" follow an
  order's single-restaurant steps ([Tracking](tracking.md#key-business-rules)); and a control
  that issues a gift card code, for which the sample gift cards stand in (FND-100, U226).
- As built in I02-E08-025, the builder's call, **Approved (FND-102)**:
  - The controls are on the `DemoFeatureControls` port, a second port beside `DemoControls`, and
    reach each module's fake through demo hooks in `src/infrastructure/demo/`, bound in
    `src/composition/fakes/demo-features.providers.ts`. Each acts for the signed-in customer,
    and none uses up the "fail the next call" switch.
  - A control returns the module's own failure code, or Demo's own two: `demo.notInSampleData`
    when given something the sample data lacks, such as a stamp card, and `demo.nothingToActOn`
    when there is nothing to act on, such as no friend left to join.
  - The page shows a refusal in plain words, a sentence for each failure code from the text
    catalogue's `TEXT.demo.refusals`, with the code in brackets, such as "Start a membership
    failed. Nobody is signed in, or the session has ended (session.ended)." This holds for every
    control on the page. The sentences cover every code of the modules Demo acts on, which the
    compiler checks (`src/ui/demo/refusal-sentence.ts`), and the codes only the fakes have; any
    other code reads "The fake refused it".
  - Each control has an accessible name, a 48 px touch target, and works from the keyboard,
    which an end-to-end test checks at phone, tablet and desktop sizes. No automated
    accessibility audit (axe) runs, since the project has no such package.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (advances an order, or cancels it as support would),
  [Tracking](tracking.md) (moves the driver on), [Support](support.md) (sends a support reply now),
  [Account](account.md) (shows the last SMS code, ends the session), and [System](system.md) (the
  clock's speed, and reset through `FakeBackendData`); with the extended features, also
  [Payments](payments.md) (refuses the next card charge), [Credits](credits.md) (grants and
  expires credits), [Promotions](promotions.md) (adds codes and stamps),
  [Membership](membership.md) (starts and ends a membership), [Restaurants](restaurants.md)
  (warehouse stock, review replies, sample shops), [Group Orders](group-orders.md) (a friend
  joins and edits) and [Problem Reports](problem-reports.md) (reviews a report, grants goodwill),
  **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features),
  U200).
- **Used by:** no other module.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `DemoControls` | The controls above, on the fakes | `FakeDemoControls`: calls the Orders, Tracking, Support and Account fakes, and System's simulated clock and `FakeBackendData` | None: the module exists only with the fakes |
| `DemoFeatureControls` (Approved (FND-102)) | The extended features' controls | `FakeDemoFeatureControls`: calls the hooks of the extended features' fakes | None: the module exists only with the fakes |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class DemoControls {
    resetDemoData(): Promise<void>;
    clockSpeed(): ClockSpeed;
    setClockSpeed(speed: ClockSpeed): Promise<void>;
    ordersInProgress(): Promise<readonly IOrderSnapshot[]>;
    advanceOrder(orderId: OrderId): Promise<DemoOutcome>;
    placeSampleOrder(): Promise<DemoOutcome>; // session.ended when nobody is signed in
    cancelAsSupport(orderId: OrderId): Promise<DemoOutcome>;
    declineNextOrder(): Promise<DemoOutcome>;
    moveDriverOn(orderId: OrderId): Promise<DemoOutcome>;
    sendSupportReplyNow(): Promise<DemoOutcome>;
    lastSmsCode(): SignInCode | undefined;
    signInAsDemoCustomer(): Promise<DemoOutcome>;
    endSession(): Promise<DemoOutcome>;
    fillSampleCart(): Promise<DemoOutcome>;
    emptyCart(): Promise<DemoOutcome>;
    failNextCall(): void;
    isNextCallFailing(): boolean;
}
// DemoOutcome = Result<undefined, FailureCode>: done, or the failure of the module acted on.
```

The extended features' controls, as built in I02-E08-025 (Implemented; the builder's call,
**Approved (FND-102)**):

```ts
abstract class DemoFeatureControls {
    placeSampleOrderOf(kind: SampleOrderKind): Promise<DemoOutcome>; // combined, scheduled, pickup
    answerPart(orderId: OrderId, restaurantId: RestaurantId, isAccepted: boolean): Promise<DemoOutcome>;
    delayDelivery(orderId: OrderId, by: Duration): Promise<DemoOutcome>;
    raiseSoldOut(orderId: OrderId, lineIndex: Count): Promise<DemoOutcome>;
    markCollected(orderId: OrderId): Promise<DemoOutcome>;
    failIdCheck(orderId: OrderId): Promise<DemoOutcome>;
    parts(orderId: OrderId): Promise<readonly IDemoPart[]>;
    sendDriverMessage(orderId: OrderId, text: string): Promise<DemoOutcome>;
    refuseNextCharge(): Promise<DemoOutcome>;
    refundsOnTheWay(): Promise<readonly CardRefund[]>;
    arriveRefundNow(refundId: RefundId): Promise<DemoOutcome>; // payment.refundNotFound
    membership(): Promise<IMembershipSnapshot | undefined>;
    startMembership(): Promise<DemoOutcome>;
    endMembership(): Promise<DemoOutcome>;
    renewMembershipNow(): Promise<DemoOutcome>;
    creditGrants(): Promise<readonly CreditGrant[]>;
    expireCreditGrant(grantId: CreditGrantId): Promise<DemoOutcome>;
    grantGoodwill(amount: Money): Promise<DemoOutcome>;
    promoCodes(): readonly Promotion[];
    stampCards(): readonly Promotion[];
    addCodeToWallet(promotionId: PromotionId): Promise<DemoOutcome>;
    addStamp(promotionId: PromotionId): Promise<DemoOutcome>;
    areSampleShopsIncluded(): Promise<boolean>;
    includeSampleShops(isIncluded: boolean): Promise<DemoOutcome>;
    ubigoProducts(): readonly MenuItem[];
    warehouses(): Promise<readonly IDemoWarehouse[]>;
    setWarehouseStock(warehouseId: WarehouseId, productId: MenuItemId, quantity: Count): Promise<DemoOutcome>;
    reviews(): Promise<readonly Review[]>;
    replyToReview(reviewId: ReviewId, text: string): Promise<DemoOutcome>;
    hideReview(reviewId: ReviewId): Promise<DemoOutcome>;
    openGroupOrder(): Promise<GroupOrder | undefined>;
    friendJoins(): Promise<DemoOutcome>;
    friendAddsItem(): Promise<DemoOutcome>;
    friendChangesQuantity(lineKey: string, quantity: Count): Promise<DemoOutcome>;
    friendRemovesLine(lineKey: string): Promise<DemoOutcome>;
    reportsToReview(): Promise<readonly ProblemReport[]>;
    approveRefund(reportId: ProblemReportId, amount: Money): Promise<DemoOutcome>;
}
// Failure codes of Demo's own: demo.notInSampleData and demo.nothingToActOn.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/application-core/demo/` | The `DemoControls` and `DemoFeatureControls` ports, `DemoOutcome`, `DemoFailure` and `SampleOrderKind` | Implemented |
| `src/application/demo/` | `DemoService`: each control's use case, including signing the demo customer in before the sample order when nobody is; `DemoFeatureService` for the extended features' controls | Implemented |
| `src/infrastructure/demo/` | `FakeDemoControls`, `FakeDemoFeatureControls`, the demo hooks on the fakes of Orders, Tracking, Support, Account, Payments, Credits, Membership, Promotions, Restaurants, Group Orders and Problem Reports, and `DemoCartHooks` for the cart on the device | Implemented |
| `src/composition/fakes/demo-features.providers.ts` | Binds the extended features' demo hooks and `DemoFeatureControls` | Implemented |
| `src/composition/fakes/cart-demo-hooks.ts` | `CartDemoHooks`, which binds `DemoCartHooks` to the cart store | Implemented |
| `src/ui/demo/` | The demo controls page at `/demo`, with the extended features' section (`demo-features/`), and the component gallery at `/demo/components` | Implemented |
| `src/ui/system/text/demo-text.ts` | The demo page's words, one of the text catalogue's per-module files ([UI](../ui/README.md#accessibility-and-text)) | Implemented |
| `src/ui/shell/demo-badge/` | The shell's "Demo" badge | Implemented |
