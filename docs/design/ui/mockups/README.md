# Key screen mockups

Owns the static mockups of the key screens that the design initiative must produce
([FND-23]): home, restaurant and menu, cart and checkout, and order tracking, each on phone and
tablet. The tokens and components they use are owned by the
[design system](../design-system.md).

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Approved at the I01 stage gate on 2026-12-03 ([FND-36]), with the changes of
  [FND-37] to [FND-41] applied. Nothing is Implemented; the screens are built in I03.
- **Open them:** [index.html](index.html) lists every screen with its screenshots;
  [components.html](components.html) shows every token and component.

## How the mockups are made

- One self-contained HTML file per screen. Each file is responsive like the app will be: the
  phone layout below 600 px, the tablet layout from 600 px. Shared styles are
  [tokens.css](tokens.css) (the design tokens) and [components.css](components.css) (mockup
  component styles that use only the tokens).
- Poppins ([FND-13]) is loaded from Google Fonts in the mockups only. The logo is read from
  [../../brand/](../../brand/ubigo-logo.svg).
- Restaurants, dishes, the order number and the phone number are fictional. Food images are
  flat SVG illustrations drawn for these mockups; there are no photos and no real brands.
  Street names are real Tirana streets, used only as labels.
- The map is a drawn street grid, not map tiles ([FND-25]).
- Screenshots were rendered with Playwright in Chromium: phone at 390×844 CSS px (2× pixel
  density), tablet at 1366×1024. `-phone-full` files show the whole scrolling phone page.
- Tablet size: 1366×1024 landscape, because web uses the tablet layout ([FND-1]) and is
  landscape, and landscape shows the side panels that make the tablet layout differ from the
  phone. It is also the end-to-end tests' tablet size. **Approved ([FND-44]).**

## Sample order used throughout

Pizzeria Vesa; 2× Pepperoni pizza (Medium · 30 cm, Extra mozzarella) at 1,300 ALL each and
1× Caesar salad at 650 ALL; items 3,250 ALL, delivery fee 150 ALL, total 3,400 ALL, paid in
cash ([FND-8]). Delivered to Rruga Myslym Shyri 24, Tirana.

## Screens

### Home — discover

[home.html](home.html) ·
[phone](screenshots/home-phone.png) ·
[phone, full page](screenshots/home-phone-full.png) ·
[tablet](screenshots/home-tablet.png)

- Browsing works without signing in; the tablet header has a "Sign in" button ([FND-14]).
- Phone header: logo, delivery address with a chevron to change it, and the notifications bell,
  which opens the notifications list ([FND-40]); search below.
- Illustrated category tiles; "Quick to your door" row; "All restaurants" grid (one column on
  phone, three on tablet) with time, public rating ([FND-37]), cuisine and delivery fee in ALL.
- Closed restaurants sit in a "Closed now" section, greyed, with the next opening time.
- Phone bottom navigation: Home, Search, Orders, Profile. Tablet side navigation: the same
  items plus "Support chat" ([FND-17]).

### Restaurant and menu

[restaurant.html](restaurant.html) ·
[phone](screenshots/restaurant-phone.png) ·
[phone, full page](screenshots/restaurant-phone-full.png) ·
[tablet](screenshots/restaurant-tablet.png)

- Large image, name, cuisine, open-until line, and three fact tiles: rating, delivery time,
  delivery fee.
- Sticky menu-category tabs; item rows with a two-line description, price, image and add button;
  a green count badge for items already in the cart.
- Phone: a fixed cart bar with count and subtotal. Tablet: the order panel stays on the right
  with lines, steppers, totals and "Go to checkout"; the menu uses two columns.

### Item options sheet

[item-options.html](item-options.html) ·
[phone](screenshots/item-options-phone.png) ·
[tablet](screenshots/item-options-tablet.png)

- Bottom sheet on phone, centred dialog on tablet.
- A required single-choice group (Size) and an optional multi-choice group (Extras, up to 3),
  each with extra prices.
- Footer: quantity stepper and "Add to cart" with the live price.

### Cart

[cart.html](cart.html) ·
[phone](screenshots/cart-phone.png) ·
[phone, full page](screenshots/cart-phone-full.png) ·
[tablet](screenshots/cart-tablet.png)

- One restaurant per cart; each line shows the chosen options, the line price and a stepper.
- "Add more items" returns to the menu; a note for the restaurant applies to the whole order.
- Summary: items, delivery fee, total ([FND-39]), and a reminder that payment is cash on
  delivery ([FND-8]).

### Checkout, signed out

[checkout.html](checkout.html) ·
[phone](screenshots/checkout-phone.png) ·
[phone, full page](screenshots/checkout-phone-full.png) ·
[tablet](screenshots/checkout-tablet.png)

- Delivery address with a small synthetic map, delivery time as an estimate, payment as the
  single fixed option "Cash on delivery" with the amount to have ready ([FND-8]).
- Order summary; a notice that signing in is needed to place the order, and the main button reads
  "Sign in to place order" ([FND-14]).

### Sign in at checkout — phone number

