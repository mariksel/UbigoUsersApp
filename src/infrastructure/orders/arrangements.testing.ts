import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { TimeSlot } from '../../domain/orders/time-slot';
import { Duration } from '../../domain/system/time/duration';
import type { FailureCode, Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';

const MINUTES_PER_HOUR = 60;
/** The manual clock's start is 13:00 in Tirana. */
const START_HOUR = 13;
const START_OF_DAY = Duration.ofMinutes(START_HOUR * MINUTES_PER_HOUR);
const MIDNIGHT = MANUAL_CLOCK_START.minus(START_OF_DAY);

/**
 * A moment on the manual clock's first day, 3 December 2026, in Tirana, on a 24-hour clock: hours
 * past 24 are the next day, hours below 0 the day before.
 */
export function tirane(hour: number, minute = 0): Instant {
    const minutes = hour * MINUTES_PER_HOUR + minute;
    const length = Math.abs(minutes);
    const offset = Duration.ofMinutes(length);
    return minutes < 0 ? MIDNIGHT.minus(offset) : MIDNIGHT.plus(offset);
}

/** The slot starting at a moment of {@link tirane}. */
export function slotAt(hour: number, minute = 0): TimeSlot {
    const start = tirane(hour, minute);
    return TimeSlot.create({ start });
}

/** What a test's arrangements may differ by from a delivery as soon as possible. */
export interface ITestArrangements {
    readonly fulfilment?: Fulfilment;
    readonly slot?: TimeSlot | null;
    readonly isLeftAtDoor?: boolean;
    readonly isAgeConfirmed?: boolean;
}

/** Arrangements for a test: a delivery as soon as possible, handed over, unless told otherwise. */
export function arrangements(fields: ITestArrangements = {}): OrderArrangements {
    return OrderArrangements.create({
        fulfilment: fields.fulfilment ?? Fulfilment.Delivery,
        slot: fields.slot ?? null,
        isLeftAtDoor: fields.isLeftAtDoor ?? false,
        isAgeConfirmed: fields.isAgeConfirmed ?? false,
    });
}

/** Pickup as soon as possible, for a test. */
export const PICKUP = arrangements({ fulfilment: Fulfilment.Pickup });

/** A result's value, for a test that expects a success. */
export function valueOf<TValue>(result: Result<TValue, FailureCode>): TValue {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}
