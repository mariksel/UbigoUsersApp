import type { List } from 'immutable';

import type { Route } from '../../domain/maps/route';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import { TrackedOrder } from '../../domain/tracking/tracked-order';
import type { TrackedStop } from '../../domain/tracking/tracked-stop';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Instant } from '../../domain/system/time/instant';
import { statusAt } from '../orders/order-timeline';
import type { IStoredOrder } from '../orders/persisted-order';
import type { IStoredDelivery } from '../orders/stored-delivery';
import type { IDriverAt } from './driver-movement';
import { driverAt, driverFor } from './driver-movement';
import type { IDriverRoute } from './driver-route';
import { driverAlongStops } from './stop-movement';

/** The phases in which no ride is left to come, so the order needs no more watching. */
const ENDED_PHASES: readonly DriverPhase[] = [DriverPhase.Arrived, DriverPhase.Off];

/** Where an order goes, and its stops. */
interface IRouteView {
    readonly deliveryPosition: GeoPoint;
    readonly stops: List<TrackedStop>;
}

/** The live view of an order, from where its driver is. */
function trackedWith(
    stored: IStoredOrder,
    driver: IDriverAt,
    route: IRouteView,
    now: Instant,
): TrackedOrder {
    const { order, timeline } = stored;
    const hasEnded = ENDED_PHASES.includes(driver.phase);
    return TrackedOrder.create({
        orderId: order.id,
        status: statusAt(timeline, now),
        driver: driver.position === null ? null : driverFor(order.number),
        driverPhase: driver.phase,
        driverPosition: driver.position,
        restaurantPosition: stored.restaurantPosition,
        deliveryPosition: route.deliveryPosition,
        routeAhead: driver.routeAhead,
        stops: route.stops,
        estimatedArrivalAt: hasEnded ? null : timeline.deliveredAt,
        asOf: now,
    });
}

/**
 * The live view of an order from one restaurant at a moment: its status, the driver from
 * assignment on, where they are on their route, its one stop, and the estimated arrival, which is
 * the delivered step's time (docs/design/integrations/fake-backend.md#driver-movement).
 */
export function trackedOrderAt(
    stored: IStoredOrder,
    route: IDriverRoute,
    stops: List<TrackedStop>,
    now: Instant,
): TrackedOrder {
    const driver = driverAt(stored.timeline, route, now);
    const deliveryPosition = route.toCustomer.end();
    return trackedWith(stored, driver, { deliveryPosition, stops }, now);
}

/**
 * The live view of a delivery through several stops at a moment (FND-62): one arrival time, the
 * driver along the route through each stop to the address, and each part's status.
 */
export function trackedDeliveryAt(
    stored: IStoredOrder,
    delivery: IStoredDelivery,
    rides: readonly Route[],
    stops: List<TrackedStop>,
    now: Instant,
): TrackedOrder {
    const driver = driverAlongStops(stored.timeline, delivery.plan, rides, now);
    const lastRide = rides.at(-1);
    const deliveryPosition = lastRide?.end() ?? stored.order.deliveryAddress.position;
    return trackedWith(stored, driver, { deliveryPosition, stops }, now);
}

/** Whether a tracked order will change no more: delivered, declined or cancelled. */
export const hasTrackingEnded = (tracked: TrackedOrder): boolean =>
    ENDED_PHASES.includes(tracked.driverPhase);
