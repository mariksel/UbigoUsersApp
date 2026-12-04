import type { MapProvider } from '../../application-core/maps/map-provider';
import type { ISubscription } from '../../application-core/system/subscription';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import { TrackingFailure } from '../../application-core/tracking/tracking-failure';
import type { TrackOrderFailure } from '../../application-core/tracking/tracking-api';
import { TrackingApi } from '../../application-core/tracking/tracking-api';
import { OrderFailure } from '../../domain/orders/order-failure';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import type { TrackedOrder } from '../../domain/tracking/tracked-order';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { earlierOf } from '../../domain/system/time/instant';
import type { Route } from '../../domain/maps/route';
import { deliveryPartsAt } from '../orders/delivery-rules';
import type { FakeDeliveryPartsApi } from '../orders/fake-delivery-parts-api';
import type { AdvanceOrderFailure, FakeOrdersApi } from '../orders/fake-orders-api';
import { nextStepOf } from '../orders/order-timeline';
import type { IStoredOrder } from '../orders/persisted-order';
import type { IStoredDelivery } from '../orders/stored-delivery';
import type { IDriverRoute } from './driver-route';
import { driverRouteOf } from './driver-route';
import { stopRidesOf } from './stop-movement';
import { hasTrackingEnded, trackedDeliveryAt, trackedOrderAt } from './tracked-order-rules';
import { trackedStopsOf } from './tracked-stops';

/** Why Demo could not move a driver on. */
export type MoveDriverFailure = AdvanceOrderFailure | typeof TrackingFailure.NoDriverRiding;

/** The phases in which the driver rides, so the position changes between steps. */
const RIDING: readonly DriverPhase[] = [DriverPhase.ToRestaurant, DriverPhase.ToCustomer];
/** The phases in which Demo can move the driver on to the next stop. */
const MOVABLE: readonly DriverPhase[] = [...RIDING, DriverPhase.AtRestaurant];

/** An order as tracked now, with what the fake keeps of it. */
interface ITracking {
    readonly stored: IStoredOrder;
    readonly tracked: TrackedOrder;
    /** The moments its parts and route plan: the answers, the stops and the delivery. */
    readonly moments: readonly Instant[];
}

/**
 * The Tracking fake (docs/design/modules/tracking.md,
 * docs/design/integrations/fake-backend.md#driver-movement): it keeps nothing of its own, and
 * works the driver out from the Orders fake's timeline of the order and the driver's route on the
 * map. A watched order gets a new position at most every `positionInterval` of simulated time
 * while the driver rides, which the composition sets to 2 seconds of real time. A delivery with
 * a route of its own through several stops, kept by `FakeDeliveryPartsApi`, is followed along
 * that route (FND-56, FND-62); every order's stops show each part's status.
 */
export class FakeTrackingApi extends TrackingApi {
    private readonly routes = new Map<OrderId, Promise<IDriverRoute>>();
    private readonly stopRides = new Map<string, Promise<readonly Route[]>>();

    constructor(
        private readonly orders: FakeOrdersApi,
        private readonly deliveries: FakeDeliveryPartsApi,
        private readonly maps: MapProvider,
        private readonly clock: Clock,
        private readonly scheduler: Scheduler,
        private readonly positionInterval: () => Duration,
    ) {
        super();
    }

    async trackOrder(orderId: OrderId): Promise<Result<TrackedOrder, TrackOrderFailure>> {
        const found = await this.orders.customerOrder(orderId);
        if (!found.isOk) {
            return found;
        }
        const { tracked } = await this.tracking(found.value);
        return succeed(tracked);
    }

    watchOrder(orderId: OrderId, listener: (tracked: TrackedOrder) => void): ISubscription {
        let isStopped = false;
        let wakeUp: IWakeUp | undefined;
        const update = async (): Promise<void> => {
            wakeUp?.cancel();
            const found = await this.orders.customerOrder(orderId);
            if (isStopped || !found.isOk) {
                return;
            }
            const tracking = await this.tracking(found.value);
            listener(tracking.tracked);
            const next = this.nextUpdateAt(tracking);
            wakeUp =
                next === undefined
                    ? undefined
                    : this.scheduler.wakeAt(next, () => {
                          void update();
                      });
        };
        const timelines = this.orders.onTimelineChange((changed) => {
            if (changed === orderId) {
                void update();
            }
        });
        void update();
        return {
            stop: (): void => {
                isStopped = true;
                wakeUp?.cancel();
                timelines.stop();
            },
        };
    }

