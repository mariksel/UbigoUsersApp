import { CancelledBy } from '../../domain/orders/cancelled-by';
import type { Instant } from '../../domain/system/time/instant';
import { laterOf } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { IDeliveryPlan } from './delivery-plan';
import { isPlannedAhead } from './delivery-rules';
import type { IOrderTimeline } from './order-timeline';
import type { IStoredDelivery } from './stored-delivery';

/**
 * When the last of a delivery's parts was cancelled, when all of them were, each on its own: by
 * the customer, or emptied by sold-out items (FND-61, U194). An added part still going ahead
 * keeps the delivery going.
 */
function allCancelledAt(delivery: IStoredDelivery): Instant | null {
    const cancelledAt = delivery.parts.map((stored) => stored.cancelledAt);
    const times = cancelledAt.filter((at): at is Instant => at !== null);
    if (times.length !== delivery.parts.length) {
        return null;
    }
    return times.reduce((latest, at) => laterOf(latest, at));
}

/**
 * Who cancelled a delivery whose every part was cancelled on its own: the restaurant, as
 * "Cancelled, sold out", when sold-out items emptied any of them, as it is then not the
 * customer's doing alone (U194); else the customer.
 */
const cancellerOf = (delivery: IStoredDelivery): CancelledBy =>
    delivery.parts.some((stored) => stored.cancelledBy === CancelledBy.SoldOut)
        ? CancelledBy.SoldOut
        : CancelledBy.Customer;

/**
 * The order's own timeline for a delivery of several parts, which its status, its notifications
 * and the five-orders limit read: the parts placed with it answer together, as one order's
 * restaurant does; it is accepted when any of them is (FND-59). When every part drops, it is
 * declined if any restaurant declined, and cancelled when every part was cancelled on its own:
 * as the customer's when they cancelled each, and as "Cancelled, sold out" when sold-out items
 * emptied any (FND-61, FND-100, U162, U194). From acceptance, its driver, pick-up and delivery
 * follow the route: on the way once the last stop is collected, delivered in one drop.
 */
export function deliveryTimelineOf(
    delivery: IStoredDelivery,
    base: IOrderTimeline,
): IOrderTimeline {
    const placed = delivery.parts.filter((stored) => !stored.part.wasAddedOn());
    const ahead = placed.filter(isPlannedAhead);
    const first = required(ahead[0] ?? placed[0], "a delivery's first part");
    const isGoingAhead = delivery.parts.some(isPlannedAhead);
    const ending = endingOf(delivery, base, isGoingAhead);
    const route = routeTimesOf(delivery.plan);
    const timeline: IOrderTimeline = {
        ...base,
        ...ending,
        ...route,
        preparationTime: first.preparationTime,
    };
    return Object.freeze(timeline);
}

/**
 * How a delivery ends early, if it does: declined, or cancelled by whom and when. A cancellation
 * worked out from emptied parts is worked out again each time, so one taken back, as when a
 * substitute is approved after all, no longer ends it (U194).
 */
function endingOf(
    delivery: IStoredDelivery,
    base: IOrderTimeline,
    isGoingAhead: boolean,
): Pick<IOrderTimeline, 'declineReason' | 'cancelledAt' | 'cancelledBy'> {
    const isOwnCancel = base.cancelledBy !== null && base.cancelledBy !== CancelledBy.SoldOut;
    const partsCancelledAt = allCancelledAt(delivery);
    const cancelledAt = isOwnCancel ? base.cancelledAt : partsCancelledAt;
    const isDeclined = !isGoingAhead && cancelledAt === null;
    const placed = delivery.parts.filter((stored) => !stored.part.wasAddedOn());
    const declined = placed.find((stored) => stored.declineReason !== null);
    const declineReason = isDeclined ? (declined?.declineReason ?? null) : null;
    const byParts = partsCancelledAt === null ? null : cancellerOf(delivery);
    return { declineReason, cancelledAt, cancelledBy: isOwnCancel ? base.cancelledBy : byParts };
}

/** The driver's times from a delivery's route: the first stop, the last pick-up, the drop. */
function routeTimesOf(
    plan: IDeliveryPlan,
): Pick<
    IOrderTimeline,
    'driverAssignedAt' | 'driverAtRestaurantAt' | 'pickedUpAt' | 'deliveredAt'
> {
    const firstStop = plan.stops[0];
    const lastStop = plan.stops.at(-1);
    return {
        driverAssignedAt: plan.driverAssignedAt,
        driverAtRestaurantAt: firstStop?.arriveAt ?? plan.driverAssignedAt,
        pickedUpAt: lastStop?.pickUpAt ?? plan.driverAssignedAt,
        deliveredAt: plan.deliveredAt,
    };
}
