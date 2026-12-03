# Restaurants

Owns what a customer can order from: the restaurants that deliver to an address, their public
ratings, menus, items, options and add-ons.

## Version and status

- **Design version:** `D0.2.0`.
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
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details
  first settled in the I02 code are marked **Proposed (builder's call)**, pending the I02 stage
  gate
  ([open decisions](../governance/open-decisions.md#builders-calls-pending-the-i02-stage-gate)).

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
  - **Proposed (builder's call):** search looks only at the restaurants that deliver to the
    place. A name matches when it holds the searched text, ignoring case, accents and extra
    spaces, so "fergese" finds "Fërgesë"; blank text finds nothing. Restaurants whose name or
    category matches, and dishes whose name matches, are listed apart, open restaurants first.
  - **Proposed (builder's call):** discovery lists the open restaurants first, then the closed
    ones, soonest to open first, and gives the categories that have a restaurant delivering to
    the place, whichever category was asked for.
- A restaurant's public rating is the average of the food scores customers gave its delivered
  orders ([Ratings](ratings.md)), shown to one decimal, with the number of ratings
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings),
  [REQ-DISC-8](../requirements.md#discover-restaurants)). The backend works it out and returns it
  with the restaurant; Restaurants does not read ratings itself, since it may not use Ratings
  ([module map](README.md#dependency-graph)).
- **Proposed (builder's call):** in the fakes, Restaurants owns each restaurant's rating tally:
  `FakeRatingTallies`, in the fake backend's `rating-tallies` store, keeps the number and sum of
  new food scores. The Ratings fake adds each food score to it, through the Ratings ──>
  Restaurants edge, and the Restaurants fake adds the tally to the seeded ratings
  ([fake backend](../integrations/fake-backend.md#sample-data)). This replaces the I01 design,
  which put the tally in System.
- The delivery fee is the restaurant's own base fee for the first 2 km, plus a charge for each
  started kilometre after that; the fake's values are on the
  [fake backend](../integrations/fake-backend.md#sample-data) page
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).
- **Proposed (builder's call):** the fake's delivery time is the preparation time plus a ride
  along the straight line at 25 km/h, not along the synthetic streets, because Restaurants may
  not use Maps. The order's own timeline uses the route on the map
  ([Orders](orders.md)), so the arrival the tracking screen shows may differ slightly from the
  range shown before ordering.
- **Proposed (builder's call):** the failure codes are `restaurant.notFound`, and, for a choice of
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
- **Proposed (builder's call)**, the read-only screens of I02
  ([FND-50](../decisions/project-foundation.md#fnd-50--read-only-key-screens-in-the-foundations)),
  where they differ from the approved mockups:
  - Home's bell has no unread marker, since Home is Restaurants' and Restaurants may not use
    Notifications. Moving the marker into the shell is the other choice at the I02 stage gate.
  - Home on a tablet has no "Sign in" button and no "See all" link; the restaurant page has no
    "Search the menu" field, and on a tablet no cart panel beside the menu.
  - The rating's count is the exact number, such as "320 ratings", not "320+".
  - Each dish shows the illustration of its illustration key, so dishes with the same key share
    a picture; the mockups draw some dishes apart.
  - The item sheet's add button is shown but does nothing until I03.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [System](system.md) only.
- **Used by:** [Cart](cart.md) (items, options and prices), [Orders](orders.md) (restaurants,
  items and prices), and [Ratings](ratings.md) (the food score feeds the restaurant's public
  rating).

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
    restaurant(
        restaurantId: RestaurantId,
        place: IDeliveryPlace | null,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>>;
}
// IDeliveryPlace: position (GeoPoint) and city. IRestaurantListing and IRestaurantPage carry the
// restaurant, its Openness (open until, or closed until), its PublicRating and its
// IDeliveryQuote (fee, earliest and latest time, distance); the page adds the menu.
```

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
