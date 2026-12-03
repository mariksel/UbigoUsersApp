# Maps

Owns the map: the model of streets and places, routes between positions, and the synthetic map
drawn for now.

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Planned: no source exists. The synthetic map is approved in
  [FND-25](../decisions/project-foundation.md#fnd-25--maps), with the real provider chosen in I05
  ([FND-35](../decisions/project-foundation.md#fnd-35--real-providers-are-chosen-in-i05));
  the map model is Approved (FND-44). The port and the synthetic map are built in the foundations
  initiative (I02)
  ([P-4](../decisions/project-foundation.md#p-4--epics-of-the-first-two-initiatives)).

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
  - The synthetic map draws a simple grid of streets over the city's area, in SVG, with made-up
    street names, as DeliveriesSimulator draws its synthetic city
    ([O-1](../decisions/project-foundation.md#o-1--deliveriessimulator-stack-and-style)). It is the
    same for every run, worked out from the city.
  - Routes follow the synthetic streets; their length and a fixed scooter speed give the ride time
    the fakes use.
  - The map view is an Angular component behind its own abstract class in UI, so a provider's map
    component can replace it in I05.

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

The port names and adapters are **Approved (FND-44)**.

## Code map

| Path | Purpose | Status |
|---|---|---|
| `src/domain/maps/` | The map model: streets, routes, distances along a route | Planned |
| `src/application-core/maps/` | The `MapProvider` port | Planned |
| `src/infrastructure/maps/` | `SyntheticMapProvider` and the synthetic street grid | Planned |
| `src/ui/maps/` | The `MapView` abstraction and `SyntheticMapView` | Planned |
