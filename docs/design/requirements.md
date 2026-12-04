# Requirements

Owns what the Ubigo Users App must do for a customer in the first release, step by step through
the customer journey. How each requirement is built belongs in the linked module, UI, and
integration pages.

## Version and status

- **Design version:** `D0.3.1`.
- **Status:** Drafted on 2026-12-03 in
  [I01-E01 — Requirements and decisions](../backlogs/I01-design-and-requirements/I01-E01-requirements-and-decisions/I01-E01-requirements-and-decisions-backlog.md).
  Approved at the I01 stage gate on 2026-12-03
  ([FND-44](decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)),
  as amended by FND-37 to FND-41, by FND-46 and FND-47 for the demo controls, and by FND-52 for
  browsing before an address is chosen. The foundations initiative (I02) Implemented the fakes
  and the demo controls behind REQ-DEMO, and the key screens read-only (FND-50); the customer's
  actions on them come in I03.
- **Extended features:** On 2026-12-04 the user widened the finished app beyond the nine journey
  steps, every feature production ready (FND-54), and decided its rules in FND-55 to FND-97,
  with the further rules of FND-100 (U145 to U203, but for U157, U171, U199 and U200, which
  FND-99 and FND-101 hold), cited as "FND-100, Un". The sections from
  "Combined deliveries" to "Ubigo products" hold them, each naming the I03 epic that builds it
  (FND-98); their fakes are built in I02-E08 (FND-96). The earlier requirements that these
  decisions change cite the new record, and the replaced wording is marked Superseded. These
  requirements are Approved by the records they cite; the rules they still need from the user
  are listed on the [open decisions](governance/open-decisions.md) page.
- **Evidence:** Each requirement cites the record it comes from in the
  [project foundation decisions](decisions/project-foundation.md) (FND-n Approved, O-n Observed,
  P-n proposals). A requirement that was the builder's call is marked **Approved (FND-44)**: the
  user approved it at the I01 stage gate. What is still open is on the
  [open decisions](governance/open-decisions.md) page. The module pages say what is Implemented.

The journey is the nine steps of P-1, all in the first release (FND-7), and follows what
food-delivery apps such as Wolt, Uber Eats and DoorDash do (FND-6), within the limits of every
approved decision. The record cited is authoritative; where this page and a record differ, the
record wins. FND-54 adds the features after the journey; in the combined-delivery requirements a
"restaurant" is any restaurant or shop (FND-86).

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
9. **REQ-DISC-9** — Discovery also lists shops and Ubigo's own store (REQ-SHOP-1, REQ-UBI-1),
   can be sorted and filtered (REQ-FILT), and shows promotion badges and Home banners
   (REQ-PROMO-4) and a row of favourites (REQ-FAV-2). (FND-72, FND-76, FND-83, FND-86, FND-97)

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
8. **REQ-MENU-8** — Items show their dietary tags (REQ-FILT-5), an 18+ mark where it applies
   (REQ-SHOP-3), and promotion badges (REQ-PROMO-4); dishes can be marked as favourites
   (REQ-FAV-1); the restaurant page shows public reviews (REQ-REV-1). (FND-72, FND-76, FND-84,
   FND-85, FND-87)

## Cart

1. **REQ-CART-1** — A cart can hold items from up to three restaurants or shops within the
   limits of REQ-COMB-2, and Ubigo products (REQ-UBI-2). (FND-55, FND-57, FND-86, FND-97)
   **Superseded:** "a cart holds items from one restaurant only" (FND-7, P-1), replaced by
   FND-55.
2. **REQ-CART-2** — An item from a restaurant that would break the limits of REQ-COMB-2 cannot
   join the cart. What the app offers instead is not decided
   ([open decisions](governance/open-decisions.md)). (FND-57) **Superseded:** "adding an item
   from another restaurant asks whether to start a new cart" (Approved (FND-44)), replaced by
   FND-55.
3. **REQ-CART-3** — The customer can change quantities, remove items, and see each line's chosen
   options and add-ons. (FND-7, P-1)
