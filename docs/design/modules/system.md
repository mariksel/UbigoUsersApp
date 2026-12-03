# System

Owns what every module shares: identity, money, time, validation, results, text, the Albanian
basics, and the fake backend's storage and reset.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The shared basics follow DeliveriesSimulator's System
  module ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style),
  [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)) and the
  market in [FND-11](../decisions/project-foundation.md#fnd-11--launch-market); the module's
  boundary is approved in the [module map](README.md). It is built in the foundations initiative
  (I02), before any feature
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

## Current and approved responsibilities

System holds the types and abstractions every other module uses, so that no layer's root holds a
file of its own. Each kind of thing is a submodule, a folder inside `system/` in each layer, as in
DeliveriesSimulator. It knows no other module.

| Submodule | Holds | Source |
|---|---|---|
| `ids` | Branded IDs, such as `OrderId` and `RestaurantId`, made by creators that check them | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `money` | `Money`, an amount in Albanian Lek (ALL), and its sums | [FND-8](../decisions/project-foundation.md#fnd-8--payment), [FND-11](../decisions/project-foundation.md#fnd-11--launch-market) |
| `time` | Moments, durations, the `Clock` and `Scheduler` ports, and formatting in Europe/Tirane | [FND-11](../decisions/project-foundation.md#fnd-11--launch-market) |
| `randomness` | The `RandomSource` port | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `validation` | The checks for a bug, and the checks of input | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `results` | Typed results for expected failures, with a dotted code | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style), [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions) |
| `text` | The text catalogue: every piece of UI text in one place, in English; in UI only | [FND-10](../decisions/project-foundation.md#fnd-10--languages) |
| `albania` | Albanian phone numbers with +355, and the 16 cities the backend accepts | [FND-11](../decisions/project-foundation.md#fnd-11--launch-market) |
| `places` | `GeoPoint`, a latitude and longitude, and the straight-line distance between two | **Approved (FND-44)** |
| `fake-backend` | The fake backend's IndexedDB database, the registry each module's fake adds its stores and sample data to, reset, the switch that makes the next backend call fail, and each restaurant's rating tally, which the Ratings fake adds to and the Restaurants fake reads ([module map](README.md#dependency-graph)) | [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device), [FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings); the shape is **Approved (FND-44)** |

## Key business rules

- Prices are in ALL only; there is no other currency
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)). **Approved (FND-44):** an
  amount is a whole number of lek, as the cash a customer pays; the
  backend's representation is checked in I04.
- A phone number is an Albanian number with the +355 prefix
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)). The rules for which
  national numbers are valid (for example mobile numbers only) are **Approved (FND-44):** mobile
  numbers, `+355 6x xxx xxxx`, since the number receives an SMS code
  ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)).
- A city is one of the 16 Albanian cities the backend accepts
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)); the list is copied from
  Ubigo.BackendV0 when the module is built.
- Times are shown in Europe/Tirane and stored as ISO-8601 UTC, as the backend does
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market),
  [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).
- All UI text comes from the text catalogue, not from templates, so another language can be added
  later. This is the builder's call recorded in
  [FND-10](../decisions/project-foundation.md#fnd-10--languages).
- Expected failures are typed results; exceptions are bugs
  ([layers](../architecture/layers.md#validation-and-errors)).
- **Approved (FND-44):** the whole app reads the time from the `Clock`
  port and waits through the `Scheduler` port, never from the device directly. With the fakes, both
  are simulated and their speed is set by [Demo](demo.md); in tests, a manual clock is used
  ([layers](../architecture/layers.md#how-the-fakes-behave-like-a-server)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** no other module.
- **Used by:** every module.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `Clock` | The current time | `SimulatedClock`: device time from a stored anchor, at a chosen speed, which Demo can change | The device clock, once the real backend owns progress (I04) |
| `Scheduler` | Waking code when a moment comes | `SimulatedScheduler`: wakes waiters at simulated moments | Browser timers (I04) |
| `RandomSource` | Randomness, for SMS codes and IDs | `SeededRandomSource` | The same, or the platform's crypto source; tests bind a fixed sequence |
| `FakeBackendData` | The fake backend's whole state, with reset | `IndexedDbFakeBackendData` ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) | None: it exists only with the fakes |

The port names and fakes are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/system/ids/`, `money/`, `time/`, `validation/`, `results/`, `albania/`, `places/` | The shared value types and checks | Planned |
| `src/application-core/system/time/`, `randomness/`, `fake-backend/` | The `Clock`, `Scheduler`, `RandomSource` and `FakeBackendData` ports | Planned |
| `src/ui/system/text/` | The text catalogue, and the words for each typed result's code | Planned |
| `src/infrastructure/system/time/`, `randomness/` | The simulated clock and scheduler, and the seeded random source | Planned |
| `src/infrastructure/system/fake-backend/` | The fake backend's IndexedDB database, store registry and reset | Planned |
| `src/infrastructure/system/storage/` | Shared IndexedDB helpers and the persisted-record migrations ([persistence](../data/persistence.md)) | Planned |
| `src/infrastructure/system/time/manual-clock.testing.ts` | The manual clock and fixed random sequence for tests | Planned |
