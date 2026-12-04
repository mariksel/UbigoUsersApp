# Orders

Owns an order from checkout to its end: placing it, the restaurant's answer, cancelling, its
status, and the history, receipt and reorder after it.

## Version and status

- **Design version:** `D0.2.7`.
- **Status:** The port, its fake with the simulated progress, and reorder are Implemented in I02
  ([I02-E04-008](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-008-orders-fake.md));
  checkout, the orders list, the order page and the receipt are Implemented read-only in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-002](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-002-cart-and-checkout-screens.md),
  [I02-E06-003](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-003-orders-and-tracking-screens.md));
  the other use cases, and the screens' actions, are Planned for I03. The steps are approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) steps 6 to
  8), payment in [FND-8](../decisions/project-foundation.md#fnd-8--payment), sign-in at checkout in
  [FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required), the restaurant's
  answer in [FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines) and
  cancelling in [FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation); the
  module's boundary and the status names are Approved (FND-44). The port and its fake, with the
  simulated progress, are built in the foundations initiative (I02), the screens and use cases in
  I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [checkout](../requirements.md#checkout), [order tracking](../requirements.md#order-tracking)
(the status) and [after delivery](../requirements.md#after-delivery) (history, receipt, reorder).

- Checkout: the address, the price breakdown (items and delivery fee), the payment method, and
  placing the order
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 6).
- The order's status lifecycle, from waiting for the restaurant to delivered, declined or
  cancelled.
- Cancelling while the order waits for the restaurant
  ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation)).
- Order history, the receipt, and reorder
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 8).
- It leaves the driver's position and the arrival estimate to [Tracking](tracking.md), rating to
  [Ratings](ratings.md), and help to [Support](support.md).

## Key business rules

