# Restaurants

Owns what a customer can order from: the restaurants that deliver to an address, their public
ratings, menus, items, options and add-ons.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The steps are approved in
  [FND-7](../decisions/project-foundation.md#fnd-7--first-release-scope)
  ([P-1](../decisions/project-foundation.md#p-1--customer-journey-for-the-first-release) steps 3
  and 4); the module's boundary is approved in the [module map](README.md). The port and its fake,
  with sample data, are built in the foundations initiative (I02), the screens and use cases in I03
  ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations),
  [P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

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
- A restaurant's public rating is the average of the food scores customers gave its delivered
  orders ([Ratings](ratings.md)), shown to one decimal, with the number of ratings
  ([FND-37](../decisions/project-foundation.md#fnd-37--public-restaurant-ratings),
  [REQ-DISC-8](../requirements.md#discover-restaurants)). The backend works it out and returns it
  with the restaurant; Restaurants does not read ratings itself, since it may not use Ratings
  ([module map](README.md#dependency-graph)).
- The delivery fee is the restaurant's own base fee for the first 2 km, plus a charge for each
  started kilometre after that; the fake's values are on the
  [fake backend](../integrations/fake-backend.md#sample-data) page
  ([FND-44](../decisions/project-foundation.md#fnd-44--builders-proposals-approved-at-the-i01-gate)).

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [System](system.md) only.
- **Used by:** [Cart](cart.md) (items, options and prices), and [Orders](orders.md) (restaurants,
  items and prices).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `RestaurantsApi` | The backend's restaurant discovery, search, restaurant page and menu, with each restaurant's public rating | `FakeRestaurantsApi`: the mockups' fictional Tirana restaurants from sample data in the code, with ratings worked out from seeded and new ratings ([fake backend](../integrations/fake-backend.md#sample-data)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

The port name and fake are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/restaurants/` | Restaurants, opening hours, public ratings, menus, items and option groups, and the rules for a valid choice of options | Planned |
| `src/application-core/restaurants/` | The `RestaurantsApi` port | Planned |
| `src/application/restaurants/` | Use cases: discover for an address, search, open a restaurant | Planned |
| `src/infrastructure/restaurants/` | `FakeRestaurantsApi`, the sample restaurants, menus and seeded ratings | Planned |
| `src/ui/restaurants/` | Home with discovery and categories, search, the restaurant page and the item sheet | Planned |
