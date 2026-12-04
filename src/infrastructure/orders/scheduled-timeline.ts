import type { TimeSlot } from '../../domain/orders/time-slot';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { laterOf } from '../../domain/system/time/instant';
import type { IOrderTimeline } from './order-timeline';

const ASK_LEAD_MINUTES = 15;

/**
 * How long before it would start preparing a scheduled order the restaurant is asked to accept
 * it: 15 minutes (FND-100).
 */
export const ASK_LEAD = Duration.ofMinutes(ASK_LEAD_MINUTES);

/** When an order is done: ready at the counter for pickup, handed over for a delivery. */
const finishOf = (timeline: IOrderTimeline): Instant =>
    timeline.pickup?.readyAt ?? timeline.deliveredAt;

/**
 * An order's timeline for a slot (FND-73, FND-100), from the timeline it would have as soon as
 * possible: everything from the start of its preparation moves later, so it is done when the slot
 * starts. The restaurant is asked 15 minutes before it would start preparing, and answers as it
 * does any order, after the same delay: Ubigo's warehouse, for an order of its products alone,
 * confirms it as soon as it is asked (U204). Until it answers, the order waits for it and the
 * customer can cancel (FND-16).
 * An order that cannot be done by the slot keeps its timeline, but is never asked before it is
 * placed.
 */
export function scheduleTimeline(
    asSoonAsPossible: IOrderTimeline,
    slot: TimeSlot,
): IOrderTimeline {
    const finish = finishOf(asSoonAsPossible);
    const delay = slot.start.since(finish);
    const later = (moment: Instant): Instant => moment.plus(delay);
    const preparationStartsAt = later(asSoonAsPossible.answerAt);
    const earliestAsk = preparationStartsAt.minus(ASK_LEAD);
    const askAt = laterOf(earliestAsk, asSoonAsPossible.placedAt);
    const answerDelay = asSoonAsPossible.answerAt.since(asSoonAsPossible.placedAt);
    const { pickup } = asSoonAsPossible;
    const scheduled: IOrderTimeline = {
        ...asSoonAsPossible,
        answerAt: askAt.plus(answerDelay),
        driverAssignedAt: later(asSoonAsPossible.driverAssignedAt),
        driverAtRestaurantAt: later(asSoonAsPossible.driverAtRestaurantAt),
        pickedUpAt: later(asSoonAsPossible.pickedUpAt),
        deliveredAt: later(asSoonAsPossible.deliveredAt),
        pickup:
            pickup === null ? null : Object.freeze({ ...pickup, readyAt: later(pickup.readyAt) }),
    };
    return Object.freeze(scheduled);
}

/** The timeline for an order's arrangements: as soon as possible, or scheduled for a slot. */
export const arrangedTimeline = (
    asSoonAsPossible: IOrderTimeline,
    slot: TimeSlot | null,
): IOrderTimeline => (slot === null ? asSoonAsPossible : scheduleTimeline(asSoonAsPossible, slot));
