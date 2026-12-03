import { MapFailure } from '../../application-core/maps/map-failure';
import type { PlaceFailure, RouteFailure } from '../../application-core/maps/map-provider';
import { MapProvider } from '../../application-core/maps/map-provider';
import type { IPlace } from '../../application-core/maps/place';
import type { Route } from '../../domain/maps/route';
import type { StreetMap } from '../../domain/maps/street-map';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { fail } from '../../domain/system/results/result';

/** A map service for tests whose routes come from a function, and which names no place. */
class RouteMaps extends MapProvider {
    constructor(
        private readonly routeOf: (from: GeoPoint, to: GeoPoint) => Result<Route, RouteFailure>,
    ) {
        super();
    }

    streetsAround(): Promise<Result<StreetMap, PlaceFailure>> {
        const failure = fail(MapFailure.OutsideCities);
        return Promise.resolve(failure);
    }

    route(from: GeoPoint, to: GeoPoint): Promise<Result<Route, RouteFailure>> {
        const route = this.routeOf(from, to);
        return Promise.resolve(route);
    }

    placeAt(): Promise<Result<IPlace, PlaceFailure>> {
        const failure = fail(MapFailure.OutsideCities);
        return Promise.resolve(failure);
    }
}

/** A map service for tests whose routes come from a function. */
export const routeMaps = (
    routeOf: (from: GeoPoint, to: GeoPoint) => Result<Route, RouteFailure>,
): MapProvider => new RouteMaps(routeOf);
