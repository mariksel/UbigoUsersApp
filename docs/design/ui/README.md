# UI

Owns the app's shell and how customers move between its screens on phone, tablet and web. What each
screen shows is owned by its module page; colours, type, spacing and components are owned by the
[design system](design-system.md).

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Approved for the platforms and the mobile-first layout in
  [FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms), the stack in
  [FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style) and
  [FND-31](../decisions/project-foundation.md#fnd-31--package-versions), Chrome only for now in
  [FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now), the
  light theme in [FND-29](../decisions/project-foundation.md#fnd-29--theme), the text catalogue in
  [FND-10](../decisions/project-foundation.md#fnd-10--languages), and the key screens' mockups in
  [FND-23](../decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative),
  approved in [FND-36](../decisions/project-foundation.md#fnd-36--key-screen-mockups-approved).
  The breakpoints, navigation and routes below were the builder's call and are approved with the
  [mockups](mockups/README.md) at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)),
  with sign-in returning to checkout
  ([FND-38](../decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout))
  and the notifications list
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)). Planned: no source
  exists; the shell is built in the foundations initiative (I02)
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

## Current design

The UI is an Angular app in TypeScript, built with Vite, with hand-written components on Angular's
CDK and a light theme from CSS variables, as in DeliveriesSimulator
([FND-2](../decisions/project-foundation.md#fnd-2--stack-and-architecture-style),
[O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style),
[FND-29](../decisions/project-foundation.md#fnd-29--theme)). All its text comes from the text
catalogue ([FND-10](../decisions/project-foundation.md#fnd-10--languages)). It runs as a web app in
Chrome until I05 adds Capacitor for Android and iOS
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
[FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)); the
layout is the same in the browser and in the native shell.

The app is mobile first. On tablet and web it looks roughly like the tablet version
([FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms)).

## Breakpoints

**Approved (FND-44):**

| Layout | Width | Used on | Navigation |
|---|---|---|---|
| Phone | Under 600 px | Phones, narrow browser windows | Bottom navigation bar |
| Tablet | 600 px and over | Tablets, and the web | Side navigation on the left |

There is no third, desktop layout: from 1440 px the tablet layout stops growing and is centred, so
the web looks like a large tablet, as the [design system](design-system.md#breakpoints-and-layout)
sets it
([FND-1](../decisions/project-foundation.md#fnd-1--product-and-platforms)). Layouts switch on
width, not on the device, so a tablet in split screen gets the phone layout. Touch targets are at
least 48 px in both. The end-to-end tests run Chromium at a phone, a tablet and a desktop size
([FND-32](../decisions/project-foundation.md#fnd-32--supported-browsers-and-devices-for-now)) at
390 × 844, 1366 × 1024 and 1440 × 900; the tablet size is the mockups' tablet size
([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).

## Shell and navigation

**Approved (FND-44):**

- **Sections.** Four top-level sections: **Home** (discovery for the current address), **Search**,
  **Orders** (in progress and history), and **Profile** (account, addresses, notification
  settings, help, and the demo controls). Each is on the bottom bar on a phone and in the side
  navigation on a tablet, which also has a "Support chat" entry at the bottom
  ([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- **Current address.** Home's header shows the current address; tapping it opens the address picker
  ([Addresses](../modules/addresses.md)).
- **Notifications.** Home's header has a bell that opens the notifications list, with a marker
  while any notification is unread
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list),
  [Notifications](../modules/notifications.md)).
- **Cart.** The cart is not a section. When it has items, a "View cart" bar shows the restaurant,
  the item count and the items subtotal above the bottom bar on a phone
  ([REQ-CART-7](../requirements.md#cart)). On a tablet, the restaurant page
  shows the cart as a panel beside the menu. The cart page and the tablet panel show the items
  subtotal, the delivery fee and the total
  ([FND-39](../decisions/project-foundation.md#fnd-39--cart-totals)).
- **Order in progress.** While an order is in progress, a strip above the bottom bar (phone) or at
  the top of the content (tablet) shows its status and opens its tracking screen.
- **Detail screens.** A restaurant, checkout, tracking, the receipt and the chat open over their
  section with a back button; the bottom bar hides on checkout, tracking and chat on a phone, to
  give them the room.
- **Sheets.** An item's options open in a bottom sheet on a phone and a centred dialog on a tablet,
  built on the CDK.
- **Safe areas.** The shell keeps to the device's safe areas (notch, home indicator), which matters
  once Capacitor is added in I05
  ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

## Routes

Each section is on a lazy-loaded route, as in DeliveriesSimulator
([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). **Approved
(FND-44):**

| Route | Screen | Module | Needs sign-in |
|---|---|---|---|
| `/` | Home: discovery and categories | [Restaurants](../modules/restaurants.md) | No ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/search` | Search | [Restaurants](../modules/restaurants.md) | No ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/restaurants/:restaurantId` | Restaurant and menu | [Restaurants](../modules/restaurants.md) | No ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/addresses/pick` | Address picker with the map pin | [Addresses](../modules/addresses.md) | No ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/notifications` | Notifications list, opened from the bell ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)) | [Notifications](../modules/notifications.md) | No; the list is empty when signed out |
| `/cart` | Cart | [Cart](../modules/cart.md) | No ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/checkout` | Checkout | [Orders](../modules/orders.md) | To place the order ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/sign-in` | Phone number, SMS code, first and last name | [Account](../modules/account.md) | No |
| `/orders` | Orders in progress and history | [Orders](../modules/orders.md) | Yes |
| `/orders/:orderId` | Tracking while in progress; the receipt and rating after | [Tracking](../modules/tracking.md), [Orders](../modules/orders.md), [Ratings](../modules/ratings.md) | Yes |
| `/support`, `/support/:conversationId` | Support chat | [Support](../modules/support.md) | Yes |
| `/profile` | Profile, addresses, notification settings, help, sign out, delete account | [Account](../modules/account.md), [Addresses](../modules/addresses.md), [Notifications](../modules/notifications.md) | For the account parts |
| `/demo` | Demo controls | [Demo](../modules/demo.md) | No |

A route that needs sign-in sends a signed-out customer to `/sign-in` and back afterwards.

## Sign-in at checkout

A customer can set an address, browse and fill the cart without signing in; placing the order needs
sign-in by phone and SMS code
([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required),
[FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)).

**Approved (FND-44):**

1. A signed-out customer can open checkout and see the address, the price breakdown and cash on
   delivery ([FND-8](../decisions/project-foundation.md#fnd-8--payment)). The button reads "Sign in
   to place order".
2. It opens the sign-in flow over checkout: phone number, then the SMS code, which the fake shows
   as a banner
   ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)), then
   a first and last name for a new account
   ([REQ-SIGN-7](../requirements.md#sign-in-and-account)).
3. Verifying the code ("Verify and continue") returns to checkout with the cart and address kept
   ([FND-38](../decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout)).
   The addresses added before sign-in join the account ([Addresses](../modules/addresses.md),
   [REQ-ADDR-9](../requirements.md#delivery-address)).
4. The order is not placed automatically: the customer checks it and taps "Place order"
   ([FND-38](../decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout)).
5. Leaving sign-in returns to checkout, still signed out, with nothing lost.

## Notification banners

Push notifications appear as in-app banners for now
([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)).
**Approved (FND-44):** the shell has one banner area at the top, inside
the safe area, over every screen. It shows [Notifications](../modules/notifications.md)' banners
and the SMS code banner of [Account](../modules/account.md). One banner shows at a time, for 6
seconds, and can be swiped away; tapping it opens its order or chat. Banners are announced to
screen readers. Each notification also goes into the notifications list behind the bell
([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)).

## Demo controls

The developer controls of the fake backend belong to the [Demo](../modules/demo.md) module
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device),
[P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). **Approved
(FND-44):** they are on the `/demo` page, reached from Profile and from
a small "Demo" badge in the shell's corner, which also shows the clock's speed when it is not 1×.
On the tracking screen, a "Next step" button advances the order. All of them exist only while the
fakes are bound ([layers](../architecture/layers.md#composition-root)).

## Accessibility and text

All text comes from the text catalogue, in English
([FND-10](../decisions/project-foundation.md#fnd-10--languages)). **Approved (FND-44):** the app
aims at WCAG 2.2 AA: contrast from the design system's tokens, labels for
every control, keyboard use on the web, and text that grows with the system's font size.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/ui/styles.css` | The light theme's tokens as CSS variables, from the [design system](design-system.md) | Planned |
| `src/ui/shell/` | The shell: bottom bar or side navigation, the order-in-progress strip, the banner area, the demo badge | Planned |
| `src/ui/shell/routes.ts` | The sections, each on a lazy-loaded route | Planned |
| `src/ui/shell/layout.ts` | The phone and tablet layouts and their breakpoint, as tested functions | Planned |
| `src/ui/<module>/` | Each module's screens, listed on its page | Planned |
| `src/ui/test-setup.ts` | Sets up Angular's test environment for component tests | Planned |
