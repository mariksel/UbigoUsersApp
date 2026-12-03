import type { Route } from '../../domain/maps/route';
import type { Metres } from '../../domain/system/places/numbers';
import type { GeoPoint } from '../../domain/system/places/geo-point';

/**
 * What a map view shows (docs/design/modules/maps.md): the restaurant, the delivery address and
 * the driver, each when there is one, and the route with the part the driver has ridden. The map
 * fits them all; with none, it centres on the focus, such as a pin being placed.
 */
export interface IMapContent {
    /** Where the map centres when it shows nothing else, and the city it shows. */
    readonly focus: GeoPoint;
    /** The restaurant, white with a green ring. */
    readonly restaurant: GeoPoint | null;
    /** The delivery address, a green pin. */
    readonly home: GeoPoint | null;
    /** The driver, orange (FND-41). */
    readonly driver: GeoPoint | null;
    /** The driver's route, solid green ahead and dotted behind. */
    readonly route: Route | null;
    /** How far along the route the driver has ridden. */
    readonly travelled: Metres;
}
