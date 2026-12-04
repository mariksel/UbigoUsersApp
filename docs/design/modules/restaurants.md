# Restaurants

Owns what a customer can order from: the restaurants that deliver to an address, their public
ratings, menus, items, options and add-ons; and, for the extended features, shops of any kind,
Ubigo's own store and its warehouses, and public reviews.

## Version and status

- **Design version:** `D0.4.4`.
- **Status:** The port, its fake, the sample data and the rating tally are Implemented in I02
  ([I02-E04-007](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-007-restaurants-and-menus-fake.md));
  Home, search, the restaurant page and the item sheet are Implemented read-only in I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations),
  [I02-E06-001](../../backlogs/I02-foundations/I02-E06-read-only-key-screens/I02-E06-001-discovery-and-menu-screens.md));
  the use cases, and the screens' actions, are Planned for I03. The steps are approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) steps 3
  and 4); the module's boundary is approved in the [module map](README.md). The port and its fake,
  with sample data, are built in the foundations initiative (I02), the screens and use cases in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details first
  settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the user
  approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).
- **Extended features:** the module's new scope, shops, Ubigo's store and its warehouses, and
  public reviews, with its use of Favourites, is **Approved (FND-99)**
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  Its port changes and fakes are Implemented in I02-E08 (I02-E08-002, 003, 004 and 022), as the
  rules below say; the screens are Planned for I03 (I03-E17, I03-E24 to I03-E26, I03-E30)
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).
  The fakes' names, calls and failure codes were the builder's call and are **Approved
  (FND-102)**: the user approved them at the second I02 stage gate
  ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [discover restaurants](../requirements.md#discover-restaurants) and [restaurant and
menu](../requirements.md#restaurant-and-menu).

- Discovery: the restaurants that deliver to the current address, search, categories, open or
  closed, delivery fee and delivery time
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 3).
- The restaurant page: its menu by category, item details with a photo, options and add-ons
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) step 4).
- The public rating on restaurant cards and the restaurant page: the average food score and the
  number of ratings
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings)).
- It leaves the cart to [Cart](cart.md) and the final price to [Orders](orders.md).

Implemented in the fakes in I02-E08, with the screens Planned for I03, as
[FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features) places
them:

- Shops: a shop is a restaurant with a kind (restaurant, supermarket, pharmacy and so on),
  sharing its lists, page, cart and order flow; the code word stays `restaurant`. Shops' 18+
  marks, packs and dietary tags, restaurants' price levels (shops have none, U219), and the
  sorts and filters of the lists.
- Ubigo's own store: a shop of Ubigo's kind, browsed like any shop, with Ubigo's products; its
  warehouses are the store's locations with stock.
- Public reviews on the restaurant page, fed by [Ratings](ratings.md) the way the star average
  is, and each restaurant's offer summary, shown as badges, fed by
  [Promotions](promotions.md). Restaurants owns both and reads neither module.
- The hearts on cards and dishes, the favourites row on Home and the favourites list, from the
  IDs that [Favourites](favourites.md) keeps.

## Key business rules

