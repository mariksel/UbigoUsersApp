# Requirements

Owns what the Ubigo Users App must do for a customer in the first release, step by step through
the customer journey. How each requirement is built belongs in the linked module, UI, and
integration pages.

## Version and status

- **Design version:** `D0.2.0`.
- **Status:** Drafted on 2026-12-03 in
  [I01-E01 — Requirements and decisions](../backlogs/I01-design-and-requirements/I01-E01-requirements-and-decisions/I01-E01-requirements-and-decisions-backlog.md).
  Approved at the I01 stage gate on 2026-12-03
  ([FND-44](decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)),
  as amended by FND-37 to FND-41, by FND-46 and FND-47 for the demo controls, and by FND-52 for
  browsing before an address is chosen. The foundations initiative (I02) Implemented the fakes
  and the demo controls behind REQ-DEMO, and the key screens read-only (FND-50); the customer's
  actions on them come in I03.
- **Evidence:** Each requirement cites the record it comes from in the
  [project foundation decisions](decisions/project-foundation.md) (FND-n Approved, O-n Observed,
  P-n proposals). A requirement that was the builder's call is marked **Approved (FND-44)**: the
  user approved it at the I01 stage gate. What is still open is on the
  [open decisions](governance/open-decisions.md) page. The module pages say what is Implemented.

The journey is the nine steps of P-1, all in the first release (FND-7), and follows what
food-delivery apps such as Wolt, Uber Eats and DoorDash do (FND-6), within the limits of every
approved decision. The record cited is authoritative; where this page and a record differ, the
record wins.

## Sign-in and account

1. **REQ-SIGN-1** — A customer can set an address, browse restaurants and menus, and fill the
   cart without signing in. (FND-14)
2. **REQ-SIGN-2** — Sign-in is required when the customer places an order; the app asks for it at
   that point. (FND-14)
3. **REQ-SIGN-3** — After signing in from checkout, the customer returns to the same checkout with
   the cart unchanged and taps "Place order" again; signing in does not place the order.
   (FND-38)
4. **REQ-SIGN-4** — The only sign-up and sign-in method is the customer's phone number and a
   one-time code sent by SMS. There is no email and password, no Google and no Apple sign-in.
   (FND-9)
5. **REQ-SIGN-5** — Phone numbers are Albanian, with the +355 prefix shown and fixed. (FND-11)
6. **REQ-SIGN-6** — The phone number is the customer's identity: signing in with a number that has
   no account creates one. (FND-9 consequence; creating on first sign-in is
   **Approved (FND-44)**)
7. **REQ-SIGN-7** — A new customer gives a first name and last name once, after the first code is
   verified, so the driver and support can address them. **Approved (FND-44)**.
8. **REQ-SIGN-8** — The customer can ask for a new code after 30 seconds, a code expires after a
   few minutes, and repeated wrong codes are refused for a while. The other values are set in the
   module design. **Approved (FND-44)**.
9. **REQ-SIGN-9** — Until a real SMS provider is chosen, the SMS is fake and the code is shown on
   screen. (FND-27)
10. **REQ-SIGN-10** — The customer stays signed in when the app is closed and reopened, until
    they sign out or delete the account. (FND-30 keeps the account on the device; staying signed
    in is **Approved (FND-44)**)
11. **REQ-SIGN-11** — The customer can sign out. Signing out keeps the device's cart and current
    address. **Approved (FND-44)**.

## Delivery address

