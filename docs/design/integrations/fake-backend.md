# Fake Backend

Owns how the in-app fakes stand in for the backend and the other outside services: their sample
data, the simulated clock, how orders, drivers and chats move on, where their state is kept, and
the controls a developer has over them.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** Approved: fakes inside the app, one per port, working offline
  ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)); every outside
  service faked until its real provider is chosen in I05
  ([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)); the
  mocked API infrastructure, with fake data and simulated progress, built in the foundations
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)); state kept on
  the device with a reset
  ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device));
  the restaurant's accept or decline
  ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)) and
  cancelling until then
  ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)). Everything else on
  this page was the builder's call and is **Approved (FND-44)** at the I01 stage gate
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)),
  with the sample data matching the mockups, unless another decision is cited.
  Implemented in I02
  ([I02-E04](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-fake-backend-backlog.md)).
  Details first settled in the I02 code were the builder's call and are marked
  **Approved (FND-53)**: the user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Implemented in I02-E08:** the fakes for the features of FND-55 to FND-97, with their sample
  data and Demo controls, described [below](#extended-features-i02-e08); their screens are
  Planned for I03. The rules they follow are Approved by the records cited. The details first
  settled in their code were the builder's call; those the user approved in
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)
  (U209, U212, U213, U215) stay so, and the rest, the sample data and the Demo controls among
  them, are **Approved (FND-102)**: the user approved them at the second I02 stage gate
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).

## Principles

