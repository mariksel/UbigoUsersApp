import type { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderLine } from '../../domain/orders/order-line';
import { OrderStatus } from '../../domain/orders/order-status';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import { toSoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toCount } from '../../domain/system/math/math';
import { addMoney } from '../../domain/system/money/money';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';
import { tirane, valueOf } from './arrangements.testing';
import { planTimeline, statusAt } from './order-timeline';
import type { IStoredOrder } from './persisted-order';
import { storedOrderOf } from './persisted-order';
import type { IStoredOrderExtras } from './persisted-order-extras';
import { NO_EXTRAS } from './persisted-order-extras';
import { sampleOrders } from './sample-orders';
import type { ISoldOutFinding } from './sold-out-rules';
import {
    answerSoldOut,
    nextSoldOutDeadline,
    raiseSoldOut,
    remainingLinesAt,
    remainingSubtotalAt,
} from './sold-out-rules';

const [SAMPLE] = sampleOrders({ now: MANUAL_CLOCK_START });
const KODRA = sampleRestaurant(SampleRestaurantId.KodraBurgerCo);
const LULJA = sampleRestaurant(SampleRestaurantId.ByrektoreLulja);
const KODRA_MENU = required(KODRA, 'Kodra Burger Co.').menu;
const LULJA_MENU = required(LULJA, 'Byrektore Lulja').menu;
const ONION_RINGS_ID = toMenuItemId('kodra-onion-rings');
const RINGS_ITEM = KODRA_MENU.item(ONION_RINGS_ID);
const ONION_RINGS = required(RINGS_ITEM, 'onion rings');
const LULJA_ITEMS = LULJA_MENU.allItems();
const UNAVAILABLE_ITEM = LULJA_ITEMS.find((item) => !item.isAvailable);
const UNAVAILABLE = required(UNAVAILABLE_ITEM, "Lulja's unavailable item");
const SAMPLE_RECORD = required(SAMPLE, 'the sample order');

/** Kodra's burger and fries, placed at 13:00 and prepared until 13:10:45. */
const STORED: IStoredOrder = {
    ...storedOrderOf(SAMPLE_RECORD),
    timeline: planTimeline({
        placedAt: tirane(13),
        preparationTime: Duration.ofMinutes(10),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason: null,
    }),
};
const [BURGER_LINE, FRIES_LINE] = STORED.order.lines;
const BURGER = required(BURGER_LINE, 'the burger');
const FRIES = required(FRIES_LINE, 'the fries');
const PROMPT_ID = toSoldOutPromptId('prompt-1');
const OTHER_ID = toSoldOutPromptId('prompt-2');
const RAISED_AT = tirane(13, 2);

/** Some minutes after the fries were found sold out. */
function after(minutes: number): Instant {
    const length = Duration.ofMinutes(minutes);
    return RAISED_AT.plus(length);
}

const finding = (lineIndex: number, substitute: MenuItem | undefined): ISoldOutFinding => ({
    lineIndex: toCount(lineIndex),
    substitute,
});

/** The order's extras once the restaurant found its fries sold out at 13:02. */
function friesSoldOut(): IStoredOrderExtras {
    const found = finding(1, ONION_RINGS);
    const raised = raiseSoldOut(STORED, NO_EXTRAS, found, PROMPT_ID, RAISED_AT);
    return valueOf(raised);
}

/** The order once the customer answered the fries' prompt a minute after it was raised. */
function answered(answer: SoldOutAnswer): ReturnType<typeof answerSoldOut> {
    const extras = friesSoldOut();
    const now = after(1);
    return answerSoldOut(STORED, extras, PROMPT_ID, answer, now);
}

/** The lines' names, in order. */
const namesOf = (lines: List<OrderLine>): readonly string[] =>
    lines.map((line) => line.name).toArray();

describe('a restaurant finding an item sold out', () => {
    it('raises a prompt with the substitute it suggests, at its menu price', () => {
        const extras = friesSoldOut();

        const [prompt] = extras.soldOutPrompts;
        const isFrozen = Object.isFrozen(extras);
        expect(prompt).toMatchObject({
            id: PROMPT_ID,
            orderId: STORED.order.id,
            lineIndex: 1,
            substituteItemId: ONION_RINGS.id,
            substituteName: ONION_RINGS.name,
            substitutePrice: ONION_RINGS.price,
            raisedAt: RAISED_AT,
            answer: null,
        });
        expect(isFrozen).toBe(true);
    });

    it.each<[string, number, number]>([
        ['while the order waits for the restaurant', 13, 0],
        ['once the driver has it', 13, 12],
    ])('is refused %s', (_name, hour, minute) => {
        const now = tirane(hour, minute);
        const found = finding(1, ONION_RINGS);

        const raised = raiseSoldOut(STORED, NO_EXTRAS, found, PROMPT_ID, now);

        expect(raised).toEqual({ isOk: false, code: SoldOutFailure.TooLate });
    });

    it.each<[string, boolean, number, MenuItem | undefined, string]>([
        ['a line the order does not have', false, 2, ONION_RINGS, SoldOutFailure.LineNotFound],
        ['a line already asked about', true, 1, ONION_RINGS, SoldOutFailure.LineNotFound],
        ['a substitute not on the menu', false, 1, undefined, OrderFailure.ItemUnavailable],
        ['a substitute that is unavailable', false, 1, UNAVAILABLE, OrderFailure.ItemUnavailable],
    ])('is refused for %s', (_name, isFriesAsked, lineIndex, substitute, code) => {
        const extras = isFriesAsked ? friesSoldOut() : NO_EXTRAS;
        const found = finding(lineIndex, substitute);
        const now = after(1);

        const raised = raiseSoldOut(STORED, extras, found, OTHER_ID, now);

        expect(raised).toEqual({ isOk: false, code });
    });
});

