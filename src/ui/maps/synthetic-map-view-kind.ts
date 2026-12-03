import type { Type } from '@angular/core';

import type { MapView } from './map-view';
import { MapViewKind } from './map-view';
import { SyntheticMapView } from './synthetic-map-view';

/** Draws maps with the synthetic map, while the fakes are bound (FND-25). */
export class SyntheticMapViewKind extends MapViewKind {
    readonly component: Type<MapView> = SyntheticMapView;
}