    /**
     * Demo's "move the driver on": takes the driver to the next stop, the restaurant or the
     * address, which moves the order to its next step at once.
     */
    async moveDriverOn(orderId: OrderId): Promise<Result<TrackedOrder, MoveDriverFailure>> {
        const stored = await this.orders.storedOrder(orderId);
        if (stored === undefined) {
            return fail(OrderFailure.NotFound);
        }
        const { tracked } = await this.tracking(stored);
        if (!MOVABLE.includes(tracked.driverPhase)) {
            return fail(TrackingFailure.NoDriverRiding);
        }
        const advanced = await this.orders.advanceOrder(orderId);
        if (!advanced.isOk) {
            return advanced;
        }
        const moved = await this.orders.storedOrder(orderId);
        const now = await this.tracking(moved ?? stored);
        return succeed(now.tracked);
    }

    private async tracking(stored: IStoredOrder): Promise<ITracking> {
        const delivery = await this.deliveries.deliveryOf(stored);
        const hasOwnRoute = await this.deliveries.hasOwnRoute(stored.order.id);
        const now = this.clock.now();
        const parts = deliveryPartsAt(delivery, stored.timeline, now);
        const stops = trackedStopsOf(parts);
        if (!hasOwnRoute) {
            const route = await this.routeOf(stored);
            const tracked = trackedOrderAt(stored, route, stops, now);
            return { stored, tracked, moments: [] };
        }
        const rides = await this.stopRidesOf(stored, delivery);
        const tracked = trackedDeliveryAt(stored, delivery, rides, stops, now);
        const { plan } = delivery;
        const moments = [
            ...delivery.parts.map((part) => part.answerAt),
            plan.driverAssignedAt,
            ...plan.stops.flatMap((stop) => [stop.arriveAt, stop.pickUpAt]),
            plan.deliveredAt,
        ];
        return { stored, tracked, moments };
    }

    /**
     * A delivery's rides through its stops, worked out once for each route: the same route
     * always has the same rides, and a new plan makes a new route.
     */
    private stopRidesOf(
        stored: IStoredOrder,
        delivery: IStoredDelivery,
    ): Promise<readonly Route[]> {
        const stopIds = delivery.plan.stops.map((stop) => stop.restaurantId);
        const key = [stored.order.id, ...stopIds].join('/');
        const known = this.stopRides.get(key);
        if (known !== undefined) {
            return known;
        }
        const address = stored.order.deliveryAddress.position;
        const rides = stopRidesOf(this.maps, delivery, address);
        this.stopRides.set(key, rides);
        return rides;
    }

    /** The driver's route for an order, worked out once: the same order always has the same. */
    private routeOf(stored: IStoredOrder): Promise<IDriverRoute> {
        const { order } = stored;
        const known = this.routes.get(order.id);
        if (known !== undefined) {
            return known;
        }
        const address = order.deliveryAddress.position;
        const route = driverRouteOf(this.maps, order.id, stored.restaurantPosition, address);
        this.routes.set(order.id, route);
        return route;
    }

    /**
     * When a watched order next changes: its next step, or the next moment its route plans, or
     * sooner while the driver rides, at the position interval. Undefined once it has ended.
     */
    private nextUpdateAt({ stored, tracked, moments }: ITracking): Instant | undefined {
        if (hasTrackingEnded(tracked)) {
            return undefined;
        }
        const { asOf } = tracked;
        const steps = [nextStepOf(stored.timeline, asOf)?.at, ...moments];
        const step = steps
            .filter((at): at is Instant => at !== undefined && at.isAfter(asOf))
            .reduce<Instant | undefined>(
                (soonest, at) => (soonest === undefined ? at : earlierOf(soonest, at)),
                undefined,
            );
        if (!RIDING.includes(tracked.driverPhase)) {
            return step;
        }
        const interval = this.positionInterval();
        const soon = asOf.plus(interval);
        return step === undefined ? soon : earlierOf(soon, step);
    }
}
