import type { FieldsOf } from '../system/classes/fields-of';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { tiraneTimeOf } from '../system/time/tirane-time';
import type { MinuteOfDay } from './numbers';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR, toMinuteOfDay } from './numbers';

const MS_PER_MINUTE = 60_000;
const HALF_DAY_MINUTES = MINUTES_PER_DAY / 2;

/** A moment's time of day in Europe/Tirane, in whole minutes since midnight. */
function minuteOfDayAt(moment: Instant): MinuteOfDay {
    const { hour, minute } = tiraneTimeOf(moment);
    return toMinuteOfDay(hour * MINUTES_PER_HOUR + minute);
}

/** How many minutes on from one time of day to another, from 0 to 1439. */
const minutesOnwards = (from: number, to: number): number =>
    (to - from + MINUTES_PER_DAY) % MINUTES_PER_DAY;

/** A whole number of minutes from -720 to 719: the shortest way round the clock. */
const shortestWay = (minutes: number): number =>
    ((minutes + HALF_DAY_MINUTES + MINUTES_PER_DAY) % MINUTES_PER_DAY) - HALF_DAY_MINUTES;

/**
 * The first moment after `now` whose time of day in Europe/Tirane is `target`, at the start of
 * that minute. A clock change between the two is allowed for; a time the change skips is read
 * as the moment the clock reads an hour later.
 */
function nextMomentAt(now: Instant, target: MinuteOfDay): Instant {
    const current = minuteOfDayAt(now);
    const minutesAhead = minutesOnwards(current, target);
    const ahead = minutesAhead === 0 ? MINUTES_PER_DAY : minutesAhead;
    const intoMinute = Duration.ofMilliseconds(now.epochMilliseconds % MS_PER_MINUTE);
    const startOfMinute = now.minus(intoMinute);
    const forward = Duration.ofMinutes(ahead);
    const candidate = startOfMinute.plus(forward);
    const reached = minuteOfDayAt(candidate);
    const correction = shortestWay(target - reached);
    const shiftMinutes = Math.abs(correction);
    const shift = Duration.ofMinutes(shiftMinutes);
    const corrected = correction < 0 ? candidate.minus(shift) : candidate.plus(shift);
    const correctedMinute = minuteOfDayAt(corrected);
    return correctedMinute === target ? corrected : candidate;
}

/**
 * When a restaurant is open, every day, in Europe/Tirane (REQ-DISC-7): from its opening time up
 * to, but not including, its closing time. A closing time before the opening time is after
 * midnight, as for a restaurant open from 10:00 to 02:00. The same opening and closing time
 * means open around the clock, as Ubigo's own store is (U197).
 */
export class OpeningHours {
    /** Open around the clock, every day (U197). */
    static readonly aroundTheClock: OpeningHours = OpeningHours.between([0, 0], [0, 0]);

    /** Opening hours from their times; the same time for both is around the clock. */
    static create({ opensAt, closesAt }: FieldsOf<OpeningHours>): OpeningHours {
        return new OpeningHours(opensAt, closesAt);
    }

    /** Opening hours from hours and minutes on a 24-hour clock, such as 11:00 to 23:00. */
    static between(
        opens: readonly [hour: number, minute: number],
        closes: readonly [hour: number, minute: number],
    ): OpeningHours {
        const opensAt = toMinuteOfDay(opens[0] * MINUTES_PER_HOUR + opens[1]);
        const closesAt = toMinuteOfDay(closes[0] * MINUTES_PER_HOUR + closes[1]);
        return OpeningHours.create({ opensAt, closesAt });
    }

    declare private readonly brand: never;

    private constructor(
        /** When the restaurant opens each day. */
        readonly opensAt: MinuteOfDay,
        /** When it closes, which is the next day when it is before the opening time. */
        readonly closesAt: MinuteOfDay,
    ) {
        Object.freeze(this);
    }

    /** Whether it never closes, as Ubigo's own store does (U197). */
    isAroundTheClock(): boolean {
        return this.opensAt === this.closesAt;
    }

    /** Whether it closes after midnight, as a restaurant open from 10:00 to 02:00 does. */
    isOpenPastMidnight(): boolean {
        return this.closesAt < this.opensAt;
    }

    /** Whether the restaurant is open at a moment. */
    isOpenAt(moment: Instant): boolean {
        if (this.isAroundTheClock()) {
            return true;
        }
        const minute = minuteOfDayAt(moment);
        if (this.isOpenPastMidnight()) {
            return minute >= this.opensAt || minute < this.closesAt;
        }
        return minute >= this.opensAt && minute < this.closesAt;
    }

    /** The next moment after `now` that the restaurant opens. */
    nextOpeningAfter(now: Instant): Instant {
        return nextMomentAt(now, this.opensAt);
    }

    /** The next moment after `now` that the restaurant closes, or null when it never does. */
    nextClosingAfter(now: Instant): Instant | null {
        return this.isAroundTheClock() ? null : nextMomentAt(now, this.closesAt);
    }
}
