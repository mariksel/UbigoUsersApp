import type { InputSignal, OutputRef, Type } from '@angular/core';

import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { IMapContent } from './map-content';

/**
 * A map view: the component that draws the map with the restaurant, the delivery address, the
 * driver and the route (docs/design/modules/maps.md). `SyntheticMapView` draws the synthetic map
 * now (FND-25); a provider's map component meets the same contract in I05, so the features, which
 * show the map through `app-map-view`, do not change.
 */
export abstract class MapView {
    /** What the map shows. */
    abstract readonly content: InputSignal<IMapContent>;
    /** What a screen reader hears for the whole map, such as where the driver is. */
    abstract readonly label: InputSignal<string>;
    /** Whether tapping the map picks a position, as the address picker's pin does. */
    abstract readonly isPickable: InputSignal<boolean>;
    /** The position tapped, when the map is pickable. */
    abstract readonly picked: OutputRef<GeoPoint>;
}

/** Which map view component the app draws maps with: bound by the composition root. */
export abstract class MapViewKind {
    /** The component, which meets the {@link MapView} contract. */
    abstract readonly component: Type<MapView>;
}
