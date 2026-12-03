import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { MapFailure } from '../../application-core/maps/map-failure';
import type { RouteFailure } from '../../application-core/maps/map-provider';
import { Route } from '../../domain/maps/route';
import { toOrderId } from '../../domain/system/ids/order-id';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { toMetres } from '../../domain/system/places/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import {
    driverRouteOf,
    driverStartOf,
    offsetBy,
    rideTimeFor,
    straightRoute,
} from './driver-route';
import { routeMaps } from './tracking.testing';

const RESTAURANT = GeoPoint.at(41.3275, 19.8187);

describe('a ride', () => {
    it('takes the time of its length at 25 km/h', () => {
        const length = toMetres(25_000);

        const time = rideTimeFor(length);

        expect(time.milliseconds).toBe(3_600_000);
    });

    it('in a straight line goes from one position to the other at 25 km/h', () => {
        const end = offsetBy(RESTAURANT, 1000, 0);

        const route = straightRoute(RESTAURANT, end);

        const points = route.points.toArray();
        expect(points).toEqual([RESTAURANT, end]);
        expect(route.rideTime.milliseconds).toBeCloseTo(144_000, -2);
    });
});

describe("a driver's start", () => {
    it.each(['order-1', 'order-2', 'a1b2c3d4-0000-4000-8000-000000000000', 'z'])(
        'for %s is 1 to 2 km from the restaurant',
        (id) => {
            const orderId = toOrderId(id);

            const start = driverStartOf(orderId, RESTAURANT);

            const distance = RESTAURANT.straightLineMetresTo(start);
            expect(distance).toBeGreaterThanOrEqual(999);
            expect(distance).toBeLessThanOrEqual(2001);
        },
    );

    it('is the same every time for an order', () => {
        const orderId = toOrderId('order-7');

        const first = driverStartOf(orderId, RESTAURANT);
        const second = driverStartOf(orderId, RESTAURANT);

        const isSame = first.equals(second);
        expect(isSame).toBe(true);
    });

    it('differs between orders', () => {
        const firstId = toOrderId('order-7');
        const secondId = toOrderId('order-8');

        const first = driverStartOf(firstId, RESTAURANT);
        const second = driverStartOf(secondId, RESTAURANT);

        const isSame = first.equals(second);
        expect(isSame).toBe(false);
    });
});

const ADDRESS = offsetBy(RESTAURANT, 500, 500);

describe("a driver's route", () => {
    it("follows the map's streets to the restaurant, then to the address", async () => {
        const orderId = toOrderId('order-7');
        const maps = routeMaps((from, to): Result<Route, RouteFailure> => {
            const points = List.of(from, to);
            const route = Route.create({ points, rideTime: Duration.ofMinutes(3) });
            return succeed(route);
        });

        const route = await driverRouteOf(maps, orderId, RESTAURANT, ADDRESS);

        const start = driverStartOf(orderId, RESTAURANT);
        const isFromStart = route.toRestaurant.start().equals(start);
        const isToAddress = route.toCustomer.end().equals(ADDRESS);
        expect(isFromStart).toBe(true);
        expect(isToAddress).toBe(true);
        expect(route.toCustomer.rideTime.milliseconds).toBe(180_000);
    });

    it('rides straight where the map has no route', async () => {
        const orderId = toOrderId('order-7');
        const maps = routeMaps((): Result<Route, RouteFailure> => fail(MapFailure.NoRoute));

        const route = await driverRouteOf(maps, orderId, RESTAURANT, ADDRESS);

        const points = route.toCustomer.points.toArray();
        expect(points).toEqual([RESTAURANT, ADDRESS]);
    });
});
