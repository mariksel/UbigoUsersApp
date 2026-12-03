import { describe, expect, it } from 'vitest';

import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { TrackingFailure } from '../../application-core/tracking/tracking-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import type { TrackedOrder } from '../../domain/tracking/tracked-order';
import { Vehicle } from '../../domain/tracking/vehicle';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { ITestOrders } from '../orders/orders.testing';
import { placing, signIn, SOMEONE_ELSE, testOrders, ZGARA_ORDER } from '../orders/orders.testing';
import { straightRoute } from './driver-route';
import { FakeTrackingApi } from './fake-tracking-api';
import { MapRidePlanner } from './map-ride-planner';
import { routeMaps } from './tracking.testing';

const POSITION_INTERVAL = Duration.ofSeconds(2);
const SECOND = Duration.ofSeconds(1);
const ANSWER = Duration.ofSeconds(45);
const ASSIGNED = Duration.ofSeconds(105);
const TWO_MINUTES = Duration.ofMinutes(2);
const EIGHT_MINUTES = Duration.ofMinutes(8);
const AN_HOUR = Duration.ofMinutes(60);
const SETTLING_TURNS = 20;
const UPDATES = 3;

interface ITestTracking extends ITestOrders {
    readonly tracking: FakeTrackingApi;
}

/** Lets every queued step of the fakes, and the storage under them, finish. */
async function settle(): Promise<void> {
    for (let turn = 0; turn < SETTLING_TURNS; turn += 1) {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
    }
}

/** Moves the simulated clock on by steps, letting the fakes catch up after each. */
async function stepBy(test: ITestTracking, step: Duration, count: number): Promise<void> {
    for (let turn = 0; turn < count; turn += 1) {
        test.scheduler.advanceBy(step);
        await settle();
    }
}

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

/** The Tracking fake over the Orders fake, both on a map of straight streets. */
async function testTracking(): Promise<ITestTracking> {
    const maps = routeMaps((from, to) => {
        const route = straightRoute(from, to);
        return succeed(route);
    });
    const rides = new MapRidePlanner(maps);
    const test = testOrders(undefined, undefined, rides);
    await signIn(test);
    const interval = (): Duration => POSITION_INTERVAL;
    const tracking = new FakeTrackingApi(test.orders, maps, test.clock, test.scheduler, interval);
    return { ...test, tracking };
}

async function placed(test: ITestTracking, request = placing()): Promise<IOrderSnapshot> {
    const result = await test.orders.placeOrder(request);
    return valueOf(result);
}

async function trackedAfter(
    test: ITestTracking,
    snapshot: IOrderSnapshot,
    after: Duration,
): Promise<TrackedOrder> {
    test.clock.advanceBy(after);
    const result = await test.tracking.trackOrder(snapshot.order.id);
    return valueOf(result);
}

function metresBetween(from: GeoPoint | null, to: GeoPoint): number {
    return from === null ? Number.NaN : from.straightLineMetresTo(to);
}

describe('tracking an order', () => {
    it('shows no driver before one is assigned, and the arrival as a time', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);

        const tracked = await trackedAfter(test, snapshot, SECOND);

        const hasDriver = tracked.hasDriver();
        expect(hasDriver).toBe(false);
        expect(tracked.driverPhase).toBe(DriverPhase.NotAssigned);
        expect(tracked.status).toBe(OrderStatus.AwaitingAcceptance);
        expect(tracked.estimatedArrivalAt).toEqual(snapshot.version.estimatedDeliveryAt);
    });

    it('assigns a driver a minute after acceptance, 1 to 2 km from the restaurant', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);

        const tracked = await trackedAfter(test, snapshot, ASSIGNED);

        const distance = metresBetween(tracked.driverPosition, tracked.restaurantPosition);
        expect(tracked.driver?.firstName).toBe('Besnik');
        expect(tracked.driver?.vehicle).toBe(Vehicle.Scooter);
        expect(tracked.driverPhase).toBe(DriverPhase.ToRestaurant);
        expect(distance).toBeGreaterThanOrEqual(999);
        expect(distance).toBeLessThanOrEqual(2001);
    });

    it('moves the driver towards the restaurant', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        const first = await trackedAfter(test, snapshot, ASSIGNED);

        const later = await trackedAfter(test, snapshot, SECOND);

        const before = metresBetween(first.driverPosition, first.restaurantPosition);
        const after = metresBetween(later.driverPosition, later.restaurantPosition);
        expect(before - after).toBeCloseTo(6.94, 1);
    });

    it('keeps the driver at the restaurant until the food is ready', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);

        const tracked = await trackedAfter(test, snapshot, EIGHT_MINUTES);

        const distance = metresBetween(tracked.driverPosition, tracked.restaurantPosition);
        expect(tracked.driverPhase).toBe(DriverPhase.AtRestaurant);
        expect(tracked.status).toBe(OrderStatus.Preparing);
        expect(distance).toBeCloseTo(0, 3);
    });

    it('brings the driver to the address, and then gives no arrival time', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);

        const tracked = await trackedAfter(test, snapshot, AN_HOUR);

        const distance = metresBetween(tracked.driverPosition, tracked.deliveryPosition);
        expect(tracked.driverPhase).toBe(DriverPhase.Arrived);
        expect(tracked.status).toBe(OrderStatus.Delivered);
        expect(tracked.estimatedArrivalAt).toBeNull();
        expect(distance).toBeCloseTo(0, 3);
    });

    it('shows no driver for a declined order', async () => {
        const test = await testTracking();
        const snapshot = await placed(test, ZGARA_ORDER);

        const tracked = await trackedAfter(test, snapshot, AN_HOUR);

        const hasDriver = tracked.hasDriver();
        expect(tracked.driverPhase).toBe(DriverPhase.Off);
        expect(hasDriver).toBe(false);
    });

    it("is refused for another customer's order", async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        await signIn(test, SOMEONE_ELSE);

        const result = await test.tracking.trackOrder(snapshot.order.id);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });
});

