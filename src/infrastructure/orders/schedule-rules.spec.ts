import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import type { TimeSlot } from '../../domain/orders/time-slot';
import { OpeningHours } from '../../domain/restaurants/opening-hours';
import { Duration } from '../../domain/system/time/duration';
import { formatTimeOfDay } from '../../domain/system/time/tirane-time';
import { arrangements, slotAt, tirane } from './arrangements.testing';
import type { IOrderTimeline } from './order-timeline';
import { ANSWER_DELAY, planTimeline } from './order-timeline';
import type { IKitchenToReach } from './schedule-rules';
import {
    checkSlot,
    EARLIEST_SLOT_LEAD,
    earliestFinish,
    isWaitingForSlot,
    offeredSlots,
} from './schedule-rules';
import { scheduleTimeline } from './scheduled-timeline';

/** The manual clock's start, 13:00 in Tirana on 3 December 2026. */
const NOW = MANUAL_CLOCK_START;
const THIRTY_MINUTES = Duration.ofMinutes(30);

const LULJA_HOURS = OpeningHours.between([6, 0], [22, 0]);
const EVENING_HOURS = OpeningHours.between([18, 0], [23, 0]);
const LATE_HOURS = OpeningHours.between([10, 0], [2, 0]);
const EARLY_CLOSING_HOURS = OpeningHours.between([6, 0], [21, 55]);

/** A delivery placed now for the 19:00 slot, which its restaurant answers at 18:30:45. */
function scheduledTimeline(): IOrderTimeline {
    const asap = planTimeline({
        placedAt: NOW,
        preparationTime: Duration.ofMinutes(10),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason: null,
    });
    const slot = slotAt(19);
    return scheduleTimeline(asap, slot);
}

/** The slots' start times, as 24-hour clock times in Tirana. */
const timesOf = (slots: readonly TimeSlot[]): readonly string[] =>
    slots.map((slot) => formatTimeOfDay(slot.start));

describe('a slot for a scheduled order', () => {
    it('starts at least 30 minutes from now', () => {
        expect(EARLIEST_SLOT_LEAD).toEqual(THIRTY_MINUTES);
    });

    it.each<[string, number, number]>([
        ['30 minutes from now', 13, 30],
        ['the last before closing', 21, 45],
    ])('is taken %s', (_name, hour, minute) => {
        const slot = slotAt(hour, minute);

        const checked = checkSlot(slot, NOW, [LULJA_HOURS]);

        expect(checked).toEqual({ isOk: true, value: slot });
    });

    it.each<[string, number, number, ScheduleFailure]>([
        ['less than 30 minutes from now', 13, 15, ScheduleFailure.TooSoon],
        ['earlier today', 9, 0, ScheduleFailure.TooSoon],
        ['tomorrow', 37, 0, ScheduleFailure.NotToday],
        ['yesterday', -3, 0, ScheduleFailure.NotToday],
        ['once the restaurant has closed', 22, 0, ScheduleFailure.OutsideOpeningHours],
    ])('is refused %s', (_name, hour, minute, code) => {
        const slot = slotAt(hour, minute);

        const checked = checkSlot(slot, NOW, [LULJA_HOURS]);

        expect(checked).toEqual({ isOk: false, code });
    });

    it.each<[string, number, number, readonly OpeningHours[], ScheduleFailure]>([
        [
            'the restaurant closes before the slot ends',
            21,
            45,
            [EARLY_CLOSING_HOURS],
            ScheduleFailure.OutsideOpeningHours,
        ],
        [
            'it is before a restaurant closed now opens',
            17,
            45,
            [EVENING_HOURS],
            ScheduleFailure.OutsideOpeningHours,
        ],
        [
            'one of the restaurants is closed then',
            17,
            0,
            [LULJA_HOURS, EVENING_HOURS],
            ScheduleFailure.OutsideOpeningHours,
        ],
        [
            'it is after midnight, which is another day',
            24,
            0,
            [LATE_HOURS],
            ScheduleFailure.NotToday,
        ],
    ])('is refused when %s', (_name, hour, minute, hours, code) => {
        const slot = slotAt(hour, minute);

        const checked = checkSlot(slot, NOW, hours);

        expect(checked).toEqual({ isOk: false, code });
    });

    it.each<[string, number, number, readonly OpeningHours[]]>([
        ['after a restaurant closed now opens later today', 18, 0, [EVENING_HOURS]],
        ['up to midnight from a restaurant open past it', 23, 45, [LATE_HOURS]],
    ])('is taken %s', (_name, hour, minute, hours) => {
        const slot = slotAt(hour, minute);

        const checked = checkSlot(slot, NOW, hours);

        expect(checked.isOk).toBe(true);
    });
});

