# Demo

Owns the developer controls of the fake backend: resetting the demo data, moving an order on, and
the clock's speed.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. Reset of the demo data is approved in
  [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device),
  and the developer controls to advance an order are in the approved fake-backend epic of
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives); the other
  controls are Approved (FND-44). Built in the foundations initiative (I02)
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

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
  backend epic).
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
    ([UI](../ui/README.md#demo-controls)).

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

The port name and fake are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/application-core/demo/` | The `DemoControls` port | Planned |
| `src/application/demo/` | Use cases: each control | Planned |
| `src/infrastructure/demo/` | `FakeDemoControls` | Planned |
| `src/ui/demo/` | The demo controls page and the shell's "Demo" badge | Planned |