describe('watching an order', () => {
    async function watched(
        test: ITestTracking,
        snapshot: IOrderSnapshot,
    ): Promise<TrackedOrder[]> {
        const updates: TrackedOrder[] = [];
        test.tracking.watchOrder(snapshot.order.id, (tracked) => {
            updates.push(tracked);
        });
        await settle();
        return updates;
    }

    it('gives a new position every 2 seconds while the driver rides', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        test.clock.advanceBy(ASSIGNED);
        const updates = await watched(test, snapshot);

        await stepBy(test, POSITION_INTERVAL, UPDATES);

        const gaps = updates.slice(1).map((update, index) => {
            const previous = updates[index]!;
            return update.asOf.since(previous.asOf).milliseconds;
        });
        expect(updates).toHaveLength(UPDATES + 1);
        expect(gaps).toEqual([2000, 2000, 2000]);
    });

    it('gives the next status at its time while no driver rides', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        const updates = await watched(test, snapshot);

        await stepBy(test, ANSWER, 1);

        const statuses = updates.map((update) => update.status);
        expect(statuses).toEqual([OrderStatus.AwaitingAcceptance, OrderStatus.Preparing]);
    });

    it('stops giving positions once stopped', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        test.clock.advanceBy(ASSIGNED);
        const updates: TrackedOrder[] = [];
        const watch = test.tracking.watchOrder(snapshot.order.id, (tracked) => {
            updates.push(tracked);
        });
        await settle();
        watch.stop();

        await stepBy(test, POSITION_INTERVAL, UPDATES);

        expect(updates).toHaveLength(1);
    });

    it('gives the new arrival time when Demo moves the driver on', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        test.clock.advanceBy(ASSIGNED);
        const updates = await watched(test, snapshot);

        await test.tracking.moveDriverOn(snapshot.order.id);
        await settle();

        const first = updates[0]!.estimatedArrivalAt!;
        const last = updates.at(-1)!.estimatedArrivalAt!;
        const isSooner = last.isBefore(first);
        expect(isSooner).toBe(true);
    });
});

describe("moving the driver on, Demo's control", () => {
    it('takes the driver to the restaurant, and on with the food', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        const before = await trackedAfter(test, snapshot, TWO_MINUTES);

        const result = await test.tracking.moveDriverOn(snapshot.order.id);

        const moved = valueOf(result);
        const distance = metresBetween(moved.driverPosition, moved.restaurantPosition);
        const isSooner = moved.estimatedArrivalAt!.isBefore(before.estimatedArrivalAt!);
        expect(moved.driverPhase).toBe(DriverPhase.ToCustomer);
        expect(moved.status).toBe(OrderStatus.OnTheWay);
        expect(distance).toBeCloseTo(0, 3);
        expect(isSooner).toBe(true);
    });

    it('is refused before a driver is assigned', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);

        const result = await test.tracking.moveDriverOn(snapshot.order.id);

        expect(result).toEqual({ isOk: false, code: TrackingFailure.NoDriverRiding });
    });

    it('is refused for an unknown order', async () => {
        const test = await testTracking();
        const orderId = toOrderId('unknown');

        const result = await test.tracking.moveDriverOn(orderId);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });
});