4. **REQ-CART-4** — The customer can add a note for the restaurant. (FND-7, P-1)
5. **REQ-CART-5** — The cart shows the items subtotal, the delivery fee to the current address
   (or, before one is chosen, to the device's location), and the total, all in ALL; checkout
   shows the same breakdown. (FND-39, FND-11, FND-52) The delivery fee includes the surcharges
   of a combined delivery (REQ-COMB-5); whether the cart's total also holds the service fee
   (REQ-FEE-1) is not decided.
6. **REQ-CART-6** — The cart is kept on the device, also without sign-in, and survives closing
   and reopening the app. (FND-14 allows filling it without sign-in; keeping it across restarts
   is **Approved (FND-44)**)
7. **REQ-CART-7** — A cart button stays visible while the cart has items, showing the item count
   and subtotal. **Approved (FND-44)**, as similar apps do (FND-6).
8. **REQ-CART-8** — The cart suggests Ubigo products (REQ-UBI-1). (FND-97)

## Checkout

1. **REQ-CHK-1** — Checkout requires sign-in (REQ-SIGN-2). (FND-14)
2. **REQ-CHK-2** — Checkout shows the delivery address, which the customer can change to another
   saved address or a new one. (FND-7, P-1)
3. **REQ-CHK-3** — Checkout shows the items and a price breakdown: items subtotal, delivery fee
   with any surcharges, service fee, promotions applied, tip, credits used, and total, all in
   ALL. (FND-7, P-1, FND-11, FND-58, FND-65, FND-67, FND-80, FND-81)
4. **REQ-CHK-4** — The only extra fee is the service fee (REQ-FEE-1); there are no small-order,
   busy-time or long-distance fees. (FND-81) **Superseded:** "no service fees, small-order
   fees, tips or discounts" (Approved (FND-44)), replaced by FND-65, FND-80 and FND-81.
5. **REQ-CHK-5** — The customer pays by card or cash on delivery, and may add credits to either
   (REQ-PAY-1, REQ-CRED-2). Checkout states the amount to pay in cash, if any. (FND-79, FND-67)
   **Superseded:** "the only payment method is cash on delivery" (FND-8), replaced by FND-79.
6. **REQ-CHK-6** — For cash on delivery, the customer can optionally say which amount they will
   pay with, so the driver brings change. **Approved (FND-44)**.
7. **REQ-CHK-7** — Checkout shows the estimated delivery time. **Approved (FND-44)**, as similar
   apps do (FND-6).
8. **REQ-CHK-8** — Placing the order is refused with a clear reason if the restaurant has closed,
   an item has become unavailable, or the address is no longer served. **Approved (FND-44)**.
   It is also refused while five orders are in progress (REQ-MULTI-1). (FND-64)
9. **REQ-CHK-9** — Pressing "Place order" more than once, or retrying after a lost connection,
   never creates two orders. **Approved (FND-44)**; the backend expects an idempotency key on
   each command (O-3).
10. **REQ-CHK-10** — After placing, the cart is emptied and the customer goes to the order's
    tracking screen. **Approved (FND-44)**.
11. **REQ-CHK-11** — Checkout also offers: delivery or pickup (REQ-PICK-1), as soon as possible
    or a scheduled slot (REQ-SCHED-1), a promo code (REQ-PROMO-2), "Use credits"
    (REQ-CRED-2), a tip (REQ-TIP-1), "leave at the door" (REQ-DLV-2), the 18+ confirmation
    (REQ-SHOP-3), and suggestions of Ubigo products (REQ-UBI-1). (FND-65, FND-67, FND-73,
    FND-74, FND-80, FND-87, FND-89, FND-97)

## Order tracking

1. **REQ-TRK-1** — A placed order first waits for the restaurant, and the customer sees that it is
   waiting. (FND-15)
2. **REQ-TRK-2** — The customer then sees that the restaurant accepted the order, with the
   preparation time, or declined it, with a reason. (FND-15)
3. **REQ-TRK-3** — While the order waits for the restaurant, the customer can cancel it in the
   app, after confirming. After acceptance there is no cancel button; the customer is pointed to
   support chat. (FND-16, FND-17) In a combined delivery each restaurant's part is cancelled on
   its own (REQ-COMB-8), and a scheduled order can be cancelled until the restaurant accepts it
   close to its preparation time (REQ-SCHED-3). (FND-61, FND-73)
4. **REQ-TRK-4** — The customer sees the order's status from placing to delivery, with the time of
   each change, using these customer-facing statuses. **Approved (FND-44)**:
   - **Waiting for the restaurant** — placed, not yet accepted; can be cancelled (FND-15,
     FND-16).
   - **Preparing** — accepted, with the preparation time (FND-15).
   - **On the way** — the driver has picked the order up; the driver is shown on the map.
   - **Delivered** — the driver marked it delivered (FND-91), and any cash due was paid. The
     earlier wording "paid in cash" (FND-8) is Superseded by FND-79.
   - **Declined** — the restaurant declined it, with the reason (FND-15).
   - **Cancelled** — cancelled by the customer while waiting, or by support afterwards (FND-16);
     or by the restaurant when a sold-out item leaves the order empty, as "Cancelled, sold out"
     (REQ-SOLD-4, FND-100).
   - **Ready for pickup** — a pickup order is ready at the restaurant (FND-74).
   - **Collected** — the restaurant marked a pickup order collected on handover (REQ-PICK-6,
     FND-100).

   Each of these labels is shown for one status code of the
   [Orders](modules/orders.md#key-business-rules) module, which keeps the mapping. In a combined
   delivery each part also shows its own status: waiting, preparing, picked up, declined or
   cancelled (REQ-COMB-9, FND-62).
5. **REQ-TRK-5** — While the order is on the way, the screen shows the driver's live position and
   the delivery address on the map. (FND-7) The map is synthetic for now. (FND-25)
6. **REQ-TRK-6** — The screen shows an estimated arrival time that updates as the order
   progresses. (FND-7, P-1; updating is **Approved (FND-44)**)
7. **REQ-TRK-7** — The screen shows the order's items, total and the amount to pay in cash, if
   any. (FND-8, FND-79; the content is **Approved (FND-44)**)
8. **REQ-TRK-8** — The tracking screen has a way to open support chat about this order, and no
   call buttons or contact with the restaurant. While the order is on its way, it opens the
   text chat with the driver (REQ-DLV-3). (FND-17, FND-90) **Superseded:** "no contact with the
   driver" (FND-17), replaced by FND-90 for text chat only.
9. **REQ-TRK-9** — Active orders can be reopened from the home screen and from the order history.
   A customer may have up to five orders in progress at once (REQ-MULTI-1). **Approved
   (FND-44)**, with the limit set by FND-64.
10. **REQ-TRK-10** — While the order is prepared, the screen offers Ubigo products to add to the
    delivery (REQ-UBI-5). (FND-97)

## After delivery

1. **REQ-AFT-1** — The customer sees an order history: active orders first, then past ones,
   newest first. (FND-7, P-1; the order is **Approved (FND-44)**)
2. **REQ-AFT-2** — Each past order has a receipt: restaurant, date and time in Europe/Tirane,
   delivery address, items with options and add-ons, subtotal, delivery fee, total in ALL, and
   how it was paid. (FND-7, P-1, FND-11, FND-79) **Superseded:** "Paid in cash" (FND-8),
   replaced by FND-79. Which further lines the receipt shows (surcharges, service fee,
   promotions, tip, credits) follows REQ-CHK-3.
3. **REQ-AFT-3** — The customer can reorder a past order: its items go into the cart, and items no
   longer available are left out with a message. (FND-7, P-1; leaving out unavailable items is
   **Approved (FND-44)**)
4. **REQ-AFT-4** — Reordering when the cart already has items asks before replacing them, as in
   REQ-CART-2. **Approved (FND-44)**.
5. **REQ-AFT-5** — After delivery, the customer can rate the order, and can tip the driver
   together with the rating (REQ-TIP-1). A combined delivery is rated as REQ-COMB-10. (FND-7,
   P-1, FND-63, FND-80)
6. **REQ-AFT-6** — A rating is 1 to 5 stars for the food and 1 to 5 stars for the delivery, with an
   optional comment; it is asked once after delivery, can be skipped, and cannot be changed once
   sent. **Approved (FND-44)**, as similar apps do (FND-6). A pickup order is rated for the food
   only, with no delivery stars. (FND-100, U156)
7. **REQ-AFT-7** — Declined and cancelled orders appear in the history but cannot be rated.
   **Approved (FND-44)**.
8. **REQ-AFT-8** — A rating's food score counts toward the restaurant's public rating
   (REQ-DISC-8). A comment is shown to other customers only as a public review, when the
   customer chooses (REQ-REV-2). (FND-37, FND-85) **Superseded:** "comments are not shown to
   other customers", replaced by FND-85.
9. **REQ-AFT-9** — The app shows only its own receipt summary. The restaurant's or shop's paper
   fiscal receipt comes with the order; the app does not show, download or email fiscal
   invoices. (FND-92)
10. **REQ-AFT-10** — After delivery the customer can report a problem with the order
    (REQ-PROB-1). (FND-82)

## Profile

1. **REQ-PROF-1** — The profile shows the account details: name and phone number. The customer
   can change the name. (FND-7, P-1; which details are editable is **Approved (FND-44)**)
2. **REQ-PROF-2** — The phone number cannot be changed in the first release; a customer who needs
   that contacts support. **Approved (FND-44)**.
3. **REQ-PROF-3** — The profile gives access to saved addresses (see
   [Delivery address](#delivery-address)). (FND-7, P-1)
4. **REQ-PROF-4** — The profile has notification settings: the customer can turn order-update and
   support-message notifications on or off. (FND-7, P-1; the two settings are **Approved
   (FND-44)**) Two more switches, Money and membership and Group orders, cover the events of
   REQ-NOT-7; order and driver events follow the order-updates setting. (FND-100, U193)
5. **REQ-PROF-5** — The profile has Help, which opens support chat. (FND-7, P-1, FND-17)
6. **REQ-PROF-6** — The customer can delete the account after confirming. (FND-7, P-1)
7. **REQ-PROF-7** — Deleting the account signs the customer out and removes their profile,
   addresses and chat from the device; it is refused while an order is active. **Approved
   (FND-44)**. The app first warns that remaining credits and the membership will be lost. On
   deletion the membership is cancelled at once and saved cards and credits are deleted; gift
   card codes already bought stay valid for whoever holds them. (FND-100, U191)
8. **REQ-PROF-8** — There is no language setting, because the app is in English only. (FND-10)
9. **REQ-PROF-9** — The profile shows sign out and the app version. **Approved (FND-44)**.
10. **REQ-PROF-10** — Without sign-in, the profile shows a sign-in prompt and the device's saved
    addresses. **Approved (FND-44)**.
11. **REQ-PROF-11** — The profile gives access to the wallet (REQ-CRED-7) and the favourites
    list (REQ-FAV-2). (FND-72, FND-76)

## Support chat

1. **REQ-SUP-1** — Chat with Ubigo support is the only way to get help, besides reporting a
   problem with a delivered order (REQ-PROB-1). There are no call buttons and no restaurant
   contact; the driver is reached only by text chat while the order is on its way (REQ-DLV-3).
   (FND-17, FND-82, FND-90) **Superseded:** "no driver contact" (FND-17), replaced by FND-90.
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
7. **REQ-NOT-7** — These events also notify the customer with an in-app banner and an entry in the
   notifications list: the sold-out prompt, a restaurant's part declined, ready for pickup, a
   scheduled order accepted and a driver message; a problem report's outcome or refund, credits
   received and credits expiring (30 and 7 days before); the trial ending in 2 days, a renewal
   charged and a renewal refused; and a friend joining a group order and the host placing it.
   (FND-100, U192)
8. **REQ-NOT-8** — The sold-out prompt, a part declined, ready for pickup, a scheduled order
   accepted and driver messages follow the order-updates setting; the money, credits and membership
   events follow the Money and membership switch, and the group-order events the Group orders
   switch (REQ-PROF-4). (FND-100, U193)

## Combined deliveries

Built in I03-E13 (FND-98). Here a "restaurant" is any restaurant or shop (FND-86); Ubigo's
warehouse follows its own rules (REQ-UBI-2).

1. **REQ-COMB-1** — A customer can build one delivery from several restaurants in two ways: a
   cart that holds items from several restaurants, checked out once; and, after placing an
   order, adding items from another restaurant to it while it is being prepared. (FND-55)
2. **REQ-COMB-2** — One delivery combines at most three restaurants. Each added restaurant lies
   within 2 km, in a straight line, of the first restaurant in the cart, or of the placed
   order's restaurant when adding on after ordering. (FND-57)
3. **REQ-COMB-3** — When the first restaurant's items are all removed from the cart, the next
   restaurant becomes the first, and restaurants then out of range are flagged for the
   customer to remove. (FND-57, answering U56)
4. **REQ-COMB-4** — A single driver picks up from each restaurant in turn and delivers
   everything in one drop. Each restaurant's preparation is timed so that its food is ready
   when the driver arrives, and food does not wait at the first stop. (FND-56)
5. **REQ-COMB-5** — The delivery fee is the first restaurant's normal fee to the address, plus
   100 ALL for each extra restaurant, so three restaurants add 200 ALL. (FND-58)
6. **REQ-COMB-6** — If one restaurant declines while others accept, the accepted parts go ahead.
   The declined part is dropped, its items and surcharge are taken off the total, and the
   customer is told why. If the first restaurant declines, the next becomes the base: the fee is
   its normal fee plus 100 ALL for each remaining extra restaurant, and may go up or down.
   (FND-59)
7. **REQ-COMB-7** — After placing, the customer can add items from another restaurant until the
   driver picks up the first restaurant's food, within REQ-COMB-2 and with the fee of
   REQ-COMB-5. If the added restaurant cannot be ready by the planned pick-up, the app shows the
   new, later arrival time; only if the customer confirms is the whole delivery re-timed,
   otherwise nothing is added. (FND-60)
8. **REQ-COMB-8** — Each restaurant's part can be cancelled separately until that restaurant
   accepts it. The rest continues, with the total and fee recalculated as in REQ-COMB-6.
   (FND-61)
9. **REQ-COMB-9** — The delivery is tracked on one screen with one arrival time and the driver's
   route through each restaurant to the customer. Each part shows its own status: waiting,
   preparing, picked up, declined or cancelled. (FND-62)
10. **REQ-COMB-10** — After delivery the customer gives food stars to each restaurant, each
    feeding that restaurant's public rating, and one delivery rating for the driver. (FND-63)
11. **REQ-COMB-11** — The stops are visited in the order that makes the route shortest, and each
    restaurant is told when to start preparing so its food is ready as the driver arrives.
    (FND-100, U159)
12. **REQ-COMB-12** — When an addition to a placed order makes the delivery arrive up to 5 minutes
    later, it is added without asking and the new time is shown; more than 5 minutes later needs
    the customer's confirmation, as REQ-COMB-7. (FND-100, U160)
13. **REQ-COMB-13** — Items added to a placed order are paid the same way as the order: a card
    order charges the same card for the extra, a cash order adds it to the cash due, and credits
    can be applied if the customer chooses. The added restaurant's automatic deals apply, and the
    order's promo code extends to the added items when its conditions allow. (FND-100, U158, U163)
14. **REQ-COMB-14** — When every part of a combined delivery drops, the order ends as declined if
    at least one restaurant declined, and as cancelled only when the customer cancelled every part.
    (FND-100, U162)

## Orders in progress

Built in I03-E13 with combined deliveries (FND-98).

1. **REQ-MULTI-1** — A customer can have up to five separate orders (deliveries) in progress at the
   same time, each tracked on its own. A sixth is refused until one is delivered, declined or
   cancelled. A combined delivery counts as one. (FND-54, FND-64) Delivery, pickup and hosted group
   orders count; a scheduled order counts only once its restaurant accepts it. (FND-100, U152)

## Scheduled orders

Built in I03-E14 (FND-98).

1. **REQ-SCHED-1** — Besides "as soon as possible", the customer can schedule an order for a
   delivery time slot later the same day, within the restaurant's opening hours. (FND-73)
2. **REQ-SCHED-2** — Slots are 15 minutes wide, for example 19:30 to 19:45. (FND-73)
3. **REQ-SCHED-3** — The restaurant accepts a scheduled order close to its preparation time, and
   the customer can cancel it until then, as REQ-TRK-3. (FND-73, FND-16)
4. **REQ-SCHED-4** — Every kind of order can be scheduled: delivery, pickup, combined deliveries
   and group orders. A combined delivery's slots must fall within every one of its restaurants'
   opening hours. (FND-100, U153)
5. **REQ-SCHED-5** — The earliest slot starts at least 30 minutes from now. The restaurant is asked
   to accept a scheduled order 15 minutes before it would start preparing it; until then the
   customer can cancel. (FND-100, U154)
6. **REQ-SCHED-6** — A restaurant closed now but opening later today shows its opening time and
   takes scheduled orders for slots after it opens. (FND-100, U155)
7. **REQ-SCHED-7** — A scheduled order is planned to arrive at the start of its slot; any time
   within the slot counts as on time. (FND-100, U195)

## Pickup

Built in I03-E15 (FND-98).

1. **REQ-PICK-1** — At checkout the customer chooses delivery or pickup. (FND-74)
2. **REQ-PICK-2** — A pickup order has no delivery fee. The app shows the restaurant's address, a
   ready time and a "Ready for pickup" status. (FND-74)
3. **REQ-PICK-3** — Pickup is only for a single-restaurant order. (FND-74)
4. **REQ-PICK-4** — A pickup order is paid like a delivery: by card in the app, or in cash at the
   counter on collection, with any credits chosen at checkout taken off. (FND-100, U145)
   **Superseded:** "the customer pays in cash at the counter" (FND-74), amended by FND-100.
5. **REQ-PICK-5** — A pickup order pays no service fee and offers no tip. (FND-100, U150)
6. **REQ-PICK-6** — A pickup order ends when the restaurant marks it collected on handover; the
   customer then rates the food only (REQ-AFT-6). (FND-100, U156)

## Group orders

Built in I03-E16 (FND-98).

1. **REQ-GRP-1** — A host can start a group order and share a link. Friends add their own items
   to one shared cart, each labelled with their name. (FND-75)
2. **REQ-GRP-2** — Only signed-in app users can join through the link. (FND-75)
3. **REQ-GRP-3** — The host places the order and pays. (FND-75)
4. **REQ-GRP-4** — A group order may include up to three restaurants under the same rules as any
   combined delivery (REQ-COMB). (FND-75)
5. **REQ-GRP-5** — The host must be signed in; friends join by link, signed in, up to 10 people in
   all. Each person edits only their own items, and the host can remove anyone's; each line shows
   whose it is. The link works until the host places or cancels the order, and friends then see its
   status, read-only. (FND-100, U173)

## Favourites

Built in I03-E17 (FND-98).

1. **REQ-FAV-1** — Customers can mark restaurants and dishes as favourites with a heart.
   (FND-76)
2. **REQ-FAV-2** — The favourites appear in a list in the profile and in a row on Home. (FND-76)
3. **REQ-FAV-3** — Favourites need sign-in: a guest who taps the heart is asked to sign in. Any
   restaurant, shop (Ubigo's store included), dish or product can be a favourite, and a closed or
   out-of-range favourite stays listed, greyed, with the reason. (FND-100, U174)

## Sold-out items

Built in I03-E29 (FND-98).

1. **REQ-SOLD-1** — When a restaurant finds an ordered item sold out, the customer gets an
   in-app prompt to approve a substitute the restaurant suggests, remove the item, or cancel the
   order. (FND-77)
2. **REQ-SOLD-2** — If the customer does not answer within 5 minutes, the item is removed and
   the total reduced. (FND-77)
3. **REQ-SOLD-3** — A substitute is charged at its own menu price, the difference added or refunded
   like any other change. In a combined delivery, cancelling from the prompt cancels only that
   restaurant's part. (FND-100, U175)
4. **REQ-SOLD-4** — When removing a sold-out item, by choice or after the 5 minutes, leaves an
   order or a part empty, it is cancelled as the restaurant's doing ("Cancelled, sold out"), and
   everything paid for it comes back, the card first and then credits, with the promo code's use
   returned. (FND-100, U175, U194)

## Card payments

Built in I03-E18 (FND-98).

1. **REQ-PAY-1** — At checkout the customer pays by card or cash on delivery; credits work with
   both. This replaces the cash-only rule of FND-8. (FND-79)
2. **REQ-PAY-2** — Card payment uses the customer's saved cards and is paid in the app.
   (FND-79)
3. **REQ-PAY-3** — The membership and gift cards are paid by card (REQ-MEM-1, REQ-GIFT-1), and a
   tip added after delivery by card or credits (REQ-TIP-4). (FND-78, FND-80, FND-93)
4. **REQ-PAY-4** — The card payment provider is chosen with the other real providers in I05;
   until then card payment is a fake inside the app. (FND-79, FND-27, FND-35)
5. **REQ-PAY-5** — A card is charged in full when the order is placed. Any later drop in the total
   (a declined or cancelled part, a cancelled order, a sold-out item) is refunded to the card.
   (FND-100, U147)
6. **REQ-PAY-6** — When the total of an order paid by card and credits drops, the card is refunded
   first; credits come back, with their expiry, only for any amount beyond what the card paid.
   (FND-100, U148)

## Service fee

Built in I03-E23 (FND-98).

1. **REQ-FEE-1** — Besides the delivery fee and the multi-restaurant surcharges, an order has a
   service fee: 5% of the food total, at least 50 ALL and at most 200 ALL. (FND-81) The 5% is taken
   from the food total after promotions and rounded up to the next 10 ALL (47 becomes 50); the 50
   and 200 ALL bounds then apply. (FND-100, U149)
2. **REQ-FEE-2** — There is no small-order fee, busy-time fee or extra long-distance fee.
   (FND-81)
3. **REQ-FEE-3** — A pickup order pays no service fee (REQ-PICK-5). Ubigo products added to a
   restaurant or shop order count toward the food total, for the service fee, the tip percentages
   and the member's 700 ALL. (FND-100, U150)
4. **REQ-FEE-4** — When a part of an order drops, the service fee is worked out again on the
   remaining food, with the same rounding and 50 to 200 ALL bounds, and the difference is refunded.
   (FND-100, U203)

## Tips

Built in I03-E23 (FND-98).

1. **REQ-TIP-1** — The customer can tip the driver at checkout, after delivery together with the
   rating, or both. (FND-80)
2. **REQ-TIP-2** — The quick choices are 5, 10 and 15% of the food total, or a custom amount.
   (FND-80) The percentages are of the food total after promotions, rounded up to the next 10 ALL.
   (FND-100, U149)
3. **REQ-TIP-3** — The whole tip goes to the driver. (FND-80)
4. **REQ-TIP-4** — A tip added after delivery is paid by card or credits. (FND-80)
5. **REQ-TIP-5** — On a cash order, a tip chosen at checkout is added to the cash handed to the
   driver, unless credits cover it. (FND-100, U151)
6. **REQ-TIP-6** — A tip after delivery can be added once per order. A pickup order offers no tip
   (REQ-PICK-5). (FND-100, U150, U190)

## Promotions

Built in I03-E19, with the Offers page (FND-98).

1. **REQ-PROMO-1** — The app supports promo codes typed at checkout, restaurant deals shown on
   the restaurant's card and menu, free or cheaper delivery, an automatic first-order offer,
   spend-X-save-Y discounts, time-limited campaigns (platform-wide, or by category or time of
   day), combo and bundle deals set by a restaurant, and loyalty stamps per restaurant, where
   every Nth order earns a reward. (FND-65)
2. **REQ-PROMO-2** — Restaurant deals, combos, free or cheaper delivery and the other automatic
   promotions apply together on their own; on top of them, at most one promo code per order.
   (FND-70)
3. **REQ-PROMO-3** — A promo code can carry any of these conditions: start and end dates; a
   total number of uses and a number of uses per customer; a minimum food total; where it
   applies (certain restaurants, categories or cities, or the delivery fee only); and who can
   use it (new customers only, or specific customers it was sent to). The app checks each one
   and tells the customer which one stops a code from applying. (FND-71)
4. **REQ-PROMO-4** — Promotions are shown as badges on restaurant cards and menu items, as
   banners at the top of Home, and on an Offers page listing every current deal and campaign
   with the customer's own codes and stamps. (FND-72)
5. **REQ-PROMO-5** — Cashback exists only when a promotion offers it, at that promotion's own
   rate, and is paid as credits; campaigns and loyalty stamps may also reward with credits.
   (FND-66)
6. **REQ-PROMO-6** — Each first-order campaign defines its own reward: free delivery, a percentage
   off the food or a fixed amount. (FND-100, U164)
7. **REQ-PROMO-7** — Each restaurant sets how many orders earn its loyalty reward and what the
   reward is, for example a free dish or credits. A stamp is earned when an order from it is
   delivered, and stamps do not expire. A free-dish reward is offered at checkout when ordering
   from that restaurant, as "Add your free dish" at 0 ALL, and is valid for 30 days after it is
   earned. (FND-100, U165, U189)
8. **REQ-PROMO-8** — Promotions apply in order: item-level deals first (combos, percentages off
   dishes), then order-level deals (spend X, save Y), then the promo code on what is left. The food
   total never goes below zero, and delivery discounts only lower the delivery fee. A free-delivery
   promotion removes only the base delivery fee; the 100 ALL surcharges still apply. (FND-100,
   U166, U186)
9. **REQ-PROMO-9** — Promo codes reach the wallet by being typed in the wallet or at checkout, or
   by Ubigo adding them (campaigns, support goodwill). When an order is declined or cancelled, its
   code's use is given back. Codes match regardless of case and surrounding spaces. (FND-100, U167,
   U190)
10. **REQ-PROMO-10** — Cashback is a percentage of the food total after promotions, added as
    credits when the order is delivered. (FND-100, U168)
11. **REQ-PROMO-11** — Percentage promotions and cashback are rounded to the nearest 10 ALL, a half
    rounding up (45 becomes 50, 44 becomes 40). (FND-100, U187)
12. **REQ-PROMO-12** — In a combined delivery, a code or deal limited to certain restaurants
    applies only to those restaurants' items. A promotion's category is the restaurant's main
    cuisine. (FND-100, U188, U190)

## Credits and wallet

Built in I03-E20 (FND-98).

1. **REQ-CRED-1** — Customers earn credits as cashback on delivered orders, as refunds or
   goodwill from support when something goes wrong, as rewards from promotions such as campaigns
   and loyalty stamps, and by redeeming a gift card. There are no referral credits. (FND-66,
   FND-93)
2. **REQ-CRED-2** — Credits are not used unless the customer chooses: at checkout the customer
   turns on "Use credits" and may choose how much to use. (FND-67)
3. **REQ-CRED-3** — Credits can pay for everything: food, delivery fee and surcharges. If they
   cover the whole total, the driver collects nothing; otherwise the rest is paid by card or cash
   on delivery. (FND-67, FND-79) They also pay the service fee and the driver tip. (FND-100, U146)
4. **REQ-CRED-4** — Each credit grant expires 12 months after it was earned, whatever its source.
   Credits closest to expiry are spent first. (FND-68)
5. **REQ-CRED-5** — Credits spent on an order that is declined or cancelled return to the
   balance with their original expiry dates, as if never spent; a grant whose expiry has passed
   in the meantime is expired. (FND-69)
6. **REQ-CRED-6** — When only part of a combined delivery drops, the cash due goes down first;
   credits stay applied and come back only for the amount by which they exceed the new total.
   (FND-69) On a card order the card is refunded first (REQ-PAY-6). (FND-100, U148)
7. **REQ-CRED-7** — A wallet in the profile shows the credit balance, the credits that expire
   soon, saved promo codes and loyalty stamps per restaurant. (FND-68, FND-72)
8. **REQ-CRED-8** — Credits are a way of paying, not a promotion, so they can be used with any
   promotion. (FND-70)
9. **REQ-CRED-9** — Credits expiring within 30 days are shown in the wallet as expiring soon, with
   a reminder notification 30 days and 7 days before they expire. (FND-100, U169)
10. **REQ-CRED-10** — 12 months are calendar months, so a grant of 29 February expires on 28
    February. (FND-100, U190)
11. **REQ-CRED-11** — When only part of an order's spent credits comes back, the latest-expiring
    credits are returned first, each with its own expiry date. (FND-100, U202)

## Membership

Built in I03-E21 (FND-98).

1. **REQ-MEM-1** — The app offers a paid monthly membership at 1,500 ALL a month, paid by card.
   (FND-78)
2. **REQ-MEM-2** — Members get free delivery on orders whose food total before discounts is
   above 700 ALL, and member-only deals. Only the base delivery fee is free; multi-restaurant
   surcharges still apply. (FND-78)
3. **REQ-MEM-3** — The first 14 days are a free trial; then the membership renews monthly.
   (FND-78)
4. **REQ-MEM-4** — The member can cancel in the app at any time, and the benefits last until the
   end of the paid period. (FND-78)
5. **REQ-MEM-5** — Starting the trial needs a saved card, and each customer gets one trial ever.
   Cancelling during the trial keeps the benefits until the trial ends, with no charge. A refused
   renewal charge is retried for 3 days, then the membership ends. (FND-100, U170)
6. **REQ-MEM-6** — A customer whose membership has ended can rejoin without a new trial, with the
   first month charged at once. Cancelling while a refused renewal is retried ends the benefits at
   once, and a removed card at renewal counts as a refused charge. (FND-100, U190)
7. **REQ-MEM-7** — A member's free delivery earned when ordering stays free when a part later drops
   and the food total falls to 700 ALL or below. (FND-100, U185)

## Gift cards

Built in I03-E22 (FND-98).

1. **REQ-GIFT-1** — A customer can buy a gift card for someone else, paid by card, in a fixed
   amount of 1,000, 2,000 or 5,000 ALL. (FND-93)
2. **REQ-GIFT-2** — The buyer gets a code to share any way they like. (FND-93)
3. **REQ-GIFT-3** — The recipient redeems the code in the wallet, which adds credits to their
   account; the credits expire 12 months later (REQ-CRED-4). (FND-93, FND-68)
4. **REQ-GIFT-4** — A code can be redeemed once, by anyone including the buyer. An unredeemed code
   expires 12 months after purchase, and its credits' own 12 months start at redemption. The buyer
   sees the cards they bought and whether each was redeemed. (FND-100, U172)
5. **REQ-GIFT-5** — Codes take the form XXXX-XXXX-XXXX. (FND-100, U190)

## Shops

Built in I03-E24 (FND-98).

1. **REQ-SHOP-1** — Besides restaurants, the app sells from any kind of shop, such as groceries,
   pharmacies, flowers and electronics, as a general delivery marketplace. (FND-86)
2. **REQ-SHOP-2** — One delivery can mix restaurants and shops, up to three stops under the
   combined-delivery rules (REQ-COMB). (FND-86)
3. **REQ-SHOP-3** — Alcohol and tobacco are marked 18+. The customer confirms being 18 or over when
   ordering, and the driver checks ID at handover; without it, those items are not handed over.
   (FND-87) 18+ items not handed over for want of ID are taken off the order: refunded on a card,
   not collected on cash; the driver takes them back. (FND-100, U176)
4. **REQ-SHOP-4** — Pharmacies sell over-the-counter products only; prescription medicine is not
   listed. (FND-87)
5. **REQ-SHOP-5** — Goods normally sold by weight are listed only as fixed packs at a fixed
   price, for example "Apples, 1 kg bag". There is no ordering by estimated weight and no price
   change after weighing. (FND-88)
6. **REQ-SHOP-6** — Shops work like restaurants: they accept or decline orders, keep opening hours,
   follow the same delivery fee rules, are rated and publicly reviewed, and their products can have
   options and dietary tags where relevant. Search finds shop products, and kinds of shop appear as
   categories. Shops have no price level. (FND-100, U179, U219)

## Filters, sorting and dietary tags

Built in I03-E25 (FND-98).

1. **REQ-FILT-1** — Restaurant lists can be sorted by recommended, delivery time, rating,
   delivery fee or distance. (FND-83)
2. **REQ-FILT-2** — Restaurant lists have quick filters: open now, free delivery, has offers,
   rating 4.5 and above, under 30 minutes, and member deals. (FND-83)
3. **REQ-FILT-3** — Restaurants are tagged with one to three price levels, and lists can be
   filtered by several price levels at once, showing a restaurant whose level is any of those
   picked; shops have no price level, so with the price filter on only restaurants show. (FND-83,
   U218, U219)
4. **REQ-FILT-4** — Lists can be filtered by dietary options: vegetarian, vegan, gluten-free and
   halal. (FND-83)
5. **REQ-FILT-5** — Dishes carry dietary tags: vegetarian, vegan, gluten-free, halal and spicy.
   There are no allergen lists and no personal allergen filter. (FND-84)
6. **REQ-FILT-6** — The default, Recommended, lists open places first, then ranks them by their
   stars minus 0.5 for each kilometre of distance, an unrated place counting as 4.0 stars. Places
   with offers keep their position and show a badge. (FND-100, U180, U198)
7. **REQ-FILT-7** — Several filters turned on together show only places that match all of them.
   (FND-100, U181)
8. **REQ-FILT-8** — A place passes the Under 30 minutes filter when the fastest end of its
   delivery-time range is under 30 minutes. (FND-100, U182)
9. **REQ-FILT-9** — The Free delivery filter shows members the places that are free for them
   through the membership as well; other customers see only places with a free-delivery offer.
   (FND-100, U183)
10. **REQ-FILT-10** — A dietary filter shows a place when it has at least 3 dishes or products
    carrying that tag; on its page those items are highlighted. (FND-100, U184)

## Public reviews

Built in I03-E26 (FND-98).

1. **REQ-REV-1** — A rating's comment can be published as a review on the restaurant page,
   showing the customer's first name and last initial, the date and the stars. (FND-85)
2. **REQ-REV-2** — The customer chooses with a "Post as public review" switch, on by default;
   turned off, the comment stays private. (FND-85)
3. **REQ-REV-3** — Restaurants can reply to reviews, and Ubigo can hide abusive reviews.
   (FND-85)
4. **REQ-REV-4** — Reviews are listed newest first, 10 at a time, each showing that restaurant's
   food stars. A combined delivery's one comment becomes a review on each restaurant rated, and a
   customer without a name appears as "Ubigo customer". (FND-100, U196)

## Delivery preferences and driver chat

Built in I03-E28 (FND-98).

1. **REQ-DLV-1** — Each saved address can hold free-text instructions for the driver
   (REQ-ADDR-6). (FND-89)
2. **REQ-DLV-2** — The customer can choose "leave at the door". It is not allowed when cash is to
   be collected or when the order holds 18+ items (REQ-SHOP-3). (FND-89, FND-87) It is chosen per
   order at checkout, defaulting to the address's last choice. (FND-100, U176)
3. **REQ-DLV-3** — While an order is on its way, the customer and the driver can chat by text in
   the app. There are no phone calls with the driver, masked or otherwise. (FND-90)
4. **REQ-DLV-4** — A delivery is confirmed by the driver marking it delivered. There is no PIN
   and no delivery photo, also for "leave at the door". (FND-91)
5. **REQ-DLV-5** — The driver chat opens when a driver is assigned, and the customer can write
   until 1 hour after delivery; after that it stays readable in the order. Driver messages appear
   as in-app banners and in the notifications list. (FND-100, U177)

## Problem reports and refunds

Built in I03-E27 (FND-98).

1. **REQ-PROB-1** — After delivery, the customer can report a problem from the order: a missing,
   wrong or damaged item, or a very late delivery, choosing the items and optionally adding a
   photo. (FND-82)
2. **REQ-PROB-2** — A problem can be reported up to 24 hours after delivery. (FND-82)
3. **REQ-PROB-3** — Support reviews the report. (FND-82)
4. **REQ-PROB-4** — A refund is given as credits, or back to the card if the order was paid by
   card. For a card order the customer chooses credits, given at once, or the card, refunded in
   a few days; a cash order is always refunded as credits. (FND-82)
5. **REQ-PROB-5** — A report names the affected items and the problem: missing, wrong, damaged, or
   very late (more than 30 minutes past the latest estimate). Missing items are refunded
   automatically at their price; other problems are reviewed by Ubigo, which approves a full or
   partial amount. The customer chooses credits or card when reporting. There is one report per
   order, with up to 3 photos. (FND-100, U178)
6. **REQ-PROB-6** — A refund for an item covers what was paid for it: the line's price after any
   promotions on it, per unit, so one of several units can be reported. Ubigo's review can approve
   at most the order's food total plus its delivery fee. (FND-100, U201)

## Ubigo products

Built in I03-E30 (FND-98).

1. **REQ-UBI-1** — Ubigo sells its own products from its own warehouses. They are offered as
   suggestions in the cart and checkout, on the tracking screen while the order is prepared
   ("Add to your delivery", brought by the same driver), and in Ubigo's own store, browsed like
   any shop. They can also be ordered on their own, without a restaurant. (FND-97)
2. **REQ-UBI-2** — Added to a restaurant or shop order, the warehouse is a free extra stop: it
   does not count toward the three stops or the 2 km rule (REQ-COMB-2) and adds no surcharge;
   the driver collects from it on the way. (FND-97)
3. **REQ-UBI-3** — Ubigo has several warehouses in different areas and cities; an order uses the
   warehouse nearest the driver's route that has the products in stock. (FND-97)
4. **REQ-UBI-4** — An order of Ubigo products alone pays a flat delivery fee of 100 ALL plus the
   service fee. The flat fee is free for members when the products total more than 700 ALL, as
   REQ-MEM-2. (FND-97, FND-78)
5. **REQ-UBI-5** — On the tracking screen, Ubigo products can be added until the driver picks up
   the first restaurant's food, as REQ-COMB-7. (FND-97, FND-60)
6. **REQ-UBI-6** — The warehouse is only a stop on the route: its stock is reserved when the order
   is placed, it neither accepts nor declines and has no status of its own, and reserved stock goes
   back when an order or part does not go ahead. (FND-100, U161, U197)
7. **REQ-UBI-7** — Ubigo's store is listed with the other shops in discovery and search and is open
   around the clock. (FND-100, U197)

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
10. **REQ-DEMO-10** — The fakes also cover every feature of FND-55 to FND-97, including Ubigo's
    warehouses and products, and are built in I02-E08 before I03 starts, so I03 stays feature
    work. (FND-22, FND-96, FND-98)

## Not in the first release

Decided by the user:

- Email and password, Google, Apple or other social sign-in (FND-9, FND-93).
- Business accounts and marketing preferences (FND-93).
- Languages other than English (FND-10, confirmed in U116).
- Countries other than Albania, currencies other than ALL, and cities outside the 16 (FND-11).
- Dark theme (FND-29, confirmed in U117).
- Calling the driver, masked or otherwise, calling or messaging the restaurant, and call
  buttons of any kind (FND-17, FND-90). Text chat with the driver is in (REQ-DLV-3).
- A help centre with FAQ articles; help is the support chat (FND-17, confirmed in U119).
- Customer cancellation after the restaurant accepts; support handles it (FND-16).
- Referral credits, and standing cashback outside a promotion (FND-66).
- Small-order, busy-time and extra long-distance fees (FND-81).
- Allergen lists and a personal allergen filter (FND-84).
- Prescription medicine (FND-87).
- Ordering by estimated weight, and price changes after weighing (FND-88).
- A delivery PIN or delivery photo (FND-91).
- Showing, downloading or emailing fiscal invoices in the app (FND-92).
- Real map, SMS, push notification, device location, chat and card payment providers, and any
  native plugin or third-party SDK, before they are chosen in I05 (FND-25, FND-27, FND-33,
  FND-35, FND-79).
- An API contract for the backend team before the integration initiative (FND-22).

**Superseded:** "card payment and any payment provider" (FND-8) is in, replaced by FND-79.

Left out by the builder, because no decision includes them, and **Approved (FND-44)**:

- Dine-in.
- Changing the phone number in the app.

**Superseded:** the builder had also left out tips, promo codes, vouchers and loyalty points;
scheduled orders, group orders and pickup; favourite restaurants; and written reviews shown to
other customers. They are in, replaced by FND-65, FND-73 to FND-76, FND-80, FND-85 and FND-93.