- **The fakes are the server for now.** Each [port](README.md#integration-map) has a fake that
  behaves as the backend or device service would, including the work done elsewhere: the restaurant
  answering, the driver riding, support replying
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).
- **Nothing else runs.** The fakes are inside the app and work offline
  ([FND-21](../decisions/project-foundation.md#fnd-21--how-the-backend-is-mocked)).
- **They are thrown away, not grown.** In I04 HTTP adapters replace the backend fakes, and in I05
  native or provider adapters replace the rest
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now),
  [FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative),
  [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)).
  The fakes' rules stay in Infrastructure, out of the core
  ([layers](../architecture/layers.md#how-the-fakes-behave-like-a-server)).
- **Deterministic.** The fakes read the time from System's `Clock` port and randomness from its
  `RandomSource` port, and work out their state from stored times. A test with a manual clock and a
  fixed random sequence gets the same result every run.
- **They do not define the contract.** The fakes follow the backend's conventions where it is cheap
  ([alignment](#alignment-with-the-backend)), but the real API is designed with the backend in I04
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).

## Sample data

The sample data is the mockups' data: their restaurants, delivery fees, ratings and pizza sizes
([mockups](../ui/mockups/README.md),
[FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
All restaurant and driver names are fictional and must stay so; if one matches a real business,
it is renamed. Streets, the river and neighbourhoods are real places in Tirana, used only as
labels and positions, so positions look right on a real map later ([Maps](../modules/maps.md),
[FND-48](../decisions/project-foundation.md#fnd-48--real-tirana-street-names-on-the-synthetic-map)).
Tirana's side streets carry real Tirana names too. Street names for the other 15 cities'
synthetic maps are made up, **Approved (FND-53)** at the I02 stage gate. The sample
restaurants are in code, in `src/infrastructure/restaurants/`, not stored, and times are in
Europe/Tirane
([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)).

| Restaurant | Categories | Neighbourhood | Open | Preparation | Base fee | Seeded rating | Shows |
|---|---|---|---|---|---|---|---|
| Pizzeria Vesa | Pizza, Italian | Rruga e Kavajës | 11:00–23:00 | 20 min | 150 ALL | 4.7 from 320 | The mockups' sample order; a required size and optional extras |
| Byrektore Lulja | Byrek, Bakery | Pazari i Ri | 06:00–22:00 | 10 min | 100 ALL | 4.8 from 510 | Items with no options; the lowest fee |
| Zgara e Agimit | Grill, Albanian | Blloku | 11:00–23:00 | 25 min | 200 ALL | 4.6 from 280 | Declines every order ([decline](#decline-and-cancel)) |
| Kodra Burger Co. | Burgers | Myslym Shyri | 10:00–02:00 | 15 min | 150 ALL | 4.5 from 190 | Required choices and add-ons; open past midnight; the demo customer's past order |
| Hana Sushi Bar | Sushi, Asian | Near the Grand Park lake | 12:00–23:30 | 30 min | 250 ALL | 4.4 from 140 | Closed in the morning; the highest fee |
| Bowl & Leaf | Healthy, Salads | Selvia | 09:00–21:00 | 15 min | 150 ALL | 4.6 from 90 | A short menu; closed late in the evening |
| Kafe Drita | Coffee, Breakfast | Komuna e Parisit | 07:00–22:00 | 10 min | 100 ALL | 4.7 from 230 | Open from early morning |
| Mira Sweets | Desserts | Rruga e Durrësit | 08:00–18:00 | 15 min | 150 ALL | 4.9 from 410 | Closed in the evening, opening the next morning, as in the mockups |

Each menu has two to five categories and six to twelve items, with a description, a price in
whole lek ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)), and a placeholder
picture bundled with the app, since no food photos exist. Pizzeria Vesa's menu is the mockups'
menu. Examples of options:

- **Pizzeria Vesa, Pepperoni pizza, 950 ALL.** Size, required, one choice: Small 26 cm, Medium
  30 cm (+200 ALL), or Large 36 cm (+400 ALL); every Vesa pizza has these sizes. Extras, optional,
  up to three: extra mozzarella (+150 ALL), olives (+100 ALL), mushrooms (+120 ALL), chilli oil
  (+50 ALL).
- **Kodra Burger Co., Classic burger, 650 ALL.** Cooking, required, one choice: medium or well
  done. Side, required, one choice: fries, salad, or sweet potato fries (+120 ALL). Add-ons,
  optional, up to four: cheese (+100 ALL), bacon (+150 ALL), egg (+80 ALL), caramelised onion
  (+70 ALL).
- **Byrektore Lulja, Byrek with spinach, 150 ALL.** No options.

**Approved (FND-53):** the menus other than Pizzeria Vesa's, which the mockups do not
show, are made up for the fake, each showing what its row in the table says. The fourth Kodra
add-on, caramelised onion, was added so that "up to four" can be reached. Byrektore Lulja's
"Byrek with leeks" is sold out, to show an item the restaurant marked unavailable
([REQ-MENU-7](../requirements.md#restaurant-and-menu)). Mira Sweets' ice cream cup needs exactly
two flavours, to show a group with a minimum above one.

**Delivery fee and time.** The fake delivers within 7 km in a straight line of the restaurant. The
fee is the restaurant's base fee, above, up to 2 km, plus 50 ALL for each started kilometre after
that. The delivery time shown is the preparation time plus the ride time, rounded up to 5
minutes, as a 10-minute range. Every sample
restaurant is placed so that, from the demo address, the ride is under 2 km and 5 minutes, so the
mockups' fees and times hold there: for example 150 ALL and 25–35 min for Pizzeria Vesa, 100 ALL
for Byrektore Lulja. An address in another city, such as Durrës, is out of range of every
restaurant. There is no minimum order.

**Approved (FND-53):** the ride time for the delivery time shown before ordering is the
straight-line distance at 25 km/h, not the route on the synthetic map, because Restaurants may
not use Maps ([module map](../modules/README.md#dependency-graph)). The order's timeline uses the
route ([driver movement](#driver-movement)), so the arrival on the tracking screen may differ
slightly from the range shown before. Every sample restaurant is within about 1.3 km of the demo
address in a straight line.

**Ratings.** Each restaurant starts with the seeded rating in the table: an average food score and
a number of ratings. Each food score a customer sends is added to the restaurant's tally, which
the Restaurants fake keeps in its `rating-tallies` store and the Ratings fake adds to through the
Ratings ──> Restaurants edge (**Approved (FND-53)**, replacing the I01 design's tally in
System; [Ratings](../modules/ratings.md), [Restaurants](../modules/restaurants.md)). The
restaurant's public rating is
the seeded and new scores together, as the backend would work it out
([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)). As in the
mockups, the average is shown to one decimal and the number rounded down to ten, with a plus:
"4.7" and "320+ ratings".

**Demo customer.** One account is seeded: a dummy phone number ending 0001, first name "Demo", last name
"Customer" ([REQ-SIGN-7](../requirements.md#sign-in-and-account)), the mockups' address saved as
"Home", Rruga Myslym Shyri 24, Tirana, apartment 5, 2nd floor, and one delivered order from Kodra
Burger Co., so history, the receipt, reorder and rating can be shown at once. Any other valid
number creates a new account.

**Sample data for the extended features.** Implemented in I02-E08-026; what it holds was the
builder's call and is **Approved (FND-102)**
([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)), and the
choices of U212 are **Approved (FND-100)**
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)). Every
name, code and card is fictional or an obvious test value
([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment)).
Dated records are seeded relative to the moment of seeding, so they look the same after any
reset.

- **People.** Two sample friends, Ana and Besnik (dummy numbers ending 0002 and 0003), with
  no session, who write reviews, buy gift cards and join the group order.
- **No membership.** The demo customer starts without one, so the mockups' prices stay as they
  are; Demo can start one (U212).
- **Cards.** The demo customer's test Visa ending 4242, expiring 12/2030. Three card payments
  bought the sample gift cards.
- **Gift cards.** `DEMA-GFTC-3456`, 2,000 ALL, bought by the demo customer and not redeemed;
  `DEMA-GFTC-4567`, 1,000 ALL, bought by Ana and redeemed by the demo customer; and
  `DEMA-GFTC-2345`, 5,000 ALL, bought by Ana and still to redeem, to try the redeem form.
- **Credits.** The demo customer has 1,620 ALL: 120 of cashback expiring in 5 days, 300 of
  support's goodwill in 25 days, 200 of a promotion's reward in 300 days, and the redeemed gift
  card's 1,000 in 340 days, so 420 ALL show as expiring soon.
- **Promotions,** in the code as the restaurants are: a dish deal, a combo, free and cheaper
  delivery, a first-order offer, spend X save Y, a breakfast-hours campaign by cuisine, a
  cashback campaign, two member-only deals, two stamp cards and twelve promo codes, one or more
  for each condition of FND-71 (`DEMO10`, `DEMOBIG`, `DEMOONCE`, `DEMOTEN`, `DEMOFIRST`,
  `DEMOGIFT`, `DEMOSUSHI`, `DEMOGRILL`, `DEMODURRES`, `DEMOOLD`, `DEMOSOON`, `DEMOFREE`). None
  applies on its own to Pizzeria Vesa, so the mockups' cart, checkout and sample order keep
  their prices. Kodra Burger Co.'s card gives a free classic burger every 5th order, and the
  demo customer has 4 stamps; Byrektore Lulja's gives 200 ALL of credits every 4th. `DEMOGIFT`,
  sent by Ubigo, and `DEMO10`, typed in, are in the demo customer's wallet.
- **Group order.** One open group order from Pizzeria Vesa, hosted by the demo customer, with
  the invite code `7K2M-QX9P`; Ana has joined, and the host has a small Margherita and Ana a
  Caesar salad in it (U212).
- **Reviews.** Seven public reviews: three of Pizzeria Vesa, one by a customer with no name, shown
  as Ubigo customer, two with the restaurant's reply; one of Hana Sushi Bar and one of
  Byrektore Lulja; and two by the demo customer, as Demo C., of Kafe Drita, with its reply, and
  of Mira Sweets. All are on sample orders that are never served, so the demo customer's orders
  stay as the mockups show them.
- **Problem report.** One report waiting for Ubigo's review: the demo customer's classic burger
  from their delivered Kodra Burger Co. order, reported damaged, to be refunded as credits, so
  Demo's "Approve the refund" has a report to act on.
- **Favourites.** The demo customer's Pizzeria Vesa and Kodra Burger Co.'s classic burger.
- **Tags and price levels.** Every sample restaurant has a price level of one to three; dishes
  of Bowl & Leaf, Hana Sushi Bar, Kodra Burger Co. and Zgara e Agimit carry dietary tags.
- **Shops.** Market Fiku, a grocery whose fruit and vegetables are fixed packs and whose beer
  and wine are 18+, on Rruga e Elbasanit; Farmacia Kamomil, a pharmacy of over-the-counter
  products, on Rruga Sami Frashëri; Lulëtorja Zambak, a florist on Rruga Ismail Qemali, within
  2 km of every mockup restaurant; and Elektro Shkëndija, an electronics shop on Rruga e Dibrës,
  more than 2 km from Pizzeria Vesa, Hana Sushi Bar and the demo address, so both sides of the
  2 km limit of FND-57 can be shown. They have no cuisine and no price level. Discovery and
  search list them only once Demo's switch turns them on, so the mockups' screens show the
  mockups' eight restaurants; a reset turns it off again.
- **Ubigo's store.** Five products, from still water at 50 ALL to crisps at 200 ALL, in three
  warehouses: Ubigo Tirana West (Laprakë) with all five, Ubigo Tirana East (Kodra e Diellit)
  with water and crisps only, and Ubigo Durrës (Plazh) with water, cola and chocolate.

## Simulated clock and speed

System's `Clock` port is bound to a simulated clock ([System](../modules/system.md)). The clock is
stored as an anchor: a simulated time, the real time it was set, and a speed. The simulated now is
the anchor's simulated time plus the real time passed since, times the speed. Changing the speed
sets a new anchor, so time never jumps. The default speed is 1×, so a demo looks real;
[Demo](../modules/demo.md) offers 1×, 2×, 5×, 10× and 30×.

The whole app reads the same clock, so opening hours, the arrival estimate and the order's progress
agree. A reset sets the clock back to the real time at 1×. Tests bind a manual clock instead.

## Order progression

Placing an order fixes its timeline at once, from the restaurant's data and the synthetic route,
and stores it with the order. The order's status at any moment is the last step whose time has
come. Nothing is advanced by a running timer, so an order goes on progressing while the app is
closed, and a test sets the clock to a moment and reads the status.

Times at 1×, from the moment the order is placed:

| Step | When | Status after | The customer sees |
|---|---|---|---|
| Placed | At once | `awaitingAcceptance` | Waiting for the restaurant; cancel is offered ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines), [FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)) |
| Restaurant answers | 45 s after placing | `preparing`, or `declined` | Accepted with the preparation time, or declined with a reason ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)) |
| Driver assigned | 1 min after acceptance | `preparing` | The driver's first name and scooter; the driver rides to the restaurant |
| Picked up | When the preparation time has passed and the driver is at the restaurant, whichever is later | `onTheWay` | The driver rides to the address |
| Delivered | When the ride ends | `delivered` | Delivered; rating is offered |

`declined` and `cancelled` end the order before it is prepared. Each status change is stored with
its time, for the history and the receipt.

Placing is refused with a typed result, and no order is made, when the restaurant is closed
(`restaurant.closed`), the address is out of its range (`restaurant.outOfRange`), or an item or
option is no longer on the menu (`order.itemUnavailable`). A repeated `idempotencyKey` returns the
order already placed ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).

## Decline and cancel

**Decline.** The fake restaurant declines when:

- it is Zgara e Agimit, which declines every order with "The kitchen is too busy right now"; or
- [Demo](../modules/demo.md) asked for the next order to be declined, with "An item you ordered is
  no longer available"
  ([FND-46](../decisions/project-foundation.md#fnd-46--the-demo-decline-control-arms-the-next-order)).
  It does not decline an order already waiting. **Approved (FND-53):** the request is
  kept in memory only, so a reset, or closing and reopening the app, forgets it.

**Cancel by the customer.** Allowed only while the order waits for the restaurant
([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)). The fake compares the
clock's now with the stored answer time: before it, the order becomes `cancelled`; at or after it,
the cancel is refused with `order.cannotCancel`, and the app points to support
([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).

**Cancel by support.** After acceptance only support can cancel
([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)). The fake support
agent does not cancel by itself; a Demo control cancels an order in `preparing` or `onTheWay` with
"Cancelled by support", as a support agent would.

## Driver movement

The Tracking fake works out the driver from the order's timeline and the synthetic map; it stores
nothing of its own ([Tracking](../modules/tracking.md)).

- A driver is assigned at the step above, with a fictional first name from a short list, picked by
  the order's number, and a scooter.
- The driver starts 1 to 2 km from the restaurant, worked out from the order's ID, and follows the
  synthetic streets: to the restaurant, a wait there if early, then to the address.
- The ride time is the route's length at 25 km/h. The driver's position at any moment is the point
  that far along the route.
- The arrival estimate is the delivered step's time.
- The fake sends a new position at most every 2 seconds of real time; the screen moves the driver
  smoothly between them.
- A Demo control moves the driver to the next stop, which moves the order to its next step.

## Chat auto-replies

The Support fake answers as a support agent, after a delay on the clock, so the chat can be built
and tested before the backend has one
([FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).

- The first message of a conversation gets "Hi, this is Ubigo Support. How can we help?" after 5
  seconds.
- Each message then gets one reply after 10 seconds, chosen by words in it:
  - *cancel*: while the order waits, "You can cancel it yourself on the order page until the
    restaurant accepts it." After acceptance, "We have asked the restaurant and will update you
    here."
  - *where*, *late*, *how long*: "Your order is ⟨status⟩. It should arrive around ⟨time⟩."
  - *missing*, *wrong*, *cold*: "Sorry about that. We have noted it and will get back to you here."
  - anything else: "Thanks for your message. One of our team will reply here shortly."
- A pending reply is stored with its due time, so it arrives even if the app was closed meanwhile.
- A Demo control sends the pending reply now.
- **Approved (FND-53):**
  - The first message of a conversation gets only the greeting; the replies chosen by words start
    with the second message.
  - In a general conversation, with no order, *cancel* and *where*, *late*, *how long* get the
    "Thanks for your message" reply, since there is no order to speak of. Once an order has
    ended, the *where* reply gives its status only, with no arrival time.
  - A reply's words are fixed when the customer's message is sent, so a status in it is the
    order's status then.
  - The agent's words are the backend's, not the app's, so they are not in the text catalogue.

## Sign-in codes

The Account fake makes a 6-digit code from the `RandomSource` for each request, and the SMS fake
shows it on screen as a banner
([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)), with the
last code also on the demo page. The code's rules are on the [Account](../modules/account.md) page.
Tests bind a fixed sequence, so the code is known.

## Notifications as banners

Push notifications appear as in-app banners for now
([FND-27](../decisions/project-foundation.md#fnd-27--outside-services-are-fakes-for-now)). The
Notifications fake watches the Orders and Support fakes: whenever the `Scheduler` wakes them at a
step's time, each change that notifies becomes a notification, which the
[Notifications](../modules/notifications.md) module shows as a banner if the customer's settings
allow it ([REQ-NOT-5](../requirements.md#notifications)). The events are those of
[REQ-NOT-1 and REQ-NOT-2](../requirements.md#notifications).

The extended features add events that notify the same way: the sold-out prompt, a restaurant's
part declined, ready for pickup, a scheduled order accepted and a driver message, which follow
the order-updates setting; a problem report's outcome or refund, credits received, credits
expiring in 30 and in 7 days, the trial ending in 2 days, a renewal charged and a renewal
refused, under a new Money and membership switch; and a friend joining a group order and the
host placing it, under a new Group orders switch
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
U192, U193). For them the Notifications fake also watches Problem Reports, Group Orders,
Credits and Membership, **Approved (FND-99)**
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features),
U199). Implemented in I02-E08: the order and driver events come from the Orders and Support
fakes as the I02 events do. The fakes of Credits, Membership, Problem Reports and Group Orders
tell no one of their changes, so a news feed reads their state every 5 seconds on the clock
for the signed-in customer, from the moment it last read, kept in the `news-cursors` store;
a customer's first read only starts the cursor, so the sample data's past is not told, and
what came while the app was closed is listed without a banner. A problem report notifies when
its refund is given. The trial reminder is not sent once the member has cancelled (U212).

Each notification is also added to the notifications list behind the home bell, unread, which is
kept on the device, not in the fake backend
([FND-40](../decisions/project-foundation.md#fnd-40--notifications-list),
[persistence](../data/persistence.md#data-ownership)). Changes that happened while the app was
closed do not raise banners when it opens; they are added to the list, unread. The rules first
settled in I02, such as no notification for a cancelled order, are on the
[Notifications](../modules/notifications.md) page.

## Storage and reset

The fakes keep their state on the device, in IndexedDB, so it survives closing and reopening the
app
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
The database `ubigo-fake-backend` and its stores are listed in
[persistence](../data/persistence.md); it belongs to [System](../modules/system.md), and each
module's fake registers its stores, schema version and sample data with it. This keeps the [module
graph](../modules/README.md#dependency-graph): no fake reaches a module its own module may not use.

"Reset demo data" restores the sample data
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
It:

1. asks for confirmation;
2. empties every store of `ubigo-fake-backend` and seeds it again from each fake's sample data;
3. empties the device data in `ubigo-device`: session, cart, current address, addresses added
   before sign-in, the notifications list, and notification settings;
4. sets the clock back to the real time at 1×;
5. returns to Home, signed out.

As built, steps 2 and 3 delete both databases, so every store, registered yet or not, starts
again from its sample data, or empty, when it is next opened. Reset also turns the "fail the next
call" switch off and forgets Demo's "decline the next order" request, and each fake that keeps
anything in memory clears it then. Step 5 is the Demo page's: it goes to Home and loads the app
again, so the session and the cart held in memory start again from the cleared device data
([Demo](../modules/demo.md#key-business-rules)). **Approved (FND-53):** each store's
seed version is
kept in the database's `meta` store, so a release with new sample data reseeds only that store
([persistence](../data/persistence.md#change-rules)).

## Developer controls

The controls are on the [Demo](../modules/demo.md) page, which exists only while the fakes are
bound ([UI](../ui/README.md#demo-controls)).

| Control | Effect | Source |
|---|---|---|
| Reset demo data | As [above](#storage-and-reset) | [FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device) |
| Advance an order | Moves the order to its next status now, with any step before it such as assigning the driver, and every later step by the same amount | [FND-47](../decisions/project-foundation.md#fnd-47--the-demo-advance-control-moves-to-the-next-status) |
| Clock speed | 1×, 2×, 5×, 10× or 30× | Module list; the values are Approved (FND-44) |
| Decline the next order | The next order placed is declined, when the restaurant answers; an order already waiting is not | [FND-46](../decisions/project-foundation.md#fnd-46--the-demo-decline-control-arms-the-next-order) |
| Cancel as support | Cancels an accepted order with "Cancelled by support" | Approved (FND-44) |
| Move the driver on | Moves the driver to the next stop | Approved (FND-44) |
| Send the support reply now | Delivers the pending auto-reply | Approved (FND-44) |
| Show the last SMS code | Shows it again | Approved (FND-44) |
| End the session | Signs the customer out as an expired session would | Approved (FND-44) |
| Sign in as the demo customer | Signs the demo customer in with no SMS code | [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations) |
| Place a sample order | Places the mockups' Pizzeria Vesa order, which then progresses on the simulated clock; refused with `restaurant.closed` while the restaurant is closed | [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations), [FND-51](../decisions/project-foundation.md#fnd-51--the-demo-sample-order-keeps-the-opening-hours-rule) |
| Fill the sample cart, empty the cart | Keeps the mockups' sample cart on the device, or empties the cart there | [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations) |
| Fail the next call | The next backend call returns `network.unavailable`; set in System's fake-backend registry, which every fake asks before answering | Approved (FND-44) |
| Place a sample combined, scheduled or pickup order | Byrek from Byrektore Lulja and fries from Kodra Burger Co. as one delivery; or Pizzeria Vesa's Caesar salad for pickup, or for delivery in the first slot offered today (refused with `order.slotOutsideOpeningHours` when none is); each to the demo Home address, in cash, through the Checkout fake | [FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants), [FND-73](../decisions/project-foundation.md#fnd-73--scheduled-orders-same-day), [FND-74](../decisions/project-foundation.md#fnd-74--pickup); Approved (FND-102) |
| Answer a part | A chosen restaurant of a combined delivery accepts or declines its part now; `order.partNotWaiting` once it has answered | [FND-59](../decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others); Approved (FND-102) |
| Make a delivery late | Moves an order's delivery later by a chosen while, so a very late problem report can be tried; `order.cannotDelay` once it is delivered or has ended | [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U200 |
| Find an item sold out | The restaurant finds a chosen line of an order it prepares sold out and suggests a substitute suitable for the customer; `order.soldOutNoSubstitute` when none is (U230) | [FND-77](../decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering) |
| Mark collected | The restaurant marks a pickup order collected, which ends it | [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U156 |
| Fail the ID check | The customer shows no ID at handover, so the 18+ items are withheld and refunded or not collected | [FND-87](../decisions/project-foundation.md#fnd-87--age-restricted-products), U176 |
| Write as the driver | The order's driver sends any text in its chat now | [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U206 |
| Refuse the next card charge | The next charge, whatever it pays for, is refused | Approved (FND-102) |
| Make a card refund arrive now | Lists the signed-in customer's refunds to a card on their way, and makes a chosen one arrive now instead of 5 days after it was made; `payment.refundNotFound` for no such refund | [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U216 |
| Start, end or renew a membership | Starts one on the customer's first saved card, as joining does; ends it now, benefits and all; or ends the trial or month in progress so the next month is charged at once | [FND-78](../decisions/project-foundation.md#fnd-78--paid-membership), U212 |
| Expire a credit grant, grant goodwill | A chosen grant expires now; Ubigo grants goodwill credits of a chosen amount | [FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned) |
| Add a code to the wallet, add a stamp | Ubigo adds a sample promo code to the wallet; a stamp is added to a sample stamp card, as a delivered order adds | [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U165, U167 |
| List the sample shops | Discovery and search list the sample shops beside the mockups' restaurants, or leave them out; kept in the `sample-shops` store | Approved (FND-102) |
| Set a warehouse's stock | Sets how many of a Ubigo product a warehouse has | [FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse) |
| Reply to a review, hide a review | The restaurant replies to a public review; Ubigo hides one, which is then never served | [FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews) |
| Act as a friend in a group order | A sample friend joins the customer's open group order by its link, adds an item, changes its quantity or removes it | [FND-75](../decisions/project-foundation.md#fnd-75--group-orders), U200 |
| Approve a problem refund | Ubigo approves a full or partial refund for a report waiting for its review | [FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds), U178 |

The controls in the rows from "Place a sample combined, scheduled or pickup order" on are the
extended features' (I02-E08-025), in their own section of the Demo page. Each acts for the
signed-in customer through its module's demo hooks, and none uses up the "fail the next call"
switch. A control given something the sample data lacks returns `demo.notInSampleData`, and one
with nothing to act on, such as no friend left to join, `demo.nothingToActOn`
([Demo](../modules/demo.md#key-business-rules)). A refused control is shown as a plain sentence
from the text catalogue, with its failure code in brackets.

## Alignment with the backend

The fakes follow the backend's conventions where that is cheap
([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), so I04 has less to
change:

- Times are ISO-8601 UTC; money is in ALL
  ([FND-8](../decisions/project-foundation.md#fnd-8--payment),
  [FND-11](../decisions/project-foundation.md#fnd-11--launch-market)).
- Commands that create something (place an order, send a message, save an address) carry a GUID
  `idempotencyKey`.
- Lists that grow, such as order history, are paged.
- Failures have dotted codes, as the backend's `ApiResponse` envelope does.
- Names are camelCase. The app's own statuses are named values; the backend's numeric enums are
  mapped in the I04 adapters.

The backend has none of the customer features yet: no customer accounts, no restaurant accept step,
no customer pushes, and a private driver location
([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0)).
The fakes define that behaviour first, and the customer API is designed with the backend team when
I04 starts
([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)).

## Extended features (I02-E08)

I02 reopens to build the fakes the features of FND-55 to FND-97 need, including Ubigo's
warehouses and products, so I03 stays feature work
([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
[FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).
Everything below is Implemented in I02-E08 unless it says otherwise; the screens that use it
are Planned for I03. The behaviour comes only from the cited records, above all the rules the
user settled for these features
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)); where a fake
needs a rule the user has not decided, it says **Undecided**, and the gap is on the
[open decisions](../governance/open-decisions.md) page. Which module holds each fake follows the
[module map](../modules/README.md#modules), whose new modules and edges are **Approved (FND-99)**
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).

The [principles](#principles) above hold for every new fake: it works offline, reads the
simulated clock and the random source, works its state out from stored times rather than
timers, keeps its state in IndexedDB, and registers its stores and sample data with System, so
"Reset demo data" empties and reseeds them as it does the others
([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)).
Demo reaches the new modules to drive their fakes, **Approved (FND-99)**
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features),
U200); the controls are I02-E08-025's, listed under
[developer controls](#developer-controls). The sample data for the new features is
I02-E08-026's, listed under [sample data](#sample-data).

### Combined deliveries

- **Cart.** The cart takes items from up to three restaurants or shops. Each added restaurant
  must lie within 2 km, in a straight line, of the first restaurant in the cart; the distance is
  System's straight-line helper. When the first restaurant's items are all removed, the next
  becomes the first, and any restaurant then out of range is flagged for the customer to remove
  ([FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants),
  [FND-57](../decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together),
  [FND-86](../decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop); the
  flagging answers U56).
- **Implemented: the parts and the port.** `DeliveryPartsApi` (Orders) places a delivery from
  up to three restaurants as one order, as the Orders fake's own records do, with its parts and
  route in a `delivery-parts` store keyed by order ID. Placing refuses a repeated restaurant
  (`order.restaurantRepeated`), a fourth one (`order.tooManyRestaurants`) and one more than 2 km
  from the first (`order.restaurantTooFar`); each part is priced as a single order is. A
  single-restaurant order has no record: its one part is read from the order, so it can be
  added to. The order's own timeline is worked out from the parts and the route, so its status,
  notifications and the five-orders limit read it as they read any order
  ([FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants),
  [FND-57](../decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together)).
- **Implemented: one driver, the shortest route, timed preparation.** One driver rides to every
  stop, then to the address. The stops are visited in the order that makes the ride shortest,
  of equally short ones the order placed; each restaurant is told to start preparing so its food
  is ready as the driver collects it, and the driver waits only where a restaurant cannot be
  ready sooner. The rides come from the map through a `RoutePlanner` seam
  ([FND-56](../decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  answering U159).
- **Implemented: the fee.** The first restaurant's normal fee to the address, plus 100 ALL for
  each other restaurant
  ([FND-58](../decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants)).
- **Implemented: each part answers on its own.** Each part is answered 45 seconds after it is
  placed or added; Zgara e Agimit's part is declined as its orders are, with "The kitchen is too
  busy right now". A declined part drops: its items and surcharge come off, the next part going
  ahead becomes the base of the fee, and the route is planned again without its stop
  ([FND-59](../decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others)).
- **Implemented: cancel a part.** A part can be cancelled while it waits for its restaurant
  (`order.cannotCancelPart` after; `order.partNotFound` for a restaurant not in it), with the
  total, fee and route worked out again. When every part drops, the order ends as declined if
  any restaurant declined, and as cancelled only when the customer cancelled every part
  ([FND-61](../decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  answering U162).
- **Implemented: adding on.** Items from another restaurant can be quoted and added from
  acceptance until the driver reaches the first pick-up in route order (U224;
  `order.cannotAddOn` otherwise), within the same limits and fee. The quote gives the new
  arrival; up to 5 minutes later, exactly 5 included, the part is added without asking, and
  beyond that only when the request confirms an arrival at least as late as quoted
  (`order.laterArrivalNotConfirmed`, which leaves the parts and the arrival as they were).
  Adding re-plans the whole route; stops the driver has left for or collected keep their times,
  and restaurants already preparing keep their start. A repeated idempotency key adds nothing
  ([FND-60](../decisions/project-foundation.md#fnd-60--adding-a-restaurant-to-a-placed-order),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  answering U160). The extra is paid the same way as the order: a card order charges the same
  card, a cash order adds it to the cash due, and credits apply if the customer chooses (U158);
  the added restaurant's automatic deals apply, and the order's promo code extends to the added
  items when its conditions allow (U163). Implemented: the Checkout fake prices the order again
  with the addition and pays the difference through the order's bill before it is added; a
  refused, unknown or expired card (`payment.cardRefused`, `payment.cardNotFound`,
  `payment.cardExpired`) adds nothing and gives the credits back.
- **Implemented: tracking.** The Tracking fake follows the route through every stop to the
  address, with one arrival time, and lists the stops in the order visited, then those dropped,
  each with its part's status (waiting, preparing, picked up, declined or cancelled) and when it
  is planned to be ready; a warehouse stop has no status or ready time (`null`, U217)
  ([FND-62](../decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)).
- **Implemented: Ubigo's warehouse as a stop.** The warehouse is only a stop on the route,
  of kind warehouse; its part has no status of its own, as its products ride with the delivery
  and only restaurant parts show statuses (U217), so it never waits, declines or is cancelled
  on its own. It adds no surcharge, in the delivery parts' prices as on checkout's bill, and an
  addition of Ubigo products is added at once, leaving the fee as it was. Ubigo's store offers
  no pickup: a pickup with its products is refused as `order.pickupNotOffered` (U220). Its
  stock is reserved at placing, through
  checkout, in the `warehouse-reservations` store
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  answering U161); the reserved stock goes back when the card is refused, the order is never
  made, or the whole order drops (U197). The route and the limits treat a warehouse stop apart
  (it does not count toward the three restaurants or the 2 km). When every restaurant part
  drops, the Ubigo products are still delivered (U205). Ubigo products added on are reserved
  the same way before the addition is paid, and go back if it is not made (U161); a scheduled
  order of Ubigo products alone is confirmed 15 minutes before its preparation time, like a
  restaurant (U213). Placing through `OrdersApi.placeOrder`, without checkout, reserves nothing.
- **Rating.** The Ratings fake takes food stars for each restaurant, each added to that
  restaurant's tally, and one delivery score
  ([FND-63](../decisions/project-foundation.md#fnd-63--rating-a-combined-delivery)).
- **Five at once.** Placing through the Orders and Checkout fakes is refused as
  `order.tooManyInProgress` while the customer has five orders in progress, worked out from each
  order's timeline and the clock; each stored order counts once, a combined delivery included
  ([FND-64](../decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)). A
  scheduled order counts only once its restaurant accepts it (U152), and can be placed whatever
  the limit, which blocks only orders as soon as possible (U210).
  `DeliveryPartsApi.placeDelivery`, called directly rather than through checkout, checks it the
  same way; a retry under a key already placed gives that delivery back whatever the count.

### Scheduled orders and pickup

- **Scheduled.** The customer picks a 15-minute slot later the same day, from 30 minutes ahead,
  within every restaurant's opening hours; a restaurant closed now takes slots after it opens
  ([FND-73](../decisions/project-foundation.md#fnd-73--scheduled-orders-same-day),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Implemented in I02-E08: `FakeOrderArrangementsApi.offeredSlots` lists them, and placing checks
  the slot. The fake plans the order as soon as possible, then moves every step from the start
  of its preparation later, so it is done (delivered, or ready for pickup) as the slot starts;
  the restaurant is asked 15 minutes before it would start preparing and answers 45 seconds
  later, as for any order. Until then the order waits for the restaurant, can be cancelled, and
  does not count toward the five in progress (U152). The order is planned to arrive at the
  start of its slot, and any time within the slot counts as on time
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U195).
  Slots the kitchen and driver cannot reach are not offered, and placing refuses one as
  `order.slotTooSoon` (U208): the order must be done by the slot's start, counting the
  restaurant's answer, its preparation from when it is open, and a straight-line ride to the
  address. A slot that becomes unreachable after ordering keeps the as-soon-as-possible
  timeline, so the order is prepared at once and its new time is shown. A combined checkout
  checks the slot against every restaurant's hours and the reach in the same way.
- **Pickup.** A single-restaurant order with no delivery fee and no driver
  ([FND-74](../decisions/project-foundation.md#fnd-74--pickup)). Implemented in I02-E08: priced
  at the restaurant, so no range applies; ready for pickup when its preparation ends, and ended,
  as collected, when the restaurant marks it collected
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)),
  which Demo stands in for. An order with 18+ items has its ID checked at the counter when it
  is collected, and without ID the items are withheld and refunded as on a delivery (U208).
  Its ready time is kept in the order's timeline; its arrangements in
  the `order-extras` store, which starts empty, and an order with no record there was delivered
  as soon as possible.

### Group orders

The Group Orders fake keeps a shared cart a host starts, with a link; signed-in customers who
open the link add items labelled with their name; the host places it through the Orders fake,
under the combined-delivery rules
([FND-75](../decisions/project-foundation.md#fnd-75--group-orders)). Up to 10 people join; each
edits only their own items and the host can remove anyone's; once the host places or cancels it,
the link stops working and friends see its status, read-only
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
Implemented in I02-E08: the `group-orders` store, seeded with the sample group order, and hooks on
`FakeGroupOrdersApi` that stand for a friend on another device (`joinAs`, `addItemAs`,
`changeLineQuantityAs`, `removeLineAs`, `leaveAs`), which Demo's controls use (U200). A friend can
leave, which removes their items; the host cannot leave, only cancel
(`groupOrder.hostCannotLeave`). The invite is the app link `/group/` and a random code of two
groups of four letters and digits, such as `/group/7K2M-QX9P`, unique among stored group orders
(U207). The store is at schema version 2: version 1 records' tokens become codes, worked out
from the old token so each always gives the same code. Members follow the placed order through
the deliveries fake, `getGroupOrderProgress`, which asks the Group Orders fake, read only, for
the order placed (`placedOrderFor`) and gives its status, arrival and parts; it is refused as
`groupOrder.notMember`, `groupOrder.notPlaced` or `groupOrder.notFound`, and honours "fail the
next call" (U231, U233).

### Sold-out items

When the fake restaurant finds an ordered item sold out, the order carries a prompt: approve the
substitute the restaurant suggests, remove the item, or cancel the order. The prompt is stored
with its due time, 5 minutes on the clock, as a pending support reply is; if the customer has
not answered by then, the item is removed and the total reduced
([FND-77](../decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering)). An
approved substitute is charged at its own menu price
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
Implemented in I02-E08: `FakeSoldOutApi` keeps the prompts in the `order-extras` store
(schema version 3: each prompt keeps its substitute's 18+ mark, which an approved substitute's
line carries, a version 2 prompt's taken from the sample menus, U228); a
restaurant finds an item sold out only while it prepares the order, and only from Demo, which
names the line; the restaurant suggests the first other item of the line's menu suitable for
the customer, an 18+ item only when they confirmed their age, and Demo is refused as
`order.soldOutNoSubstitute` when none is (U230). An 18+ substitute named for a customer who has
not confirmed their age is refused as `order.ageNotConfirmed`, and an approved one is ID-checked
at handover like any 18+ line, withheld and refunded when the check fails (U176, U230). The
fake finds nothing sold out on its own, the builder's call, **Approved (FND-102)**. The Scheduler
wakes the fake when a prompt's time is up, only to tell those watching. When removing the
item, by choice or after the 5 minutes, leaves an order or a part empty, it is cancelled as
the restaurant's doing (Cancelled, sold out), and everything paid for it comes back, the card
first and then credits, with the code use returned
([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
U194); in a combined delivery, cancelling from the prompt cancels only that restaurant's part
(U175). Implemented for the whole order: once every line placed with it is removed, by answer
or when its 5 minutes run out, the order's timeline is cancelled at that moment as `soldOut`
and the Checkout fake pays everything back. Implemented for a part of a combined delivery: once
every line of a part is removed, the part is cancelled at that moment as `soldOut`, kept in the
part's `cancelledBy` in the `delivery-parts` store (schema version 3; a version 1 record's
cancelled parts become the customer's, and a version 2 record's lines get their 18+ mark from
the sample menus, as the `orders` store's version 1 lines do on reaching its version 2), and
the route is worked out without it; the Checkout
fake prices the rest again and refunds the difference, card first, keeping the code use. The
moment is worked out when the prompt is raised or answered and may still be to come; a
substitute approved in time takes it back. The substitute comes from the menu of the part
holding the line. When the card refuses the difference for a dearer substitute, the item is
removed instead (U211).

### Money: cards, fees, tips, credits, membership and gift cards

- **Cards.** **Implemented** (I02-E08-008). `FakeCardPaymentsApi` keeps the customer's saved
  cards, the payments made with them and their refunds, in the `saved-cards`, `card-payments` and
  `card-refunds` stores; orders are paid by card or cash, with credits on either
  ([FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash)).
  It accepts only three test numbers, each three groups of 0000 and then the last four: 4242
  (Visa), 4444 (Mastercard) and 0002 (a Visa it always refuses). It keeps only the brand, the
  last four digits and the expiry
  ([FND-94](../decisions/project-foundation.md#fnd-94--the-software-must-be-developable-in-the-devbox-environment),
  [FND-104](../decisions/project-foundation.md#fnd-104--dummy-phone-and-card-numbers-are-joined-from-parts)).
  The sample data gives the demo customer the test Visa ending 4242, expiring 12/2030. A card is
  charged in full, and a refused charge takes nothing; refunds go back to the payment's card, up
  to what is left of it; one idempotency key never saves, charges or refunds twice
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Other fakes charge and refund with `chargeCustomer` and `refundCustomer`, which need no
  session, and Demo can refuse the next charge with `refuseNextCharge`. A refund to the card is
  on its way, then counts as arrived 5 days after it was made (U216): the Scheduler wakes the
  fake at the next refund due, from the app initializer's `start()`, each new refund and a
  reset, and it stores `arrivedAt`; Demo makes one arrive at once with `arriveRefundNow`
  (`payment.refundNotFound` for an unknown one). A charge to a card whose expiry month has
  ended in Tirana is refused as `payment.cardExpired` (U209), and so is saving a card already
  expired (U223). Deleting an account removes its saved cards and keeps its payments and
  refunds, with the customer replaced by the fixed ID `anonymised` (U209).
- **Price parts.** Implemented in the Orders fake's pure rules (`pricing-rules.ts`,
  `price-parts-rules.ts`): the delivery fee with 100 ALL for each extra restaurant or shop, none
  for a Ubigo warehouse stop, a flat 100 ALL for Ubigo products alone, none for pickup, and the
  member's free base above 700 ALL of food before discounts; the service fee, 5% of the food
  total after promotions rounded up to the next 10 ALL, then 50 to 200 ALL; and the tips, 5, 10
  or 15% of the same total rounded up the same way, or a custom amount; pickup has no service
  fee or tip
  ([FND-58](../decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants),
  [FND-78](../decisions/project-foundation.md#fnd-78--paid-membership),
  [FND-80](../decisions/project-foundation.md#fnd-80--tipping-the-driver),
  [FND-81](../decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees),
  [FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  After a part drops, the next restaurant becomes the base. A member's free delivery earned when
  ordering stays free when the food total later falls to 700 ALL or below (U185), and a
  free-delivery promotion removes only the base fee, never the surcharges (U186). The service
  fee is worked out again on the remaining food, with the difference refunded (U203). When
  only a warehouse stop remains, the Ubigo-only flat fee applies, with the difference refunded
  (U205).
- **Checkout.** Implemented: the Checkout fake quotes every price part and places the order:
  it spends the credits chosen, charges a card in full, counts the promo code's use, then has
  the Orders fake make the order under the ID it paid for, each step under the order's
  idempotency key; a refused step gives back what was done. Each order's bill is kept in the
  `order-bills` store. When an order is declined or cancelled, the card is refunded and the
  credits come back, worked out at each call, when a timeline changes, and when the Scheduler
  wakes it at the next decline. A tip after delivery is added once (`order.tipAlreadyAdded`),
  by card or credits, through its own call: a step of its own, with or without a rating (U226).
  The whole tip goes to the driver
  ([FND-80](../decisions/project-foundation.md#fnd-80--tipping-the-driver),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U190).
  Every drop in the total is paid back through the bill, the card first and then credits beyond
  what the card paid: a declined or cancelled part, a sold-out item's price difference or an
  emptied order, and 18+ lines withheld at handover (U147, U148, U175, U176, U194). Single,
  pickup, scheduled, combined and group orders are all placed through checkout.
- **Credits.** Each grant is stored with its earned date and expires 12 months later on the
  clock. Spending takes the grants closest to expiry first. Credits spent on a declined or
  cancelled order return with their original expiry; a grant expired meanwhile stays expired.
  When part of a combined delivery drops, the cash due goes down first
  ([FND-67](../decisions/project-foundation.md#fnd-67--spending-credits-at-checkout) to
  [FND-69](../decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead)).
  Grants come from promotions' cashback and rewards, support's refunds and goodwill, and gift
  cards ([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned),
  [FND-93](../decisions/project-foundation.md#fnd-93--gift-cards)).
  **Implemented (I02-E08-007):** `FakeCreditsApi` keeps one ledger per customer in the
  `credits` store, seeded with the sample credits; other fakes grant through its `ICreditGrants`
  seam, and Demo can expire a grant at once. The wallet gives the credits expiring within 30 days
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  When the total of an order paid by card and credits drops, credits come back only for the
  amount beyond what the card paid (U148); when only part of a spend comes back, the
  latest-expiring credits are returned first, each with its own expiry (U202). The
  [Credits](../modules/credits.md#as-built) page describes the port and failure codes.
- **Membership.** **Implemented** (I02-E08-009). 1,500 ALL a month by card, after a 14-day free
  trial from joining; the paid period renews on the clock. A cancelled membership keeps its
  benefits to the end of the period. A member's base delivery fee is free when the food total
  before discounts is above 700 ALL; surcharges are still charged
  ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)). `FakeMembershipApi`
  keeps each customer's latest membership in the `memberships` store; each paid month starts on
  the same day of the month in Tirana as the first, or the month's last day when it is shorter,
  never drifting (U222), and is charged through the Payments fake when the membership is next
  read. Joining with an expired card, trial or not, is refused as `payment.cardExpired` (U209,
  U227). Joining needs a saved card and each customer gets one trial ever; a refused month is
  retried at each read for 3 days, then the membership ends
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  [membership](../modules/membership.md)).
- **Gift cards.** **Implemented** (I02-E08-010). Bought by card for 1,000, 2,000 or 5,000 ALL;
  the buyer gets a code; redeeming it in the wallet adds credits that expire 12 months later
  ([FND-93](../decisions/project-foundation.md#fnd-93--gift-cards)). `FakeGiftCardsApi` keeps
  each card by its code in the `gift-cards` store only once the card payment is taken, and
  grants credits once per code, to anyone, the buyer included, through the Credits fake. A code
  unredeemed 12 months after purchase expires, and the buyer lists the cards they bought with
  whether each was redeemed
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)). A
  code has the form XXXX-XXXX-XXXX, **Approved (FND-100)** as the builder proposed (U190)
  ([gift cards](../modules/gift-cards.md)).

### Promotions

- The fake applies every automatic promotion that fits (restaurant deals, combos, free or
  cheaper delivery, the first-order offer, spend-X-save-Y, campaigns), plus at most one promo
  code ([FND-65](../decisions/project-foundation.md#fnd-65--kinds-of-promotions-and-earned-credits),
  [FND-70](../decisions/project-foundation.md#fnd-70--combining-promotions)).
- A promo code is checked against each of its conditions, and a refusal names the condition
  that failed ([FND-71](../decisions/project-foundation.md#fnd-71--promo-code-conditions)).
- On delivery, loyalty stamps are counted per restaurant, and cashback and rewards are granted
  as credits at the promotion's own rate
  ([FND-66](../decisions/project-foundation.md#fnd-66--how-credits-are-earned)).
- The Promotions fake feeds each restaurant's offer summary into a store the Restaurants fake
  owns, as the Ratings fake feeds the rating tally, for the badges and the "free delivery", "has
  offers" and "member deals" filters
  ([FND-72](../decisions/project-foundation.md#fnd-72--where-promotions-are-shown),
  [FND-83](../decisions/project-foundation.md#fnd-83--filters-and-sorting)).
- **Implemented (I02-E08-006):** `FakePromotionsApi` lists the automatic promotions that fit an
  order, checks a promo code condition by condition, and records each code's use in the
  `promo-code-uses` store; a declined or cancelled order's use is given back. Codes typed in the
  wallet or at checkout, or added by Ubigo, are kept in the `saved-codes` store. A delivered order
  adds a stamp to each running stamp card of its restaurants, in the `stamp-cards` store; the Nth
  stamp grants credits or a free dish, kept in the `stamp-rewards` store with when it was earned
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Percentage promotions and cashback are rounded to the nearest 10 ALL, a half rounding up (U187);
  cashback is a percentage of the food total after promotions, added as credits on delivery (U168);
  a code or deal limited to certain restaurants applies only to their items in a combined delivery
  (U188); a free-dish stamp reward is offered at checkout as "Add your free dish" at 0 ALL and is
  valid for 30 days after it is earned (U189). The sample promotions are listed
  [above](#sample-data). A campaign or other automatic promotion whose reward is credits grants
  them on delivery, as cashback is (FND-66). Implemented: `FakeOfferFeed` feeds each place's
  current offers, with who gets each, from the promotions running, again after a reset and
  whenever the Scheduler wakes it at a promotion's start, end or change of hours; a shop has no
  main cuisine, so a category deal never shows there (U190). The Restaurants fake sums them up
  for the signed-in customer, so the first-order offer shows to a new customer only and a
  member-only deal counts as an offer for a member only (I02-E08-003). An
  order priced again uses the terms valid when it was placed (U211). Implemented: a free dish is
  claimed with the checkout request's `freeDishReward`, with the options chosen for it; the
  Checkout fake adds the dish to its restaurant's part with those options, checked as any line's
  are, the stack takes its price before options off, paid extras staying paid (U214), placing has
  the reward once, and it comes back when the order is declined or cancelled before its restaurant
  accepts it (U189). The [Promotions](../modules/promotions.md#as-built) page describes what is
  built.

### Shops, Ubigo products and warehouses

- **Shops.** The Restaurants fake also lists shops of any kind, such as groceries, pharmacies,
  flowers and electronics
  ([FND-86](../decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)).
  Alcohol and tobacco are marked 18+; pharmacies list over-the-counter products only
  ([FND-87](../decisions/project-foundation.md#fnd-87--age-restricted-products)); goods sold by
  weight are fixed packs at a fixed price
  ([FND-88](../decisions/project-foundation.md#fnd-88--weighed-goods-only-as-fixed-packs)).
  Shops work like restaurants: they accept or decline orders, keep opening hours and follow the
  same delivery fee rules
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U179).
  Implemented in I02-E08: the four sample shops, of each kind FND-86 names, listed once Demo's
  switch turns them on ([sample data](#sample-data),
  [Restaurants](../modules/restaurants.md#key-business-rules)).
- **Tags and lists.** Dishes carry dietary tags (vegetarian, vegan, gluten-free, halal, spicy),
  restaurants a price level of one to three, and lists sort and filter as FND-83 says
  ([FND-83](../decisions/project-foundation.md#fnd-83--filters-and-sorting),
  [FND-84](../decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes),
  [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)). The other sorts,
  every filter, combined as all must match (U181), and each listing's offer summary in the
  `offer-summaries` store, which the Promotions fake sets, are Implemented in I02-E08.
  Recommended, the default, lists open places first, then ranks them by their stars minus 0.5 for
  each kilometre of distance, an unrated place counting as 4.0 stars; places with offers keep
  their position and show a badge (U180, U198). The price filter takes several levels at once
  and passes a restaurant at any of them (U218); shops have no price level, so with it on only
  restaurants show (U219).
- **Ubigo's store.** Ubigo's own products are browsed in its store like any shop, suggested in
  the cart, at checkout and while an order is prepared, and can be ordered on their own. There
  are several warehouses in different areas and cities, each with its stock; an order uses the
  warehouse nearest the driver's route that has the products in stock. Added to a restaurant or
  shop order, the warehouse is a free extra stop outside the three stops and the 2 km rule.
  Alone, Ubigo products pay a flat 100 ALL fee plus the service fee, the fee free for members
  above 700 ALL. They can be added on the tracking screen until the first pick-up
  ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)).
  The warehouse is only a stop: the products are reserved from its stock when the order is
  placed, and it neither accepts nor declines
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Implemented in I02-E08: three sample warehouses with their stock in the `warehouse-stock`
  store, which a reset restores, and `FakeWarehouses` to find, reserve and put back stock and,
  for Demo, set it. The store ("Ubigo Store") is listed with the other shops at the nearest
  warehouse within 7 km in the place's city, not where none is in range, and is open around
  the clock (U197). An order uses, of the warehouses in range holding every product, the one
  nearest the driver's route; Ubigo products alone are confirmed at once (U204). A product no
  warehouse in range holds is unavailable on the store's page, and checkout refuses what no
  warehouse in range holds with `order.outOfStock`; the Out of stock wording is I03's. The
  restaurants port's `ubigoSuggestions` gives the products to suggest on the cart, checkout and
  tracking screens: those a warehouse in range has in stock; which ones each screen shows is
  I03-E30's.

### Reviews, delivery preferences, driver chat and problem reports

- **Reviews.** When the customer leaves "Post as public review" on, the Ratings fake adds the
  comment as a review, with the first name and last initial, the date and the stars, to a store
  the Restaurants fake owns, as it adds the food score to the tally
  ([FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews)). Implemented in
  I02-E08: the `reviews` store; Demo's controls reply to a review and hide one, which is then
  never served. Reviews are listed newest first, 10 at a time, each with that restaurant's food
  stars; a combined delivery's one comment becomes a review on each restaurant rated, and a
  customer without a name appears as Ubigo customer
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U196),
  through `RestaurantsApi.reviews`. The `reviews` store is seeded with the sample reviews.
  Implemented for U221: the customer edits the comment and stars of their own review at any
  time, which marks it Edited (`editedAt`) and keeps the reply, or deletes it with its reply,
  through `RatingsApi.editReview` and `deleteReview`. The `rating-tallies` store keeps the food
  scores taken back beside those added, so the public rating takes out a deleted review's stars
  and swaps an edited one's, a sample review's too.
- **Favourites.** The `favourites` store keeps each signed-in customer's favourite IDs, seeded
  with the demo customer's Pizzeria Vesa and Kodra Burger Co.'s classic burger
  ([Favourites](../modules/favourites.md)). Implemented in I02-E08.
- **Leave at the door.** Refused when cash is to be collected or the order holds 18+ items
  ([FND-89](../decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door)).
  Implemented in I02-E08, chosen per order in its arrangements; an order with 18+ items also
  needs the customer's confirmation of age. Its default is the address's last choice
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  U176, U209): `FakeOrderArrangementsApi.leaveAtDoorDefault` reads it from the latest delivery
  the signed-in customer placed to the same place, so no new store is kept; off when there is
  none.
- **Delivered.** The driver marks the delivery delivered, at the delivered step, with no PIN or
  photo ([FND-91](../decisions/project-foundation.md#fnd-91--the-driver-marks-a-delivery-delivered)).
  Without an ID check the 18+ items are not handed over
  ([FND-87](../decisions/project-foundation.md#fnd-87--age-restricted-products)); they are taken
  off the order, refunded on a card and not collected on cash
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Implemented in I02-E08: Demo makes an order's check fail, and the order's arrangements then
  list the withheld lines.
- **Driver chat.** Text only
  ([FND-90](../decisions/project-foundation.md#fnd-90--chatting-with-the-driver)); it opens when a
  driver is assigned, and the customer can write until 1 hour after delivery, after which it stays
  readable ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)):
  a message is taken up to that moment, delivered or not, and refused as
  `support.driverChatClosed` after it (U225).
  Implemented in I02-E08: the `driver-chats` store, one chat for each delivery, combined or not,
  reading the driver's assignment, first pick-up and arrival from the Orders fake's delivery
  plan. The fake driver writes On my way at the first pick-up and I am outside on arrival, unless
  the order ended undelivered first, and answers OK, noted 20 seconds after each customer
  message (U206). The chat is started when the driver is assigned; a reply to come is stored
  with its due time, and the Scheduler wakes the fake for each. The hook `addDriverMessage`
  stands for the driver writing any text, which Demo's "Write as the driver" uses (U200).
- **Problem reports.** Accepted up to 24 hours after the delivered step
  ([FND-82](../decisions/project-foundation.md#fnd-82--reporting-a-problem-with-an-order-and-refunds)),
  one per order, naming the items and the problem, with up to 3 photos, each a JPEG or PNG of at
  most 1600 px on its longer side and 1 MB, which the fake checks (`problemReport.photoTooLarge`,
  `problemReport.photoUnreadable`, U209); a very late delivery must have come more than 30 minutes
  past its latest estimate. Missing items are refunded at once at their price; Ubigo reviews any
  other problem and approves an amount. The customer chooses credits or, for a card order, the
  card; a card refund goes to the card first
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Implemented in I02-E08: the `problem-reports` store; Ubigo's review is the hook `reviewReport`,
  and goodwill credits the hook `grantGoodwill`. In the fake the latest estimate is the planned
  delivery time, so a delivery is very late only if Demo's "Make a delivery late" makes it late
  (U200). A refund for an item is the line's price after any promotions on it, per unit, so one of
  several units can be reported, and Ubigo's review approves at most the order's food total plus
  its delivery fee
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need), U201).
  Implemented: the Checkout fake's `paidFor` gives what each line was paid and the cap; a collected
  pickup order can be reported, never as very late (U209). The store is at schema version 2, with
  each item's units.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/infrastructure/system/fake-backend/` | The fake backend's two databases, the store registry, reset, and the fail-next-call switch | Implemented |
| `src/infrastructure/system/time/`, `randomness/` | The simulated clock and scheduler, and the seeded random source | Implemented |
| `src/infrastructure/<module>/` | Each module's fake, its rules and its sample data, listed on its page | Implemented |
| `src/infrastructure/demo/` | The demo controls and their hooks on the fakes ([Demo](../modules/demo.md)) | Implemented |
| `src/composition/fake-backend.providers.ts` | Binds every port to its fake, gathering the providers of each module | Implemented |
| `src/composition/fakes/` | One providers file for each module's fakes | Implemented |
