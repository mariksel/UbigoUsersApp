import type { Provider } from '@angular/core';

import { MapProvider } from '../../application-core/maps/map-provider';
import { SyntheticMapProvider } from '../../infrastructure/maps/synthetic-map-provider';
import { MapViewKind } from '../../ui/maps/map-view';
import { SyntheticMapViewKind } from '../../ui/maps/synthetic-map-view-kind';

/**
 * Binds Maps' port to the synthetic map (FND-25, docs/design/modules/maps.md): stylised street
 * grids of the 16 cities, with routes ridden at 25 km/h, and `<app-map-view>` drawing them with
 * the synthetic map view. Needs nothing else.
 */
export const MAPS_PROVIDERS: readonly Provider[] = [
    { provide: MapProvider, useFactory: (): MapProvider => new SyntheticMapProvider() },
    { provide: MapViewKind, useFactory: (): MapViewKind => new SyntheticMapViewKind() },
];
