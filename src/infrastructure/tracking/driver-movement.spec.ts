import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { Route } from '../../domain/maps/route';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { toOrderNumber } from '../../domain/orders/numbers';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import { Vehicle } from '../../domain/tracking/vehicle';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import type { IOrderTimeline } from '../orders/order-timeline';
import { cancelByCustomer, planTimeline } from '../orders/order-timeline';
import { DRIVER_FIRST_NAMES, driverAt, driverFor } from './driver-movement';
import type { IDriverRoute } from './driver-route';
import { offsetBy } from './driver-route';

const PLACED_MS = 1_796_299_200_000;
const MINUTE = 60_000;
const after = (milliseconds: number): Instant =>
    Instant.ofEpochMilliseconds(PLACED_MS + milliseconds);

const START = GeoPoint.at(41.3275, 19.8187);
const RESTAURANT = offsetBy(START, 1200, 0);
const ADDRESS = offsetBy(RESTAURANT, 0, 1500);
const TO_RESTAURANT = List.of(START, RESTAURANT);
const TO_CUSTOMER = List.of(RESTAURANT, ADDRESS);
const ROUTE: IDriverRoute = {
    toRestaurant: Route.create({ points: TO_RESTAURANT, rideTime: Duration.ofMinutes(4) }),
    toCustomer: Route.create({ points: TO_CUSTOMER, rideTime: Duration.ofMinutes(5) }),
};

/** Answer at 45 s, driver at 1:45, at the restaurant at 5:45, ready at 20:45, delivered 25:45. */
function timelineOf(declineReason: DeclineReason | null = null): IOrderTimeline {
    const timeline = planTimeline({
        placedAt: after(0),
        preparationTime: Duration.ofMinutes(20),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason,
    });
    return deepFrozen(timeline);
}

const ASSIGNED_MS = 45_000 + MINUTE;
const AT_RESTAURANT_MS = ASSIGNED_MS + 4 * MINUTE;
const PICKED_UP_MS = 45_000 + 20 * MINUTE;
const DELIVERED_MS = PICKED_UP_MS + 5 * MINUTE;

describe('the driver', () => {
    it.each<[number, DriverPhase]>([
        [0, DriverPhase.NotAssigned],
        [ASSIGNED_MS - 1, DriverPhase.NotAssigned],
        [ASSIGNED_MS, DriverPhase.ToRestaurant],
        [AT_RESTAURANT_MS, DriverPhase.AtRestaurant],
        [PICKED_UP_MS, DriverPhase.ToCustomer],
        [DELIVERED_MS, DriverPhase.Arrived],
    ])('%s ms after placing is %s', (elapsedMs, expected) => {
        const timeline = timelineOf();

        const now = after(elapsedMs);
        const driver = driverAt(timeline, ROUTE, now);

        expect(driver.phase).toBe(expected);
    });

    it('is not shown before being assigned', () => {
        const timeline = timelineOf();

        const now = after(ANSWER_MS_PLUS_ONE);
        const driver = driverAt(timeline, ROUTE, now);

        expect(driver.position).toBeNull();
    });

    it.each<[string, number, GeoPoint]>([
        ['starts where the route starts', ASSIGNED_MS, START],
        ['waits at the restaurant', AT_RESTAURANT_MS + MINUTE, RESTAURANT],
        ['picks up at the restaurant', PICKED_UP_MS, RESTAURANT],
        ['ends at the address', DELIVERED_MS + MINUTE, ADDRESS],
    ])('%s', (_name, elapsedMs, expected) => {
        const timeline = timelineOf();

        const now = after(elapsedMs);
        const driver = driverAt(timeline, ROUTE, now);

        const distance = driver.position!.straightLineMetresTo(expected);
        expect(distance).toBeLessThan(1);
    });

    it('rides part of the way to the restaurant as time passes', () => {
        const timeline = timelineOf();

        const now = after(ASSIGNED_MS + MINUTE);
        const driver = driverAt(timeline, ROUTE, now);

        const done = START.straightLineMetresTo(driver.position!);
        expect(done).toBeCloseTo(300, 0);
    });

    it('rides part of the way to the address as time passes', () => {
        const timeline = timelineOf();

        const now = after(PICKED_UP_MS + 2 * MINUTE);
        const driver = driverAt(timeline, ROUTE, now);

        const done = RESTAURANT.straightLineMetresTo(driver.position!);
        expect(done).toBeCloseTo(600, 0);
    });

    it('is off a declined order', () => {
        const timeline = timelineOf(DeclineReason.KitchenBusy);

        const now = after(ASSIGNED_MS);
        const driver = driverAt(timeline, ROUTE, now);

        expect(driver.phase).toBe(DriverPhase.Off);
        expect(driver.position).toBeNull();
        expect(driver.routeAhead.size).toBe(0);
    });

    it('is off a cancelled order', () => {
        const timeline = timelineOf();
        const cancelledAt = after(1000);
        const result = cancelByCustomer(timeline, cancelledAt);
        const cancelled = result.isOk ? result.value : timeline;

        const now = after(ASSIGNED_MS);
        const driver = driverAt(cancelled, ROUTE, now);

        expect(driver.phase).toBe(DriverPhase.Off);
    });

    it('is at the restaurant at once on a ride of no time', () => {
        const moment = after(ASSIGNED_MS + 1);
        const planned = timelineOf();
        const instant = { ...planned, driverAssignedAt: moment, driverAtRestaurantAt: moment };

        const now = after(ASSIGNED_MS + 1);
        const driver = driverAt(instant, ROUTE, now);

        expect(driver.phase).toBe(DriverPhase.AtRestaurant);
    });
});

const ANSWER_MS_PLUS_ONE = 45_001;

describe('the way ahead of the driver', () => {
    it.each<[string, number, number]>([
        ['runs through the restaurant to the address', ASSIGNED_MS + MINUTE, 3],
        ['runs from the restaurant while waiting there', AT_RESTAURANT_MS, 2],
        ['runs to the address while riding there', PICKED_UP_MS + MINUTE, 2],
        ['is empty once arrived', DELIVERED_MS, 0],
    ])('%s', (_name, elapsedMs, expectedSize) => {
        const timeline = timelineOf();
        const now = after(elapsedMs);

        const driver = driverAt(timeline, ROUTE, now);

        const last = driver.routeAhead.last();
        expect(driver.routeAhead.size).toBe(expectedSize);
        expect(last === undefined || last.equals(ADDRESS)).toBe(true);
    });
});

describe("a driver's name", () => {
    it.each([
        [1, DRIVER_FIRST_NAMES[0]],
        [2, DRIVER_FIRST_NAMES[1]],
        [DRIVER_FIRST_NAMES.length + 1, DRIVER_FIRST_NAMES[0]],
    ])('for order %s is %s', (number, expected) => {
        const orderNumber = toOrderNumber(number);

        const driver = driverFor(orderNumber);

        expect(driver.firstName).toBe(expected);
        expect(driver.vehicle).toBe(Vehicle.Scooter);
    });
});
