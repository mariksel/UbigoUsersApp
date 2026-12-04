import { OrderStatus } from '../../domain/orders/order-status';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import { SLOT_WIDTH, TimeSlot } from '../../domain/orders/time-slot';
import type { OpeningHours } from '../../domain/restaurants/opening-hours';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { Instant, laterOf } from '../../domain/system/time/instant';
import { tiraneTimeOf } from '../../domain/system/time/tirane-time';
import type { IOrderTimeline } from './order-timeline';
import { ANSWER_DELAY, statusAt } from './order-timeline';

const EARLIEST_SLOT_MINUTES = 30;
/** The longest day, when the clocks go back, in hours; a slot list never runs past it. */
const LONGEST_DAY_HOURS = 25;
const MINUTES_PER_HOUR = 60;
const LONGEST_DAY = Duration.ofMinutes(LONGEST_DAY_HOURS * MINUTES_PER_HOUR);
const SLOTS_IN_LONGEST_DAY = LONGEST_DAY.milliseconds / SLOT_WIDTH.milliseconds;
const ONE_MILLISECOND = Duration.ofMilliseconds(1);

/** How far ahead the earliest slot starts: at least 30 minutes from now (FND-100). */
export const EARLIEST_SLOT_LEAD = Duration.ofMinutes(EARLIEST_SLOT_MINUTES);

/**
 * What decides how soon one restaurant's food can be at the customer (U208): when it is open,
 * how long it takes to prepare, and the ride from it to the address, nothing for pickup.
 */
export interface IKitchenToReach {
    /** The restaurant's opening hours, which preparing must start within. */
    readonly openingHours: OpeningHours;
    /** How long it takes to prepare an order. */
    readonly preparationTime: Duration;
    /** The ride from it to the address; nothing for a pickup order. */
    readonly ride: Duration;
}

/**
 * The soonest an order can be done, ready at the counter or at the address (U208): each
 * restaurant answers 45 seconds after it is asked, starts preparing then, or once it opens if it
 * is closed, and its food then rides to the address; the order is done when the last arrives.
 */
export function earliestFinish(now: Instant, kitchens: readonly IKitchenToReach[]): Instant {
    const asked = now.plus(ANSWER_DELAY);
    return kitchens.reduce((latest, kitchen) => {
        const { openingHours } = kitchen;
        const startsAt = openingHours.isOpenAt(asked)
            ? asked
            : openingHours.nextOpeningAfter(asked);
        const done = startsAt.plus(kitchen.preparationTime).plus(kitchen.ride);
        return laterOf(latest, done);
    }, now);
}

/** Whether two moments fall on the same day in Europe/Tirane. */
function isSameTiraneDay(first: Instant, second: Instant): boolean {
    const one = tiraneTimeOf(first);
    const other = tiraneTimeOf(second);
    return one.year === other.year && one.month === other.month && one.day === other.day;
}

/** Whether a restaurant is open for the whole of a slot, from its start to its end. */
function isOpenThroughout(hours: OpeningHours, slot: TimeSlot): boolean {
    if (!hours.isOpenAt(slot.start)) {
        return false;
    }
    const closing = hours.nextClosingAfter(slot.start);
    const end = slot.end();
    return closing === null || !closing.isBefore(end);
}

/**
 * Checks a slot for an order scheduled now (FND-73, FND-100): it must be later the same day in
 * Europe/Tirane, start at least 30 minutes from now, and lie within the opening hours of every
 * restaurant in the order. A restaurant closed now takes slots after it opens. Given when the
 * order can be done at the soonest, a slot starting before then is too soon: the kitchen and the
 * driver cannot reach it (U208).
 */
export function checkSlot(
    slot: TimeSlot,
    now: Instant,
    openingHours: readonly OpeningHours[],
    doneBy?: Instant,
): Result<TimeSlot, ScheduleFailure> {
    const lastMoment = slot.end().minus(ONE_MILLISECOND);
    if (!isSameTiraneDay(now, slot.start) || !isSameTiraneDay(now, lastMoment)) {
        return fail(ScheduleFailure.NotToday);
    }
    const earliest = now.plus(EARLIEST_SLOT_LEAD);
    const isUnreachable = doneBy !== undefined && slot.start.isBefore(doneBy);
    if (slot.start.isBefore(earliest) || isUnreachable) {
        return fail(ScheduleFailure.TooSoon);
    }
    if (!openingHours.every((hours) => isOpenThroughout(hours, slot))) {
        return fail(ScheduleFailure.OutsideOpeningHours);
    }
    return succeed(slot);
}

/** The first quarter hour at or after a moment. */
function quarterAtOrAfter(moment: Instant): Instant {
    const width = SLOT_WIDTH.milliseconds;
    const past = moment.epochMilliseconds % width;
    return past === 0
        ? moment
        : Instant.ofEpochMilliseconds(moment.epochMilliseconds - past + width);
}

/**
 * Every slot the customer can schedule an order for now, earliest first (FND-73, FND-100): later
 * today, from 30 minutes ahead, within the opening hours of every restaurant in the order. Given
 * when the order can be done at the soonest, slots the kitchen and the driver cannot reach by
 * their start are not offered (U208).
 */
export function offeredSlots(
    now: Instant,
    openingHours: readonly OpeningHours[],
    doneBy?: Instant,
): readonly TimeSlot[] {
    const earliest = now.plus(EARLIEST_SLOT_LEAD);
    const first = quarterAtOrAfter(earliest);
    const candidates = Array.from({ length: SLOTS_IN_LONGEST_DAY }, (_, index) => {
        const offset = SLOT_WIDTH.times(index);
        const start = first.plus(offset);
        return TimeSlot.create({ start });
    });
    const offered = candidates.filter((slot) => checkSlot(slot, now, openingHours, doneBy).isOk);
    return Object.freeze(offered);
}

/**
 * Whether an order is scheduled and its restaurant has not yet accepted it, so it does not yet
 * count toward the five orders in progress at once (FND-64, FND-100).
 */
export function isWaitingForSlot(
    arrangements: OrderArrangements,
    timeline: IOrderTimeline,
    now: Instant,
): boolean {
    const status = statusAt(timeline, now);
    return arrangements.isScheduled() && status === OrderStatus.AwaitingAcceptance;
}
