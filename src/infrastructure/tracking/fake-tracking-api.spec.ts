import { describe, expect, it } from 'vitest';

import type { IDeliveryParts } from '../../application-core/orders/delivery-parts';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { TrackingFailure } from '../../application-core/tracking/tracking-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import type { TrackedOrder } from '../../domain/tracking/tracked-order';
import { Vehicle } from '../../domain/tracking/vehicle';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { required } from '../../domain/system/validation/required';
import type { IDeliveryPlan } from '../orders/delivery-plan';
import type { ITestDeliveries } from '../orders/delivery-parts.testing';
import {
    FRIES,
    MISO,
    placingDelivery,
    testDeliveries,
    UBIGO_STORE,
    UBIGO_WATER,
} from '../orders/delivery-parts.testing';
import {
    BYREK,
    placing,
    QOFTE,
    signIn,
    SOMEONE_ELSE,
    ZGARA_ORDER,
} from '../orders/orders.testing';
import { straightRoute } from './driver-route';
import { FakeTrackingApi } from './fake-tracking-api';
import { MapRidePlanner } from './map-ride-planner';
import { MapRoutePlanner } from './map-route-planner';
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

interface ITestTracking extends ITestDeliveries {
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
    const routes = new MapRoutePlanner(maps);
    const test = testDeliveries(undefined, undefined, routes, rides);
    await signIn(test);
    const interval = (): Duration => POSITION_INTERVAL;
    const tracking = new FakeTrackingApi(
        test.orders,
        test.deliveries,
        maps,
        test.clock,
        test.scheduler,
        interval,
    );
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

const ByrektoreLulja = toRestaurantId('byrektore-lulja');
const KodraBurgerCo = toRestaurantId('kodra-burger-co');
const HanaSushiBar = toRestaurantId('hana-sushi-bar');
const ZgaraEAgimit = toRestaurantId('zgara-e-agimit');
const THREE = placingDelivery([
    [ByrektoreLulja, [BYREK]],
    [KodraBurgerCo, [FRIES]],
    [HanaSushiBar, [MISO]],
]);

async function trackedDelivery(test: ITestTracking, orderId: OrderId): Promise<TrackedOrder> {
    const result = await test.tracking.trackOrder(orderId);
    return valueOf(result);
}

async function placedDelivery(test: ITestTracking, request = THREE): Promise<IDeliveryParts> {
    const result = await test.deliveries.placeDelivery(request);
    return valueOf(result);
}

async function planOf(test: ITestTracking, orderId: OrderId): Promise<IDeliveryPlan> {
    const stored = await test.orders.storedOrder(orderId);
    const found = required(stored, 'The stored order');
    const delivery = await test.deliveries.deliveryOf(found);
    return delivery.plan;
}

describe('tracking a delivery from several restaurants', () => {
    it('lists its stops in the order the driver visits them, each with its status', async () => {
        const test = await testTracking();
        const parts = await placedDelivery(test);

        const tracked = await trackedDelivery(test, parts.orderId);

        const ids = tracked.stops.map((stop) => stop.restaurantId).toArray();
        const statuses = tracked.stops.map((stop) => stop.status).toArray();
        expect(ids).toEqual(parts.stopOrder);
        expect(statuses).toEqual([PartStatus.Waiting, PartStatus.Waiting, PartStatus.Waiting]);
    });

    it('shows a declined part after the stops still on the route', async () => {
        const test = await testTracking();
        const request = placingDelivery([
            [ZgaraEAgimit, [QOFTE]],
            [KodraBurgerCo, [FRIES]],
        ]);
        const parts = await placedDelivery(test, request);
        test.clock.advanceBy(ANSWER);

        const tracked = await trackedDelivery(test, parts.orderId);

        const last = tracked.stops.last();
        expect(tracked.stops.first()?.restaurantId).toBe(KodraBurgerCo);
        expect(last?.restaurantId).toBe(ZgaraEAgimit);
        expect(last?.status).toBe(PartStatus.Declined);
        expect(last?.readyAt).toBeNull();
    });

    it('rides the driver to each stop in turn, and waits at one until its food is ready', async () => {
        const test = await testTracking();
        const parts = await placedDelivery(test);
        const plan = await planOf(test, parts.orderId);
        const [first, second] = plan.stops;
        const firstStop = required(first, 'The first stop');
        const secondStop = required(second, 'The second stop');

        const justAssigned = plan.driverAssignedAt.plus(SECOND);
        test.clock.setTo(justAssigned);
        const riding = await trackedDelivery(test, parts.orderId);
        test.clock.setTo(firstStop.arriveAt);
        const atFirst = await trackedDelivery(test, parts.orderId);
        const justLeft = firstStop.pickUpAt.plus(SECOND);
        test.clock.setTo(justLeft);
        const toSecond = await trackedDelivery(test, parts.orderId);
        test.clock.setTo(secondStop.arriveAt);
        const atSecond = await trackedDelivery(test, parts.orderId);

        const shownFirst = atFirst.stops.get(0);
        const firstPlace = required(shownFirst, 'The first stop').position;
        const distance = metresBetween(atFirst.driverPosition, firstPlace);
        expect(riding.driverPhase).toBe(DriverPhase.ToRestaurant);
        expect(atFirst.driverPhase).toBe(DriverPhase.AtRestaurant);
        expect(distance).toBeCloseTo(0, 1);
        expect(toSecond.driverPhase).toBe(DriverPhase.ToRestaurant);
        expect(atSecond.stops.get(0)?.status).toBe(PartStatus.PickedUp);
    });

    it('rides to the customer after the last stop, and arrives at the delivery time', async () => {
        const test = await testTracking();
        const parts = await placedDelivery(test);
        const plan = await planOf(test, parts.orderId);
        const lastPlanned = plan.stops.at(-1);
        const last = required(lastPlanned, 'The last stop');

        const leftLast = last.pickUpAt.plus(SECOND);
        test.clock.setTo(leftLast);
        const onTheWay = await trackedDelivery(test, parts.orderId);
        test.clock.setTo(plan.deliveredAt);
        const arrived = await trackedDelivery(test, parts.orderId);

        expect(onTheWay.driverPhase).toBe(DriverPhase.ToCustomer);
        expect(onTheWay.status).toBe(OrderStatus.OnTheWay);
        expect(arrived.driverPhase).toBe(DriverPhase.Arrived);
        expect(arrived.status).toBe(OrderStatus.Delivered);
    });

    it('shows no driver once every part is cancelled', async () => {
        const test = await testTracking();
        const request = placingDelivery([
            [ByrektoreLulja, [BYREK]],
            [KodraBurgerCo, [FRIES]],
        ]);
        const parts = await placedDelivery(test, request);
        await test.deliveries.cancelPart(parts.orderId, ByrektoreLulja);
        await test.deliveries.cancelPart(parts.orderId, KodraBurgerCo);

        const tracked = await trackedDelivery(test, parts.orderId);

        expect(tracked.driverPhase).toBe(DriverPhase.Off);
        expect(tracked.status).toBe(OrderStatus.Cancelled);
    });

    it('sends an update when a stop is collected', async () => {
        const test = await testTracking();
        const parts = await placedDelivery(test);
        const plan = await planOf(test, parts.orderId);
        const first = required(plan.stops[0], 'The first stop');
        const justBefore = first.pickUpAt.minus(SECOND);
        test.clock.setTo(justBefore);
        const updates: TrackedOrder[] = [];
        const watching = test.tracking.watchOrder(parts.orderId, (update) => {
            updates.push(update);
        });
        await settle();

        await stepBy(test, SECOND, 1);
        watching.stop();

        const statuses = updates.map((update) => update.stops.get(0)?.status);
        expect(statuses).toContain(PartStatus.PickedUp);
    });

    it('rides a route ahead that passes every later stop, then the address', async () => {
        const test = await testTracking();
        const parts = await placedDelivery(test);
        const plan = await planOf(test, parts.orderId);
        const justAssigned = plan.driverAssignedAt.plus(SECOND);
        test.clock.setTo(justAssigned);

        const tracked = await trackedDelivery(test, parts.orderId);

        const ahead = tracked.routeAhead.toArray();
        const stops = tracked.stops.map((stop) => stop.position).toArray();
        const indexes = stops.map((stop) => ahead.findIndex((point) => point.equals(stop)));
        const sorted = indexes.toSorted((first, second) => first - second);
        expect(indexes).not.toContain(-1);
        expect(indexes).toEqual(sorted);
        expect(ahead.at(-1)?.equals(tracked.deliveryPosition)).toBe(true);
    });

    it('shows a Ubigo warehouse stop with no status of its own (U161, U217)', async () => {
        const test = await testTracking();
        const request = placingDelivery([
            [ByrektoreLulja, [BYREK]],
            [UBIGO_STORE, [UBIGO_WATER]],
        ]);
        const parts = await placedDelivery(test, request);

        const tracked = await trackedDelivery(test, parts.orderId);

        const byId = tracked.stops.map((stop) => [stop.restaurantId, stop.status]).toArray();
        expect(byId).toContainEqual([UBIGO_STORE, null]);
        expect(byId).toContainEqual([ByrektoreLulja, PartStatus.Waiting]);
    });
});

describe('"fail the next call" on tracking', () => {
    it('refuses one tracking call, then tracks as before', async () => {
        const test = await testTracking();
        const snapshot = await placed(test);
        test.backend.failNextCall();

        const failed = await test.tracking.trackOrder(snapshot.order.id);
        const again = await test.tracking.trackOrder(snapshot.order.id);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(again.isOk).toBe(true);
    });
});
