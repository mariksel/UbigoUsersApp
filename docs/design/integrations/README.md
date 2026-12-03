# Integrations

Owns the app's boundaries with outside services: which services there are, the port each is reached
through, the fake that stands in for it now, and when the real one is decided. How the fakes behave
is designed in [fake backend](fake-backend.md).

## Version and status

- **Design version:** `D0.2.0`.
- **Status:** Approved: every outside service is a port with a fake until its real provider is
  chosen in I05
  ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)); the
  backend integration is designed when I04 starts
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations));
  native work, Capacitor included, is in I05
  ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).
  The port and fake names are **Approved (FND-44)**. Implemented: every port and fake below was
  built in the foundations initiative (I02)
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)), and each
  module page gives its port's methods.

## Integration map

No real integration exists, and none is added before I04. Each outside service is an abstract-class
port in Application.Core with a fake in Infrastructure
([layers](../architecture/layers.md#ports-to-outside-services)). No native plugin or third-party
SDK is added before I05
([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
[FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

| Outside service | Port | Module | Fake now | Real one decided |
|---|---|---|---|---|
| Backend: sign-in | `AuthApi` | [Account](../modules/account.md) | `FakeAuthApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: profile | `ProfileApi` | [Account](../modules/account.md) | `FakeProfileApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: saved addresses | `AddressesApi` | [Addresses](../modules/addresses.md) | `FakeAddressesApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: restaurants and menus | `RestaurantsApi` | [Restaurants](../modules/restaurants.md) | `FakeRestaurantsApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: orders | `OrdersApi` | [Orders](../modules/orders.md) | `FakeOrdersApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: order tracking | `TrackingApi` | [Tracking](../modules/tracking.md) | `FakeTrackingApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: ratings | `RatingsApi` | [Ratings](../modules/ratings.md) | `FakeRatingsApi` | I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| Backend: support chat | `SupportChatApi` | [Support](../modules/support.md) | `FakeSupportChatApi` | I04 for the API ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support), [FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); live chat delivery in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |
| SMS codes | `SmsInbox` | [Account](../modules/account.md) | `FakeSmsInbox`: the code on screen | I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |
| Push notifications | `PushNotifications` | [Notifications](../modules/notifications.md) | `FakePushNotifications`: in-app banners | I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |
| Device location | `DeviceLocation` | [Addresses](../modules/addresses.md) | `FakeDeviceLocation`: picked on the synthetic map | I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |
| Maps | `MapProvider`, and `MapView` in UI | [Maps](../modules/maps.md) | `SyntheticMapProvider`, `SyntheticMapView` | I05 ([FND-25](../decisions/project-foundation.md#fnd-25--maps), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)) |

Device-only ports, such as `SessionStore`, `CartStore`, `CurrentAddressStore`,
`NotificationSettingsStore` and `NotificationListStore`, and System's `Clock`, `Scheduler`,
`RandomSource` and `FakeBackendData`, are not outside services; they are listed on their
modules' pages and in [persistence](../data/persistence.md). Neither is the Demo module's
`DemoControls`, which exists only with the fakes.

Every port and fake is bound in `src/composition/`: `fake-backend.providers.ts` gathers one
providers file per module from `src/composition/fakes/`. Two abstract classes that only the fakes
use live in Infrastructure rather than Application.Core, since no real adapter will implement
them: the Orders fake's `RidePlanner`, which Tracking's `MapRidePlanner` serves, and the demo
hooks of [Demo](../modules/demo.md).

## The backend

The backend is Ubigo.BackendV0, which is unfinished
([FND-3](../decisions/project-foundation.md#fnd-3--backend-and-independence-from-it)) and has no
customer app, customer accounts or customer API in its approved V0 scope
([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0),
[FND-5](../decisions/project-foundation.md#fnd-5--who-the-app-is-for)). The fakes therefore define
the customer API's behaviour first. No contract is written for the backend team now; the
integration is designed when I04 starts
([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).

**Approved (FND-44):** where it costs nothing, the ports follow the
backend's conventions ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), so
I04 has less to map: camelCase names, times as ISO-8601 UTC, a GUID `idempotencyKey` on each
command, paged results for lists such as order history, and failures with dotted codes. The app's
own types still use names, not the backend's numeric enums; the HTTP adapters map between them in
I04. The backend's sign-in today is email and password for staff and drivers, with JWTs, and its
pushes go through FCM ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions));
customer sign-in by phone and SMS code
([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)) is new to it.

## Failure contract

Every port returns typed results, never throws for an expected failure
([layers](../architecture/layers.md#validation-and-errors)). **Approved (FND-44):** each port's
results include the failures its real service could give, so the
screens for them are built now:

- **No connection or no answer:** `network.unavailable`. The fakes give it only when
  [Demo](../modules/demo.md) asks them to fail the next call.
- **Not signed in, or the session ended:** `session.ended`; the app sends the customer to sign
  in.
- **Refused by a rule:** a code per rule, such as `signIn.wrongCode`, `order.cannotCancel` or
  `restaurant.closed`.

**Approved
([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)):**
the code's names replace the `auth.signedOut` and `auth.codeInvalid` that I01 gave as examples.
Each module page lists the codes its port returns, as **Proposed (builder's call)**.
- **A device permission refused** (location, notifications): a typed result each port names; the
  fakes always grant.

## Implementation status

- **Implemented in I02:** every port above and its fake
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives),
  [I02-E04](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-fake-backend-backlog.md)).
- **Planned in I04:** HTTP adapters for the backend ports, designed with the backend
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
  Each gets its own page here then.
- **Planned in I05:** Capacitor, and the real SMS, push, location, map and chat delivery choices
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
  [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)),
  each with its own page.
- **Undecided:** which real provider each service other than the backend uses, chosen in I05
  ([FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)); how a
  build chooses between fakes and real adapters, decided in I04
  ([layers](../architecture/layers.md#composition-root)); and where the session is kept securely
  once Capacitor is added in I05 ([persistence](../data/persistence.md)). See
  [open decisions](../governance/open-decisions.md).
