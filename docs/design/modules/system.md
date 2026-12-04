# System

Owns what every module shares: identity, money, time, validation, results, text, the Albanian
basics, and the fake backend's storage and reset.

## Version and status

- **Design version:** `D0.2.1`.
- **Status:** Implemented in the foundations initiative (I02), before any feature
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)), in
  [I02-E02](../../backlogs/I02-foundations/I02-E02-architecture-skeleton/I02-E02-architecture-skeleton-backlog.md)
  and the fake backend's engine in
  [I02-E04](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-fake-backend-backlog.md).
  The shared basics follow DeliveriesSimulator's System
  module ([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style),
  [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)) and the
  market in [FND-11](../decisions/project-foundation.md#fnd-11--launch-market); the module's
  boundary is approved in the [module map](README.md). Details first settled in the I02 code were
  the builder's call and are marked **Approved (FND-53)**: the user approved them at the I02 stage
  gate ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

System holds the types and abstractions every other module uses, so that no layer's root holds a
file of its own. Each kind of thing is a submodule, a folder inside `system/` in each layer, as in
DeliveriesSimulator. It knows no other module.

| Submodule | Holds | Source |
|---|---|---|
| `ids` | `BrandedId` and its checked creator, and the IDs more than one module names: `OrderId`, `RestaurantId`, which Orders, Cart and Ratings name besides Restaurants, and `IdempotencyKey`, which Addresses, Orders and Support send with their commands; those modules keep no copies of their own | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style), [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions) |
| `money` | `Money`, an amount in Albanian Lek (ALL), its sums, and its format, `1,300 ALL` ([design system](../ui/design-system.md#prices-numbers-and-times)) | [FND-8](../decisions/project-foundation.md#fnd-8--payment), [FND-11](../decisions/project-foundation.md#fnd-11--launch-market) |
| `time` | Moments (`Instant`), durations, weekdays, reading a moment in Europe/Tirane, the `Clock` and `Scheduler` ports, and the clock's speeds (`ClockSpeed`: 1×, 2×, 5×, 10×, 30×) | [FND-11](../decisions/project-foundation.md#fnd-11--launch-market) |
| `subscription` | `ISubscription`, a listener being called back that `stop()` ends, which every `watch` method returns, and so do the fake backend's `afterReset` and the simulated clock's `onChange`; the one such type, in a single file, `src/application-core/system/subscription.ts` | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `randomness` | The `RandomSource` port | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `validation` | The checks for a bug (`refuse`, `required`, `unreachable`), and the checks of input | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `results` | Typed results for expected failures, with a dotted code, and `NetworkFailure` (`network.unavailable`), which every backend port can return | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style), [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions) |
| `math` | Branded counts, fractions and other numbers, and the small helpers that make them | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `classes` | `FieldsOf<T>`, the fields a Domain class's `create` takes, and a deep-freeze helper for tests | [O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style) |
| `text` | The text catalogue: every piece of UI text in one place, in English; in UI only | [FND-10](../decisions/project-foundation.md#fnd-10--languages) |
| `albania` | Albanian phone numbers with +355, and the 16 cities the backend accepts; the dummy numbers of the sample data and the tests, joined from parts (`dummy-phone-numbers.ts`) | [FND-11](../decisions/project-foundation.md#fnd-11--launch-market), [FND-104](../decisions/project-foundation.md#fnd-104--dummy-phone-and-card-numbers-are-joined-from-parts) |
| `places` | `GeoPoint`, a latitude and longitude, and the straight-line distance between two | **Approved (FND-44)** |
| `fake-backend` | The fake backend's two IndexedDB databases, `ubigo-fake-backend` and `ubigo-device`, the registry each module's fake adds its stores and sample data to, reset, and the switch that makes the next backend call fail. The rating tally moved to [Restaurants](restaurants.md) in I02 ([module map](README.md#dependency-graph)) | [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device); the shape is **Approved (FND-44)** |

## Key business rules

- Prices are in ALL only; there is no other currency
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)). **Approved (FND-44):** an
  amount is a whole number of lek, as the cash a customer pays; the
  backend's representation is checked in I04. It is shown as whole lek with comma thousands and
  "ALL", such as `1,300 ALL`, as the
  [design system](../ui/design-system.md#prices-numbers-and-times) sets it
  (**Approved (FND-44)**).
- A phone number is an Albanian number with the +355 prefix
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)). The rules for which
  national numbers are valid (for example mobile numbers only) are **Approved (FND-44):** mobile
  numbers, `+355 6x xxx xxxx`, since the number receives an SMS code
  ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)). It is kept as
  `+3556xxxxxxxx` and shown as `+355 6x xxx xxxx`.
