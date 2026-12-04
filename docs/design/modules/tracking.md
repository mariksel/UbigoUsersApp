# Tracking

Owns what the customer watches while the order is on its way: its live status, the driver on the
map, and the estimated arrival.

## Version and status

- **Design version:** `D0.2.1`.
- **Status:** The port and its fake with the simulated driver are Implemented in I02
  ([I02-E04-009](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-009-tracking-fake-with-driver-movement.md));
  the tracking screen, read-only, is Implemented in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-003](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-003-orders-and-tracking-screens.md));
  the use case and the screen's actions are Planned for I03. The step is approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 7),
  with the live driver map on the synthetic map of
  [FND-25](../decisions/project-foundation.md#fnd-25--maps); the module's boundary is approved in
  the [module map](README.md). The port and its fake, with the simulated driver, are built in the
  foundations initiative (I02), the screens in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [order tracking](../requirements.md#order-tracking).

- The tracking screen of an order in progress: its status from [Orders](orders.md), the driver's
  position on the map, and the estimated arrival
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 7).
- It leaves the statuses and their rules to [Orders](orders.md), the map to [Maps](maps.md), and
  the notifications to [Notifications](notifications.md).

## Key business rules

- The live driver is shown on the synthetic map for now
  ([FND-25](../decisions/project-foundation.md#fnd-25--maps)).
- There is no button to call the driver or the restaurant; help is the support chat
  ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- The backend keeps the driver's location private today
  ([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0),
  [P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)), so the
  customer's view of it is defined by the fake first and designed with the backend in I04
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
- **Approved (FND-44):**
  - The driver's live position and the delivery address are on the map while the order is on the
    way ([requirements](../requirements.md#order-tracking), REQ-TRK-5). The driver is also shown
    from when one is assigned, while the restaurant prepares the order. Before that, the map shows
    the restaurant and the address.
  - The driver is shown by first name and vehicle (a scooter), with no phone number.
  - The estimated arrival is a time of day, worked out by the backend from the preparation time and
    the route, and updated as the driver moves.
  - Positions arrive every few seconds; between them, the screen moves the driver smoothly.
- **Approved (FND-53):**
  - In the fake, the estimated arrival is the time of the order's delivered step, planned when
    it is placed. It changes only when Demo advances the order or moves the driver on, since the
    simulated driver keeps to the plan. It is `null` once the order has ended.
  - A watched order gets a new position at most every 2 seconds of real time while the driver
    rides, and an update at each of its steps.
  - Moving the driver on is refused as `tracking.noDriverRiding` when no driver is riding; reading
    an order passes Orders' `order.notFound` and Account's `session.ended` through. They keep the
    names the code uses
    ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- **Approved (FND-53)**, the read-only tracking screen of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  - The screen is Tracking's tracking panel, which Orders' order page shows for an order in
    progress through `OrderParts`, bound by the route
    ([UI](../ui/README.md#parts-from-other-modules)), since Orders may not use Tracking.
  - Until the order is delivered, the Delivered step shows "Expected around" with the arrival
    time, also while the order waits for the restaurant, a detail the mockups do not draw.
  - Not built yet, where the mockups or this page show it: the smooth movement between
    positions, so the driver jumps about every 2 seconds; the dotted route already travelled;
    and Demo's "Next step" button ([UI](../ui/README.md#demo-controls)). The cancel button is
    shown but does nothing until I03.
- **A delivery from several restaurants**, Implemented in the fake for I02-E08-012 and
  I02-E08-013; the screen comes in I03:
  - The tracked order lists its stops: those on the route in the order the driver visits them,
    then those dropped. Each stop has its restaurant, its place, its part's status (waiting,
    preparing, picked up, declined or cancelled) and when its food is planned to be ready; an
    order from one restaurant has one stop. A Ubigo warehouse stop has neither, `null`, as its
    products ride with the delivery and only restaurant parts show statuses (U217)
    ([FND-62](../decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)).
  - The fake's driver rides to each stop in turn, waits at one only until its food is ready, then
    rides to the address, with one arrival time
    ([FND-56](../decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
    Updates come at every step of every stop, as for one restaurant.
  - Demo's advancing and moving the driver on still follow an order's single-restaurant steps,
    so they do not yet move a combined delivery's driver through its stops.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (the order and its timeline), [Maps](maps.md) (positions and
  routes), and [System](system.md).
- **Used by:** [Demo](demo.md) (moves the driver on).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `TrackingApi` | The backend's live view of an order: driver, position, route, estimated arrival | `FakeTrackingApi`: works out the driver's position along the synthetic route from the order's timeline and the clock ([fake backend](../integrations/fake-backend.md#driver-movement)) | Designed and written in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); how positions arrive live (the backend has a SignalR hub for drivers, [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)) is decided then |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class TrackingApi {
    trackOrder(orderId: OrderId): Promise<Result<TrackedOrder, TrackOrderFailure>>;
    watchOrder(orderId: OrderId, listener: (tracked: TrackedOrder) => void): ISubscription;
}
// TrackedOrder: orderId, status, driver (first name and vehicle, or null), driverPhase,
// driverPosition, restaurantPosition, deliveryPosition, routeAhead, stops (TrackedStop:
// restaurantId, restaurantName, position, status, readyAt; status and readyAt are null for a
// Ubigo warehouse stop), estimatedArrivalAt, asOf.
// TrackOrderFailure = ReadOrderFailure.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/tracking/` | The tracked order: driver, vehicle, the driver's phase and position, its stops, estimated arrival | Implemented |
| `src/application-core/tracking/` | The `TrackingApi` port and its failure code | Implemented |
| `src/application/tracking/` | Use case: watch an order | Planned for I03 |
| `src/infrastructure/tracking/` | `FakeTrackingApi`, the driver's route and movement rules, the movement through several stops (`stop-movement.ts`, `tracked-stops.ts`), and `MapRidePlanner` and `MapRoutePlanner`, which serve the Orders fakes' `RidePlanner` and `RoutePlanner` | Implemented |
| `src/ui/tracking/` | The tracking panel, `tracking-panel/`: status steps, the map with the driver, the arrival estimate, cancel and help; the order page under `src/ui/orders/order-page/` loads it through `OrderParts` | Implemented read-only; actions Planned for I03 |