describe('the slots offered', () => {
    it('run from 30 minutes ahead to the last before closing, 15 minutes apart', () => {
        const slots = offeredSlots(NOW, [LULJA_HOURS]);

        const times = timesOf(slots);
        const [first, second] = times;
        const last = times.at(-1);
        expect(first).toBe('13:30');
        expect(second).toBe('13:45');
        expect(last).toBe('21:45');
        expect(slots).toHaveLength(34);
    });

    it('start at the next quarter hour from 30 minutes ahead', () => {
        const now = tirane(13, 7);

        const slots = offeredSlots(now, [LULJA_HOURS]);

        const [first] = timesOf(slots);
        expect(first).toBe('13:45');
    });

    it("are those within every restaurant's hours", () => {
        const slots = offeredSlots(NOW, [LULJA_HOURS, EVENING_HOURS]);

        const times = timesOf(slots);
        const [first] = times;
        const last = times.at(-1);
        expect(first).toBe('18:00');
        expect(last).toBe('21:45');
        expect(times).toHaveLength(16);
    });

    it('are none once the restaurant has closed for the day', () => {
        const now = tirane(21, 40);

        const slots = offeredSlots(now, [LULJA_HOURS]);

        expect(slots).toEqual([]);
    });
});

describe('the soonest an order can be done', () => {
    const eveningDone = tirane(18, 28);
    const lulja: IKitchenToReach = {
        openingHours: LULJA_HOURS,
        preparationTime: Duration.ofMinutes(10),
        ride: Duration.ofMinutes(5),
    };
    const evening: IKitchenToReach = {
        openingHours: EVENING_HOURS,
        preparationTime: Duration.ofMinutes(20),
        ride: Duration.ofMinutes(8),
    };

    it('is when the restaurant answers, prepares and rides it over', () => {
        const done = earliestFinish(NOW, [lulja]);

        const expected = tirane(13, 15).plus(ANSWER_DELAY);
        expect(done).toEqual(expected);
    });

    it('waits for a restaurant closed now to open', () => {
        const done = earliestFinish(NOW, [evening]);

        expect(done).toEqual(eveningDone);
    });

    it('is when the last of several restaurants has its food there', () => {
        const done = earliestFinish(NOW, [lulja, evening]);

        expect(done).toEqual(eveningDone);
    });

    it('is now for no restaurant', () => {
        const done = earliestFinish(NOW, []);

        expect(done).toEqual(NOW);
    });
});

describe('a slot the kitchen and the driver cannot reach', () => {
    it('is refused as too soon', () => {
        const slot = slotAt(18, 15);
        const doneBy = tirane(18, 28);

        const checked = checkSlot(slot, NOW, [EVENING_HOURS], doneBy);

        expect(checked).toEqual({ isOk: false, code: ScheduleFailure.TooSoon });
    });

    it('is taken once the order can be done by its start', () => {
        const slot = slotAt(18, 30);
        const doneBy = tirane(18, 28);

        const checked = checkSlot(slot, NOW, [EVENING_HOURS], doneBy);

        expect(checked.isOk).toBe(true);
    });

    it('is not offered', () => {
        const doneBy = tirane(18, 28);

        const slots = offeredSlots(NOW, [EVENING_HOURS], doneBy);

        const [first] = timesOf(slots);
        expect(first).toBe('18:30');
    });
});

describe('a scheduled order and the limit of five', () => {
    const scheduled = arrangements({ slot: slotAt(19) });

    it.each<[string, OrderArrangements, number, boolean]>([
        ['until its restaurant accepts it', scheduled, 30, true],
        ['no longer once its restaurant accepts it', scheduled, 31, false],
        ['never when it is not scheduled', OrderArrangements.standard, 30, false],
    ])('waits for its slot %s', (_name, chosen, minute, isExpected) => {
        const timeline = scheduledTimeline();
        const now = tirane(18, minute);

        const isWaiting = isWaitingForSlot(chosen, timeline, now);

        expect(isWaiting).toBe(isExpected);
    });
});