- **Approved (FND-53):** a typed number is accepted with the country code in any usual
  form (`+355`, `00355` or `355`), with the national trunk `0`, or with nothing before the `6`;
  spaces, dashes, dots and brackets between digits are ignored. After that it must be `6` and 8
  more digits. Anything else is refused as `phoneNumber.invalid`.
- A city is one of the 16 Albanian cities the backend accepts
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)); the list was copied from
  Ubigo.BackendV0's `AlbaniaCity` on 2026-12-03, with the backend's spelling, such as `Durrës`.
- **Approved (FND-53):** a city's name matches ignoring case and spaces around it, as the
  backend does, but not accents: `durrës` matches and `Durres` does not. A name outside the 16 is
  refused as `city.unknown`. The failure codes keep the names the code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- Times are shown in Europe/Tirane and stored as ISO-8601 UTC, as the backend does
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market),
  [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).
- All UI text comes from the text catalogue, not from templates, so another language can be added
  later. This is the builder's call recorded in
  [FND-10](../decisions/project-foundation.md#fnd-10--languages).
- Expected failures are typed results; exceptions are bugs
  ([layers](../architecture/layers.md#validation-and-errors)). **Approved (FND-53):** the
  codes System defines are `phoneNumber.invalid`, `city.unknown` and `network.unavailable`.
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

The port names and fakes are **Approved (FND-44)**. Tests bind `ManualClock`, `ManualScheduler`
and `FixedRandomSource`, which sit beside their ports in Application.Core as `*.testing.ts` files,
since the architecture check forbids core tests from importing Infrastructure.

The ports' methods, as built in I02 (Implemented):

```ts
abstract class Clock {
    now(): Instant;
}
abstract class Scheduler {
    wakeAt(at: Instant, wake: () => void): IWakeUp; // IWakeUp.cancel()
}
abstract class RandomSource {
    nextFraction(): Fraction; // from 0 up to, not including, 1
    // Worked out from nextFraction, not abstract:
    wholeBelow(limit: Count): Count;
    digits(length: Count): string;
    newId<TKind extends string>(kind: TKind): BrandedId<TKind>; // a version 4 UUID
}
abstract class FakeBackendData {
    reset(): Promise<void>;
    failNextCall(): void;
    isNextCallFailing(): boolean;
    wasResetForUnreadableData(): boolean;
}
```

`IndexedDbFakeBackendData` adds what only the fakes use, not on the port: `store(definition)`
to register a store and get its handle, `write(changes)` for changes to several stores in one
transaction, `takeNetworkFailure()`, which each backend fake asks before answering, and
`afterReset(listener)`, which a fake that keeps anything in memory, such as the simulated clock,
listens to, and which returns an `ISubscription`. A stored record is read back only when
`isStoredObject` finds a plain object; it accepts plain objects made in any realm, as
fake-indexeddb's copies under jsdom are, and refuses arrays, dates, maps and class instances.
The simulated clock and the stored-data timestamps read the device's time through
`DeviceTime` in Infrastructure, never in the core.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/system/ids/`, `money/`, `time/`, `validation/`, `results/`, `albania/`, `places/`, `math/`, `classes/` | The shared value types and checks | Implemented |
| `src/application-core/system/time/`, `randomness/`, `fake-backend/`, `subscription.ts` | The `Clock`, `Scheduler`, `RandomSource` and `FakeBackendData` ports, `ClockSpeed`, and `ISubscription` | Implemented |
| `src/application-core/system/time/manual-clock.testing.ts`, `manual-scheduler.testing.ts`, `randomness/fixed-random-source.testing.ts` | The manual clock and scheduler and the fixed random sequence for tests | Implemented |
| `src/ui/system/app-reload.ts` | `AppReload`, which loads the app again from the start, as after a demo reset; the composition root binds it to the browser's reload | Implemented |
| `src/ui/system/text/` | The text catalogue (`text.ts`), the formats of money, times and phone numbers for screens (`format.ts`), and the test that finds text written into templates | Implemented |
| `src/ui/system/components/` | The design system's core components ([design system](../ui/design-system.md#core-components)) | Implemented |
| `src/infrastructure/system/time/` | `SimulatedClock`, `SimulatedScheduler`, the stored clock anchor, `DeviceTime` and the ISO-8601 helpers | Implemented |
| `src/infrastructure/system/randomness/` | `SeededRandomSource` | Implemented |
| `src/infrastructure/system/fake-backend/` | `IndexedDbFakeBackendData`: both IndexedDB databases, the store registry and handles, seeding, the migration chain, reset and the fail-next-call switch, with the shared IndexedDB helpers ([persistence](../data/persistence.md)) | Implemented |
