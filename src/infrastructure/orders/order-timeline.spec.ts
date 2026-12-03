import { describe, expect, it } from 'vitest';

import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import type { IOrderTimeline } from './order-timeline';
import {
    advanceTimeline,
    cancelByCustomer,
    cancelBySupport,
    hasDriverAt,
    nextStepOf,
    planTimeline,
    statusAt,
    statusChangesAt,
    stepsOf,
    TimelineStep,
} from './order-timeline';

const PLACED_MS = 1_796_299_200_000;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const PLACED = Instant.ofEpochMilliseconds(PLACED_MS);
const FIVE_MINUTES = Duration.ofMinutes(5);
const after = (milliseconds: number): Instant =>
    Instant.ofEpochMilliseconds(PLACED_MS + milliseconds);

/** Pizzeria Vesa's 20 minutes, a 4-minute ride to it and a 5-minute ride on. */
function accepted(): IOrderTimeline {
    const timeline = planTimeline({
        placedAt: PLACED,
        preparationTime: Duration.ofMinutes(20),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason: null,
    });
    return deepFrozen(timeline);
}

function declined(): IOrderTimeline {
    const timeline = planTimeline({
        placedAt: PLACED,
        preparationTime: Duration.ofMinutes(25),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason: DeclineReason.KitchenBusy,
    });
    return deepFrozen(timeline);
}

const ANSWER_MS = 45 * SECOND;
const ASSIGNED_MS = ANSWER_MS + MINUTE;
const AT_RESTAURANT_MS = ASSIGNED_MS + 4 * MINUTE;
const READY_MS = ANSWER_MS + 20 * MINUTE;
const DELIVERED_MS = READY_MS + 5 * MINUTE;

describe('planning a timeline', () => {
    it.each<[string, keyof IOrderTimeline, number]>([
        ['the answer 45 s after placing', 'answerAt', ANSWER_MS],
        ['a driver 1 min after acceptance', 'driverAssignedAt', ASSIGNED_MS],
        ['the driver at the restaurant after the ride', 'driverAtRestaurantAt', AT_RESTAURANT_MS],
        ['the pick-up when the order is ready', 'pickedUpAt', READY_MS],
        ['delivery after the ride on', 'deliveredAt', DELIVERED_MS],
    ])('fixes %s', (_step, key, expectedMs) => {
        const timeline = accepted();

        const moment = timeline[key] as Instant;

        expect(moment.epochMilliseconds).toBe(PLACED_MS + expectedMs);
    });

    it('picks up when the driver arrives, if that is after the order is ready', () => {
        const plan = {
            placedAt: PLACED,
            preparationTime: Duration.ofMinutes(2),
            rideToRestaurant: Duration.ofMinutes(4),
            rideToCustomer: Duration.ofMinutes(5),
            declineReason: null,
        };

        const timeline = planTimeline(plan);

        expect(timeline.pickedUpAt.epochMilliseconds).toBe(PLACED_MS + ASSIGNED_MS + 4 * MINUTE);
    });

    it('is not cancelled', () => {
        const timeline = accepted();

        const cancelled = [timeline.cancelledAt, timeline.cancelledBy];

        expect(cancelled).toEqual([null, null]);
    });
});

describe("an order's status", () => {
    it.each<[number, OrderStatus]>([
        [0, OrderStatus.AwaitingAcceptance],
        [ANSWER_MS - 1, OrderStatus.AwaitingAcceptance],
        [ANSWER_MS, OrderStatus.Preparing],
        [READY_MS - 1, OrderStatus.Preparing],
        [READY_MS, OrderStatus.OnTheWay],
        [DELIVERED_MS - 1, OrderStatus.OnTheWay],
        [DELIVERED_MS, OrderStatus.Delivered],
        [DELIVERED_MS + 60 * MINUTE, OrderStatus.Delivered],
    ])('%s ms after placing an accepted order is %s', (elapsedMs, expected) => {
        const timeline = accepted();
        const now = after(elapsedMs);

        const status = statusAt(timeline, now);

        expect(status).toBe(expected);
    });

    it.each<[number, OrderStatus]>([
        [ANSWER_MS - 1, OrderStatus.AwaitingAcceptance],
        [ANSWER_MS, OrderStatus.Declined],
        [DELIVERED_MS, OrderStatus.Declined],
    ])('%s ms after placing a declined order is %s', (elapsedMs, expected) => {
        const timeline = declined();
        const now = after(elapsedMs);

        const status = statusAt(timeline, now);

        expect(status).toBe(expected);
    });

    it('keeps each change with its time', () => {
        const timeline = accepted();
        const now = after(DELIVERED_MS);

        const changes = statusChangesAt(timeline, now);

        const summary = changes.map((change) => [change.status, change.at.epochMilliseconds]);
        expect(summary).toEqual([
            [OrderStatus.AwaitingAcceptance, PLACED_MS],
            [OrderStatus.Preparing, PLACED_MS + ANSWER_MS],
            [OrderStatus.OnTheWay, PLACED_MS + READY_MS],
            [OrderStatus.Delivered, PLACED_MS + DELIVERED_MS],
        ]);
    });
});