1. **REQ-ADDR-1** — The customer sets a delivery address without signing in. Until they choose
   one, Home, search, the restaurant page and the cart use the device's location, named by the
   map, and the header shows that place; checkout still asks for a full address. (FND-7, P-1,
   FND-14; browsing before an address is chosen is FND-52, which replaces "before seeing
   restaurants")
2. **REQ-ADDR-2** — The customer can set the address from the device location or by placing a pin
   on a map. (FND-7, P-1)
3. **REQ-ADDR-3** — Device location and the map are fakes for now: location is picked on a
   synthetic map, and the real map and location providers are chosen in I05. (FND-25,
   FND-27, FND-35)
4. **REQ-ADDR-4** — Addresses are in Albania, in one of the 16 cities the backend accepts:
   Tirana, Durrës, Shkodër, Elbasan, Vlorë, Korçë, Fier, Berat, Lushnjë, Pogradec, Kukës, Lezhë,
   Krujë, Sarandë, Gjirokastër and Dibër. (FND-11; the list is Observed in Ubigo.BackendV0 on
   2026-12-03)
5. **REQ-ADDR-5** — A location outside those cities is refused with a message that Ubigo does not
   deliver there yet. **Approved (FND-44)**.
6. **REQ-ADDR-6** — An address holds the city, the street, the building or house number, optional
   floor and apartment, optional instructions for the driver, and an optional label such as Home
   or Work. **Approved (FND-44)**, as similar apps do (FND-6).
7. **REQ-ADDR-7** — A customer can save several addresses and choose which one is current; the
   current address drives discovery, delivery fees and times, and checkout. Before one is
   chosen, the device's location drives all but checkout (REQ-ADDR-1). (FND-7, P-1, FND-52)
8. **REQ-ADDR-8** — The customer can edit and delete saved addresses. **Approved (FND-44)**.
9. **REQ-ADDR-9** — Addresses added before sign-in are kept on the device and join the account
   when the customer signs in. **Approved (FND-44)**.

## Discover restaurants

1. **REQ-DISC-1** — The home screen lists the restaurants that deliver to the current address.
   (FND-7, P-1)
2. **REQ-DISC-2** — Each restaurant shows its name, picture, cuisine, whether it is open or
   closed, its delivery fee in ALL, and its estimated delivery time to the current address.
   (FND-7, P-1, FND-11)
3. **REQ-DISC-3** — The customer can search restaurants and dishes by name. (FND-7, P-1; matching
   dishes as well as restaurants is **Approved (FND-44)**)
4. **REQ-DISC-4** — The customer can filter restaurants by food category, such as pizza or
   burgers. (FND-7, P-1)
5. **REQ-DISC-5** — Closed restaurants are shown after open ones with when they next open; their
   menus can be viewed but not ordered from. **Approved (FND-44)**, as similar apps do (FND-6).
6. **REQ-DISC-6** — When no restaurant delivers to the current address, the screen says so and
   offers to change the address. **Approved (FND-44)**.
7. **REQ-DISC-7** — Opening hours and times are shown in Albanian time, Europe/Tirane. (FND-11)
8. **REQ-DISC-8** — Restaurant cards and the restaurant page show the restaurant's public rating:
   the average of customers' food scores (REQ-AFT-6), to one decimal, and the number of ratings.
   Sample ratings stand in until the backend provides them. (FND-37)

## Restaurant and menu

1. **REQ-MENU-1** — The restaurant page shows the restaurant's name, picture, cuisine, opening
   hours, delivery fee and estimated delivery time. (FND-7, P-1; opening hours shown here is
   **Approved (FND-44)**)
2. **REQ-MENU-2** — The menu is grouped by category, and the customer can jump between
   categories. (FND-7, P-1; jumping is **Approved (FND-44)**)
3. **REQ-MENU-3** — Each item shows its name, short description, price in ALL and photo, when it
   has one. (FND-7, P-1, FND-11)
4. **REQ-MENU-4** — Opening an item shows its details with a larger photo and its options and
   add-ons. (FND-7, P-1)
5. **REQ-MENU-5** — Options are required single choices, such as size; add-ons are optional
   choices, possibly several, each of which may add to the price. The item price updates as the
   customer chooses. **Approved (FND-44)**, as similar apps do (FND-6).
6. **REQ-MENU-6** — The customer chooses a quantity and adds the item to the cart; the item
   cannot be added until every required option is chosen. **Approved (FND-44)**.
7. **REQ-MENU-7** — Items the restaurant has marked unavailable are shown as unavailable and
   cannot be added. **Approved (FND-44)**.

## Cart

1. **REQ-CART-1** — A cart holds items from one restaurant only. (FND-7, P-1)
2. **REQ-CART-2** — Adding an item from another restaurant asks whether to start a new cart,
   which empties the current one. **Approved (FND-44)**, as similar apps do (FND-6).
3. **REQ-CART-3** — The customer can change quantities, remove items, and see each line's chosen
   options and add-ons. (FND-7, P-1)
4. **REQ-CART-4** — The customer can add a note for the restaurant. (FND-7, P-1)
5. **REQ-CART-5** — The cart shows the items subtotal, the delivery fee to the current address
   (or, before one is chosen, to the device's location), and the total, all in ALL; checkout
   shows the same breakdown. (FND-39, FND-11, FND-52)
6. **REQ-CART-6** — The cart is kept on the device, also without sign-in, and survives closing
   and reopening the app. (FND-14 allows filling it without sign-in; keeping it across restarts
   is **Approved (FND-44)**)
7. **REQ-CART-7** — A cart button stays visible while the cart has items, showing the item count
   and subtotal. **Approved (FND-44)**, as similar apps do (FND-6).

## Checkout

1. **REQ-CHK-1** — Checkout requires sign-in (REQ-SIGN-2). (FND-14)
2. **REQ-CHK-2** — Checkout shows the delivery address, which the customer can change to another
   saved address or a new one. (FND-7, P-1)
3. **REQ-CHK-3** — Checkout shows the items and a price breakdown: items subtotal, delivery fee,
   and total, all in ALL. (FND-7, P-1, FND-11)
4. **REQ-CHK-4** — There are no service fees, small-order fees, tips or discounts in the
   breakdown. **Approved (FND-44)**.
5. **REQ-CHK-5** — The only payment method is cash on delivery. Checkout shows it as the payment
   method, with no choice to make, and states the amount to pay in cash. (FND-8)
6. **REQ-CHK-6** — The customer can optionally say which amount they will pay with, so the driver
   brings change. **Approved (FND-44)**.
7. **REQ-CHK-7** — Checkout shows the estimated delivery time. **Approved (FND-44)**, as similar
   apps do (FND-6).
8. **REQ-CHK-8** — Placing the order is refused with a clear reason if the restaurant has closed,
   an item has become unavailable, or the address is no longer served. **Approved (FND-44)**.
9. **REQ-CHK-9** — Pressing "Place order" more than once, or retrying after a lost connection,
   never creates two orders. **Approved (FND-44)**; the backend expects an idempotency key on
   each command (O-3).
10. **REQ-CHK-10** — After placing, the cart is emptied and the customer goes to the order's
    tracking screen. **Approved (FND-44)**.

## Order tracking

1. **REQ-TRK-1** — A placed order first waits for the restaurant, and the customer sees that it is
   waiting. (FND-15)
2. **REQ-TRK-2** — The customer then sees that the restaurant accepted the order, with the
   preparation time, or declined it, with a reason. (FND-15)
3. **REQ-TRK-3** — While the order waits for the restaurant, the customer can cancel it in the
   app, after confirming. After acceptance there is no cancel button; the customer is pointed to
   support chat. (FND-16, FND-17)
4. **REQ-TRK-4** — The customer sees the order's status from placing to delivery, with the time of
   each change, using these customer-facing statuses. **Approved (FND-44)**:
   - **Waiting for the restaurant** — placed, not yet accepted; can be cancelled (FND-15,
     FND-16).
   - **Preparing** — accepted, with the preparation time (FND-15).
   - **On the way** — the driver has picked the order up; the driver is shown on the map.
   - **Delivered** — handed over and paid in cash (FND-8).
   - **Declined** — the restaurant declined it, with the reason (FND-15).
   - **Cancelled** — cancelled by the customer while waiting, or by support afterwards (FND-16).

   Each of these labels is shown for one status code of the
   [Orders](modules/orders.md#key-business-rules) module, which keeps the mapping.
5. **REQ-TRK-5** — While the order is on the way, the screen shows the driver's live position and
   the delivery address on the map. (FND-7) The map is synthetic for now. (FND-25)
6. **REQ-TRK-6** — The screen shows an estimated arrival time that updates as the order
   progresses. (FND-7, P-1; updating is **Approved (FND-44)**)
7. **REQ-TRK-7** — The screen shows the order's items, total and amount to pay in cash. (FND-8;
   the content is **Approved (FND-44)**)
8. **REQ-TRK-8** — The tracking screen has a way to open support chat about this order, and no
   call buttons or contact with the driver or restaurant. (FND-17)
9. **REQ-TRK-9** — Active orders can be reopened from the home screen and from the order history.
   A customer may have more than one active order. **Approved (FND-44)**.

## After delivery

1. **REQ-AFT-1** — The customer sees an order history: active orders first, then past ones,
   newest first. (FND-7, P-1; the order is **Approved (FND-44)**)
2. **REQ-AFT-2** — Each past order has a receipt: restaurant, date and time in Europe/Tirane,
   delivery address, items with options and add-ons, subtotal, delivery fee, total in ALL, and
   "Paid in cash". (FND-7, P-1, FND-8, FND-11)
3. **REQ-AFT-3** — The customer can reorder a past order: its items go into the cart, and items no
   longer available are left out with a message. (FND-7, P-1; leaving out unavailable items is
   **Approved (FND-44)**)
4. **REQ-AFT-4** — Reordering when the cart already has items asks before replacing them, as in
   REQ-CART-2. **Approved (FND-44)**.
5. **REQ-AFT-5** — After delivery, the customer can rate the order. (FND-7, P-1)
6. **REQ-AFT-6** — A rating is 1 to 5 stars for the food and 1 to 5 stars for the delivery, with
   an optional comment; it is asked once after delivery, can be skipped, and cannot be changed
   once sent. **Approved (FND-44)**, as similar apps do (FND-6).
7. **REQ-AFT-7** — Declined and cancelled orders appear in the history but cannot be rated.
   **Approved (FND-44)**.
8. **REQ-AFT-8** — A rating's food score counts toward the restaurant's public rating
   (REQ-DISC-8). Comments are not shown to other customers. (FND-37)

## Profile

1. **REQ-PROF-1** — The profile shows the account details: name and phone number. The customer
   can change the name. (FND-7, P-1; which details are editable is **Approved (FND-44)**)
2. **REQ-PROF-2** — The phone number cannot be changed in the first release; a customer who needs
   that contacts support. **Approved (FND-44)**.
3. **REQ-PROF-3** — The profile gives access to saved addresses (see
   [Delivery address](#delivery-address)). (FND-7, P-1)
4. **REQ-PROF-4** — The profile has notification settings: the customer can turn order-update and
   support-message notifications on or off. (FND-7, P-1; the two settings are **Approved
   (FND-44)**)
5. **REQ-PROF-5** — The profile has Help, which opens support chat. (FND-7, P-1, FND-17)
6. **REQ-PROF-6** — The customer can delete the account after confirming. (FND-7, P-1)
7. **REQ-PROF-7** — Deleting the account signs the customer out and removes their profile,
   addresses and chat from the device; it is refused while an order is active. **Approved
   (FND-44)**.
8. **REQ-PROF-8** — There is no language setting, because the app is in English only. (FND-10)
9. **REQ-PROF-9** — The profile shows sign out and the app version. **Approved (FND-44)**.
10. **REQ-PROF-10** — Without sign-in, the profile shows a sign-in prompt and the device's saved
    addresses. **Approved (FND-44)**.

## Support chat

1. **REQ-SUP-1** — Chat with Ubigo support is the only way to get help. There are no call buttons,
   no driver contact and no restaurant contact. (FND-17)
2. **REQ-SUP-2** — The chat is built into the app, and its messages go through Ubigo's own backend
   API, faked in the app until the backend provides it. (FND-17, FND-21)
3. **REQ-SUP-3** — The customer can open the chat from Help in the profile and from an order;
   opened from an order, the conversation is linked to that order. (FND-17; the linking is
   **Approved (FND-44)**)
4. **REQ-SUP-4** — Chat requires sign-in. **Approved (FND-44)**.
5. **REQ-SUP-5** — Messages are text only, with the time sent and whether the agent has replied.
   **Approved (FND-44)**.
6. **REQ-SUP-6** — The conversation is kept on the device and is there when the app is reopened.
   (FND-30)
7. **REQ-SUP-7** — The fake support agent replies on its own after a short delay. (FND-22, P-4)

## Notifications

1. **REQ-NOT-1** — The customer is told when an order is accepted, declined, on the way and
   delivered. (FND-7, P-1, FND-15; the exact events are **Approved (FND-44)**)
2. **REQ-NOT-2** — The customer is told when support replies in the chat. **Approved (FND-44)**.
3. **REQ-NOT-3** — Push notifications are fake for now and appear as in-app banners; real push is
   chosen in I05. (FND-27, FND-35)
4. **REQ-NOT-4** — Tapping a notification opens the order or the chat it is about. **Approved
   (FND-44)**.
5. **REQ-NOT-5** — Notifications follow the profile settings (REQ-PROF-4). **Approved (FND-44)**.
6. **REQ-NOT-6** — The bell on the home screen opens a list of past notifications, order updates
   and support replies, with unread ones marked. The list is kept on the device. Banners still
   appear as notifications arrive. (FND-40)

## Platforms and layout

1. **REQ-PLAT-1** — The released app runs on Android and iOS, packaged with Capacitor, and on the
   web. (FND-1)
2. **REQ-PLAT-2** — Until the production-readiness initiative (I05), the app is a pure web app
   that targets Chrome only, checked at phone, tablet and desktop sizes. (FND-32, FND-33)
3. **REQ-PLAT-3** — Capacitor, the Android and iOS projects, and all native work are added in
   I05, which also settles the other supported browsers and the minimum Android and iOS
   versions. (FND-32, FND-33)
4. **REQ-PLAT-4** — Layouts are designed for phones first. Tablets get their own layout, and the
   web looks roughly like the tablet layout. (FND-1)
5. **REQ-PLAT-5** — The store name is "Ubigo" and the app ID is `io.ubigo.app`; both are used
   when the native projects are created in I05. (FND-24, FND-33)
6. **REQ-PLAT-6** — The app is in English only. Its text is kept in one place so another language
   can be added later. (FND-10; one place for text is the builder's call recorded in FND-10)
7. **REQ-PLAT-7** — The app has a light theme only, with colours as tokens so a dark theme can be
   added later. (FND-29)
8. **REQ-PLAT-8** — The app uses the Ubigo brand and the Poppins font: green for buttons and
   actions, orange for highlights only. (FND-12, FND-13, FND-42)
9. **REQ-PLAT-9** — Prices are in Albanian Lek (ALL), times in Europe/Tirane, and phone numbers
   use +355. (FND-11)
10. **REQ-PLAT-10** — Prices are shown as whole lek with the "ALL" code, and times on a 24-hour
    clock. **Approved (FND-44)**.
11. **REQ-PLAT-11** — The app works with no network, because every outside service is faked
    inside it. (FND-21, FND-27)
12. **REQ-PLAT-12** — No native plugin or third-party SDK is added before the real providers are
    chosen in I05. (FND-27, FND-33, FND-35)
13. **REQ-PLAT-13** — Text and controls meet WCAG 2.2 AA contrast, touch targets are large enough
    for a finger, and screens work with the browser's text size and a screen reader. **Approved
    (FND-44)**.

## Demo and fake backend

1. **REQ-DEMO-1** — Every outside service is a fake inside the app until it is replaced: the
   backend API in I04, and SMS codes, push notifications, device location, live chat delivery and
   maps in I05. (FND-21, FND-22, FND-25, FND-27, FND-35)
2. **REQ-DEMO-2** — The fakes come with sample restaurants and menus in Tirana: the mockups'
   restaurants, delivery fees and pizza sizes. (P-4, FND-44)
3. **REQ-DEMO-3** — The fakes simulate progress on their own: the restaurant accepts or declines,
   the driver moves on the map, and support replies. (FND-22, P-4)
4. **REQ-DEMO-4** — The fakes keep their state on the device (account, addresses, orders, chat),
   and it survives closing and reopening the app. (FND-30)
5. **REQ-DEMO-5** — A "Reset demo data" option restores the sample data. (FND-30)
6. **REQ-DEMO-6** — Developer controls can advance an order to its next status: one press moves
   it to its next visible status, bringing along any step with no status of its own, such as
   assigning the driver. (P-4, FND-47)
7. **REQ-DEMO-7** — Developer controls can also make the restaurant decline the next order
   placed, when it answers, not an order already waiting, and change the speed of the simulated
   clock. **Approved (FND-44)**, with the decline control settled in FND-46.
8. **REQ-DEMO-8** — The developer controls are reached from a hidden or clearly marked place, so
   a customer does not meet them by accident; whether they ship in store builds is decided in
   I05. **Approved (FND-44)**.
9. **REQ-DEMO-9** — Real backend calls replace the fakes in the backend integration initiative,
   designed when it starts; no API contract is written now. (FND-21, FND-22)

## Not in the first release

Decided by the user:

- Card payment and any payment provider (FND-8).
- Email and password, Google, Apple or other social sign-in (FND-9).
- Languages other than English (FND-10).
- Countries other than Albania, currencies other than ALL, and cities outside the 16 (FND-11).
- Dark theme (FND-29).
- Calling or messaging the driver or the restaurant, and call buttons of any kind (FND-17).
- Customer cancellation after the restaurant accepts; support handles it (FND-16).
- Real map, SMS, push notification, device location and chat providers, and any native plugin
  or third-party SDK, before they are chosen in I05 (FND-25, FND-27, FND-33, FND-35).
- An API contract for the backend team before the integration initiative (FND-22).

Left out by the builder, because no decision includes them, and **Approved (FND-44)**:

- Tips, promo codes, vouchers and loyalty points.
- Scheduled orders, group orders, pickup and dine-in.
- Favourite restaurants.
- Written reviews shown to other customers. Public star ratings are in (FND-37).
- Changing the phone number in the app.
