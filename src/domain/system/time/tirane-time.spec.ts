import { describe, expect, it } from 'vitest';

import { Instant } from './instant';
import { formatTimeOfDay, TIME_ZONE, tiraneTimeOf } from './tirane-time';
import { Weekday } from './weekday';

/** A moment from its parts in UTC, for readable tests. Months count from 1. */
function utc(year: number, month: number, day: number, hour: number, minute: number): Instant {
    const epochMilliseconds = Date.UTC(year, month - 1, day, hour, minute);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

describe('time in Europe/Tirane', () => {
    it('is the time zone every time is shown in', () => {
        expect(TIME_ZONE).toBe('Europe/Tirane');
    });

    it('reads a winter moment an hour ahead of UTC', () => {
        const moment = utc(2026, 1, 15, 10, 5);

        const time = tiraneTimeOf(moment);

        expect(time).toEqual({
            year: 2026,
            month: 1,
            day: 15,
            weekday: Weekday.Thursday,
            hour: 11,
            minute: 5,
        });
    });

    it('reads a summer moment two hours ahead of UTC', () => {
        const moment = utc(2026, 7, 1, 10, 0);

        const time = tiraneTimeOf(moment);

        expect(time.hour).toBe(12);
    });

    it('moves to the next day after midnight in Tirane', () => {
        const moment = utc(2026, 12, 31, 23, 30);

        const time = tiraneTimeOf(moment);

        expect(time).toMatchObject({ year: 2027, month: 1, day: 1, weekday: Weekday.Friday });
    });

    it.each<[Instant, string]>([
        [utc(2026, 12, 3, 18, 12), '19:12'],
        [utc(2026, 12, 3, 7, 0), '08:00'],
        [utc(2026, 12, 3, 23, 5), '00:05'],
        [utc(2026, 7, 1, 21, 59), '23:59'],
    ])('shows %s as %s on a 24-hour clock', (moment, expected) => {
        const shown = formatTimeOfDay(moment);

        expect(shown).toBe(expected);
    });
});
