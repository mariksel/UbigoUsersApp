# Favourites

Owns which restaurants and dishes the customer has marked as favourites.

## Version and status

- **Design version:** `D0.3.2`.
- **Status:** **Approved (FND-99)**: the module, its boundary and its edges, proposed on
  2026-12-04 as the builder's call, were approved by the user
  ([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
  The rules below are Approved by the records they cite; the port's name and calls were the
  builder's call and are **Approved (FND-102)**: the user approved them at the second I02 stage
  gate ([FND-102](../decisions/project-foundation.md#fnd-102--second-i02-stage-gate-passed)).
  Its port and fake are Implemented in I02-E08 (I02-E08-019);
  its screens are Planned for I03-E17
  ([FND-96](../decisions/project-foundation.md#fnd-96--i02-reopens-for-the-devbox-migration-and-the-new-fakes),
  [FND-98](../decisions/project-foundation.md#fnd-98--backlog-shape-for-the-extended-features)).

## Current and approved responsibilities

Serves the favourites section of the [requirements](../requirements.md) (REQ-FAV).

- The IDs of the customer's favourite restaurants and dishes, shops and products included;
  marking and unmarking them.
- It leaves the hearts, the row on Home and the favourites list, which show restaurant and dish
  details, to [Restaurants](restaurants.md), which uses this module.

## Key business rules

- Customers can mark restaurants and dishes as favourites with a heart. The favourites appear in
  a list in the profile and in a row on Home
  ([FND-76](../decisions/project-foundation.md#fnd-76--favourite-restaurants-and-dishes)).
- Favourites need sign-in: a guest who taps the heart is asked to sign in. Any restaurant, shop
  (Ubigo's store included), dish or product can be a favourite, and a closed or out-of-range
  favourite stays listed, greyed, with the reason
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need)).
  Restaurants shows the reason from the restaurant's page, which says whether it is open and
  whether it delivers to the place.
- The builder's call, **Approved (FND-102)**: each restaurant and each dish is a favourite at
  most once, and the list keeps the order they were marked in. A dish is named by its
  restaurant and its ID.
  Every call answers for the signed-in customer and refuses with `session.ended` when no one is
  signed in; marking what is marked, or unmarking what is not, changes nothing. Deleting the
  account erases the customer's favourites, through Account's deletion hook, which never stops
  the deletion.
- A favourite whose restaurant or dish no longer exists leaves the list
  ([FND-100](../decisions/project-foundation.md#fnd-100--rules-the-extended-features-need),
  U209). Implemented in the fake: the list is served without them, and the next change stores
  it without them. Favourites may not use Restaurants, so the fake asks a fake-only seam,
  `FavouritesCatalogue` (`hasRestaurant`, `hasDish`), which the composition root answers from
  the Restaurants fake's sample catalogue (`SampleFavouritesCatalogue`); it goes away with the
  fakes.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [Account](account.md) (the customer whose favourites they are), and
  [System](system.md).
- **Used by:** [Restaurants](restaurants.md) (the hearts on cards and dishes, the row on Home,
  and the favourites list page).

The direction is **Approved (FND-99)**: Favourites is its own module, and Restaurants uses it
([FND-99](../decisions/project-foundation.md#fnd-99--module-map-for-the-extended-features)).
Favourites holds IDs only; Restaurants' screens read them directly, so Restaurants no longer
uses System only. Favourites using Restaurants, through slots, and favourites as part of
Restaurants were the other choices.

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `FavouritesApi` (Approved (FND-102)) | The backend's favourites of the signed-in customer | `FakeFavouritesApi` (Implemented in I02-E08): keeps the favourite IDs in the fake backend's `favourites` store, seeded with the demo customer's ([fake backend](../integrations/fake-backend.md#extended-features-i02-e08)) | HTTP adapter in I04 ([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations)) |

```ts
abstract class FavouritesApi {
    favourites(): Promise<Result<Favourites, FavouritesFailure>>;
    markRestaurant(restaurantId: RestaurantId): Promise<Result<Favourites, FavouritesFailure>>;
    unmarkRestaurant(restaurantId: RestaurantId): Promise<Result<Favourites, FavouritesFailure>>;
    markDish(dish: IFavouriteDish): Promise<Result<Favourites, FavouritesFailure>>;
    unmarkDish(dish: IFavouriteDish): Promise<Result<Favourites, FavouritesFailure>>;
}
// FavouritesFailure = `session.ended` | `network.unavailable`. Each call gives the favourites
// after it. IFavouriteDish: restaurantId and dishId.
```

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/favourites/` | Favourite restaurants and dishes | Implemented in I02-E08 |
| `src/application-core/favourites/` | The `FavouritesApi` port | Implemented in I02-E08 |
| `src/infrastructure/favourites/` | `FakeFavouritesApi`, its store, the sample favourites and the `FavouritesCatalogue` seam | Implemented in I02-E08 |
| `src/composition/fakes/favourites.providers.ts` | Binds the port to its fake, answers its catalogue seam from the sample catalogue, and adds the deletion hook | Implemented in I02-E08 |
| `src/application/favourites/` | Use cases: mark, unmark, list | Planned for I03-E17 |