describe("the timeline's steps", () => {
    it('are the answer, the driver, the pick-up and delivery for an accepted order', () => {
        const timeline = accepted();

        const steps = stepsOf(timeline).map((step) => step.step);

        expect(steps).toEqual([
            TimelineStep.Answer,
            TimelineStep.DriverAssigned,
            TimelineStep.PickedUp,
            TimelineStep.Delivered,
        ]);
    });

    it('are only the answer for a declined order', () => {
        const timeline = declined();

        const steps = stepsOf(timeline).map((step) => step.step);

        expect(steps).toEqual([TimelineStep.Answer]);
    });

    it.each<[number, TimelineStep | undefined]>([
        [0, TimelineStep.Answer],
        [ANSWER_MS, TimelineStep.DriverAssigned],
        [ASSIGNED_MS, TimelineStep.PickedUp],
        [READY_MS, TimelineStep.Delivered],
        [DELIVERED_MS, undefined],
    ])('after %s ms, the next is %s', (elapsedMs, expected) => {
        const timeline = accepted();
        const now = after(elapsedMs);

        const next = nextStepOf(timeline, now);

        expect(next?.step).toBe(expected);
    });

    it.each<[number, boolean]>([
        [ASSIGNED_MS - 1, false],
        [ASSIGNED_MS, true],
    ])('after %s ms, has a driver: %s', (elapsedMs, isExpected) => {
        const timeline = accepted();
        const now = after(elapsedMs);

        const hasDriver = hasDriverAt(timeline, now);

        expect(hasDriver).toBe(isExpected);
    });
});

describe('cancelling as the customer', () => {
    it('cancels while the order waits for the restaurant', () => {
        const timeline = accepted();
        const now = after(ANSWER_MS - 1);

        const result = cancelByCustomer(timeline, now);

        const cancelled = result.isOk ? result.value : timeline;
        const later = after(DELIVERED_MS);
        const status = statusAt(cancelled, later);
        expect(status).toBe(OrderStatus.Cancelled);
        expect(cancelled.cancelledBy).toBe(CancelledBy.Customer);
    });

    it('loses the race with the answer at its very moment', () => {
        const timeline = accepted();
        const now = after(ANSWER_MS);

        const result = cancelByCustomer(timeline, now);

        expect(result).toEqual({ isOk: false, code: OrderFailure.CannotCancel });
    });

    it('keeps the order waiting until the moment it was cancelled', () => {
        const timeline = accepted();
        const cancelledAt = after(10 * SECOND);
        const result = cancelByCustomer(timeline, cancelledAt);
        const cancelled = result.isOk ? result.value : timeline;

        const later = after(DELIVERED_MS);
        const changes = statusChangesAt(cancelled, later);

        const statuses = changes.map((change) => change.status);
        expect(statuses).toEqual([OrderStatus.AwaitingAcceptance, OrderStatus.Cancelled]);
    });

    it('leaves no step to come', () => {
        const timeline = accepted();
        const now = after(10 * SECOND);
        const result = cancelByCustomer(timeline, now);
        const cancelled = result.isOk ? result.value : timeline;

        const next = nextStepOf(cancelled, now);

        expect(next).toBeUndefined();
    });
});

