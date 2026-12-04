import type { TimeSlot } from '../../domain/orders/time-slot';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { laterOf } from '../../domain/system/time/instant';
import type { IDeliveryPlan, IPlannedStop } from './delivery-plan';
import { ANSWER_DELAY } from './order-timeline';
import { ASK_LEAD } from './scheduled-timeline';
import type { IStoredDelivery } from './stored-delivery';

/** A delivery planned for a slot, and when its restaurants answer. */
export interface IScheduledDelivery {
    /** The delivery with its route moved later, and its parts answered then. */
    readonly delivery: IStoredDelivery;
    /** When its restaurants answer. */
    readonly answerAt: Instant;
}

/** A stop moved later by a delay. */
const stopLater = (stop: IPlannedStop, delay: Duration): IPlannedStop =>
    Object.freeze({
        restaurantId: stop.restaurantId,
        arriveAt: stop.arriveAt.plus(delay),
        pickUpAt: stop.pickUpAt.plus(delay),
        preparationStartsAt: stop.preparationStartsAt.plus(delay),
    });

/** A route moved later by a delay. */
function planLater(plan: IDeliveryPlan, delay: Duration): IDeliveryPlan {
    const stops = plan.stops.map((stop) => stopLater(stop, delay));
    return Object.freeze({
        driverAssignedAt: plan.driverAssignedAt.plus(delay),
        stops: Object.freeze(stops),
        deliveredAt: plan.deliveredAt.plus(delay),
    });
}

/**
 * A combined delivery planned for a slot (FND-73, FND-100, U153 to U155, U195): its route, planned
 * as soon as possible, moves later so the driver hands it over as the slot starts; each
 * restaurant still starts preparing so its food is ready as the driver arrives. The restaurants
 * are asked 15 minutes before the first of them would start preparing, and answer 45 seconds
 * later, as for any order. A delivery that cannot arrive by the slot's start keeps its route.
 */
export function scheduleDelivery(
    delivery: IStoredDelivery,
    slot: TimeSlot,
    placedAt: Instant,
): IScheduledDelivery {
    const delay = slot.start.since(delivery.plan.deliveredAt);
    const plan = planLater(delivery.plan, delay);
    const starts = plan.stops.map((stop) => stop.preparationStartsAt);
    const firstStart = starts.reduce(
        (earliest, at) => (at.isBefore(earliest) ? at : earliest),
        plan.driverAssignedAt,
    );
    const askBy = firstStart.minus(ASK_LEAD);
    const askAt = laterOf(askBy, placedAt);
    const answerAt = askAt.plus(ANSWER_DELAY);
    const parts = delivery.parts.map((part) => Object.freeze({ ...part, answerAt }));
    const scheduled: IStoredDelivery = { ...delivery, parts, plan };
    return Object.freeze({ delivery: Object.freeze(scheduled), answerAt });
}
