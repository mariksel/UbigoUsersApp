# Demo

Owns the developer controls of the fake backend: resetting the demo data, moving an order on, and
the clock's speed.

## Version and status

- **Design version:** `D0.2.2`.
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
  sign in as the demo customer, +355 69 000 0001, with no SMS code; place the mockups' sample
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

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (advances an order, or cancels it as support would),
  [Tracking](tracking.md) (moves the driver on), [Support](support.md) (sends a support reply now),
  [Account](account.md) (shows the last SMS code, ends the session), and [System](system.md) (the
  clock's speed, and reset through `FakeBackendData`).
- **Used by:** no other module.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `DemoControls` | The controls above, on the fakes | `FakeDemoControls`: calls the Orders, Tracking, Support and Account fakes, and System's simulated clock and `FakeBackendData` | None: the module exists only with the fakes |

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

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/application-core/demo/` | The `DemoControls` port and `DemoOutcome` | Implemented |
| `src/application/demo/` | `DemoService`: each control's use case, including signing the demo customer in before the sample order when nobody is | Implemented |
| `src/infrastructure/demo/` | `FakeDemoControls`, the demo hooks on the Orders, Tracking, Support and Account fakes, and `DemoCartHooks` for the cart on the device | Implemented |
| `src/composition/fakes/cart-demo-hooks.ts` | `CartDemoHooks`, which binds `DemoCartHooks` to the cart store | Implemented |
| `src/ui/demo/` | The demo controls page at `/demo`, and the component gallery at `/demo/components` | Implemented |
| `src/ui/system/text/demo-text.ts` | The demo page's words, one of the text catalogue's per-module files ([UI](../ui/README.md#accessibility-and-text)) | Implemented |
| `src/ui/shell/demo-badge/` | The shell's "Demo" badge | Implemented |
