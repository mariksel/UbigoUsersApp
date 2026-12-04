import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { CancelledBy } from '../../domain/orders/cancelled-by';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { IdCheck } from '../../domain/orders/id-check';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderLine } from '../../domain/orders/order-line';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { Menu } from '../../domain/restaurants/menu';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { Duration } from '../../domain/system/time/duration';
import { required } from '../../domain/system/validation/required';
import { SAMPLE_SHOPS, SampleShopId } from '../restaurants/sample-restaurants';
import { arrangements, tirane, valueOf } from './arrangements.testing';
import type { IHandoverPlan } from './handover-plan';
import { NO_ID_CHECK } from './handover-plan';
import {
    ageRestrictedLinesOf,
    checkHandoverChoices,
    failIdCheck,
    idCheckAt,
    withheldLinesAt,
} from './handover-rules';
import type { IOrderTimeline } from './order-timeline';
import { planTimeline } from './order-timeline';
import { markCollected, planPickupTimeline } from './pickup-rules';

const FIKU = SAMPLE_SHOPS.find((sample) => sample.restaurant.id === SampleShopId.MarketFiku);
const MENU: Menu = required(FIKU, 'Market Fiku').menu;

/** One of an item of Market Fiku's. */
function lineOf(itemId: string): OrderLine {
    const menuItemId = toMenuItemId(itemId);
    const found = MENU.item(menuItemId);
    const item = required(found, `Market Fiku's ${itemId}`);
    const choice = ItemChoice.create({ item, options: List() });
    const one = toCount(1);
    return OrderLine.ofChoice(choice, one);
}

const APPLES = lineOf('fiku-apples-1kg');
const BEER = lineOf('fiku-beer-0-5l');
const LINES = List([APPLES, BEER]);
const NO_CASH: Money = toMoney(0);
const CASH: Money = toMoney(1500);
const SECOND_LINE = toCount(1);

/** A delivery placed at 13:00, delivered at 13:15:45. */
function delivery(): IOrderTimeline {
    return planTimeline({
        placedAt: tirane(13),
        preparationTime: Duration.ofMinutes(10),
        rideToRestaurant: Duration.ofMinutes(4),
        rideToCustomer: Duration.ofMinutes(5),
        declineReason: null,
    });
}

/** A pickup order placed at 13:00, ready at the counter at 13:10:45 and collected at 13:30. */
function collectedPickup(): IOrderTimeline {
    const placed = planPickupTimeline({
        placedAt: tirane(13),
        preparationTime: Duration.ofMinutes(10),
        declineReason: null,
    });
    const collectedAt = tirane(13, 30);
    const collected = markCollected(placed, collectedAt);
    return valueOf(collected);
}

const WITH_BEER: IHandoverPlan = deepFrozen({
    ageRestrictedLines: [SECOND_LINE],
    isIdCheckFailing: false,
});
const FAILING: IHandoverPlan = deepFrozen({ ...WITH_BEER, isIdCheckFailing: true });

describe('18+ items', () => {
    it.each<[string, readonly OrderLine[], readonly number[]]>([
        ['apples and beer', [APPLES, BEER], [1]],
        ['apples only', [APPLES], []],
    ])('in an order of %s are at %j', (_name, lines, places) => {
        const list = List(lines);

        const found = ageRestrictedLinesOf(list, MENU);

        expect(found).toEqual(places);
    });
});

describe("an order's handover choices", () => {
    it.each<[string, OrderArrangements, Money, boolean, HandoverFailure]>([
        [
            '18+ items with no confirmation of age',
            arrangements(),
            NO_CASH,
            true,
            HandoverFailure.AgeNotConfirmed,
        ],
        [
            'leaving 18+ items at the door',
            arrangements({ isLeftAtDoor: true, isAgeConfirmed: true }),
            NO_CASH,
            true,
            HandoverFailure.LeaveAtDoorAgeRestricted,
        ],
        [
            'leaving at the door with cash to collect',
            arrangements({ isLeftAtDoor: true }),
            CASH,
            false,
            HandoverFailure.LeaveAtDoorWithCash,
        ],
    ])('refuse %s', (_name, chosen, cashDue, hasAgeRestricted, code) => {
        const checked = checkHandoverChoices(chosen, cashDue, hasAgeRestricted);

        expect(checked).toEqual({ isOk: false, code });
    });

    it.each<[string, OrderArrangements, Money, boolean]>([
        ['leaving a paid order at the door', arrangements({ isLeftAtDoor: true }), NO_CASH, false],
        ['18+ items with the age confirmed', arrangements({ isAgeConfirmed: true }), CASH, true],
        ['a handover with cash', arrangements(), CASH, false],
    ])('take %s', (_name, chosen, cashDue, hasAgeRestricted) => {
        const checked = checkHandoverChoices(chosen, cashDue, hasAgeRestricted);

        expect(checked).toEqual({ isOk: true, value: chosen });
    });
});

