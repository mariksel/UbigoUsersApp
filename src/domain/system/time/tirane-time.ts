import { required } from '../validation/required';
import type { Instant } from './instant';
import { Weekday } from './weekday';

/** Albania's time zone, in which every time is shown and opening hours are kept. */
export const TIME_ZONE = 'Europe/Tirane';

/** A moment as a clock and calendar in Albania read it, on a 24-hour clock. */
export interface ITiraneTime {
    /** The year, such as 2026. */
    readonly year: number;
    /** The month, from 1 for January to 12. */
    readonly month: number;
    /** The day of the month, from 1. */
    readonly day: number;
    /** The day of the week. */
    readonly weekday: Weekday;
    /** The hour, from 0 to 23. */
    readonly hour: number;
    /** The minute, from 0 to 59. */
    readonly minute: number;
}

/** Reads a moment's parts in Europe/Tirane. It is given the moment, never reading the time. */
const TIRANE_PARTS = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'long',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
});

const WEEKDAYS: readonly Weekday[] = Object.values(Weekday);

function partOf(
    parts: readonly Readonly<Intl.DateTimeFormatPart>[],
    type: Intl.DateTimeFormatPartTypes,
): string {
    const part = parts.find((candidate) => candidate.type === type);
    return required(part, `the ${type} of a time in ${TIME_ZONE}`).value;
}

function numberPartOf(
    parts: readonly Readonly<Intl.DateTimeFormatPart>[],
    type: Intl.DateTimeFormatPartTypes,
): number {
    const text = partOf(parts, type);
    return Number(text);
}

/** A moment as it reads in Europe/Tirane, with the summer time Albania keeps. */
export function tiraneTimeOf(instant: Instant): ITiraneTime {
    const parts = TIRANE_PARTS.formatToParts(instant.epochMilliseconds);
    const weekdayName = partOf(parts, 'weekday');
    const weekday = WEEKDAYS.find((candidate) => candidate === weekdayName);
    const time: ITiraneTime = {
        year: numberPartOf(parts, 'year'),
        month: numberPartOf(parts, 'month'),
        day: numberPartOf(parts, 'day'),
        weekday: required(weekday, `a weekday named ${weekdayName}`),
        hour: numberPartOf(parts, 'hour'),
        minute: numberPartOf(parts, 'minute'),
    };
    return Object.freeze(time);
}

const twoDigits = (value: number): string => String(value).padStart(2, '0');

/** A moment's time of day in Europe/Tirane, on a 24-hour clock, such as 19:05. */
export function formatTimeOfDay(instant: Instant): string {
    const { hour, minute } = tiraneTimeOf(instant);
    return `${twoDigits(hour)}:${twoDigits(minute)}`;
}
