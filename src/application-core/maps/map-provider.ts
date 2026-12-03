import type { Route } from '../../domain/maps/route';
import type { StreetMap } from '../../domain/maps/street-map';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import type { MapFailure } from './map-failure';
import type { IPlace } from './place';

/** Why a position could not be named. */
export type PlaceFailure = typeof MapFailure.OutsideCities;

/** Why no route was found. */
export type RouteFailure = typeof MapFailure.OutsideCities | typeof MapFailure.NoRoute;

/**
 * The map service: the streets around a position, routes along them with the ride time, and the
 * street at a position. The fake is `SyntheticMapProvider`, a synthetic street grid for each of
 * the 16 cities (FND-25); a real provider replaces it in I05 without the features changing
 * (docs/design/modules/maps.md).
 */
export abstract class MapProvider {
    /** The map of the city a position is in. */
    abstract streetsAround(position: GeoPoint): Promise<Result<StreetMap, PlaceFailure>>;

    /** The way along the streets from one position to another, and how long a driver rides it. */
    abstract route(from: GeoPoint, to: GeoPoint): Promise<Result<Route, RouteFailure>>;

    /** A position's city, nearest street and house number, as an address picked by pin takes. */
    abstract placeAt(position: GeoPoint): Promise<Result<IPlace, PlaceFailure>>;
}
