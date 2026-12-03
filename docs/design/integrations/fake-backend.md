# Fake Backend

Owns how the in-app fakes stand in for the backend and the other outside services: their sample
data, the simulated clock, how orders, drivers and chats move on, where their state is kept, and
the controls a developer has over them.

## Version and status

- **Design version:** `D0.2.0`.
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
  Details first settled in the I02 code are marked **Proposed (builder's call)**, pending the I02
  stage gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).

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
synthetic maps are left to the I02 stage gate; until then they are made up. The sample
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

**Proposed (builder's call):** the menus other than Pizzeria Vesa's, which the mockups do not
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

**Proposed (builder's call):** the ride time for the delivery time shown before ordering is the
straight-line distance at 25 km/h, not the route on the synthetic map, because Restaurants may
not use Maps ([module map](../modules/README.md#dependency-graph)). The order's timeline uses the
route ([driver movement](#driver-movement)), so the arrival on the tracking screen may differ
slightly from the range shown before. Every sample restaurant is within about 1.3 km of the demo
address in a straight line.

**Ratings.** Each restaurant starts with the seeded rating in the table: an average food score and
a number of ratings. Each food score a customer sends is added to the restaurant's tally, which
the Restaurants fake keeps in its `rating-tallies` store and the Ratings fake adds to through the
Ratings ──> Restaurants edge (**Proposed (builder's call)**, replacing the I01 design's tally in
System; [Ratings](../modules/ratings.md), [Restaurants](../modules/restaurants.md)). The
restaurant's public rating is
the seeded and new scores together, as the backend would work it out
([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)). As in the
mockups, the average is shown to one decimal and the number rounded down to ten, with a plus:
"4.7" and "320+ ratings".

**Demo customer.** One account is seeded: phone `+355 69 000 0001`, first name "Demo", last name
"Customer" ([REQ-SIGN-7](../requirements.md#sign-in-and-account)), the mockups' address saved as
"Home", Rruga Myslym Shyri 24, Tirana, apartment 5, 2nd floor, and one delivered order from Kodra
Burger Co., so history, the receipt, reorder and rating can be shown at once. Any other valid
number creates a new account.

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
  It does not decline an order already waiting. **Proposed (builder's call):** the request is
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
- **Proposed (builder's call):**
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
([Demo](../modules/demo.md#key-business-rules)). **Proposed (builder's call):** each store's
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
| Sign in as the demo customer | Signs +355 69 000 0001 in with no SMS code | [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations) |
| Place a sample order | Places the mockups' Pizzeria Vesa order, which then progresses on the simulated clock; refused with `restaurant.closed` while the restaurant is closed | [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations), [FND-51](../decisions/project-foundation.md#fnd-51--the-demo-sample-order-keeps-the-opening-hours-rule) |
| Fill the sample cart, empty the cart | Keeps the mockups' sample cart on the device, or empties the cart there | [FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations) |
| Fail the next call | The next backend call returns `network.unavailable`; set in System's fake-backend registry, which every fake asks before answering | Approved (FND-44) |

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

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/infrastructure/system/fake-backend/` | The fake backend's two databases, the store registry, reset, and the fail-next-call switch | Implemented |
| `src/infrastructure/system/time/`, `randomness/` | The simulated clock and scheduler, and the seeded random source | Implemented |
| `src/infrastructure/<module>/` | Each module's fake, its rules and its sample data, listed on its page | Implemented |
| `src/infrastructure/demo/` | The demo controls and their hooks on the fakes ([Demo](../modules/demo.md)) | Implemented |
| `src/composition/fake-backend.providers.ts` | Binds every port to its fake, gathering the providers of each module | Implemented |
| `src/composition/fakes/` | One providers file for each module's fakes | Implemented |
