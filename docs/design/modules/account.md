# Account

Owns who the customer is: signing up and in by phone and SMS code, the session, the profile,
signing out, and deleting the account.

## Version and status

- **Design version:** `D0.2.2`.
- **Status:** The ports and fakes are Implemented in I02
  ([I02-E04-004](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-004-account-fake.md));
  the sign-in screen and the profile are Implemented read-only in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-004](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-004-account-support-and-notifications-screens.md));
  the use cases, and the screens' actions, are Planned for I03. The sign-in method is approved in
  [FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method) and when it is
  required in [FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required); the
  module's boundary is approved in the [module map](README.md). The ports and fakes are built in
  the foundations initiative (I02), the screens and use cases in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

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
  - With the extended features, deleting is refused while an order is in progress, and the app
    first warns that remaining credits and the membership will be lost. On deletion the
    membership is cancelled at once and saved cards and credits are deleted; gift card codes
    already bought stay valid for whoever holds them
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U191). The
    favourites, group orders, problem reports and driver chats are erased through their own
    deletion hooks, as built in I02-E08; the hooks for credits, the membership and saved cards
    are **Planned**.
  - The name can be changed; the phone number cannot (REQ-PROF-1, REQ-PROF-2).
  - The profile shows no language setting, since English is the only language
    ([FND-10](../decisions/project-foundation.md#fnd-10--languages)).
- **Approved (FND-53):** the failure codes are `signIn.resendTooSoon`,
  `signIn.noCodeSent`, `signIn.wrongCode`, `signIn.codeExpired` and `signIn.tooManyTries` for
  sign-in; `signInCode.invalid` for a code that is not 6 digits; `name.firstMissing`,
  `name.lastMissing` and `name.tooLong` for a name; `session.ended` when no one is signed in or the
  session has ended; and `account.orderActive` for deleting the account while an order is active.
  They keep the names the code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  A code used up by wrong tries, or past its lifetime, is refused even when right.
- **Approved (FND-53):** the fake SMS inbox keeps only the last message, in memory, for
  Demo to show again; the banner says "Demo SMS · simulated". Each other fake that keeps data
  about a customer erases it when the account is deleted, through a deletion hook the
  composition root gives `FakeProfileApi`; the Orders fake keeps the orders, as the rule above
  says. The hooks are asked in the order Orders, Addresses, Ratings, Support: first whether an
  order is active, then to erase. Ratings does not use Account, so the composition root joins it
  through an adapter, `RatingsDeletionHook` in `src/composition/fakes/ratings.providers.ts`.
- **Approved (FND-53)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)):
  - The sign-in screen's step comes from its address, so each step can be previewed:
    `/sign-in` shows the phone step and `/sign-in?step=code&phone=…` the code step for that
    number. Sending the number and verifying the code are shown but do nothing until I03.
  - The profile has no mockup. It is built from the design system's cards and list rows: the
    customer's name and number, the saved addresses, the notification settings, help, sign out
    and delete account (shown but inactive), and the link to the demo page.
  - The saved addresses and the notification settings are sections from Addresses and
    Notifications, which the profile route gives the profile page
    ([UI](../ui/README.md#parts-from-other-modules)), since Account may use neither.
  - The sign-in prompt, `src/ui/account/sign-in-prompt/`, tells a signed-out customer why they
    need to sign in and has a button to sign in. The profile and the support chat show it until
    the sign-in guard comes in I03.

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

The port names and fakes are **Approved (FND-44)**. The ports' methods, as built in I02
(Implemented):

```ts
abstract class AuthApi {
    requestCode(phoneNumber: PhoneNumber): Promise<Result<ICodeRequest, RequestCodeFailure>>;
    verifyCode(
        phoneNumber: PhoneNumber,
        code: SignInCode,
    ): Promise<Result<ISignIn, VerifyCodeFailure>>;
    signOut(): Promise<Result<null, SignOutFailure>>;
}
abstract class ProfileApi {
    readProfile(): Promise<Result<Profile, ProfileFailure>>;
    rename(name: PersonName): Promise<Result<Profile, ProfileFailure>>;
    deleteAccount(): Promise<Result<null, DeleteAccountFailure>>;
}
abstract class SessionStore {
    readSession(): Promise<Session | null>;
    saveSession(session: Session): Promise<void>;
    clearSession(): Promise<void>;
}
abstract class SmsInbox {
    watch(listener: (message: ISmsMessage) => void): ISubscription; // System's; .stop()
    lastMessage(): ISmsMessage | undefined;
}
// ICodeRequest: phoneNumber, sentAt, expiresAt, canResendAt.
// ISignIn: session, profile, isNewCustomer.
// ISmsMessage: phoneNumber, code, receivedAt, isSimulated.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/account/` | The customer's ID, the person name, the profile, the session and the sign-in code as immutable values | Implemented |
| `src/application-core/account/` | The `AuthApi`, `ProfileApi`, `SmsInbox` and `SessionStore` ports, and their failure codes | Implemented |
| `src/application/account/` | Use cases: request a code, verify it, update the profile, sign out, delete the account; the session service | Planned for I03 |
| `src/infrastructure/account/` | `FakeAuthApi`, `FakeProfileApi`, `FakeSmsInbox`, `IndexedDbSessionStore`, the code rules, the account-deletion hook, and their persisted records | Implemented |
| `src/ui/account/` | Read-only: the sign-in screen's phone and code steps, the profile with its link to the demo controls and its slot for other modules' sections (`profile-sections.ts`), and the shared sign-in prompt. The first and last name step comes in I03 | Implemented read-only; actions and the name step Planned for I03 |
| `src/ui/system/text/account-text.ts` | The sign-in and profile screens' words, one of the text catalogue's per-module files | Implemented |
