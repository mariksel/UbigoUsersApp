import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { required } from '../system/validation/required';

/** How long a grant lasts, whatever its source: 12 months from when it was earned (FND-68). */
export const GRANT_LIFETIME_MONTHS = 12;

/** How close to its expiry a grant is shown as expiring soon, in days (FND-100). */
export const EXPIRING_SOON_DAYS = 30;

const LAST_REMINDER_DAYS = 7;

/** How many days before a grant expires the customer is reminded: 30, then 7 (FND-100). */
export const EXPIRY_REMINDER_DAYS: readonly number[] = Object.freeze([
    EXPIRING_SOON_DAYS,
    LAST_REMINDER_DAYS,
]);

const DAYS_IN_COMMON_YEAR = 365;
const MINUTES_PER_DAY = 1440;
const FEBRUARY = 2;
const LEAP_DAY = 29;
const LEAP_YEAR_EVERY = 4;
const COMMON_CENTURY = 100;
const LEAP_CENTURY = 400;

/** A day of the calendar, as UTC reads it. */
interface ICalendarDate {
    readonly year: number;
    readonly month: number;
    readonly day: number;
}

/** Reads a moment's date in UTC. It is given the moment, never reading the time. */
const UTC_DATE = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
});

const isLeapYear = (year: number): boolean =>
    (year % LEAP_YEAR_EVERY === 0 && year % COMMON_CENTURY !== 0) || year % LEAP_CENTURY === 0;

function numberPartOf(
    parts: readonly Readonly<Intl.DateTimeFormatPart>[],
    type: Intl.DateTimeFormatPartTypes,
): number {
    const part = parts.find((candidate) => candidate.type === type);
    const text = required(part, `the ${type} of a date in UTC`).value;
    return Number(text);
}

function utcDateOf(moment: Instant): ICalendarDate {
    const parts = UTC_DATE.formatToParts(moment.epochMilliseconds);
    return {
        year: numberPartOf(parts, 'year'),
        month: numberPartOf(parts, 'month'),
        day: numberPartOf(parts, 'day'),
    };
}

/**
 * The days from a date to the same date 12 months later: 366 when a 29 February comes between,
 * and 365 from a 29 February, whose date a year later is 28 February.
 */
function daysToSameDateNextYear({ year, month, day }: ICalendarDate): number {
    const isLeapDay = month === FEBRUARY && day === LEAP_DAY;
    if (isLeapDay) {
        return DAYS_IN_COMMON_YEAR;
    }
    const yearWithFebruaryAhead = month <= FEBRUARY ? year : year + 1;
    return isLeapYear(yearWithFebruaryAhead) ? DAYS_IN_COMMON_YEAR + 1 : DAYS_IN_COMMON_YEAR;
}

/** A number of whole days, as a length of time. */
export const daysOf = (days: number): Duration => Duration.ofMinutes(days * MINUTES_PER_DAY);

/**
 * When a grant earned at a moment expires: 12 calendar months later, at the same time of day in
 * UTC, on 28 February for a grant earned on 29 February (FND-68).
 */
export function expiryOf(earnedAt: Instant): Instant {
    const earnedOn = utcDateOf(earnedAt);
    const days = daysToSameDateNextYear(earnedOn);
    const lifetime = daysOf(days);
    return earnedAt.plus(lifetime);
}
