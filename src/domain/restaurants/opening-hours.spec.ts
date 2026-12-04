import { describe, expect, it } from 'vitest';

import { Instant } from '../system/time/instant';
import { toMinuteOfDay } from './numbers';
import { OpeningHours } from './opening-hours';

/** A moment by its time in Tirane on a day of December 2026, an hour ahead of UTC. */
function december(hour: number, minute: number, day = 3, second = 0): Instant {
    const epochMilliseconds = Date.UTC(2026, 11, day, hour - 1, minute, second);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

/** A moment by its time in UTC in 2026. Months count from 0, as Date.UTC counts them. */
function utc(month: number, day: number, hour: number, minute: number): Instant {
    const epochMilliseconds = Date.UTC(2026, month, day, hour, minute);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

/** A moment by its time in Tirane on 1 July 2026, two hours ahead of UTC. */
function july(hour: number, minute: number): Instant {
    const epochMilliseconds = Date.UTC(2026, 6, 1, hour - 2, minute);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

describe('opening hours', () => {
    it('are made from their times, and cannot change', () => {
        const opensAt = toMinuteOfDay(660);
        const closesAt = toMinuteOfDay(1380);

        const hours = OpeningHours.create({ opensAt, closesAt });

        const isFrozen = Object.isFrozen(hours);
        expect(hours).toMatchObject({ opensAt: 660, closesAt: 1380 });
        expect(isFrozen).toBe(true);
    });

    it('are made from hours and minutes', () => {
        const hours = OpeningHours.between([12, 0], [23, 30]);

        expect(hours).toMatchObject({ opensAt: 720, closesAt: 1410 });
    });

    it('open and closing at the same time are open around the clock', () => {
        const hours = OpeningHours.between([9, 0], [9, 0]);

        const isAroundTheClock = hours.isAroundTheClock();

        expect(isAroundTheClock).toBe(true);
    });

    it.each<[Instant]>([[december(0, 0)], [december(3, 30)], [december(23, 59)]])(
        'around the clock are open at %s',
        (moment) => {
            const isOpen = OpeningHours.aroundTheClock.isOpenAt(moment);

            expect(isOpen).toBe(true);
        },
    );

    it('around the clock never close', () => {
        const noon = december(12, 0);

        const closesAt = OpeningHours.aroundTheClock.nextClosingAfter(noon);

        expect(closesAt).toBeNull();
    });

    it('with different times are not around the clock', () => {
        const hours = OpeningHours.between([11, 0], [23, 0]);

        const isAroundTheClock = hours.isAroundTheClock();

        expect(isAroundTheClock).toBe(false);
    });

    it.each<[readonly [number, number], readonly [number, number], boolean]>([
        [[11, 0], [23, 0], false],
        [[10, 0], [2, 0], true],
    ])('from %j to %j say whether they run past midnight: %s', (opens, closes, isExpected) => {
        const hours = OpeningHours.between(opens, closes);

        const isPastMidnight = hours.isOpenPastMidnight();

        expect(isPastMidnight).toBe(isExpected);
    });

    it.each<[number, number, boolean]>([
        [10, 59, false],
        [11, 0, true],
        [19, 12, true],
        [22, 59, true],
        [23, 0, false],
        [3, 0, false],
    ])('from 11:00 to 23:00 are open at %s:%s: %s', (hour, minute, isExpected) => {
        const hours = OpeningHours.between([11, 0], [23, 0]);
        const moment = december(hour, minute);

        const isOpen = hours.isOpenAt(moment);

        expect(isOpen).toBe(isExpected);
    });

    it.each<[number, number, boolean]>([
        [9, 59, false],
        [10, 0, true],
        [23, 30, true],
        [0, 30, true],
        [1, 59, true],
        [2, 0, false],
    ])('from 10:00 to 02:00 are open at %s:%s: %s', (hour, minute, isExpected) => {
        const hours = OpeningHours.between([10, 0], [2, 0]);
        const moment = december(hour, minute);

        const isOpen = hours.isOpenAt(moment);

        expect(isOpen).toBe(isExpected);
    });

    it('read the time in Tirane in summer too', () => {
        const hours = OpeningHours.between([8, 0], [18, 0]);
        const morning = july(8, 30);
        const evening = july(18, 30);

        const isOpenInTheMorning = hours.isOpenAt(morning);
        const isOpenInTheEvening = hours.isOpenAt(evening);

        expect(isOpenInTheMorning).toBe(true);
        expect(isOpenInTheEvening).toBe(false);
    });

    it.each<[string, Instant, Instant]>([
        ['later the same day', december(7, 15), december(8, 0)],
        ['the next day', december(19, 12), december(8, 0, 4)],
        ['the next day, from the minute it closed', december(18, 0), december(8, 0, 4)],
        [
            'the next day, from part way through its opening minute',
            december(8, 0, 3, 30),
            december(8, 0, 4),
        ],
        [
            'the next day, from part way through a minute',
            december(19, 12, 3, 30),
            december(8, 0, 4),
        ],
    ])('from 08:00 to 18:00 next open %s', (_when, now, expected) => {
        const hours = OpeningHours.between([8, 0], [18, 0]);

        const opensAt = hours.nextOpeningAfter(now);

        expect(opensAt).toEqual(expected);
    });

    it.each<[string, readonly [number, number], Instant, Instant]>([
        ['the same day', [23, 0], december(19, 12), december(23, 0)],
        ['after midnight', [2, 0], december(23, 30), december(2, 0, 4)],
    ])('next close %s', (_when, closes, now, expected) => {
        const hours = OpeningHours.between([10, 0], closes);

        const closesAt = hours.nextClosingAfter(now);

        expect(closesAt).toEqual(expected);
    });

    it('next open at the right time across the change to summer time', () => {
        const hours = OpeningHours.between([8, 0], [18, 0]);
        const saturdayEvening = utc(2, 28, 18, 0);
        const sundayMorning = utc(2, 29, 6, 0);

        const opensAt = hours.nextOpeningAfter(saturdayEvening);

        expect(opensAt).toEqual(sundayMorning);
    });

    it('next open at the right time across the change back to winter time', () => {
        const hours = OpeningHours.between([8, 0], [18, 0]);
        const evening = utc(9, 24, 17, 0);
        const sundayMorning = utc(9, 25, 7, 0);

        const opensAt = hours.nextOpeningAfter(evening);

        expect(opensAt).toEqual(sundayMorning);
    });

    it('read a time the change to summer time skips as an hour later', () => {
        const hours = OpeningHours.between([10, 0], [2, 30]);
        const evening = utc(2, 28, 22, 0);
        const threeThirty = utc(2, 29, 1, 30);

        const closesAt = hours.nextClosingAfter(evening);

        expect(closesAt).toEqual(threeThirty);
    });
});