describe("an order's ID check", () => {
    it.each<[string, IHandoverPlan, number, IdCheck]>([
        ['not needed with no 18+ items', NO_ID_CHECK, 14, IdCheck.NotNeeded],
        ['to come while it is in progress', WITH_BEER, 13, IdCheck.Pending],
        ['passed at handover', WITH_BEER, 14, IdCheck.Passed],
        ['failed at handover when Demo made it fail', FAILING, 14, IdCheck.Failed],
    ])('is %s', (_name, plan, hour, check) => {
        const timeline = delivery();
        const now = tirane(hour);

        const found = idCheckAt(plan, timeline, now);

        expect(found).toBe(check);
    });

    it('is not needed when the order ended without a handover', () => {
        const placed = delivery();
        const cancelledAt = tirane(13);
        const cancelledBy = CancelledBy.Customer;
        const timeline: IOrderTimeline = { ...placed, cancelledAt, cancelledBy };
        const later = tirane(14);

        const found = idCheckAt(WITH_BEER, timeline, later);

        expect(found).toBe(IdCheck.NotNeeded);
    });

    it('can be made to fail while the order is in progress', () => {
        const timeline = delivery();
        const now = tirane(13, 5);

        const failing = failIdCheck(WITH_BEER, timeline, now);

        expect(failing).toEqual({ isOk: true, value: FAILING });
    });

    it.each<[string, IHandoverPlan, number]>([
        ['an order with no 18+ items', NO_ID_CHECK, 13],
        ['an order already delivered', WITH_BEER, 14],
    ])('cannot be made to fail for %s', (_name, plan, hour) => {
        const timeline = delivery();
        const now = tirane(hour);

        const failing = failIdCheck(plan, timeline, now);

        expect(failing).toEqual({ isOk: false, code: HandoverFailure.NoIdCheck });
    });
});

describe("a pickup order's ID check at the counter (U208)", () => {
    it.each<[string, IHandoverPlan, number, number, IdCheck]>([
        ['to come while it waits at the counter', WITH_BEER, 13, 20, IdCheck.Pending],
        ['passed when it is collected', WITH_BEER, 13, 30, IdCheck.Passed],
        ['failed when it is collected without ID', FAILING, 13, 30, IdCheck.Failed],
    ])('is %s', (_name, plan, hour, minute, check) => {
        const timeline = collectedPickup();
        const now = tirane(hour, minute);

        const found = idCheckAt(plan, timeline, now);

        expect(found).toBe(check);
    });

    it('can be made to fail while the order waits at the counter', () => {
        const timeline = collectedPickup();
        const now = tirane(13, 20);

        const failing = failIdCheck(WITH_BEER, timeline, now);

        expect(failing).toEqual({ isOk: true, value: FAILING });
    });

    it('withholds the 18+ items, to be refunded as on a delivery, once collected without ID', () => {
        const timeline = collectedPickup();
        const now = tirane(14);

        const withheld = withheldLinesAt(FAILING, LINES, timeline, now);

        const lines = withheld.toArray();
        expect(lines).toEqual([BEER]);
    });
});

describe('the 18+ items withheld', () => {
    it.each<[string, IHandoverPlan, number, readonly OrderLine[]]>([
        ['the 18+ lines once the check failed at handover', FAILING, 14, [BEER]],
        ['none before handover', FAILING, 13, []],
        ['none when the check passed', WITH_BEER, 14, []],
    ])('are %s', (_name, plan, hour, expected) => {
        const timeline = delivery();
        const now = tirane(hour);

        const withheld = withheldLinesAt(plan, LINES, timeline, now);

        const lines = withheld.toArray();
        expect(lines).toEqual(expected);
    });
});
