# Account

Owns who the customer is: signing up and in by phone and SMS code, the session, the profile,
signing out, and deleting the account.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The sign-in method is approved in
  [FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method) and when it is
  required in [FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required); the
  module's boundary is approved in the [module map](README.md). The ports and fakes are built in
  the foundations initiative (I02), the screens and use cases in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

## Current and approved responsibilities

Serves [sign-in and account](../requirements.md#sign-in-and-account) and
[profile](../requirements.md#profile).

- Sign-up and sign-in with a phone number and a one-time SMS code; the phone number is the
  customer's identity
  ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)).
- The session: who is signed in, kept on the device across restarts, and signing out.
- The profile: the customer's details, and deleting the account
  ([FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope),
  [P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 9).
- It leaves saved addresses to [Addresses](addresses.md), order history to [Orders](orders.md), and
  help to [Support](support.md).

## Key business rules

- Sign-up and sign-in use the phone number and a one-time SMS code only; no email and password, no
  Google, no Apple ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)).
- The number is Albanian, with +355
  ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)).
- A customer can browse and fill the cart without signing in; signing in is required to place an
  order ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)).
- The SMS code is shown on screen by the fake, as a banner
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)).
- Signing in from checkout returns the customer to checkout, who then taps "Place order" again;
  signing in never places the order
  ([FND-38](../decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout),
  [REQ-SIGN-3](../requirements.md#sign-in-and-account)).
- **Approved (FND-44):**
  - Sign-up and sign-in are one flow: a number not yet known creates an account once its code is
    verified.
  - A new customer gives a first name and last name once, after the first code is verified, so
    the driver and support can address them
    ([requirements](../requirements.md#sign-in-and-account), REQ-SIGN-7).
  - A code has 6 digits, is valid for 5 minutes, allows 3 wrong tries, and can be sent again after
    30 seconds, as the sign-in mockup's timer shows.
  - The session stays until the customer signs out or deletes the account. The fake never expires
    it; a [Demo](demo.md) control ends it to test signing in again.
  - Deleting the account asks for confirmation and is refused while an order is active. It signs
    the customer out and removes their profile, addresses and chat from the device
    ([requirements](../requirements.md#profile), REQ-PROF-7), and their ratings too; past orders
    stay as the restaurant's records.
  - The name can be changed; the phone number cannot (REQ-PROF-1, REQ-PROF-2).
  - The profile shows no language setting, since English is the only language
    ([FND-10](../decisions/project-foundation.md#fnd-10--languages)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [System](system.md) only.
- **Used by:** [Orders](orders.md) (the customer who orders), [Support](support.md) (the signed-in
  customer), and [Demo](demo.md) (shows the last SMS code, ends the session).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `AuthApi` | The backend's sign-in: send a code to a number, verify it, sign out | `FakeAuthApi`: makes a code from the `RandomSource`, "sends" it to `SmsInbox`, and keeps the account in IndexedDB | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); the backend's sign-in today is email and password for staff and drivers ([FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method), [O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)) |
| `ProfileApi` | The backend's customer profile: read, update, delete | `FakeProfileApi`, in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |
| `SmsInbox` | The phone receiving the SMS code | `FakeSmsInbox`: shows the code on screen as a banner ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)) | Decided in I05 ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now), [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)); it may do nothing, the customer reading the SMS |
| `SessionStore` | Keeping the session on the device | `IndexedDbSessionStore` | A secure native store may replace it in I05 ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)) |

The port names and fakes are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/account/` | The customer, the profile and the session as immutable values | Planned |
| `src/application-core/account/` | The `AuthApi`, `ProfileApi`, `SmsInbox` and `SessionStore` ports | Planned |
| `src/application/account/` | Use cases: request a code, verify it, update the profile, sign out, delete the account; the session service | Planned |
| `src/infrastructure/account/` | `FakeAuthApi`, `FakeProfileApi`, `FakeSmsInbox`, `IndexedDbSessionStore`, and their persisted records | Planned |
| `src/ui/account/` | The sign-in flow (phone number, code, first and last name) and the profile pages | Planned |