- Restaurants and menus can be browsed without signing in
  ([FND-14](../decisions/project-foundation.md#fnd-14--when-sign-in-is-required)).
- Prices are in ALL ([FND-11](../decisions/project-foundation.md#fnd-11--launch-market)).
- The backend has no public restaurant list, opening hours or menu options today, so the fake
  defines them first
  ([O-2](../decisions/project-foundation.md#o-2--the-backend-excludes-a-customer-facing-app-in-v0),
  [FND-5](../decisions/project-foundation.md#fnd-5--who-the-app-is-for)).
- **Approved (FND-44):**
  - Discovery takes the address's position (`GeoPoint`) and city, not the address itself, since
    Restaurants may not use Addresses ([module map](README.md#dependency-graph)).
  - The backend works out the delivery fee, the delivery time, and whether a restaurant delivers to
    a position; the app shows what it returns.
  - A closed restaurant is listed, marked closed with when it opens, and its menu can be read but
    not ordered from.
  - An item has a name, a description, a price, an optional photo, and option groups. A group is
    required or optional, single or multiple choice, with a minimum and maximum, and each choice
    may add to the price.
  - Search matches restaurant names, categories and item names.
  - **Approved (FND-53):** search looks only at the restaurants that deliver to the
    place. A name matches when it holds the searched text, ignoring case, accents and extra
    spaces, so "fergese" finds "Fërgesë"; blank text finds nothing. Restaurants whose name or
    category matches, and dishes whose name matches, are listed apart, open restaurants first.
  - **Approved (FND-53):** discovery lists the open restaurants first, then the closed
    ones, soonest to open first, and gives the categories that have a restaurant delivering to
    the place, whichever category was asked for.
- A restaurant's public rating is the average of the food scores customers gave its delivered
  orders ([Ratings](ratings.md)), shown to one decimal, with the number of ratings
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings),
  [REQ-DISC-8](../requirements.md#discover-restaurants)). The backend works it out and returns it
  with the restaurant; Restaurants does not read ratings itself, since it may not use Ratings
  ([module map](README.md#dependency-graph)).
- **Approved (FND-53):** in the fakes, Restaurants owns each restaurant's rating tally:
  `FakeRatingTallies`, in the fake backend's `rating-tallies` store, keeps the number and sum of
  new food scores. The Ratings fake adds each food score to it, through the Ratings ──>
  Restaurants edge, and the Restaurants fake adds the tally to the seeded ratings
  ([fake backend](../integrations/fake-backend.md#sample-data)). This replaces the I01 design,
  which put the tally in System.
- The delivery fee is the restaurant's own base fee for the first 2 km, plus a charge for each
  started kilometre after that; the fake's values are on the
  [fake backend](../integrations/fake-backend.md#sample-data) page
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
- **Approved (FND-53):** the fake's delivery time is the preparation time plus a ride
  along the straight line at 25 km/h, not along the synthetic streets, because Restaurants may
  not use Maps. The order's own timeline uses the route on the map
  ([Orders](orders.md)), so the arrival the tracking screen shows may differ slightly from the
  range shown before ordering.
- **Approved (FND-53):** the failure codes are `restaurant.notFound`, and, for a choice of
  an item's options, `item.unavailable`, `options.unknown`, `options.repeated`, `options.tooFew`
  and `options.tooMany`. Discovery and search fail only with `network.unavailable`. They keep the
  names the code uses
  ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
- Until the customer chooses a delivery address, Home, search and the restaurant page use the
  device's location, named by the map (in the fake, central Tirana by Skanderbeg Square), and
  Home's header shows that place
  ([FND-52](../decisions/project-foundation.md#fnd-52--with-no-address-chosen-browse-at-the-devices-location)).
  Restaurants may not use Addresses, so the shell resolves the place and gives it to these
  screens ([UI](../ui/README.md#delivery-place)).
- **Approved (FND-53)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)),
  where they differ from the approved mockups:
  - Home's bell has no unread marker, since Home is Restaurants' and Restaurants may not use
    Notifications. Moving the marker into the shell was the other choice.
  - Home on a tablet has no "Sign in" button and no "See all" link; the restaurant page has no
    "Search the menu" field, and on a tablet no cart panel beside the menu.
  - The rating's count is the exact number, such as "320 ratings", not "320+".
  - Each dish shows the illustration of its illustration key, so dishes with the same key share
    a picture; the mockups draw some dishes apart.
  - The item sheet's add button is shown but does nothing until I03.
- The rules of the extended features this module holds, Implemented in the fakes in I02-E08
  and Planned for I03's screens:
  - The app sells from any kind of shop, such as groceries, pharmacies, flowers and
    electronics, and one delivery can mix restaurants and shops
    ([FND-86](../decisions/project-foundation.md#fnd-86--a-marketplace-of-any-kind-of-shop)).
  - Alcohol and tobacco are marked 18+; pharmacies sell over-the-counter products only
    ([FND-87](../decisions/project-foundation.md#fnd-87--age-restricted-products)). Goods sold
    by weight are listed only as fixed packs at a fixed price
    ([FND-88](../decisions/project-foundation.md#fnd-88--weighed-goods-only-as-fixed-packs)).
  - Dishes carry dietary tags: vegetarian, vegan, gluten-free, halal and spicy
    ([FND-84](../decisions/project-foundation.md#fnd-84--dietary-tags-on-dishes)). Lists can be
    sorted and filtered as
    [FND-83](../decisions/project-foundation.md#fnd-83--filters-and-sorting) sets out,
    including by price level.
  - Shops work like restaurants: they accept or decline orders, keep opening hours, follow the
    same delivery fee rules, are rated and publicly reviewed, and their products can have
    options and dietary tags where relevant. Search finds shop products, and kinds of shop
    appear as categories
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
    Shops have no price level, so with the price filter on only restaurants show (U219, which
    amends U179 for shops). The price filter takes several levels at once, and a restaurant
    shows when its level is any of those picked (U218).
  - Several filters turned on together show only places matching all of them. "Under 30
    minutes" passes a place whose fastest delivery is under 30 minutes. For a member, "free
    delivery" also shows the places free through the membership; others see only places with a
    free-delivery offer. A dietary filter shows a place with at least 3 dishes or products
    carrying the tag, and its page highlights them. "Recommended" lists open places first, then
    ranks them by a mix of high rating and nearness; places with offers keep their position and
    show a badge
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  - A rating's comment can be published as a review on the restaurant page, with the
    customer's first name and last initial, the date and the stars; restaurants can reply, and
    Ubigo can hide abusive reviews
    ([FND-85](../decisions/project-foundation.md#fnd-85--public-written-reviews)).
  - Ubigo sells its own products from several warehouses, in its own store browsed like any
    shop; an order uses the warehouse nearest the driver's route that has the products in stock
    ([FND-97](../decisions/project-foundation.md#fnd-97--ubigos-own-products-from-its-warehouse)).
    The warehouse is only a stop on the route: the order's products are reserved from its stock
    when the order is placed, and it neither accepts nor declines
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
- **Implemented in I02-E08**, in the port and its fakes, the builder's call, **Approved
  (FND-102)**, where no record decides:
  - A restaurant has a kind (`RestaurantKind`: restaurant, grocery, pharmacy, florist,
    electronics, Ubigo) and a price level of 1 to 3. A restaurant of the restaurant kind needs a
    cuisine and a price level; a shop may have no cuisine, is in no food category, and has no
    price level: `Restaurant.create` refuses a shop with one (U219).
  - An item may carry dietary tags, each once, and an 18+ mark for alcohol or tobacco
    (`MenuItem.isAgeRestricted()`). Orders' handover reads it for the ID check; the quote's
    and the order's lines do not carry the mark yet (I02-E08-002).
  - `discover` and `search` take an optional view: one sort (recommended, delivery time, rating,
    delivery fee or distance) and any filters (open now, free delivery, under 30 minutes, has
    offers, rating 4.5 and above, member deals, one or more price levels, or a dietary option:
    vegetarian, vegan, gluten-free or halal), all of which a place must pass. The price filter
    (`priceLevels`, one level at least) passes a restaurant whose level is any of them, and never
    a shop (U218, U219). The filters run first; places the
    sort ranks the same keep discovery's order. Rating sorts the unrated last; delivery time sorts
    by the earliest, then the latest arrival. A search's filters limit its dishes too.
  - Membership's free delivery applies to every place above 700 ALL
    ([FND-78](../decisions/project-foundation.md#fnd-78--paid-membership)), so for a member the
    free delivery filter passes every place. The fake asks `MemberCheck`, which the composition
    root answers from Membership's port, since Restaurants may not use Membership.
  - `discover` takes a kind of shop as its category too, and gives the kinds of shop that
    deliver to the place (`shopKinds`) beside the food categories.
  - Each listing carries the signed-in customer's offer summary (has offers, free delivery,
    member deals), so the filters give the answer that customer's quote would give
    (I02-E08-003). The Promotions fake sets each place's current offers through
    `FakeOfferSummaries` (`setOffers`) in the `offer-summaries` store, each with whether it is
    member-only, for new customers only (the first-order offer) and free delivery;
    `offerSummaryFor` in Domain sums them up for the customer: "has offers" and "free delivery"
    count only the offers the customer gets, and "member deals" the member-only deals they would
    get as a member, so a non-member can find them. The fake asks `MemberCheck` and
    `NewCustomerCheck`; the composition root answers the second from the Orders fake's `orders`
    store, as checkout counts earlier orders, since Restaurants may not use Orders. A guest
    counts as neither a member nor new. A promotion's minimum food total is not read, since a
    listing has no cart, so a deal with one still shows. These readings were the builder's call,
    now **Approved (U227)**.
  - `ubigoSuggestions(place, screen)` gives Ubigo's products suggested on the cart, checkout or
    tracking screen (`SuggestionScreen`) for an order delivered to a place (FND-97): every
    product of the store that a warehouse in range has in stock, in the store's order, none
    where no warehouse is in range (U204), whether or not Demo's sample shops switch lists the
    store. Which products each screen suggests is I03-E30's; until then every screen gets the
    same list. Both were the builder's call, now **Approved (U227)**.
  - Sample shops: Market Fiku, a grocery whose fruit comes in fixed packs and whose beer and wine
    are 18+, Farmacia Kamomil, a pharmacy of over-the-counter products, Lulëtorja Zambak, a
    florist, and Elektro Shkëndija, an electronics shop more than 2 km from some restaurants, all
    with no cuisine and no price level. Discovery and search list them, with Ubigo's store, only
    once Demo's switch in the `sample-shops` store turns them on (`SampleShopsRestaurantsApi`);
    it starts off, and a reset turns it off, so the mockups' screens show the mockups' eight
    restaurants. The sample restaurants have price levels.
  - Ubigo's store (`ubigo`) has its products as a menu by category. `FakeWarehouses` keeps three
    sample warehouses (Tirana West in Laprakë, Tirana East in Kodra e Diellit, Durrës in Plazh),
    each with its own stock in the `warehouse-stock` store. It finds the warehouses holding an
    order's products, reserves them in one transaction when the order is placed
    (`warehouse.notFound`, `warehouse.outOfStock`), and lets Demo set a product's stock
    (`warehouse.unknownProduct`).
  - Implemented in I02-E08 for U197 and U204
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)):
    the store (`UBIGO_STORE`, "Ubigo Store") is a sample place the Orders fake and checkout find
    like any other. Its opening hours are around the clock: equal opening and closing times
    mean the place never closes (`OpeningHours.aroundTheClock`), and its openness then has no
    closing time (`closesAt: null`). It has no place of its own: it stands at the warehouse that
    serves the place or the order, which gives its range (same city, 7 km), its ride and its
    route stop. Its fee is a flat 100 ALL at any distance in range (FND-97). With Demo's sample
    shops switched on, it is listed with the shops at the nearest warehouse in range, and not
    where none is in range; on its page, a product that no warehouse in range has is
    unavailable, so it cannot be added. The screen shows it as Out of stock in I03.
    `FakeWarehouses` also picks the warehouse serving an order (`servingWarehouse`: of those in
    range holding every product, the one nearest the driver's route, measured as the least
    straight-line detour through the order's restaurants to the address), puts reserved
    products back (`release`), and gives the store as a place sees it (`storeFor`). The rules
    are in `warehouse-rules.ts`. Packing an order takes 5 minutes, the builder's call,
    **Approved (FND-102)**.
  - Public reviews are in the `reviews` store, which `FakeReviews` owns and the Ratings fake adds
    to. Demo's controls reply to a review, replacing any earlier reply (`review.replyEmpty`), and
    hide one, which is then never served (`review.notFound`). Through the Ratings fake, a
    customer edits their own review, which is then marked Edited (`Review.editedAt`) and keeps
    its reply, or deletes it with its reply (U221; `editReview`, `deleteReview`, refusing
    another's review as `review.notAuthor`). `FakeRatingTallies` keeps each restaurant's
    `RatingChanges`: the food scores added and those taken back, which the public rating takes
    out of the seeded ratings and added scores (`RatingTally.less`).
  - Implemented for FND-100
    ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)): the
    recommended sort lists open places first, then ranks them by their stars minus 0.5 for each
    kilometre of distance, an unrated place counting as 4.0 stars, places with offers keeping
    their position (U180, U198); a list with no sort keeps discovery's order, so starting a list
    in Recommended is the screen's (I03-E25). `reviews(restaurantId, pageNumber)` gives a
    restaurant's public reviews newest first, 10 at a time, each with that restaurant's food
    stars (U196); the `reviews` store is seeded with the sample reviews. Shops accept or decline,
    keep opening hours and follow the same fee rules through the same fakes as restaurants
    (U179).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Favourites](favourites.md) (the hearts on cards and dishes, and the favourites row
  on Home), **Approved (FND-99)** and not used by the code yet, and [System](system.md).
- **Used by:** [Cart](cart.md) (items, options and prices), [Orders](orders.md) (restaurants,
  items and prices), and [Ratings](ratings.md) (the food score feeds the restaurant's public
  rating, and the comment its public reviews); with the extended features, also
  [Group Orders](group-orders.md) (items, options and prices), [Promotions](promotions.md)
  (what a deal applies to, and the badges) and [Demo](demo.md) (warehouse stock, review replies,
  sample shops), **Approved (FND-99)** for Demo (U200).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `RestaurantsApi` | The backend's restaurant discovery, search, restaurant page and menu, with each restaurant's public rating | `FakeRestaurantsApi`: the mockups' fictional Tirana restaurants from sample data in the code, with ratings worked out from seeded and new ratings ([fake backend](../integrations/fake-backend.md#sample-data)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

The port name and fake are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class RestaurantsApi {
    discover(
        place: IDeliveryPlace,
        category: Cuisine | null,
    ): Promise<Result<IDiscovery, NetworkFailure>>;
    search(place: IDeliveryPlace, text: string): Promise<Result<ISearchResults, NetworkFailure>>;
    // I02-E08: discover and search take a third, optional `view: IListView` (sort and filter).
    restaurant(
        restaurantId: RestaurantId,
        place: IDeliveryPlace | null,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>>;
    // I02-E08: reviews(restaurantId, pageNumber), and ubigoSuggestions(place, screen), which
    // gives Ubigo's products to suggest on the cart, checkout or tracking screen.
}
// IDeliveryPlace: position (GeoPoint) and city. IRestaurantListing and IRestaurantPage carry the
// restaurant, its Openness (open until, or closed until), its PublicRating and its
// IDeliveryQuote (fee, earliest and latest time, distance); the page adds the menu. A listing
// also carries its OfferSummary (I02-E08).
```

Fake-only seams for other fakes, which go away with the fakes: `FakeOfferSummaries`
(`setOffers`, `offersOf`, `allOffers`), `MemberCheck` and `NewCustomerCheck`, `FakeReviews`
(`addReview`, `reviewOf`, `replyToReview`, `hideReview`, `editReview`, `deleteReview`),
`FakeRatingTallies` (`addFoodScore`, `changeFoodScore`, `withdrawFoodScore`, `tallyOf`,
`allTallies`) and `FakeWarehouses` (`warehouses`, `stockOf`, `warehousesHolding`,
`servingWarehouse`, `storeFor`, `reserve`, `release`, `setQuantity`).

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/restaurants/` | Restaurants, cuisines, opening hours, public ratings and the rating tally, menus, items and option groups, and the rules for a valid choice of options | Implemented |
| `src/application-core/restaurants/` | The `RestaurantsApi` port and the shapes it returns | Implemented |
| `src/application/restaurants/` | Use cases: discover for an address, search, open a restaurant | Planned for I03 |
| `src/infrastructure/restaurants/` | `FakeRestaurantsApi`, the delivery, opening and search rules, `FakeRatingTallies` and its persisted record | Implemented |
| `src/infrastructure/restaurants/sample-data/` | The sample restaurants, menus and seeded ratings, one file each | Implemented |
| `src/ui/restaurants/` | Read-only: Home with discovery and categories, search, the restaurant page and the item sheet, their view functions, the delivery place they take from the shell, and which illustration each category and dish shows (`food-art-keys.ts`) | Implemented read-only; actions Planned for I03 |
| `src/ui/system/text/restaurants-text.ts` | The restaurants screens' words, one of the text catalogue's per-module files | Implemented |
| `src/domain/restaurants/`, `src/application-core/restaurants/`, `src/infrastructure/restaurants/` | Shops and their kinds, Ubigo's store and warehouses (`ubigo-store.ts`, `ubigo-store-data.ts`, `fake-warehouses.ts`, `warehouse-rules.ts`), reviews (`fake-reviews.ts`), offer summaries (`fake-offer-summaries.ts`), sorts and filters (`list-rules.ts`), in the port and its fake | Implemented in I02-E08 |
| `src/application/restaurants/`, `src/ui/restaurants/` | The extended features' use cases and screens | Planned for I03 |
