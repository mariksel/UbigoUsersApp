import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toMenuItemId } from '../restaurants/menu-item-id';
import { toOrderId } from '../system/ids/order-id';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { OrderArrangements } from './order-arrangements';
import { OrderLine } from './order-line';
import { Fulfilment } from './pricing/fulfilment';
import { SoldOutAnswer } from './sold-out-answer';
import { SOLD_OUT_ANSWER_TIME, SoldOutPrompt } from './sold-out-prompt';
import { toSoldOutPromptId } from './sold-out-prompt-id';
import { isSlotStart, SLOT_WIDTH, TimeSlot } from './time-slot';

const NOON_MS = 1_796_299_200_000;
const MINUTE_MS = 60_000;

/** 2026-12-03 12:00 UTC, 13:00 in Tirana: a quarter hour. */
const NOON = Instant.ofEpochMilliseconds(NOON_MS);

/** Some minutes after {@link NOON}, or before it for fewer than none. */
const at = (minutes: number): Instant =>
    Instant.ofEpochMilliseconds(NOON_MS + minutes * MINUTE_MS);

const FIVE_MINUTES = Duration.ofMinutes(5);
const CHEESE_BYREK_PRICE = toMoney(160);
const SPINACH_BYREK_PRICE = toMoney(150);
const FIFTEEN_MINUTES = Duration.ofMinutes(15);

function prompt(
    answer: SoldOutAnswer | null = null,
    answeredAt: Instant | null = null,
    substituteName = 'Byrek with cheese',
    substitutePrice = CHEESE_BYREK_PRICE,
): SoldOutPrompt {
    return SoldOutPrompt.create({
        id: toSoldOutPromptId('prompt-1'),
        orderId: toOrderId('order-1'),
        lineIndex: toCount(0),
        substituteItemId: toMenuItemId('lulja-byrek-cheese'),
        substituteName,
        substitutePrice,
        isSubstituteAgeRestricted: false,
        raisedAt: NOON,
        answer,
        answeredAt,
    });
}

describe('a time slot', () => {
    it('is 15 minutes wide', () => {
        const slot = TimeSlot.create({ start: NOON });

        const end = slot.end();

        const expected = at(15);
        expect(end).toEqual(expected);
        expect(SLOT_WIDTH).toEqual(FIFTEEN_MINUTES);
    });

    it.each([
        [0, true],
        [15, true],
        [10, false],
    ])('starts on a quarter hour %s minutes after noon: %s', (minutes, isExpected) => {
        const moment = at(minutes);

        const isStart = isSlotStart(moment);

        expect(isStart).toBe(isExpected);
    });

    it('refuses a start that is not a quarter hour', () => {
        const start = at(7);

        const making = (): TimeSlot => TimeSlot.create({ start });

        expect(making).toThrow(RangeError);
    });

    it.each([
        [0, true],
        [15, false],
    ])('equals a slot %s minutes later: %s', (minutes, isExpected) => {
        const slot = TimeSlot.create({ start: NOON });
        const start = at(minutes);
        const other = TimeSlot.create({ start });

        const isSame = slot.equals(other);

        expect(isSame).toBe(isExpected);
    });
});

describe("an order's arrangements", () => {
    it('are a delivery as soon as possible, handed over, by default', () => {
        const standard = OrderArrangements.standard;

        const isPickup = standard.isPickup();
        const isScheduled = standard.isScheduled();

        expect(standard).toMatchObject({
            fulfilment: Fulfilment.Delivery,
            slot: null,
            isLeftAtDoor: false,
            isAgeConfirmed: false,
        });
        expect(isPickup).toBe(false);
        expect(isScheduled).toBe(false);
    });

    it('can be a scheduled pickup', () => {
        const start = at(60);
        const slot = TimeSlot.create({ start });

        const arrangements = OrderArrangements.create({
            fulfilment: Fulfilment.Pickup,
            slot,
            isLeftAtDoor: false,
            isAgeConfirmed: true,
        });

        const isPickup = arrangements.isPickup();
        const isScheduled = arrangements.isScheduled();
        const isFrozen = Object.isFrozen(arrangements);
        expect(isPickup).toBe(true);
        expect(isScheduled).toBe(true);
        expect(isFrozen).toBe(true);
    });
});

describe('a sold-out prompt', () => {
    it('gives the customer 5 minutes to answer', () => {
        const open = prompt();

        const deadline = open.deadline();

        const expected = at(5);
        expect(deadline).toEqual(expected);
        expect(SOLD_OUT_ANSWER_TIME).toEqual(FIVE_MINUTES);
    });

    it('is open with no answer before its time is up', () => {
        const open = prompt();
        const now = at(4);

        const answer = open.answerAt(now);

        const isOpen = open.isOpenAt(now);
        const settledAt = open.settledAt(now);
        expect(answer).toBeUndefined();
        expect(isOpen).toBe(true);
        expect(settledAt).toBeUndefined();
    });

    it('removes the item when its time is up with no answer', () => {
        const open = prompt();
        const now = at(5);

        const answer = open.answerAt(now);

        const isOpen = open.isOpenAt(now);
        const settledAt = open.settledAt(now);
        expect(answer).toBe(SoldOutAnswer.RemoveItem);
        expect(isOpen).toBe(false);
        expect(settledAt).toEqual(now);
    });

    it("takes the customer's answer within its time", () => {
        const open = prompt();
        const answeredAt = at(2);

        const answered = open.answered(SoldOutAnswer.ApproveSubstitute, answeredAt);

        const soon = at(3);
        const later = at(10);
        const answerSoon = answered.answerAt(soon);
        const answerLater = answered.answerAt(later);
        const settledAt = answered.settledAt(soon);
        expect(answerSoon).toBe(SoldOutAnswer.ApproveSubstitute);
        expect(answerLater).toBe(SoldOutAnswer.ApproveSubstitute);
        expect(settledAt).toEqual(answeredAt);
        expect(open.answer).toBeNull();
    });

    it('has no answer before the moment it was given', () => {
        const answeredAt = at(2);
        const answered = prompt(SoldOutAnswer.CancelOrder, answeredAt);
        const before = at(1);

        const answer = answered.answerAt(before);

        expect(answer).toBeUndefined();
    });

    it.each<[string, SoldOutAnswer | null, number | null]>([
        ['an answer with no time', SoldOutAnswer.RemoveItem, null],
        ['a time with no answer', null, 1],
        ['an answer after its time', SoldOutAnswer.RemoveItem, 5],
        ['an answer before it was raised', SoldOutAnswer.RemoveItem, -1],
    ])('refuses %s', (_name, answer, minutes) => {
        const answeredAt = minutes === null ? null : at(minutes);

        const making = (): SoldOutPrompt => prompt(answer, answeredAt);

        expect(making).toThrow(RangeError);
    });

    it('refuses a substitute with no name', () => {
        const making = (): SoldOutPrompt => prompt(null, null, ' ');

        expect(making).toThrow(RangeError);
    });

    it('replaces the sold-out line with the substitute at its own menu price', () => {
        const open = prompt();
        const soldOut = OrderLine.create({
            menuItemId: toMenuItemId('lulja-byrek-spinach'),
            name: 'Byrek with spinach',
            price: SPINACH_BYREK_PRICE,
            options: List(),
            quantity: toCount(2),
            isAgeRestricted: false,
        });

        const line = open.substituteLineFor(soldOut);

        const linePrice = line.linePrice();
        expect(line).toMatchObject({ name: 'Byrek with cheese', quantity: 2 });
        expect(linePrice).toBe(320);
    });
});
