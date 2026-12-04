import { describe, expect, it } from 'vitest';

import { toMinuteOfDay } from '../restaurants/numbers';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import { TEST_NOW, testDeal } from './promotions.testing';
import { TimeOfDayWindow } from './time-of-day-window';

const HOUR = Duration.ofMinutes(60);
const DAY = Duration.ofMinutes(24 * 60);
const HALF_A_MINUTE = Duration.ofSeconds(30);

/** A window from one hour of the day in Tirana to another. */
function hours(from: number, until: number): TimeOfDayWindow {
    const start = toMinuteOfDay(from * 60);
    const end = toMinuteOfDay(until * 60);
    return TimeOfDayWindow.create({ from: start, until: end });
}

/** A number of hours after the tests' now, 13:00 in Tirana. */
function hoursOn(count: number): Instant {
    const length = HOUR.times(count);
    return TEST_NOW.plus(length);
}

const IN_HALF_A_MINUTE = TEST_NOW.plus(HALF_A_MINUTE);
const TOMORROW = TEST_NOW.plus(DAY);
const AT_TWO = hoursOn(1);
const AT_FIVE = hoursOn(4);
const EVENING = hours(17, 19);

describe("a time-of-day window's next change", () => {
    it.each([
        ['opens later today', hours(17, 19), AT_FIVE],
        ['closes, being open now', hours(12, 14), AT_TWO],
        ['opens tomorrow, having closed', hours(9, 11), hoursOn(20)],
        ['opens again a day on, opening now', hours(13, 14), AT_TWO],
    ])('is when it %s', (_case, window, expected) => {
        const next = window.nextChangeAfter(TEST_NOW);

        expect(next).toEqual(expected);
    });

    it('starts at the minute, from partway through one', () => {
        const window = hours(14, 15);

        const next = window.nextChangeAfter(IN_HALF_A_MINUTE);

        expect(next).toEqual(AT_TWO);
    });
});

describe("a promotion's next change", () => {
    it('is its start, when it has not started', () => {
        const startsAt = TOMORROW;
        const deal = testDeal({ startsAt });

        const next = deal.nextChangeAfter(TEST_NOW);

        expect(next).toEqual(startsAt);
    });

    it('is its end, when that comes before its hours change', () => {
        const endsAt = IN_HALF_A_MINUTE;
        const timeOfDay = hours(17, 19);
        const deal = testDeal({ endsAt, timeOfDay });

        const next = deal.nextChangeAfter(TEST_NOW);

        expect(next).toEqual(endsAt);
    });

    it('is its hours opening, when those come first', () => {
        const timeOfDay = hours(17, 19);
        const deal = testDeal({ endsAt: TOMORROW, timeOfDay });

        const next = deal.nextChangeAfter(TEST_NOW);

        expect(next).toEqual(AT_FIVE);
    });

    it.each([
        ['it has no dates or hours', testDeal()],
        ['it has ended', testDeal({ endsAt: TEST_NOW, timeOfDay: EVENING })],
    ])('is none when %s', (_case, deal) => {
        const next = deal.nextChangeAfter(TEST_NOW);

        expect(next).toBeUndefined();
    });
});
