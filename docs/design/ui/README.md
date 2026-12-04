# UI

Owns the app's shell and how customers move between its screens on phone, tablet and web. What each
screen shows is owned by its module page; colours, type, spacing and components are owned by the
[design system](design-system.md).

## Version and status

- **Design version:** `D0.2.2`.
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
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list)). The shell, the
  routes, the design tokens, the core components and the text catalogue are Implemented in the
  foundations initiative (I02)
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives),
  [I02-E03](../../backlogs/I02-foundations/I02-E03-app-shell-and-design-system/I02-E03-app-shell-and-design-system-backlog.md)).
  Every key screen is built read-only on its route, with live fake data, in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-read-only-key-screens-backlog.md));
  I03 adds the actions to them. With no address chosen, the screens browse at the device's
  location
  ([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).
  Details first settled in the I02 code were the builder's call and are marked
  **Approved (FND-53)**: the user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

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
  ([Addresses](../modules/addresses.md)). Until one is chosen, it shows the place at the device's
  location ([below](#delivery-place)).
- **Notifications.** Home's header has a bell that opens the notifications list, with a marker
  while any notification is unread
  ([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list),
  [Notifications](../modules/notifications.md)). **Approved (FND-53):** as built in I02,
  the bell has no marker, since Home is Restaurants' and Restaurants may not use Notifications;
  moving the marker into the shell was the other choice.
- **Cart.** The cart is not a section. When it has items, a "View cart" bar shows the restaurant,
  the item count and the items subtotal above the bottom bar on a phone
  ([REQ-CART-7](../requirements.md#cart)). On a tablet, the restaurant page
  shows the cart as a panel beside the menu. The cart page and the tablet panel show the items
  subtotal, the delivery fee and the total
  ([FND-39](../decisions/project-foundation.md#fnd-39--cart-totals)). **Approved (FND-53):** the
  read-only restaurant page of I02 has no tablet cart panel yet
  ([Restaurants](../modules/restaurants.md#key-business-rules)).
- **Order in progress.** While an order is in progress, a strip above the bottom bar (phone) or at
  the top of the content (tablet) shows its status and opens its tracking screen. The shell's
  `App` starts Orders' `OrderStripFeed` as the app opens, so the strip shows on any screen
  without an order screen being visited first; starting it again does nothing.
- **Detail screens.** A restaurant, checkout, tracking, the receipt and the chat open over their
  section with a back button. On a phone the bottom bar shows on the four top-level sections only,
  and every screen opened over them hides it to give itself the room, as the approved mockups
  ([FND-36](../decisions/project-foundation.md#fnd-36--key-screen-mockups-approved))
  and the [design system](design-system.md#breakpoints-and-layout) show. The order-in-progress
  strip sits above the bottom bar, so on a phone it shows where the bar does.
- **Sheets.** An item's options open in a bottom sheet on a phone and a centred dialog on a tablet,
  built on the CDK.
- **Safe areas.** The shell keeps to the device's safe areas (notch, home indicator), which matters
  once Capacitor is added in I05
  ([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)).

## Delivery place

Until the customer chooses a delivery address, Home, search, the restaurant page and the cart use
the device's location, named by the map, and Home's header shows that place; checkout still asks
for a full address. The shell resolves the place for these screens, since Restaurants and Cart may
not use Addresses
([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).

**Approved (FND-53):** the routes of `/`, `/search`, `/restaurants/:restaurantId` and
`/cart` resolve it with `resolveDeliveryPlace`, in `src/ui/shell/delivery-place.ts`, and give it
to the page as its `place` input, in the shape Restaurants defines (`ICurrentDeliveryPlace`: the
position, the city and the header's line). It asks Addresses' `CurrentAddress` for the current
address, or the place at the device's location; the place is `null` when neither is known. So
the cart can show a fee before the customer has a full address.

## Parts from other modules

**Approved (FND-53):** a screen that shows a part drawn by a module it may not use gets
that part from its route, which may use both. The screen declares a slot, and the route binds it
to loaders that each load the part's component in its own chunk when first shown:

- Orders' order page shows Tracking's tracking panel for an order in progress and Ratings'
  rating form for a delivered one, through `OrderParts`, in
  `src/ui/orders/order-page/order-parts.ts` ([Orders](../modules/orders.md#key-business-rules)).
- Account's profile shows Addresses' saved addresses and Notifications' settings as sections,
  through `PROFILE_SECTIONS`, in `src/ui/account/profile-page/profile-sections.ts`
  ([Account](../modules/account.md#key-business-rules)).

## Read-only screens

Every key screen is on its route in I02 with the real components and live fake data; browsing
works, and the actions are shown but come alive in I03
([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)).
The Demo page's preview controls put the fakes into states the screens can show
([Demo](../modules/demo.md#key-business-rules)). **Approved (FND-53):**

- The screens read the ports themselves and shape what they show with pure, tested view
  functions; application services come with I03's use cases. The one exception is Support's
  `SupportConversations`, which lists the customer's chats
  ([Support](../modules/support.md#key-business-rules)).
- The profile, the support chat and the notifications list have no mockup; they are built from
  the design system's cards and list rows.
- Until the sign-in guard comes in I03, the profile and the support chat show a signed-out
  customer Account's sign-in prompt, `src/ui/account/sign-in-prompt/`, and the orders screens
  say in their own words that sign-in is needed.
- Where each screen differs from its approved mockup is on its module page.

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
| `/cart` | Cart: the tab's title is "Cart" and the page's heading "Your cart" | [Cart](../modules/cart.md) | No ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/checkout` | Checkout | [Orders](../modules/orders.md) | To place the order ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)) |
| `/sign-in` | Phone number, SMS code, first and last name; `/sign-in?step=code&phone=…` shows the code step. **Approved (FND-53)** | [Account](../modules/account.md) | No |
| `/orders` | Orders in progress and history | [Orders](../modules/orders.md) | Yes |
| `/orders/:orderId` | Tracking while in progress; the receipt and rating after | [Tracking](../modules/tracking.md), [Orders](../modules/orders.md), [Ratings](../modules/ratings.md) | Yes |
| `/support`, `/support/:conversationId` | Support chat | [Support](../modules/support.md) | Yes |
| `/profile` | Profile, addresses, notification settings, help, sign out, delete account | [Account](../modules/account.md), [Addresses](../modules/addresses.md), [Notifications](../modules/notifications.md) | For the account parts |
| `/demo` | Demo controls | [Demo](../modules/demo.md) | No |
| `/demo/components` | The design system's component gallery, for developers, with no map, since Demo may not use Maps. **Approved (FND-53)** | [Demo](../modules/demo.md) | No |

A route that needs sign-in sends a signed-out customer to `/sign-in` and back afterwards. The
routes and their read-only screens are Implemented in I02
([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations));
the sign-in guard is added in I03, and until then the screens that need sign-in tell a
signed-out customer to sign in ([above](#read-only-screens)). The routes to Home, search, a
restaurant and the cart resolve the [delivery place](#delivery-place); the routes to an order
and to the profile bind the
[parts from other modules](#parts-from-other-modules). An unknown address shows a not-found page.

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

As built in I02, the banner feed (`src/ui/shell/banner-feed.ts`) fills the banner area, and
`src/ui/shell/banners.ts` words each banner from the text catalogue, as the mockups word them,
such as "Pizzeria Vesa accepted your order" with "Ready in about 20 min.", red for a declined
order. **Approved (FND-53):**

- The banners take turns in this order: first the notice that the demo data was reset because it
  could not be read, then the Demo SMS code, then the notifications.
- The reset notice and the SMS code banner stay until they are tapped or dismissed, not 6
  seconds, so the code can be read and typed; neither opens anything.
- What the screen in view shows is worked out from its route, `/orders/:id` or `/support/:id`, so
  no banner is raised about the order or chat already open.

## Demo controls

The developer controls of the fake backend belong to the [Demo](../modules/demo.md) module
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device),
[P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). **Approved
(FND-44):** they are on the `/demo` page, reached from Profile and from
a small "Demo" badge in the shell's corner, which also shows the clock's speed when it is not 1×.
On the tracking screen, a "Next step" button advances the order. All of them exist only while the
fakes are bound ([layers](../architecture/layers.md#composition-root)). The `/demo` page, the
badge and the Profile link are Implemented in I02; the read-only tracking screen of I02 has no
"Next step" button yet, which comes in I03.

**Approved (FND-53):** the badge never covers the bottom bar, the order strip over it or
a screen's cart or action bar. On a phone screen with the bottom bar, it sits on top of the bar
and the strip, whatever their height; on a phone screen without it, it sits in the corner above
the cart and action bars; on a tablet, in the bottom corner. `shellView` in
`src/ui/shell/layout.ts` picks the place.

## Accessibility and text

All text comes from the text catalogue, in English
([FND-10](../decisions/project-foundation.md#fnd-10--languages)). The catalogue,
`src/ui/system/text/text.ts`, holds the shell's and the components' words, the Demo page's
(`demo`), and the words of the banners and the order screens: `orders.status`,
`orders.declineReason` and `orders.cancelledBy`, `notifications`, `sms`, `demoDataReset` and
`profile`. The `orders` words are keyed by the text of Orders' codes, since the catalogue's
System folder may not use Orders; `src/ui/orders/order-text.spec.ts` checks that the keys match
the codes. **Approved (FND-53):** an order the customer cancelled reads "Cancelled by
you", beside the approved "Cancelled by support". **Approved (FND-53):** each module's
screens keep their words in a file of their own beside `text.ts`, such as `cart-text.ts`,
`checkout-text.ts`, `order-screens-text.ts`, `restaurants-text.ts`, `addresses-text.ts`,
`account-text.ts`, `support-text.ts`, `notification-list-text.ts` and `demo-text.ts`; `TEXT`
gathers them under one key each, such as `TEXT.cart`. **Approved (FND-44):** the app
aims at WCAG 2.2 AA: contrast from the design system's tokens, labels for
every control, keyboard use on the web, and text that grows with the system's font size.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/ui/styles.css` | The light theme's tokens as CSS variables, from the [design system](design-system.md), and the Poppins font faces | Implemented |
| `src/ui/shell/` | The shell: `app/`, `bottom-nav/`, `side-nav/`, `order-strip/`, the banner area, `demo-badge/`, `not-found-page/`, and `placeholder-page/` for screens not built yet, which shows the screen's title and any content put under it | Implemented |
| `src/ui/shell/banner-feed.ts`, `banners.ts` | The banner feed and the banners' words, as above | Implemented |
| `src/ui/shell/routes.ts`, `paths.ts` | The routes of the table above, each lazy-loaded, and their paths, with `orderLink` and `conversationLink` for an order's or a chat's screen; the routes bind the order page's and the profile's [parts from other modules](#parts-from-other-modules) | Implemented |
| `src/ui/shell/delivery-place.ts` | `resolveDeliveryPlace`, the [delivery place](#delivery-place) for Home, search, a restaurant and the cart | Implemented |
| `src/ui/shell/sections.ts` | The four top-level sections and the side navigation's support chat entry | Implemented |
| `src/ui/shell/layout.ts` | The phone and tablet layouts, their breakpoint, and where the bottom bar, the order strip and the demo badge show, as tested functions | Implemented |
| `src/ui/shell/shell-slots.ts` | The places the shell keeps for the features: the banner, the order strip and the demo badge | Implemented |
| `src/ui/system/components/` | The design system's core components, and `flow-page.css`, shared by the flow screens ([design system](design-system.md#core-components)) | Implemented |
| `src/ui/system/text/` | The text catalogue, `text.ts`, with each module's screens' words in a file of its own; the formats for screens; and the check that templates hold no literal text | Implemented |
| `src/ui/system/app-reload.ts` | `AppReload`, which the Demo page asks to load the app again after a reset | Implemented |
| `src/ui/maps/` | The map view, `<app-map-view>` ([Maps](../modules/maps.md)) | Implemented |
| `src/ui/<module>/` | Each module's screens and their view functions, listed on its page; read-only until I03 adds the actions | Implemented read-only; actions Planned for I03 |
| `src/ui/account/sign-in-prompt/` | The sign-in prompt the screens that need sign-in show a signed-out customer | Implemented |
| `src/ui/test-setup.ts` | Sets up Angular's test environment for component tests | Implemented |
| `public/fonts/poppins/`, `public/brand/` | The bundled Poppins files and the logos, served as they are | Implemented |
| `public/favicon.svg` | The browser's tab icon, linked from `index.html` ([design system](design-system.md#brand-assets)) | Implemented |
| `public/illustrations/` | The flat food illustrations, one SVG per key ([design system](design-system.md#icons-and-imagery)) | Implemented |
