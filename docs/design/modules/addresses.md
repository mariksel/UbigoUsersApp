# Addresses

Owns where the customer's food goes: their saved delivery addresses, the current address, and
picking a location.

## Version and status

- **Design version:** `D0.2.1`.
- **Status:** The ports and fakes are Implemented in I02
  ([I02-E04-006](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-006-addresses-and-location-fake.md));
  the address picker and the profile's saved addresses are Implemented read-only in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-001](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-001-discovery-and-menu-screens.md),
  [I02-E06-004](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-004-account-support-and-notifications-screens.md));
  the use cases, the address form and the screens' actions are Planned for I03. The step is
  approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 2),
  the synthetic map in [FND-25](../decisions/project-foundation.md#fnd-25--maps) and the faked
  location in
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now); the
  module's boundary is approved in the [module map](README.md). The ports and fakes are built in
  the foundations initiative (I02), the screens and use cases in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [delivery address](../requirements.md#delivery-address).

- Setting the delivery address by the device's location or a pin on the map, and saving several
  addresses ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release)
  step 2).
- The current address, which discovery and checkout use.
- It leaves the map itself to [Maps](maps.md), and which restaurants deliver to the address to
  [Restaurants](restaurants.md).

## Key business rules

- An address can be set before signing in
  ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)).
- An address is in one of the 16 Albanian cities the backend accepts
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)).
- The location is picked on the synthetic map for now
  ([FND-25](../decisions/project-foundation.md#fnd-25--maps),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)); the
  fake device location gives a position on it.
- **Approved (FND-44):**
  - An address has a position (`GeoPoint`, in [System](system.md)), the city, the street, the
    building or house number, an optional floor and apartment, optional instructions for the
    driver, and an optional label such as Home or Work
    ([requirements](../requirements.md#delivery-address), REQ-ADDR-6).
  - A position outside the 16 cities is refused with a message that Ubigo does not deliver there
    yet (REQ-ADDR-5).
  - Addresses added before sign-in are kept on the device only. At sign-in they join the account
    (REQ-ADDR-9), except one the customer already has saved.
  - The current address is the last one chosen, kept on the device.
  - An address used by an order in progress can be edited or removed; the order keeps the copy it
    was placed with.
  - The fake device location grants permission and returns the position last picked on the
    synthetic map, or central Tirana at first
    ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)).
- **Approved (FND-53):**
  - An address's street is up to 100 characters; the building number, floor and apartment up to
    20 each; the instructions up to 300; the label up to 30. Central Tirana, for the fake device
    location, is Skanderbeg Square.
  - The failure codes are `address.streetMissing`, `address.numberMissing`, `address.tooLong`,
    `address.outsideCities`, `address.notFound` and `address.signInRequired` (the saved addresses
    need sign-in; before it they stay on the device), and `location.denied` and
    `location.unavailable` for the device's location. They keep the names the code uses
    ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  - Adding a saved address carries an `idempotencyKey`, and the addresses added before sign-in
    join the account in one call, `joinAddresses`, each place once.
- Until the customer chooses a delivery address, Home, search, the restaurant page and the cart
  use the device's location, named by the map (in the fake, central Tirana by Skanderbeg
  Square); checkout still asks for a full address
  ([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).
  `CurrentAddress`, in `src/ui/addresses/`, gives the current address, or the place at the
  device's location before one is chosen, or nothing when neither is known; the shell asks it
  for those screens ([UI](../ui/README.md#delivery-place)).
- **Approved (FND-53)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  - The profile's saved addresses are a section in `src/ui/addresses/profile-addresses/`, which
    the profile route gives the profile page
    ([UI](../ui/README.md#parts-from-other-modules)), since Account may not use Addresses. It
    shows only for a signed-in customer.
  - An address's floor is shown as the customer typed it, such as "2nd floor", after the label
    and the apartment.
- Leave at the door remembers the last choice for each saved address, and an order to it starts
  with that choice
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U176,
  U209). The address keeps no field for it: [Orders](orders.md)' `leaveAtDoorDefault(address)`
  reads the choice of the latest delivery to the same place. Implemented in the fake; the
  checkout using it is for I03.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Maps](maps.md) (the location picked on the map), and [System](system.md).
- **Used by:** [Orders](orders.md) (the delivery address).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `AddressesApi` | The backend's saved addresses: list, add, update, remove | `FakeAddressesApi`, in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| `CurrentAddressStore` | The current address and the addresses added before sign-in, on the device | `IndexedDbCurrentAddressStore` | The same; it is device data |
| `DeviceLocation` | The device's position and the permission to read it | `FakeDeviceLocation`: a position on the synthetic map ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Decided in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) |

The port names and fakes are **Approved (FND-44)**. The ports' methods, as built in I02
(Implemented):

```ts
abstract class AddressesApi {
    listAddresses(): Promise<Result<List<SavedAddress>, ListAddressesFailure>>;
    addAddress(
        address: Address,
        idempotencyKey: IdempotencyKey,
    ): Promise<Result<SavedAddress, SaveAddressFailure>>;
    updateAddress(id: AddressId, address: Address): Promise<Result<SavedAddress, EditAddressFailure>>;
    removeAddress(id: AddressId): Promise<Result<null, RemoveAddressFailure>>;
    joinAddresses(addresses: List<Address>): Promise<Result<List<SavedAddress>, SaveAddressFailure>>;
}
abstract class CurrentAddressStore {
    readDeviceAddresses(): Promise<IDeviceAddresses>; // current, addedBeforeSignIn
    setCurrent(address: SavedAddress): Promise<void>;
    keepBeforeSignIn(address: SavedAddress): Promise<void>;
    forgetBeforeSignIn(id: AddressId): Promise<void>;
    forgetAllBeforeSignIn(): Promise<void>;
}
abstract class DeviceLocation {
    requestPermission(): Promise<LocationPermission>; // granted or denied
    currentPosition(): Promise<Result<GeoPoint, LocationFailure>>;
}
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/addresses/` | The address, the saved address and its ID, and the checks | Implemented |
| `src/application-core/addresses/` | The `AddressesApi`, `CurrentAddressStore` and `DeviceLocation` ports, and their failure codes | Implemented |
| `src/application/addresses/` | Use cases: set the current address, save, edit and remove addresses, use the device's location | Planned for I03 |
| `src/infrastructure/addresses/` | `FakeAddressesApi`, `IndexedDbCurrentAddressStore`, `FakeDeviceLocation`, the joining rules, and their persisted records | Implemented |
| `src/ui/addresses/` | Read-only: the address picker with the map pin at `/addresses/pick`, the profile's saved-addresses section, `profile-addresses/`, and `CurrentAddress`. The address form comes in I03 | Implemented read-only; actions and the form Planned for I03 |
| `src/ui/system/text/addresses-text.ts` | The address screens' words, one of the text catalogue's per-module files | Implemented |
