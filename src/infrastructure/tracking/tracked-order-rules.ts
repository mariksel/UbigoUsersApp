import { DriverPhase } from '../../domain/tracking/driver-phase';
import { TrackedOrder } from '../../domain/tracking/tracked-order';
import type { Instant } from '../../domain/system/time/instant';
import { statusAt } from '../orders/order-timeline';
import type { IStoredOrder } from '../orders/persisted-order';
import { driverAt, driverFor } from './driver-movement';
import type { IDriverRoute } from './driver-route';

/** The phases in which no ride is left to come, so the order needs no more watching. */
const ENDED_PHASES: readonly DriverPhase[] = [DriverPhase.Arrived, DriverPhase.Off];

/**
 * The live view of an order at a moment: its status, the driver from assignment on, where they
 * are on their route, and the estimated arrival, which is the delivered step's time
 * (docs/design/integrations/fake-backend.md#driver-movement).
 */
export function trackedOrderAt(
    stored: IStoredOrder,
    route: IDriverRoute,
    now: Instant,
): TrackedOrder {
    const { order, timeline } = stored;
    const driver = driverAt(timeline, route, now);
    const hasEnded = ENDED_PHASES.includes(driver.phase);
    return TrackedOrder.create({
        orderId: order.id,
        status: statusAt(timeline, now),
        driver: driver.position === null ? null : driverFor(order.number),
        driverPhase: driver.phase,
        driverPosition: driver.position,
        restaurantPosition: stored.restaurantPosition,
        deliveryPosition: route.toCustomer.end(),
        routeAhead: driver.routeAhead,
        estimatedArrivalAt: hasEnded ? null : timeline.deliveredAt,
        asOf: now,
    });
}

/** Whether a tracked order will change no more: delivered, declined or cancelled. */
export const hasTrackingEnded = (tracked: TrackedOrder): boolean =>
    ENDED_PHASES.includes(tracked.driverPhase);
