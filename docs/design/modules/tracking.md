# Tracking

Owns what the customer watches while the order is on its way: its live status, the driver on the
map, and the estimated arrival.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The step is approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 7),
  with the live driver map on the synthetic map of
  [FND-25](../decisions/project-foundation.md#fnd-25--maps); the module's boundary is approved in
  the [module map](README.md). The port and its fake, with the simulated driver, are built in the
  foundations initiative (I02), the screens in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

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

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Orders](orders.md) (the order and its timeline), [Maps](maps.md) (positions and
  routes), and [System](system.md).
- **Used by:** [Demo](demo.md) (moves the driver on).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `TrackingApi` | The backend's live view of an order: driver, position, route, estimated arrival | `FakeTrackingApi`: works out the driver's position along the synthetic route from the order's timeline and the clock ([fake backend](../integrations/fake-backend.md#driver-movement)) | Designed and written in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); how positions arrive live (the backend has a SignalR hub for drivers, [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)) is decided then |

The port name and fake are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/tracking/` | The tracked order: driver, position, estimated arrival | Planned |
| `src/application-core/tracking/` | The `TrackingApi` port | Planned |
| `src/application/tracking/` | Use case: watch an order | Planned |
| `src/infrastructure/tracking/` | `FakeTrackingApi` and the driver movement rules | Planned |
| `src/ui/tracking/` | The tracking screen: status steps, the map, the arrival estimate, cancel and help | Planned |
