import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { slotAt, tirane } from './arrangements.testing';
import type { IOrderTimeline } from './order-timeline';
import { planTimeline, statusAt } from './order-timeline';
import { planPickupTimeline } from './pickup-rules';
import { arrangedTimeline, ASK_LEAD, scheduleTimeline } from './scheduled-timeline';

const FIFTEEN_MINUTES = Duration.ofMinutes(15);
const ANSWER = Duration.ofSeconds(45);
const NO_DELAY = Duration.ofSeconds(0);
const ASKED_AT_HALF_SIX = tirane(18, 30);

/** A delivery placed at 13:00: answered at 13:00:45, ready at 13:10:45, delivered at 13:15:45. */
function delivery(): IOrderTimeline {
    return planTimeline({
        placedAt: tirane(13),
        preparationTime: Duration.ofMinutes(10),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason: null,
    });
}

/** A pickup placed at 13:00: answered at 13:00:45 and ready at 13:10:45. */
function pickup(): IOrderTimeline {
    return planPickupTimeline({
        placedAt: tirane(13),
        preparationTime: Duration.ofMinutes(10),
        declineReason: null,
    });
}

/** The delivery scheduled for the 19:00 slot. */
function deliveryAtSeven(): IOrderTimeline {
    const asSoonAsPossible = delivery();
    const slot = slotAt(19);
    return scheduleTimeline(asSoonAsPossible, slot);
}

/** A moment in Tirana and 45 seconds, when the restaurant answers. */
function answeredAt(hour: number, minute: number): Instant {
    const asked = tirane(hour, minute);
    return asked.plus(ANSWER);
}

describe('a scheduled delivery', () => {
    it("is confirmed as soon as it is asked when Ubigo's warehouse answers at once (U204)", () => {
        const placedAt = tirane(13);
        const asSoonAsPossible = planTimeline({
            placedAt,
            preparationTime: Duration.ofMinutes(10),
            rideToRestaurant: Duration.ofMinutes(4),
            rideToCustomer: Duration.ofMinutes(5),
            declineReason: null,
            answerDelay: NO_DELAY,
        });
        const slot = slotAt(19);

        const scheduled = scheduleTimeline(asSoonAsPossible, slot);

        expect(scheduled.answerAt).toEqual(ASKED_AT_HALF_SIX);
    });

    it('asks the restaurant 15 minutes before it would start preparing', () => {
        const scheduled = deliveryAtSeven();

        const expected = answeredAt(18, 30);
        expect(ASK_LEAD).toEqual(FIFTEEN_MINUTES);
        expect(scheduled.answerAt).toEqual(expected);
    });

    it.each<[string, keyof IOrderTimeline, number, number]>([
        ['delivered', 'deliveredAt', 19, 0],
        ['picked up', 'pickedUpAt', 18, 55],
        ['reached by the driver', 'driverAtRestaurantAt', 18, 50],
        ['given a driver', 'driverAssignedAt', 18, 46],
        ['placed', 'placedAt', 13, 0],
    ])('is %s as the slot asks', (_name, field, hour, minute) => {
        const scheduled = deliveryAtSeven();

        const expected = tirane(hour, minute);
        expect(scheduled[field]).toEqual(expected);
    });

    it('is frozen', () => {
        const scheduled = deliveryAtSeven();

        const isFrozen = Object.isFrozen(scheduled);

        expect(isFrozen).toBe(true);
    });

    it.each<[string, number, number, OrderStatus]>([
        ['until the restaurant answers', 18, 30, OrderStatus.AwaitingAcceptance],
        ['once the restaurant has accepted', 18, 31, OrderStatus.Preparing],
        ['once picked up', 18, 56, OrderStatus.OnTheWay],
        ['once delivered', 19, 0, OrderStatus.Delivered],
    ])('has the status of an order %s', (_name, hour, minute, status) => {
        const scheduled = deliveryAtSeven();
        const now = tirane(hour, minute);

        const statusNow = statusAt(scheduled, now);

        expect(statusNow).toBe(status);
    });

    it('is never asked before it is placed when the slot is too near to make', () => {
        const asSoonAsPossible = delivery();
        const slot = slotAt(13, 15);

        const scheduled = scheduleTimeline(asSoonAsPossible, slot);

        expect(scheduled.answerAt).toEqual(asSoonAsPossible.answerAt);
        expect(scheduled.deliveredAt).toEqual(asSoonAsPossible.deliveredAt);
    });
});

describe('a scheduled pickup', () => {
    it('is ready for pickup as the slot starts', () => {
        const asSoonAsPossible = pickup();
        const slot = slotAt(18);

        const scheduled = scheduleTimeline(asSoonAsPossible, slot);

        const statusThen = statusAt(scheduled, slot.start);
        const expectedAnswer = answeredAt(17, 35);
        expect(scheduled.pickup?.readyAt).toEqual(slot.start);
        expect(scheduled.answerAt).toEqual(expectedAnswer);
        expect(statusThen).toBe(OrderStatus.ReadyForPickup);
    });
});

describe("an order's arranged timeline", () => {
    it('is the timeline as soon as possible when it has no slot', () => {
        const asSoonAsPossible = delivery();

        const arranged = arrangedTimeline(asSoonAsPossible, null);

        expect(arranged).toBe(asSoonAsPossible);
    });

    it('is scheduled for its slot', () => {
        const asSoonAsPossible = delivery();
        const slot = slotAt(19);

        const arranged = arrangedTimeline(asSoonAsPossible, slot);

        expect(arranged.deliveredAt).toEqual(slot.start);
    });
});
