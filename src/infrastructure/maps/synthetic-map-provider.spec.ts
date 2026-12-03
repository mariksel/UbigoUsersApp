import { describe, expect, it } from 'vitest';

import { MapFailure } from '../../application-core/maps/map-failure';
import { LocalProjection } from '../../domain/maps/local-projection';
import { MapPoint } from '../../domain/maps/map-point';
import type { Route } from '../../domain/maps/route';
import type { StreetMap } from '../../domain/maps/street-map';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { CITY_PLANS } from './city-plans';
import { SCOOTER_SPEED, SyntheticMapProvider } from './synthetic-map-provider';

const TIRANA = CITY_PLANS[0]!;
const DURRES = CITY_PLANS[1]!;
const PROJECTION = LocalProjection.create({ origin: TIRANA.centre });
const CITIES_AND_PLANS = CITY_PLANS.map((plan) => [plan.city, plan] as const);

/** A position a number of metres east and south of the crossing of Tirana's main roads. */
function at(x: number, y: number): GeoPoint {
    const point = MapPoint.at(x, y);
    return PROJECTION.toGeoPoint(point);
}

/** A result's value, which must be there. */
function valueOf<TValue>(result: Result<TValue, `${string}.${string}`>): TValue {
    if (!result.isOk) {
        throw new Error(`Expected a value, not ${result.code}.`);
    }
    return result.value;
}

/** A route's turns, in whole metres east and south of Tirana's main crossing. */
function turnsOf(route: Route): readonly (readonly [number, number])[] {
    return route.points.toArray().map((position) => {
        const point = PROJECTION.toMapPoint(position);
        return [Math.round(point.x), Math.round(point.y)] as const;
    });
}

describe('the scooter', () => {
    it('rides at 25 km/h', () => {
        const kilometresPerHour = SCOOTER_SPEED * 3.6;

        expect(kilometresPerHour).toBeCloseTo(25, 9);
    });
});

describe('routes on the synthetic map', () => {
    const provider = new SyntheticMapProvider();

    it('follow the streets round a corner', async () => {
        const from = at(0, -85);
        const to = at(300, 0);

        const result = await provider.route(from, to);

        const route = valueOf(result);
        const turns = turnsOf(route);
        const length = route.length();
        expect(turns).toEqual([
            [0, -85],
            [0, 0],
            [300, 0],
        ]);
        expect(length).toBeCloseTo(385, 0);
    });

    it('take the ride time at 25 km/h', () => {
        const from = at(0, -85);
        const to = at(300, 0);

        const result = provider.routeBetween(from, to);

        const route = valueOf(result);

        const seconds = route.rideTime.milliseconds / 1000;
        expect(seconds).toBeCloseTo(385 / (25 / 3.6), 1);
    });

    it('start and end off the street, at the positions asked for', () => {
        const from = at(10, 50);
        const to = at(10, 400);

        const result = provider.routeBetween(from, to);

        const route = valueOf(result);

        const turns = turnsOf(route);
        const start = route.start();
        const end = route.end();
        expect(turns).toEqual([
            [10, 50],
            [0, 50],
            [0, 400],
            [10, 400],
        ]);
        expect(start).toBe(from);
        expect(end).toBe(to);
    });

    it('take the slanting main road where it is shorter', () => {
        const from = at(-1000, -600);
        const to = at(0, 0);

        const result = provider.routeBetween(from, to);

        const route = valueOf(result);

        const length = route.length();
        const expected = Math.hypot(1000, 600);
        expect(length).toBeCloseTo(expected, 0);
    });

    it('go straight from street to door when both are by the same point of a street', () => {
        const from = at(5, 50);
        const to = at(6, 50);

        const result = provider.routeBetween(from, to);

        const route = valueOf(result);

        const turns = turnsOf(route);
        expect(turns).toEqual([
            [5, 50],
            [0, 50],
            [6, 50],
        ]);
    });

    it('are not found from one city to another', () => {
        const to = DURRES.centre;

        const result = provider.routeBetween(TIRANA.centre, to);

        expect(result).toEqual({ isOk: false, code: MapFailure.NoRoute });
    });

    it('are not found from outside the 16 cities', () => {
        const from = GeoPoint.at(45, 10);

        const result = provider.routeBetween(from, TIRANA.centre);

        expect(result).toEqual({ isOk: false, code: MapFailure.OutsideCities });
    });
});

describe('naming a place on the synthetic map', () => {
    const provider = new SyntheticMapProvider();

    it('names the nearest street, the city, and a house number', async () => {
        const position = at(12, 490);

        const result = await provider.placeAt(position);

        const place = valueOf(result);
        const onStreet = PROJECTION.toMapPoint(place.position);
        expect(place).toMatchObject({
            city: City.Tirana,
            street: 'Rruga Myslym Shyri',
            houseNumber: '253',
        });
        expect(onStreet.x).toBeCloseTo(0, 3);
        expect(onStreet.y).toBeCloseTo(490, 3);
    });

    it('gives even numbers on the other side', () => {
        const position = at(-12, 490);

        const result = provider.namePlace(position);

        const place = valueOf(result);

        expect(place.houseNumber).toBe('254');
    });

    it('names a side street with its real Tirana name', () => {
        const position = at(600, 85);

        const result = provider.namePlace(position);

        const place = valueOf(result);

        expect(place.street).toBe('Rruga Fortuzi');
    });

    it('refuses a place outside the 16 cities', async () => {
        const position = GeoPoint.at(42.6629, 21.1655);

        const result = await provider.placeAt(position);

        expect(result).toEqual({ isOk: false, code: MapFailure.OutsideCities });
    });
});

describe('the streets around a position', () => {
    const provider = new SyntheticMapProvider();

    it.each(CITIES_AND_PLANS)('are the map of %s about its centre', async (city, plan) => {
        const result = await provider.streetsAround(plan.centre);

        const map = valueOf(result);
        expect(map.city).toBe(city);
    });

    it('are the same map when asked again', async () => {
        const first = await provider.streetsAround(TIRANA.centre);
        const near = at(100, 100);

        const second = await provider.streetsAround(near);

        const firstMap: StreetMap = valueOf(first);
        const secondMap = valueOf(second);
        expect(secondMap).toBe(firstMap);
    });

    it('are refused outside the 16 cities', async () => {
        const position = GeoPoint.at(41.9981, 21.4254);

        const result = await provider.streetsAround(position);

        expect(result).toEqual({ isOk: false, code: MapFailure.OutsideCities });
    });
});
