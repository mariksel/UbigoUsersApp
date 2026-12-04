import type { MinuteOfDay } from '../restaurants/numbers';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../restaurants/numbers';
import type { FieldsOf } from '../system/classes/fields-of';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { tiraneTimeOf } from '../system/time/tirane-time';

/** How many milliseconds a minute has. */
const MS_PER_MINUTE = 60_000;

/** A moment's minute of the day on Tirana's clock, from 0. */
function minuteOfDayAt(moment: Instant): number {
    const { hour, minute } = tiraneTimeOf(moment);
    return hour * MINUTES_PER_HOUR + minute;
}

/** The hours of each day a campaign by time of day runs, in Europe/Tirane (FND-65). */
export class TimeOfDayWindow {
    /** A window from its start, inclusive, to its end, exclusive, within one day. */
    static create({ from, until }: FieldsOf<TimeOfDayWindow>): TimeOfDayWindow {
        if (until <= from) {
            throw new RangeError(`A time-of-day window must end after it starts, not ${from}.`);
        }
        return new TimeOfDayWindow(from, until);
    }

    declare private readonly brand: never;

    private constructor(
        /** When it starts each day. */
        readonly from: MinuteOfDay,
        /** When it ends each day, after it starts. */
        readonly until: MinuteOfDay,
    ) {
        Object.freeze(this);
    }

    /** Whether a moment falls in the window, on Tirana's clock. */
    includes(moment: Instant): boolean {
        const minuteOfDay = minuteOfDayAt(moment);
        return minuteOfDay >= this.from && minuteOfDay < this.until;
    }

    /**
     * The first moment after another at which the window opens or closes, on Tirana's clock: the
     * start of the next minute that is its start or its end. On a day the clocks change it may be
     * an hour out; whoever wakes then checks again.
     */
    nextChangeAfter(moment: Instant): Instant {
        const now = minuteOfDayAt(moment);
        const minutesTo = (boundary: MinuteOfDay): number =>
            ((boundary - now + MINUTES_PER_DAY - 1) % MINUTES_PER_DAY) + 1;
        const fromStart = minutesTo(this.from);
        const fromEnd = minutesTo(this.until);
        const intoMinute = moment.epochMilliseconds % MS_PER_MINUTE;
        const intoMinuteTime = Duration.ofMilliseconds(intoMinute);
        const minuteStart = moment.minus(intoMinuteTime);
        const soonest = Math.min(fromStart, fromEnd);
        const minutes = Duration.ofMinutes(soonest);
        return minuteStart.plus(minutes);
    }
}