describe("the customer's answer to a sold-out prompt", () => {
    it('approving the substitute charges it at its own menu price instead', () => {
        const result = answered(SoldOutAnswer.ApproveSubstitute);

        const { extras, timeline } = valueOf(result);
        const later = after(10);
        const lines = remainingLinesAt(STORED, extras, later);
        const subtotal = remainingSubtotalAt(STORED, extras, later);
        const secondLine = lines.get(1);
        const ringsLine = required(secondLine, 'the substitute line');
        const ringsPrice = ringsLine.linePrice();
        const ringsUnitPrice = ringsLine.unitPrice();
        const burgerPrice = BURGER.linePrice();
        const expected = addMoney(burgerPrice, ringsPrice);
        const names = namesOf(lines);
        expect(names).toEqual([BURGER.name, ONION_RINGS.name]);
        expect(ringsLine.quantity).toBe(FRIES.quantity);
        expect(ringsUnitPrice).toBe(ONION_RINGS.price);
        expect(subtotal).toBe(expected);
        expect(timeline).toBe(STORED.timeline);
    });

    it('removing the item takes it out and reduces the subtotal', () => {
        const result = answered(SoldOutAnswer.RemoveItem);

        const { extras } = valueOf(result);
        const now = after(1);
        const lines = remainingLinesAt(STORED, extras, now);
        const subtotal = remainingSubtotalAt(STORED, extras, now);
        const burgerPrice = BURGER.linePrice();
        const names = namesOf(lines);
        expect(names).toEqual([BURGER.name]);
        expect(subtotal).toBe(burgerPrice);
    });

    it('cancelling the order cancels it now, though the restaurant accepted it', () => {
        const result = answered(SoldOutAnswer.CancelOrder);

        const { timeline } = valueOf(result);
        const now = after(1);
        const status = statusAt(timeline, now);
        expect(timeline.cancelledAt).toEqual(now);
        expect(timeline.cancelledBy).toBe(CancelledBy.Customer);
        expect(status).toBe(OrderStatus.Cancelled);
    });

    it('is refused after its 5 minutes, as the item is removed', () => {
        const extras = friesSoldOut();
        const now = after(5);

        const result = answerSoldOut(STORED, extras, PROMPT_ID, SoldOutAnswer.RemoveItem, now);

        expect(result).toEqual({ isOk: false, code: SoldOutFailure.AlreadyAnswered });
    });

    it('is refused when already answered', () => {
        const first = answered(SoldOutAnswer.RemoveItem);
        const { extras } = valueOf(first);
        const now = after(2);

        const again = answerSoldOut(STORED, extras, PROMPT_ID, SoldOutAnswer.RemoveItem, now);

        expect(again).toEqual({ isOk: false, code: SoldOutFailure.AlreadyAnswered });
    });

    it('is refused for a prompt the order does not have', () => {
        const extras = friesSoldOut();
        const now = after(1);

        const result = answerSoldOut(STORED, extras, OTHER_ID, SoldOutAnswer.RemoveItem, now);

        expect(result).toEqual({ isOk: false, code: SoldOutFailure.PromptNotFound });
    });

    it('is refused once the order has ended', () => {
        const cancelledAt = after(1);
        const cancelledBy = CancelledBy.Support;
        const timeline = { ...STORED.timeline, cancelledAt, cancelledBy };
        const cancelled: IStoredOrder = { ...STORED, timeline };
        const extras = friesSoldOut();
        const now = after(2);

        const result = answerSoldOut(cancelled, extras, PROMPT_ID, SoldOutAnswer.RemoveItem, now);

        expect(result).toEqual({ isOk: false, code: SoldOutFailure.TooLate });
    });
});

describe('a sold-out prompt with no answer', () => {
    it('keeps the line while it is open', () => {
        const extras = friesSoldOut();
        const now = after(4);

        const lines = remainingLinesAt(STORED, extras, now);

        expect(lines.size).toBe(2);
    });

    it('removes the line when its 5 minutes are up', () => {
        const extras = friesSoldOut();
        const now = after(5);

        const subtotal = remainingSubtotalAt(STORED, extras, now);

        const burgerPrice = BURGER.linePrice();
        expect(subtotal).toBe(burgerPrice);
    });

    it('is due at the end of its 5 minutes', () => {
        const extras = friesSoldOut();
        const now = after(1);

        const deadline = nextSoldOutDeadline(extras, now);

        const expected = after(5);
        expect(deadline).toEqual(expected);
    });

    it.each<[string, boolean, number]>([
        ['no prompt', false, 1],
        ['a prompt whose time is up', true, 5],
    ])('is not due for an order with %s', (_name, isFriesAsked, minutes) => {
        const extras = isFriesAsked ? friesSoldOut() : NO_EXTRAS;
        const now = after(minutes);

        const deadline = nextSoldOutDeadline(extras, now);

        expect(deadline).toBeUndefined();
    });

    it('is due first for the earliest of two open prompts', () => {
        const fries = friesSoldOut();
        const found = finding(0, ONION_RINGS);
        const raisedLater = after(2);
        const burger = raiseSoldOut(STORED, NO_EXTRAS, found, OTHER_ID, raisedLater);
        const burgerExtras = valueOf(burger);
        const soldOutPrompts = burgerExtras.soldOutPrompts.concat(fries.soldOutPrompts);
        const both: IStoredOrderExtras = { ...burgerExtras, soldOutPrompts };
        const now = after(3);

        const deadline = nextSoldOutDeadline(both, now);

        const expected = after(5);
        expect(deadline).toEqual(expected);
    });
});