describe('cancelling as support', () => {
    it.each([ANSWER_MS, READY_MS])('cancels %s ms after placing', (elapsedMs) => {
        const timeline = accepted();
        const now = after(elapsedMs);

        const result = cancelBySupport(timeline, now);

        const cancelled = result.isOk ? result.value : timeline;
        const status = statusAt(cancelled, now);
        expect(status).toBe(OrderStatus.Cancelled);
        expect(cancelled.cancelledBy).toBe(CancelledBy.Support);
    });

    it.each([0, DELIVERED_MS])('refuses %s ms after placing', (elapsedMs) => {
        const timeline = accepted();
        const now = after(elapsedMs);

        const result = cancelBySupport(timeline, now);

        expect(result).toEqual({ isOk: false, code: OrderFailure.CannotCancel });
    });
});

describe('advancing an order', () => {
    it('moves the next step to now and every later step by the same amount', () => {
        const timeline = accepted();
        const now = after(10 * SECOND);

        const result = advanceTimeline(timeline, now);

        const advanced = result.isOk ? result.value : timeline;
        const shift = ANSWER_MS - 10 * SECOND;
        const moments = [
            advanced.answerAt,
            advanced.driverAssignedAt,
            advanced.pickedUpAt,
            advanced.deliveredAt,
        ].map((moment) => moment.epochMilliseconds - PLACED_MS);
        expect(moments).toEqual([
            ANSWER_MS - shift,
            ASSIGNED_MS - shift,
            READY_MS - shift,
            DELIVERED_MS - shift,
        ]);
    });

    it('makes the status change at once', () => {
        const timeline = accepted();
        const now = after(10 * SECOND);

        const result = advanceTimeline(timeline, now);

        const advanced = result.isOk ? result.value : timeline;
        const status = statusAt(advanced, now);
        expect(status).toBe(OrderStatus.Preparing);
    });

    it('brings a driver still riding to the restaurant there at the pick-up', () => {
        const timeline = accepted();
        const now = after(ASSIGNED_MS + MINUTE);

        const result = advanceTimeline(timeline, now);

        const advanced = result.isOk ? result.value : timeline;
        expect(advanced.driverAtRestaurantAt).toEqual(now);
        expect(advanced.pickedUpAt).toEqual(now);
        const delivered = now.plus(FIVE_MINUTES);
        expect(advanced.deliveredAt).toEqual(delivered);
    });

    it.each<[string, number]>([
        ['waiting for the restaurant', 10 * SECOND],
        ['preparing, before a driver is assigned', ASSIGNED_MS - 10 * SECOND],
        ['preparing, with the driver riding to the restaurant', ASSIGNED_MS + MINUTE],
        ['on the way', READY_MS + MINUTE],
    ])('always changes the status when %s', (_name, elapsedMs) => {
        const timeline = accepted();
        const now = after(elapsedMs);
        const before = statusAt(timeline, now);

        const result = advanceTimeline(timeline, now);

        const advanced = result.isOk ? result.value : timeline;
        const status = statusAt(advanced, now);
        expect(status).not.toBe(before);
    });

    it('brings a driver not yet assigned along with the pick-up', () => {
        const timeline = accepted();
        const now = after(ASSIGNED_MS - 10 * SECOND);

        const result = advanceTimeline(timeline, now);

        const advanced = result.isOk ? result.value : timeline;
        const status = statusAt(advanced, now);
        const delivered = now.plus(FIVE_MINUTES);
        expect(status).toBe(OrderStatus.OnTheWay);
        expect(advanced.driverAssignedAt).toEqual(now);
        expect(advanced.driverAtRestaurantAt).toEqual(now);
        expect(advanced.pickedUpAt).toEqual(now);
        expect(advanced.deliveredAt).toEqual(delivered);
    });

    it('leaves the times that have passed', () => {
        const timeline = accepted();
        const now = after(ASSIGNED_MS + MINUTE);

        const result = advanceTimeline(timeline, now);

        const advanced = result.isOk ? result.value : timeline;
        expect(advanced.answerAt).toEqual(timeline.answerAt);
        expect(advanced.driverAssignedAt).toEqual(timeline.driverAssignedAt);
    });

    it.each<[string, () => IOrderTimeline, number]>([
        ['a delivered order', accepted, DELIVERED_MS],
        ['a declined order', declined, ANSWER_MS],
    ])('refuses %s', (_name, timelineOf, elapsedMs) => {
        const timeline = timelineOf();
        const now = after(elapsedMs);

        const result = advanceTimeline(timeline, now);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NothingToAdvance });
    });
});