[sign-in-phone.html](sign-in-phone.html) ·
[phone](screenshots/sign-in-phone-phone.png) ·
[tablet](screenshots/sign-in-phone-tablet.png)

- Sheet over checkout: phone number with a fixed `+355` prefix, "Send code" ([FND-9],
  [FND-11]).

### Sign in at checkout — SMS code

[sign-in-code.html](sign-in-code.html) ·
[phone](screenshots/sign-in-code-phone.png) ·
[tablet](screenshots/sign-in-code-tablet.png)

- Six code boxes, a resend timer counting down from 0:30 ([FND-44]), and "Verify and continue",
  which signs in and returns to checkout; the customer then taps "Place order" ([FND-38]).
- The fake SMS is shown as an in-app banner marked "Demo SMS · simulated" ([FND-27]).

### Tracking — waiting for the restaurant

[tracking-waiting.html](tracking-waiting.html) ·
[phone](screenshots/tracking-waiting-phone.png) ·
[phone, full page](screenshots/tracking-waiting-phone-full.png) ·
[tablet](screenshots/tracking-waiting-tablet.png)

- Map with the restaurant, the customer and a dotted planned route; no driver yet ([FND-41]).
- Status: "Waiting for the restaurant", with the five-step stepper (placed, accept, preparing,
  on the way, delivered) ([FND-15]).
- "Cancel order" is shown only in this state, with the rule written under it ([FND-16]).
- "Chat with support" is the only contact option; there is no call button and no driver or
  restaurant contact ([FND-17]).

### Tracking — on the way

[tracking.html](tracking.html) ·
[phone](screenshots/tracking-phone.png) ·
[phone, full page](screenshots/tracking-phone-full.png) ·
[tablet](screenshots/tracking-tablet.png)

- Synthetic map with the driver in orange, the remaining route in green and the travelled part
  dotted ([FND-25]).
- Headline arrival time and minutes left; the acceptance step shows the preparation time
  ([FND-15]).
- No cancel button; a notice says the order can no longer be cancelled in the app and points to
  support chat ([FND-16], [FND-17]).
- A notification banner, "Your order is on the way", stands in for a push notification
  ([FND-27]).
- Phone: the map fills the top and a panel slides over it. Tablet: map in the middle, status in
  the right panel.

### Component gallery

[components.html](components.html) ·
[phone](screenshots/components-phone.png) ·
[tablet](screenshots/components-tablet.png)

Colour tokens with contrast ratios, the logo, the type scale, and every core component of the
[design system](../design-system.md#core-components), including the support chat bubbles and
the declined-order banner, which no key screen shows.

## Builder's calls shown in these mockups

Approved at the I01 stage gate ([FND-36], [FND-44]), as amended by [FND-37] to [FND-41]:

- Public restaurant ratings on cards and the restaurant page ([FND-37]).
- The "Quick to your door" row and the "Closed now" section, where closed menus can be read but
  not ordered from.
- A notifications bell on the home header, opening the notifications list ([FND-40]).
- Bottom navigation only on the four top-level tabs; pushed screens hide it.
- An order-level note for the restaurant in the cart, not a note per item.
- Delivery time shown as an estimate only; no scheduled delivery.
- Address details line (apartment and floor) under the street address.
- Sign-in as a sheet over checkout, in two steps; verifying returns to checkout ([FND-38]).
- Order numbers written `UB-4821`.
- Tracking states and their wording; the five-step stepper; the "Support" button over the map.

## Not mocked here

The declined-order screen, order history, receipt, rating, profile, addresses, search results and
the support chat screen are designed inside their feature epics ([FND-23]).

[FND-1]: ../../decisions/project-foundation.md#fnd-1--product-and-platforms
[FND-8]: ../../decisions/project-foundation.md#fnd-8--payment
[FND-9]: ../../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method
[FND-11]: ../../decisions/project-foundation.md#fnd-11--launch-market
[FND-13]: ../../decisions/project-foundation.md#fnd-13--font
[FND-14]: ../../decisions/project-foundation.md#fnd-14--when-sign-in-is-required
[FND-15]: ../../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines
[FND-16]: ../../decisions/project-foundation.md#fnd-16--customer-cancellation
[FND-17]: ../../decisions/project-foundation.md#fnd-17--contact-and-support
[FND-23]: ../../decisions/project-foundation.md#fnd-23--visual-design-in-the-design-initiative
[FND-25]: ../../decisions/project-foundation.md#fnd-25--maps
[FND-27]: ../../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now
[FND-36]: ../../decisions/project-foundation.md#fnd-36--key-screen-mockups-approved
[FND-37]: ../../decisions/project-foundation.md#fnd-37--public-restaurant-ratings
[FND-38]: ../../decisions/project-foundation.md#fnd-38--sign-in-at-checkout-returns-to-checkout
[FND-39]: ../../decisions/project-foundation.md#fnd-39--cart-totals
[FND-40]: ../../decisions/project-foundation.md#fnd-40--notifications-list
[FND-41]: ../../decisions/project-foundation.md#fnd-41--driver-not-courier
[FND-44]: ../../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate
