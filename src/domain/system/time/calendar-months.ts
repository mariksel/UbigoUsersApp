import type { Count } from '../math/math';
import { Instant } from './instant';
import { tiraneTimeOf } from './tirane-time';

const MS_PER_DAY = 86_400_000;
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const MONTHS_PER_YEAR = 12;
const EPOCH_YEAR = 1970;
const DAYS_PER_YEAR = 365;
const LEAP_EVERY = 4;
const CENTURY = 100;
const LEAP_CENTURY_EVERY = 400;
const LONG_MONTH_DAYS = 31;
const SHORT_MONTH_DAYS = 30;
const FEBRUARY_DAYS = 28;
const FEBRUARY = 2;
const APRIL = 4;
const JUNE = 6;
const SEPTEMBER = 9;
const NOVEMBER = 11;
const SHORT_MONTHS: ReadonlySet<number> = new Set([APRIL, JUNE, SEPTEMBER, NOVEMBER]);

/** Reads a moment's date in UTC. It is given the moment, never reading the time. */
const UTC_DATE = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
});

/** A date on the calendar: its year, its month from 1 and its day from 1. */
interface ICalendarDate {
    readonly year: number;
    readonly month: number;
    readonly day: number;
}

const isLeapYear = (year: number): boolean =>
    (year % LEAP_EVERY === 0 && year % CENTURY !== 0) || year % LEAP_CENTURY_EVERY === 0;

/** How many leap years there are from year 1 to a year, that year included. */
const leapYearsTo = (year: number): number =>
    Math.floor(year / LEAP_EVERY) -
    Math.floor(year / CENTURY) +
    Math.floor(year / LEAP_CENTURY_EVERY);

/** How many days a month of a year has. */
function daysInMonth(year: number, month: number): number {
    if (month === FEBRUARY) {
        return isLeapYear(year) ? FEBRUARY_DAYS + 1 : FEBRUARY_DAYS;
    }
    return SHORT_MONTHS.has(month) ? SHORT_MONTH_DAYS : LONG_MONTH_DAYS;
}

/** Days from 1 January 1970 to a date. */
function epochDayOf({ year, month, day }: ICalendarDate): number {
    const leapDays = leapYearsTo(year - 1) - leapYearsTo(EPOCH_YEAR - 1);
    const yearDays = (year - EPOCH_YEAR) * DAYS_PER_YEAR + leapDays;
    const months = Array.from({ length: month - 1 }, (_, index) => daysInMonth(year, index + 1));
    const monthDays = months.reduce((sum, days) => sum + days, 0);
    return yearDays + monthDays + day - 1;
}

/** A moment's date in UTC. */
function utcDateOf(instant: Instant): ICalendarDate {
    const parts = UTC_DATE.formatToParts(instant.epochMilliseconds);
    const numberOf = (type: Intl.DateTimeFormatPartTypes): number => {
        const part = parts.find((candidate) => candidate.type === type);
        return Number(part?.value);
    };
    return { year: numberOf('year'), month: numberOf('month'), day: numberOf('day') };
}

/**
 * The moment some calendar months after another, at the same time of day in UTC. A day the
 * later month does not have becomes its last day: a month after 31 January is the last day of
 * February.
 */
export function plusCalendarMonths(start: Instant, months: Count): Instant {
    const date = utcDateOf(start);
    const timeOfDay = start.epochMilliseconds % MS_PER_DAY;
    const monthIndex = date.year * MONTHS_PER_YEAR + date.month - 1 + months;
    const year = Math.floor(monthIndex / MONTHS_PER_YEAR);
    const month = (monthIndex % MONTHS_PER_YEAR) + 1;
    const lastDay = daysInMonth(year, month);
    const day = Math.min(date.day, lastDay);
    const epochDay = epochDayOf({ year, month, day });
    return Instant.ofEpochMilliseconds(epochDay * MS_PER_DAY + timeOfDay);
}

/** How far Europe/Tirane's clock is ahead of UTC at a moment, in milliseconds. */
function tiraneOffsetAt(instant: Instant): number {
    const local = tiraneTimeOf(instant);
    const localMinutes = local.hour * MINUTES_PER_HOUR + local.minute;
    const localMilliseconds = epochDayOf(local) * MS_PER_DAY + localMinutes * MS_PER_MINUTE;
    const utcMinute = Math.floor(instant.epochMilliseconds / MS_PER_MINUTE) * MS_PER_MINUTE;
    return localMilliseconds - utcMinute;
}

/**
 * The moment some calendar months after another as Albania's calendar and clock read them
 * (U222): the same day of the month at the same time of day in Europe/Tirane, or the later
 * month's last day when it is shorter. It always counts from the moment given, so the day never
 * drifts: 31 January goes on to 28 or 29 February, 31 March and 30 April.
 */
export function plusTiraneCalendarMonths(start: Instant, months: Count): Instant {
    const offset = tiraneOffsetAt(start);
    const localStart = Instant.ofEpochMilliseconds(start.epochMilliseconds + offset);
    const localLater = plusCalendarMonths(localStart, months);
    const guess = Instant.ofEpochMilliseconds(localLater.epochMilliseconds - offset);
    const laterOffset = tiraneOffsetAt(guess);
    return Instant.ofEpochMilliseconds(localLater.epochMilliseconds - laterOffset);
}
