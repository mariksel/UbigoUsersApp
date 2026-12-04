# Maps

Owns the map: the model of streets and places, routes between positions, and the synthetic map
drawn for now.

## Version and status

- **Design version:** `D0.2.2`.
- **Status:** The port, the synthetic map and the map view are Implemented in I02
  ([I02-E04-005](../../backlogs/I02-foundations/I02-E04-fake-backend/I02-E04-005-synthetic-map.md)).
  The synthetic map is approved in
  [FND-25](../decisions/project-foundation.md#fnd-25--maps), with the real provider chosen in I05
  ([FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05));
  the map model is Approved (FND-44), and the real Tirana street names in
  [FND-48](../decisions/project-foundation.md#fnd-48--real-tirana-street-names-on-the-synthetic-map).
  The port and the synthetic map are built in the foundations initiative (I02)
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)). Details
  first settled in the I02 code were the builder's call and are marked **Approved (FND-53)**: the
  user approved them at the I02 stage gate
  ([FND-53](../decisions/project-foundation.md#fnd-53--i02-stage-gate-passed)).

## Current and approved responsibilities

Serves [delivery address](../requirements.md#delivery-address) (the pin) and [order
tracking](../requirements.md#order-tracking) (the live driver).

- The map model: an area of streets around a position, and the route between two positions along
  them.
- Naming a position by its nearest street, for an address picked by pin.
- The map view that [Addresses](addresses.md) and [Tracking](tracking.md) show.
- It leaves addresses to Addresses and the driver's position to Tracking.

## Key business rules

- The map is synthetic and mocked for now, for the address pin and the live driver
  ([FND-25](../decisions/project-foundation.md#fnd-25--maps)).
- The map is a port with a synthetic adapter, so a real provider can replace it without changing
  the features ([FND-25](../decisions/project-foundation.md#fnd-25--maps)).
- **Approved (FND-44):**
  - Positions are real latitudes and longitudes (`GeoPoint`, in [System](system.md)), placed inside
    Tirana and the other cities, so the data stays right when a real map replaces the synthetic
    one.
  - The synthetic map draws a simple grid of streets over the city's area, in SVG, as
    DeliveriesSimulator draws its synthetic city
    ([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). It is the
    same for every run, worked out from the city.
- Tirana's synthetic map uses real Tirana street and river names, as the approved mockups and
  the demo address do: Rruga e Kavajës and Rruga Myslym Shyri cross at a roundabout, Rruga e
  Durrësit runs off to the north-west, and the Lana flows east to west
  ([FND-48](../decisions/project-foundation.md#fnd-48--real-tirana-street-names-on-the-synthetic-map)).
  Its side streets carry real Tirana street names too, such as Rruga Ibrahim Rugova and Rruga e
  Dibrës. The names are labels: the side streets are placed by the grid, not where they really
  run. Restaurants, people and the demo data stay fictional.
- **Approved (FND-53):** the other 15 cities' grids share one town plan with made-up street
  names, such as Bulevardi Qendror and Rruga Kryesore for the main roads, and Rruga e Ullirit and
  Rruga e Lules for side streets. FND-48 left these names to the I02 stage gate
  ([FND-48](../decisions/project-foundation.md#fnd-48--real-tirana-street-names-on-the-synthetic-map)),
  which kept them made up.
- **Approved (FND-53):**
  - Each grid is laid out about the crossing of the city's two main roads, at the city's real
    position, with streets 200 m apart north to south and 170 m apart east to west. Tirana's
    grid adds the river, a diagonal main road and the Grand Park; the other cities share one town
    plan about their own centres, with Dibër's centre at Peshkopi.
  - The scooter speed for a route's ride time is 25 km/h.
  - The failure codes are `map.outsideCities`, for a position outside the 16 cities' grids, and
    `map.noRoute`. They keep the names the code uses
    ([FND-49](../decisions/project-foundation.md#fnd-49--failure-codes-keep-the-names-the-code-uses)).
  - Routes follow the synthetic streets; their length and a fixed scooter speed give the ride time
    the fakes use.
  - The map view is an Angular component behind its own abstract class in UI, so a provider's map
    component can replace it in I05.
  - The synthetic map shows its whole view, fitted inside its holder (SVG's `meet`, not `slice`),
    so no marker is ever cut off. Its view is everything it shows, with padding, and no smaller
    than a phone's map. Around the view it draws the map far enough to fill a holder up to three
    times as wide as tall, or as tall as wide, so a holder of another shape shows more map, not
    an empty edge. `MapViewHost` is a one-cell grid, so the map view it creates fills it.
  - A main road's name sits beside it inside the view: below a road running across, from near
    the view's left edge, and beside a road running down, a little below the view's middle. When
    the restaurant, the address or the driver would cover the name, the name moves along its
    road to the nearest clear place; with none, it is left out. A river's name, near the view's
    left edge, is left out when a marker would cover it. A name never hides under a marker.

## Dependencies

From the [dependency graph](README.md#dependency-graph):

- **Uses:** [System](system.md) only.
- **Used by:** [Addresses](addresses.md) (the location picked on the map), and
  [Tracking](tracking.md) (positions and routes).

## Ports

| Port | What it stands for | Fake now | Real adapter |
|---|---|---|---|
| `MapProvider` | The map service: the streets around a position, routes, and the street name at a position | `SyntheticMapProvider`: a synthetic street grid per city ([FND-25](../decisions/project-foundation.md#fnd-25--maps)) | Decided in I05 ([FND-25](../decisions/project-foundation.md#fnd-25--maps), [FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05)); the backend already uses Google Maps for routes (U23 in the [foundation decisions](../decisions/project-foundation.md#undecided)) |
| `MapView` (in UI) | Drawing the map with pins, the driver and a route | `SyntheticMapView`: an SVG drawing of the synthetic map | The chosen provider's map, in I05 |

The port names and adapters are **Approved (FND-44)**. The port's methods, as built in I02
(Implemented):

```ts
abstract class MapProvider {
    streetsAround(position: GeoPoint): Promise<Result<StreetMap, PlaceFailure>>;
    route(from: GeoPoint, to: GeoPoint): Promise<Result<Route, RouteFailure>>;
    placeAt(position: GeoPoint): Promise<Result<IPlace, PlaceFailure>>;
}
// IPlace: position, city, street and houseNumber, for an address picked by pin.
// PlaceFailure = map.outsideCities; RouteFailure = map.outsideCities | map.noRoute.
```

In UI, `MapView` is the abstract class a map component meets, and `MapViewKind` names the
component the app draws maps with; the composition root binds it to `SyntheticMapViewKind`, whose
component is `SyntheticMapView`. Features show a map only through `<app-map-view>`
(`MapViewHost`, in `src/ui/maps/`), so a provider's map component can replace it in I05.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/maps/` | The map model: map points and a local projection, streets, plots, water, routes, distances along a route | Implemented |
| `src/application-core/maps/` | The `MapProvider` port, `IPlace` and the failure codes | Implemented |
| `src/infrastructure/maps/` | `SyntheticMapProvider`, the city plans (`ICityPlan`, with each city's main roads and its side streets' names, `northSouthNames` and `eastWestNames`), the synthetic street grid and the street graph for routes | Implemented |
| `src/ui/maps/` | The `MapView` abstraction and `MapViewKind`, `MapViewHost` (`<app-map-view>`), `SyntheticMapView` and the scene and drawing it works out from the streets | Implemented |
