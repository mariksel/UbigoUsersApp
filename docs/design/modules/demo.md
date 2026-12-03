# Demo

Owns the developer controls of the fake backend: resetting the demo data, moving an order on, and
the clock's speed.

## Version and status

- **Design version:** `D0.2.0`.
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
  Built in the foundations initiative (I02)
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details
  first settled in the I02 code are marked **Proposed (builder's call)**, pending the I02 stage
  gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).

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
    ([UI](../ui/README.md#demo-controls)). The profile, a placeholder until I03, already links
    to `/demo`.
- **Proposed (builder's call):**
  - The "decline the next order" request is kept in memory only: a reset, or closing and
    reopening the app, forgets it.
  - The order controls act on the signed-in customer's orders in progress, which the page lists,
    newest first. A control that cannot act returns the module's own failure code, such as
    `order.nothingToAdvance`, `order.cannotCancel` or `tracking.noDriverRiding`, and the page
    shows it.
  - The controls reach the Orders, Tracking, Support and Account fakes through demo hooks, abstract
    classes in `src/infrastructure/demo/` that the composition root binds to those fakes, for
    controls the backend's API does not have. No hook asks the "fail the next call" switch, so a
    control never uses up a failure meant for the screens.
  - The design system's component gallery is a developer page at `/demo/components`. It shows
    no map, since Demo may not use Maps; whether to add a Demo ──> Maps edge, move the gallery
    to the shell, or leave it without a map is open at the I02 stage gate.
  - After a reset, the page goes to Home and loads the app again (`AppReload`), so nothing the
    app held in memory, such as the session or the cart, outlives the reset.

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
    cancelAsSupport(orderId: OrderId): Promise<DemoOutcome>;
    declineNextOrder(): Promise<DemoOutcome>;
    moveDriverOn(orderId: OrderId): Promise<DemoOutcome>;
    sendSupportReplyNow(): Promise<DemoOutcome>;
    lastSmsCode(): SignInCode | undefined;
    endSession(): Promise<DemoOutcome>;
    failNextCall(): void;
    isNextCallFailing(): boolean;
}
// DemoOutcome = Result<undefined, FailureCode>: done, or the failure of the module acted on.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/application-core/demo/` | The `DemoControls` port and `DemoOutcome` | Implemented |
| `src/application/demo/` | `DemoService`: each control's use case | Implemented |
| `src/infrastructure/demo/` | `FakeDemoControls`, and the demo hooks on the Orders, Tracking, Support and Account fakes | Implemented |
| `src/ui/demo/` | The demo controls page at `/demo`, and the component gallery at `/demo/components` | Implemented |
| `src/ui/shell/demo-badge/` | The shell's "Demo" badge | Implemented |