- Payment is cash on delivery only, in ALL; checkout confirms the order and shows what to pay in
  cash ([FND-8](../decisions/project-foundation.md#fnd-8--payment)). **Superseded** by
  [FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash): orders
  are paid by card or cash, with credits on either. The fakes of I02-E08 take card and cash,
  and checkout's choice between them comes with I03-E18; the other new rules for Orders are in
  the [requirements](../requirements.md) and the [module map](README.md#modules), whose new
  modules and edges are **Approved (FND-99)**.
- Placing an order needs sign-in by phone and SMS code; checkout interrupts for it
  ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required),
  [FND-9](../decisions/project-foundation.md#fnd-9--sign-up-and-sign-in-method)).
- A placed order waits for the restaurant. The customer sees that it waits, then that it was
  accepted, with the preparation time, or declined, with a reason
  ([FND-15](../decisions/project-foundation.md#fnd-15--restaurant-accepts-or-declines)).
- The customer can cancel only while the order waits for the restaurant. After acceptance, the
  customer contacts support
  ([FND-16](../decisions/project-foundation.md#fnd-16--customer-cancellation),
  [FND-17](../decisions/project-foundation.md#fnd-17--contact-and-support)).
- **Approved (FND-44):**
  - The statuses are `awaitingAcceptance`, `preparing` (accepted), `onTheWay` (the driver has
    picked it up), `delivered`, `declined` and `cancelled`. The last three end the order. Each
    change is kept with its time, which the history and receipt show.
  - The customer sees each status under the label the
    [requirements](../requirements.md#order-tracking) give it (REQ-TRK-4), from the text
    catalogue:

    | Code | Customer-facing label |
    |---|---|
    | `awaitingAcceptance` | Waiting for the restaurant |
    | `preparing` | Preparing |
    | `onTheWay` | On the way |
    | `delivered` | Delivered |
    | `declined` | Declined |
    | `cancelled` | Cancelled |

  - Checkout asks the backend for a quote (items at current prices, delivery fee, total) before
    placing, so the backend's prices are the ones charged.
  - Placing sends an `idempotencyKey`, as the backend's commands do
    ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)), so a retried place
    cannot make two orders.
  - Checkout shows the cart's note for the restaurant ([Cart](cart.md), REQ-CART-4) and the
    address's instructions for the driver ([Addresses](addresses.md), REQ-ADDR-6), and sends both
    with the order.
  - Checkout lets the customer say which amount they will pay with, so the driver brings change
    (REQ-CHK-6).
  - Cancelling races the restaurant's answer: the backend decides, and a cancel that arrives after
    acceptance is refused as `order.cannotCancel`.
  - Reorder copies a past order's items and options into a new cart, replacing the current cart
    after asking, and leaves out what is no longer on the menu, saying so.
  - The history lists active orders first, then past ones, newest first (REQ-AFT-1); it is
    paged, as the backend's results are
    ([O-3](../decisions/project-foundation.md#o-3--backend-api-conventions)).
  - The receipt shows the restaurant, the items with options, the delivery fee, the total paid in
    cash, the address and the times.
  - Several orders can be in progress at once; the app does not limit it. **Superseded** by
    [FND-64](../decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once):
    at most five, a combined delivery counting as one.
- **Approved (FND-53):**
  - The quote also gives the delivery time as a range counted from acceptance, such as 25–35
    min, as discovery shows it ([Restaurants](restaurants.md)).
  - Reorder is a pure step, `reorderCart(order, restaurant, menu)`, which gives the new cart at
    the menu's current prices and the lines left out; the use case asks before it replaces the
    current cart.
  - A placed order keeps its own copy of the delivery address, so editing or removing the saved
    address does not change it.
  - Deleting the account keeps the customer's orders, as the restaurant's records
    ([Account](account.md#key-business-rules)).
  - `watchOrders` tells each change of the signed-in customer's orders after it is placed. A
    change that happened while no one was watching, such as while the app was closed, arrives
    marked `isCatchUp`, to be listed without a banner.
  - In the fake, the order's rides follow the synthetic streets. Orders may not use Maps, so the
    Orders fake asks a `RidePlanner`, an abstract class in its own Infrastructure folder, which
    the composition root binds to `MapRidePlanner` in Tracking's, the same route the driver
    follows.
  - The failure codes are `order.noItems`, `order.itemUnavailable`, `order.payWithTooLow` (the
    amount to pay with is less than the total), `order.notFound`, `order.cannotCancel` and, for
    Demo, `order.nothingToAdvance`; `restaurant.notFound`, `restaurant.closed` and
    `restaurant.outOfRange` for the restaurant; and Account's `session.ended`. They keep the names
    the code uses
    ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- Checkout asks for a full delivery address even while the other screens browse at the device's
  location
  ([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).
- **Approved (FND-53)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)),
  where they differ from the approved mockups or the mockups leave them open:
  - Checkout shows no map above the address, as the mockup does, since Orders may not use Maps.
  - Checkout's actions, such as "Place order", are shown but do nothing until I03; they are not
    drawn disabled, so the page keeps the mockup's look.
  - The screens read Orders' and the other modules' ports themselves and shape what they show
    with pure view functions; there are no application services until I03's use cases.
  - The orders list loads 20 orders at a time, with a "Show more orders" button for the next 20.
    The list rows, the receipt and the order page around the tracking panel and the rating are
    the builder's design, since no mockup draws them. A delivered order also shows an "Order
    again" button, inactive until reorder is built in I03.
  - The order page is Orders', and draws its tracking panel and its rating form from Tracking
    and Ratings through `OrderParts`, which the route binds
    ([UI](../ui/README.md#parts-from-other-modules)), since Orders may use neither.
- **Price parts, checkout and the limit of five**, Implemented in the fakes for I02-E08-005,
  I02-E08-011 and I02-E08-017; the screens and use cases come in I03:
  - An order's price parts are the food total, the delivery fee with a surcharge for each extra
    stop, the service fee, each promotion's discount, the tip, the credits used, and what is
    left to pay by card or in cash (REQ-CHK-3). The receipt summary shows them, with the payment;
    the app shows no fiscal invoice
    ([FND-92](../decisions/project-foundation.md#fnd-92--fiscal-receipts-on-paper)).
  - The delivery fee is the first restaurant's or shop's normal fee to the address, plus 100 ALL
    for each other one; a Ubigo warehouse stop adds nothing; Ubigo products alone pay a flat
    100 ALL; pickup pays none. A member's base fee is free when the food total before discounts,
    Ubigo products included, is above 700 ALL, not at it; the surcharges stay
    ([FND-58](../decisions/project-foundation.md#fnd-58--delivery-fee-for-a-delivery-from-several-restaurants),
    [FND-74](../decisions/project-foundation.md#fnd-74--pickup),
    [FND-78](../decisions/project-foundation.md#fnd-78--paid-membership),
    [FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  - When a part drops, its surcharge comes off, and when the first drops the next becomes the
    base at its own fee
    ([FND-59](../decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others),
    [FND-61](../decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)).
    A member's free delivery earned when ordering stays free when a part later drops and the
    food total falls to 700 ALL or below (U185); a free-delivery promotion removes only the base
    fee, not the surcharges (U186)
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
    When every restaurant part drops and only Ubigo products remain, they are still delivered
    at the Ubigo-only flat fee, and the difference is refunded (U205). A delivery's own prices
    (`DeliveryPartsApi`) are before membership and promotions, so a member's free base fee
    shows on checkout's bill only (U228).
  - The service fee is 5% of the food total after promotions, rounded up to the next 10 ALL,
    then at least 50 and at most 200 ALL; the quick tips are 5, 10 and 15% of the same total,
    rounded up the same way, or a custom amount. Pickup has neither. When a part drops, the
    service fee is worked out again on the remaining food, with the same rounding and bounds,
    and the difference is refunded (U203)
    ([FND-80](../decisions/project-foundation.md#fnd-80--tipping-the-driver),
    [FND-81](../decisions/project-foundation.md#fnd-81--a-service-fee-and-no-other-extra-fees),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  - Credits may pay the whole total, service fee and tip included, and no more; on a cash order
    the tip is added to the cash due unless credits cover it. A card is charged in full when the
    order is placed; when the order is declined or cancelled, the card is refunded and the
    credits come back
    ([FND-67](../decisions/project-foundation.md#fnd-67--spending-credits-at-checkout),
    [FND-69](../decisions/project-foundation.md#fnd-69--credits-come-back-when-an-order-does-not-go-ahead),
    [FND-79](../decisions/project-foundation.md#fnd-79--orders-can-be-paid-by-card-or-cash),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  - Placing applies at most one promo code, refused naming the condition that stops it, with
    Promotions' `promotion.*` codes
    ([FND-70](../decisions/project-foundation.md#fnd-70--combining-promotions),
    [FND-71](../decisions/project-foundation.md#fnd-71--promo-code-conditions)). It spends the
    credits, charges the card and counts the code's use, each under the order's idempotency key,
    so a retry makes one order, one charge and one spend; if a step is refused, what was done is
    given back and nothing is made.
  - A free-dish stamp reward is claimed at checkout with `freeDishReward` on the request, the
    reward and the options chosen for its dish: the dish is added to the part of its restaurant
    with those options, checked as any line's are, so a missing required choice is refused as
    `order.itemUnavailable`. Its price before options comes off, and any option that costs extra
    is paid. A reward that is not the customer's, has been had, was earned 30 days ago or more,
    or is from none of the order's restaurants is refused as `promotion.rewardNotFound`,
    `promotion.rewardUsed`, `promotion.rewardExpired` or `promotion.rewardWrongRestaurant`.
    Placing has the reward once, with the code's use, under the order's key; the reward comes
    back when the order is declined or cancelled before its restaurant accepts it, and stays had
    when the order is cancelled after that or only its restaurant's part drops
    ([Promotions](promotions.md),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U189, U214, U215).
  - A tip after delivery is its own step, added once, with or without a rating, and paid by card
    or credits (FND-80; U226, the builder's call, **Approved (FND-102)**); a second tip is
    refused as `order.tipAlreadyAdded`.
  - A customer can have up to five orders in progress; a sixth is refused as
    `order.tooManyInProgress` until one is delivered, declined or cancelled. Each order counts
    once, a combined delivery included. A scheduled order can be placed whatever the limit
    (U210). Checkout, `OrdersApi.placeOrder` and `DeliveryPartsApi.placeDelivery` all apply it;
    a retried delivery placed already under its key is given back whatever the count
    ([FND-64](../decisions/project-foundation.md#fnd-64--up-to-five-orders-in-progress-at-once),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  - When an order's items change after placing (a substitute, a removed item, an addition), it
    is priced again by the promotions' terms valid when it was placed; a promo code that no
    longer qualifies drops out, and the tip stays at its amount. When the card refuses the
    difference for a dearer substitute, the item is removed instead (U211). As built, a dropped
    code's use is not given back, as that is not decided.
  - A host placing a group order through checkout has the group order checked before anything
    is spent or charged: it must be open, or placed already as this order, and the customer its
    host; otherwise placing is refused with Group Orders' `groupOrder.notFound`,
    `groupOrder.notHost` or `groupOrder.closed` and nothing is made. If the group order is
    closed in the moment between that check and marking it placed, the order made is withdrawn
    while it awaits acceptance, the money is given back, and the same code is returned
    (FND-75, U228).
  - The new failure codes are `order.tooManyInProgress`, `order.tipNotOffered` (a tip on a
    pickup order), `order.tipEmpty`, `order.notDelivered`, `order.tipAlreadyAdded` and, from
    Demo making a delivery late, `order.cannotDelay`; Credits' `credits.noAmount`,
    `credits.overOrderTotal` and `credits.notEnough`; Payments' `payment.cardNotFound`,
    `payment.cardRefused` and `payment.cardExpired`; and Promotions' `promotion.*` codes.
- **Combined deliveries, their route and adding on**, Implemented in the fakes for
  I02-E08-012, I02-E08-013 and I02-E08-014; the screens and use cases come in I03
  ([fake backend](../integrations/fake-backend.md#combined-deliveries)):
  - A delivery from up to three restaurants is one order, placed once; each restaurant's part
    answers, can be cancelled while it waits, and drops on its own. A repeated restaurant, a
    fourth one, or one more than 2 km in a straight line from the first (when adding on, from
    the placed order's restaurant) is refused; a Ubigo warehouse stop counts toward neither limit
    ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse),
    [FND-55](../decisions/project-foundation.md#fnd-55--building-a-delivery-from-several-restaurants),
    [FND-57](../decisions/project-foundation.md#fnd-57--at-most-three-restaurants-close-together),
    [FND-59](../decisions/project-foundation.md#fnd-59--one-restaurant-declining-does-not-stop-the-others),
    [FND-61](../decisions/project-foundation.md#fnd-61--cancelling-a-part-of-a-combined-delivery)).
  - A part's status is waiting, preparing, picked up, declined or cancelled
    ([FND-62](../decisions/project-foundation.md#fnd-62--tracking-a-combined-delivery)). The
    order is accepted when any part placed with it is; when every part drops, it ends as declined
    if any restaurant declined, and as cancelled only when the customer cancelled every part
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U162).
  - One driver visits the stops in the order that makes the route shortest, and each restaurant
    starts preparing so its food is ready as the driver collects it
    ([FND-56](../decisions/project-foundation.md#fnd-56--one-driver-collects-every-part-of-a-delivery),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U159).
  - Another restaurant's items can be added from acceptance until the driver reaches the first
    pick-up in route order (U224). An addition that makes the delivery up to 5 minutes later,
    exactly 5 included, is added at once; a later one needs the customer to confirm the new
    arrival, and a refused one leaves the parts and the arrival as they were
    ([FND-60](../decisions/project-foundation.md#fnd-60--adding-a-restaurant-to-a-placed-order),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U160).
  - Ubigo products at checkout, Implemented in the fakes for I02-E08
    ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U161, U197, U204, U205): quoting and placing pick the warehouse that serves them, of those
    within 7 km of the address in its city holding every product, the one nearest the driver's
    route through the order's restaurants (for Ubigo products alone, the nearest the address).
    None gives `order.outOfStock`. Placing reserves the products before any card is charged,
    once per order however often it is retried, in the `warehouse-reservations` store; they go
    back when the card is refused, the order is never made, or the whole order drops. The
    warehouse is a route stop of kind warehouse, counting toward no limit and adding no
    surcharge, in the delivery's own prices (`pricesOfParts`) as on checkout's bill. Its part
    has no status of its own: its products ride with the delivery, and only restaurant parts
    show statuses (U217), so its `version` and its tracked stop's status are `null`; it never
    waits, declines or is cancelled on its own (`order.cannotCancelPart`), and an order of
    Ubigo products alone is confirmed at once. `WarehouseStops`
    (`warehouse-stops.ts`) does this for `FakeCheckoutApi`, and hands the Orders and deliveries
    fakes a restaurant lookup (`SampleLookup`) with the store at the chosen warehouse.
    Ubigo products added to a placed order are reserved the same way, from the warehouse
    nearest its route, before the addition is paid, and go back if it is not made (U161). A
    scheduled order of Ubigo products alone is confirmed as soon as it is asked, with no 45
    second answer (U204), and Ubigo products added on are added at once. Ubigo's store offers
    delivery only: a pickup with Ubigo products is refused as `order.pickupNotOffered` (U220).
    Not built: reserving for orders placed through
    `OrdersApi.placeOrder` or `DeliveryPartsApi.placeDelivery` outside checkout.
  - The failure codes are `order.tooManyRestaurants`, `order.restaurantTooFar`,
    `order.restaurantRepeated`, `order.partNotFound`, `order.cannotCancelPart`,
    `order.cannotAddOn`, `order.laterArrivalNotConfirmed` and `order.outOfStock`; Payments'
    `payment.cardNotFound`, `payment.cardRefused` and `payment.cardExpired` when an addition is
    paid; and, when Demo answers for a part that has answered already, `order.partNotWaiting`.
  - An addition is paid as the order is: the order is priced again with it, promotions and the
    order's code included, and the difference is charged to the order's card or added to the
    cash due; credits the customer chooses (`creditsToUse`) go toward it first, up to what it
    costs (U158, U163). The added restaurant's own automatic deals apply, and the order's code
    does not reach added items its conditions exclude. Choosing no credits spends none (U228), so
    `credits.noAmount` does not arise here. A refused card adds nothing and gives the credits
    back, with
    Payments' and Credits' codes; Ubigo products no warehouse in range holds give
    `order.outOfStock`. A retried addition pays once.

- **Scheduled orders, pickup, sold-out items and the handover**, Implemented in the fakes for
  I02-E08-015, I02-E08-016, I02-E08-020 and I02-E08-024; the screens and use cases come in I03
  ([fake backend](../integrations/fake-backend.md#scheduled-orders-and-pickup)):
  - An order's `arrangements` (`OrderArrangements`) say delivery or pickup, as soon as possible
    or in a `TimeSlot`, leave at the door, and the confirmation of age; none given is a delivery
    as soon as possible, handed over.
  - A slot is 15 minutes wide, later the same day in Tirana, starting at least 30 minutes from
    now, within every restaurant's opening hours; a restaurant closed now takes slots after it
    opens. The restaurant is asked 15 minutes before it would start preparing, so the order is
    done as the slot starts; until it answers, the customer can cancel, and the order does not
    count toward the five in progress
    ([FND-73](../decisions/project-foundation.md#fnd-73--scheduled-orders-same-day),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U152 to U155).
  - A pickup order is from one restaurant, priced at the restaurant with no delivery fee and no
    range. It is ready for pickup when its preparation ends, with no driver, and ends, as
    collected, when the restaurant marks it collected
    ([FND-74](../decisions/project-foundation.md#fnd-74--pickup),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U156). Its statuses are `readyForPickup` and `collected`.
  - While it prepares an order, a restaurant can find an item sold out and suggest a substitute
    from its menu. The customer has 5 minutes to approve it, at its own menu price in the same
    quantity, remove the item, or cancel the order, even though accepted; with no answer the item
    is removed and the subtotal reduced
    ([FND-77](../decisions/project-foundation.md#fnd-77--sold-out-items-after-ordering),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U175). When removing the item leaves an order or a part empty, it is cancelled as the
    restaurant's doing (`cancelledBy` `soldOut`, "Cancelled, sold out"), and everything paid
    for it comes back, the card first and then credits (U194). Removing, or letting run out,
    the prompts of every line an order was placed with cancels it at the last removal, with its
    code use returned. In a combined delivery, a part whose every line goes is cancelled on its
    own, the part's `cancelledBy` `soldOut`, while the rest goes ahead: the order is priced
    again without it, its surcharge and service fee recalculated, the difference refunded card
    first, and the code use kept. Its cancellation is set for the moment its last line goes,
    which may still be to come while a prompt is open; the route leaves the part out from then
    (U215), and an approved substitute takes the cancellation back. Cancelling the order from a
    prompt in a combined delivery cancels only that line's part, as the customer's (U175). When
    every part drops, the order ends cancelled by `soldOut` if any part was emptied as sold out,
    or by the customer otherwise (U215). A substitute comes from the menu of the part holding
    the line. An 18+ substitute is offered only to a customer who confirmed their age, as when
    ordering one, and is otherwise refused as `order.ageNotConfirmed`; Demo's "find an item sold
    out" suggests the first other item suitable for the customer, or is refused as
    `order.soldOutNoSubstitute` when none is (U230).
  - Each quote line and order line carries its item's 18+ mark (`isAgeRestricted`), kept with
    the order (orders store schema 2, delivery parts schema 3, stored lines given the mark from
    the sample menus on migration); an approved substitute carries its own menu item's mark,
    kept on the sold-out prompt (`order-extras` store schema 3, older prompts marked from the
    sample menus) (U228). Its line is ID-checked at handover as the mark says: an approved 18+
    substitute like any 18+ line, withheld and refunded when the check fails (U176), and a
    substitute that is not 18+ no longer (U230). A dearer substitute taken back for a refused
    card restores the line's mark as placed (U211).
  - An order with 18+ items needs the customer's confirmation of age; leave at the door is
    refused for 18+ items or when cash is to be collected. At handover the driver checks ID; if
    the check fails, the 18+ lines are taken off: refunded on a card order, not collected on a
    cash order ([FND-87](../decisions/project-foundation.md#fnd-87--age-restricted-products),
    [FND-89](../decisions/project-foundation.md#fnd-89--delivery-instructions-and-leave-at-the-door),
    [FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
    U176). The address's instructions, up to 300 characters, go with the order, as before.
    Leave at the door starts as the address's last choice: `leaveAtDoorDefault(address)` gives
    the choice of the latest delivery to the same place, off when there is none (U209). Using it
    as the checkout's default is for I03.
  - A pickup order with 18+ items has its ID checked at the counter when it is collected; without
    it the 18+ lines are withheld and refunded as on a delivery (U208).
  - Slots the kitchen and driver cannot reach are not offered, and placing refuses one as
    `order.slotTooSoon`: the order must be done by the slot's start, counting the restaurant's
    answer, its preparation from when it is open, and a straight-line ride to the address. A
    slot that becomes unreachable after ordering keeps the order as soon as possible, with its
    new time shown (U208).
  - The failure codes are `order.slotNotToday`, `order.slotTooSoon`,
    `order.slotOutsideOpeningHours`, `order.pickupOneRestaurant`, `order.pickupNotOffered`,
    `order.notPickup`,
    `order.notReadyForPickup`, `order.leaveAtDoorWithCash`, `order.leaveAtDoorAgeRestricted`,
    `order.ageNotConfirmed`, `order.noIdCheck`, `order.soldOutPromptNotFound`,
    `order.soldOutAnswered`, `order.soldOutLineNotFound`, `order.soldOutTooLate` and
    `order.soldOutNoSubstitute`.
  - Joined through checkout: the Checkout fake passes the `arrangements` on, prices pickup
    without the service fee and tip (U150), and records in the order's bill the money a
    sold-out item or withheld 18+ items move; a combined checkout checks a slot against every
    restaurant's opening hours and its reach.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer who orders), [Addresses](addresses.md) (the
  delivery address), [Restaurants](restaurants.md) (restaurants, items and prices), [Cart](cart.md)
  (the cart checked out, and reorder), and [System](system.md).
- **Used by:** [Tracking](tracking.md), [Ratings](ratings.md), [Support](support.md),
  [Notifications](notifications.md), and [Demo](demo.md).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `OrdersApi` | The backend's orders: quote, place, cancel, read one, history, and changes to the customer's orders | `FakeOrdersApi`: stores orders in IndexedDB ([FND-30](../decisions/project-foundation.md#fnd-30--fake-backend-state-is-kept-on-the-device)) and works out each order's status from its timeline and the clock ([fake backend](../integrations/fake-backend.md#order-progression)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)); the backend has no restaurant accept step or customer orders today ([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0)) |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class OrdersApi {
    quote(request: IQuoteRequest): Promise<Result<OrderQuote, QuoteFailure>>;
    placeOrder(request: IPlaceOrderRequest): Promise<Result<IOrderSnapshot, PlaceOrderFailure>>;
    cancelOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, CancelOrderFailure>>;
    getOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, ReadOrderFailure>>;
    listOrders(request: IOrderPageRequest): Promise<Result<IOrderPage, ReadOrderFailure>>;
    watchOrders(listener: (change: IOrderChange) => void): ISubscription;
}
// IQuoteRequest: restaurantId, items, deliveryAddress. IPlaceOrderRequest adds
// noteForRestaurant, payWith (Money | null) and idempotencyKey.
// IOrderSnapshot: order (what was placed) and version (its status and changes).
// IOrderPageRequest: pageNumber, pageSize. IOrderPage adds items and totalCount.
// IOrderChange: status, at, isCatchUp, snapshot.
```

`CheckoutApi`, the backend's checkout with every price part, Implemented for I02-E08-011; its
fake is `FakeCheckoutApi`, which places through `FakeOrdersApi` and keeps how each order is paid
in the `order-bills` store:

```ts
abstract class CheckoutApi {
    quote(request: ICheckoutQuoteRequest): Promise<Result<CheckoutQuote, CheckoutQuoteFailure>>;
    placeOrder(
        request: IPlaceCheckoutRequest,
    ): Promise<Result<IOrderReceipt, PlaceCheckoutFailure>>;
    receipt(orderId: OrderId): Promise<Result<IOrderReceipt, ReadOrderFailure>>;
    addTip(request: IAddTipRequest): Promise<Result<IOrderReceipt, AddTipFailure>>;
}
// ICheckoutQuoteRequest: IQuoteRequest with promoCode, tip (TipChoice) and creditsToUse.
// IPlaceCheckoutRequest adds noteForRestaurant, payment (a saved card, or cash with payWith)
// and idempotencyKey. IOrderReceipt: snapshot and bill (OrderBill: the price parts, payment,
// credit spend and tip after delivery). IAddTipRequest: orderId, amount, payment (card or
// credits) and idempotencyKey.
```

`DeliveryPartsApi`, the backend's deliveries from several restaurants and additions to a placed
order, Implemented for I02-E08-012 to I02-E08-014; its fake is `FakeDeliveryPartsApi`, which
stores the order through `FakeOrdersApi` and the parts and route in the `delivery-parts` store:

```ts
abstract class DeliveryPartsApi {
    placeDelivery(
        request: IPlaceDeliveryRequest,
    ): Promise<Result<IDeliveryParts, PlaceDeliveryFailure>>;
    getDeliveryParts(orderId: OrderId): Promise<Result<IDeliveryParts, ReadOrderFailure>>;
    getGroupOrderProgress(
        groupOrderId: GroupOrderId,
    ): Promise<Result<IGroupOrderProgress, FollowGroupOrderFailure>>;
    cancelPart(
        orderId: OrderId,
        restaurantId: RestaurantId,
    ): Promise<Result<IDeliveryParts, CancelPartFailure>>;
    quoteAddOn(
        orderId: OrderId,
        request: IAddOnRequest,
    ): Promise<Result<IAddOnQuote, AddOnFailure>>;
    addToDelivery(
        orderId: OrderId,
        request: IAddToDeliveryRequest,
    ): Promise<Result<IDeliveryParts, AddToDeliveryFailure>>;
}
// IPlaceDeliveryRequest: parts (restaurantId and items each), deliveryAddress,
// noteForRestaurant, payWith and idempotencyKey. IDeliveryParts: orderId, parts (DeliveryPart
// and PartVersion each), stopOrder, prices, estimatedDeliveryAt and asOf. IAddOnRequest:
// restaurantId and items; IAddToDeliveryRequest adds confirmedArrivalAt and idempotencyKey.
// IAddOnQuote: part, prices, estimatedDeliveryAt, currentDeliveryAt and shouldConfirm.
// IGroupOrderProgress: groupOrderId, orderId, status, estimatedDeliveryAt, parts and asOf.
```

`getGroupOrderProgress` lets the members of a placed group order follow the host's order, read
only (U231, U233, the builder's call, **Approved (FND-102)**): the fake asks Group Orders
through its `OrderGroups` seam, read only, which order the group order was placed as for the
signed-in member, and refuses with `groupOrder.notMember`, `groupOrder.notPlaced` or
`groupOrder.notFound`, besides `session.ended`, `order.notFound` and "fail the next call".

`OrderArrangementsApi` and `SoldOutApi`, Implemented for I02-E08-015, I02-E08-016, I02-E08-020
and I02-E08-024; their fakes are `FakeOrderArrangementsApi` and `FakeSoldOutApi`, which read the
order through `FakeOrdersApi` and keep each order's arrangements, prompts and handover in the
`order-extras` store; the arrangements fake reads the signed-in customer through Account's
`FakeSignedInCustomer`:

```ts
abstract class OrderArrangementsApi {
    offeredSlots(
        restaurantIds: List<RestaurantId>,
        deliverTo: GeoPoint | null, // null for pickup
    ): Promise<Result<List<TimeSlot>, OfferedSlotsFailure>>;
    leaveAtDoorDefault(address: Address): Promise<Result<boolean, LeaveAtDoorDefaultFailure>>;
    getArrangements(
        orderId: OrderId,
    ): Promise<Result<IOrderArrangementsDetails, ReadOrderFailure>>;
}
abstract class SoldOutApi {
    getSoldOutItems(orderId: OrderId): Promise<Result<ISoldOutItems, ReadOrderFailure>>;
    answerPrompt(
        orderId: OrderId,
        promptId: SoldOutPromptId,
        answer: SoldOutAnswer,
    ): Promise<Result<ISoldOutItems, AnswerSoldOutPromptFailure>>;
    watchPrompts(listener: (change: ISoldOutChange) => void): ISubscription;
}
// IQuoteRequest gains arrangements (OrderArrangements), optional. IOrderArrangementsDetails:
// arrangements, pickup (restaurant name, neighbourhood, city, position, readyAt, or null),
// idCheck and withheldLines. ISoldOutItems: prompts, remainingLines and itemsSubtotal.
// ISoldOutChange: prompt and at.
```

The deliveries fake reaches the map's rides through `RoutePlanner`, an abstract class in
Orders' Infrastructure folder, as `RidePlanner` is, bound to `MapRoutePlanner` in Tracking's.

The Checkout fake reaches cards, credits, promotions and memberships on the backend's side
through four abstract classes in Orders' Infrastructure folder, as `RidePlanner` is reached:
`OrderCardPayments`, bound to the Payments fake; `OrderMembership`, bound to the Membership
fake; and `OrderCredits` and `OrderPromotions`, bound with the Credits and Promotions fakes.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/orders/` | The order and its version, its lines, its statuses and their changes, decline reasons, who cancelled, the quote and the price breakdown | Implemented |
| `src/application-core/orders/` | The `OrdersApi` port, its requests and results, and `reorderCart` | Implemented |
| `src/domain/orders/pricing/` | Price parts, the delivery fee with its surcharges, discounts, tip choices, the payment choice, the bill and the checkout quote | Implemented |
| `src/application-core/orders/checkout-*.ts`, `order-receipt.ts`, `tip-request.ts` | The `CheckoutApi` port, its requests and results | Implemented |
| `src/domain/orders/parts/` | A delivery's part and its version, part statuses, stop kinds, the limits of three restaurants within 2 km, and the parts' failure codes | Implemented |
| `src/application-core/orders/delivery-*.ts` | The `DeliveryPartsApi` port, its requests and results | Implemented |
| `src/infrastructure/orders/warehouse-stops.ts`, `persisted-warehouse-reservation.ts`, `sample-lookup.ts` | The warehouse serving an order's Ubigo products, its reservation and release, and the `warehouse-reservations` store | Implemented |
| `src/infrastructure/orders/fake-delivery-parts-api.ts`, `delivery-*.ts`, `visit-order.ts`, `route-planner.ts`, `stored-delivery.ts`, `persisted-delivery.ts` | The deliveries fake: placing, each part's answer and cancelling, the shortest route and timed preparation, adding on, the order's timeline from its parts, and the `delivery-parts` store | Implemented |
| `src/domain/orders/time-slot.ts`, `order-arrangements.ts`, `sold-out-*.ts`, `id-check.ts`, `schedule-failure.ts`, `pickup-failure.ts`, `handover-failure.ts` | Slots, an order's arrangements, sold-out prompts and answers, the ID check and their failure codes | Implemented |
| `src/application-core/orders/order-arrangements-*.ts`, `sold-out-*.ts` | The `OrderArrangementsApi` and `SoldOutApi` ports, their requests and results | Implemented |
| `src/infrastructure/orders/fake-order-arrangements-api.ts`, `fake-sold-out-api.ts`, `arranged-placing.ts`, `schedule-rules.ts`, `slot-reach.ts`, `scheduled-timeline.ts`, `pickup-*.ts`, `handover-*.ts`, `leave-at-door-rules.ts`, `sold-out-rules.ts`, `order-extras-store.ts`, `persisted-order-extras.ts`, `persisted-pickup-times.ts` | The arrangements and sold-out fakes: slots, scheduled and pickup timelines, the handover checks, prompts, and the `order-extras` store | Implemented |
| `src/application/orders/` | Use cases: quote, place, cancel, history, receipt, reorder | Planned for I03 |
| `src/infrastructure/orders/pricing-rules.ts`, `price-parts-rules.ts`, `checkout-*.ts`, `fake-checkout-api.ts`, `order-limit.ts`, `order-bills-store.ts`, `persisted-order-bill.ts`, `persisted-price-parts.ts`, `cash-order-bill.ts`, `order-card-payments.ts`, `order-credits.ts`, `order-promotions.ts`, `order-membership.ts` and their adapters | The pricing rules, the Checkout fake, the limit of five, the `orderBills` store, and the seams to the money fakes | Implemented |
| `src/infrastructure/orders/` | `FakeOrdersApi`, the timeline and pricing rules, `RidePlanner`, the sample past order, the `orders` store and the persisted order | Implemented |
| `src/ui/orders/` | Read-only: checkout, the orders list, the order page with its `OrderParts` slot for the tracking panel and the rating form, the receipt, their view functions, and `OrderStripFeed`, which fills the shell's order strip with the newest order in progress; the shell's `App` starts it as the app opens, and starting it again does nothing; `order-format.ts`, with `orderNumberText`, the `UB-…` number the orders screens and the Demo page show | Implemented read-only; actions Planned for I03 |
| `src/ui/system/text/checkout-text.ts`, `order-screens-text.ts` | The checkout's and the order screens' words, two of the text catalogue's per-module files | Implemented |
