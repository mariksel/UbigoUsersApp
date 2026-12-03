import { List } from 'immutable';

import { MapFailure } from '../../application-core/maps/map-failure';
import type { PlaceFailure, RouteFailure } from '../../application-core/maps/map-provider';
import { MapProvider } from '../../application-core/maps/map-provider';
import type { IPlace } from '../../application-core/maps/place';
import type { LocalProjection } from '../../domain/maps/local-projection';
import type { MetresPerSecond } from '../../domain/maps/numbers';
import { toMetresPerSecond } from '../../domain/maps/numbers';
import { Route } from '../../domain/maps/route';
import type { StreetMap } from '../../domain/maps/street-map';
import type { City } from '../../domain/system/albania/city';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { ICityPlan } from './city-plans';
import { CITY_PLANS } from './city-plans';
import { StreetGraph } from './street-graph';
import { isInCity, syntheticMapOf } from './synthetic-grid';

const SCOOTER_KILOMETRES_PER_HOUR = 25;
const METRES_PER_KILOMETRE = 1000;
const SECONDS_PER_HOUR = 3600;
const MS_PER_SECOND = 1000;
/** Metres along a street from one house number to the next on the same side. */
const HOUSE_SPACING_METRES = 20;

/**
 * The speed every driver rides at on the synthetic map, 25 km/h, which with a route's length
 * gives the ride time the fakes use (docs/design/integrations/fake-backend.md#driver-movement).
 */
export const SCOOTER_SPEED: MetresPerSecond = toMetresPerSecond(
    (SCOOTER_KILOMETRES_PER_HOUR * METRES_PER_KILOMETRE) / SECONDS_PER_HOUR,
);

/** A city's synthetic map, ready to measure and route on. */
interface ISyntheticCity {
    readonly map: StreetMap;
    readonly projection: LocalProjection;
    readonly graph: StreetGraph;
}

/** How long a scooter takes to ride a distance. */
function rideTimeOf(lengthMetres: number): Duration {
    const milliseconds = Math.round((lengthMetres / SCOOTER_SPEED) * MS_PER_SECOND);
    return Duration.ofMilliseconds(milliseconds);
}

/**
 * The map service on a synthetic street grid for each of the 16 cities (FND-25): the same every
 * time, on real positions, so a real provider can replace it in I05 without the features changing
 * (docs/design/modules/maps.md). Its answers come at once; the sync methods serve the other fakes,
 * such as Tracking's, which work the driver's position out from a route.
 */
export class SyntheticMapProvider extends MapProvider {
    private readonly cities = new Map<City, ISyntheticCity>();

    streetsAround(position: GeoPoint): Promise<Result<StreetMap, PlaceFailure>> {
        const result = this.mapAround(position);
        return Promise.resolve(result);
    }

    route(from: GeoPoint, to: GeoPoint): Promise<Result<Route, RouteFailure>> {
        const result = this.routeBetween(from, to);
        return Promise.resolve(result);
    }

    placeAt(position: GeoPoint): Promise<Result<IPlace, PlaceFailure>> {
        const result = this.namePlace(position);
        return Promise.resolve(result);
    }

    /** The map of the city a position is in; or a failure outside the 16 cities. */
    mapAround(position: GeoPoint): Result<StreetMap, PlaceFailure> {
        const city = this.cityAt(position);
        return city === undefined ? fail(MapFailure.OutsideCities) : succeed(city.map);
    }

    /**
     * The shortest way along the synthetic streets between two positions in the same city, ridden
     * at {@link SCOOTER_SPEED}.
     */
    routeBetween(from: GeoPoint, to: GeoPoint): Result<Route, RouteFailure> {
        const city = this.cityAt(from);
        if (city === undefined || !city.map.contains(to)) {
            return fail(city === undefined ? MapFailure.OutsideCities : MapFailure.NoRoute);
        }
        const start = city.projection.toMapPoint(from);
        const end = city.projection.toMapPoint(to);
        const path = city.graph.route(start, end);
        if (path === undefined) {
            return fail(MapFailure.NoRoute);
        }
        const inner = path.slice(1, -1).map((point) => city.projection.toGeoPoint(point));
        const points = List.of(from, ...inner, to);
        const draft = Route.create({ points, rideTime: Duration.none });
        const length = draft.length();
        const rideTime = rideTimeOf(length);
        const route = Route.create({ points, rideTime });
        return succeed(route);
    }

    /**
     * A position's city, its nearest synthetic street, and a house number from how far along the
     * street it is: odd numbers on the left walking from the street's start, even on the right.
     */
    namePlace(position: GeoPoint): Result<IPlace, PlaceFailure> {
        const city = this.cityAt(position);
        if (city === undefined) {
            return fail(MapFailure.OutsideCities);
        }
        const point = city.projection.toMapPoint(position);
        const snap = city.graph.nearest(point);
        const streetStart = city.projection.toMapPoint(snap.street.start);
        const along = streetStart.distanceTo(snap.point);
        const house = Math.floor(along / HOUSE_SPACING_METRES) * 2 + (snap.isOnLeft ? 1 : 2);
        const onStreet = city.projection.toGeoPoint(snap.point);
        const place: IPlace = {
            position: onStreet,
            city: city.map.city,
            street: snap.street.name,
            houseNumber: String(house),
        };
        const frozen = Object.freeze(place);
        return succeed(frozen);
    }

    /** The city a position is in, its map built the first time it is asked for. */
    private cityAt(position: GeoPoint): ISyntheticCity | undefined {
        const plan = CITY_PLANS.find((candidate) => isInCity(candidate, position));
        return plan === undefined ? undefined : this.cityOf(plan);
    }

    private cityOf(plan: ICityPlan): ISyntheticCity {
        const known = this.cities.get(plan.city);
        if (known !== undefined) {
            return known;
        }
        const map = syntheticMapOf(plan);
        const city: ISyntheticCity = {
            map,
            projection: map.projection(),
            graph: StreetGraph.of(map),
        };
        this.cities.set(plan.city, city);
        return city;
    }
}
