import { List, Set } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import type { MenuItemId } from '../restaurants/menu-item-id';
import { toMenuItemId } from '../restaurants/menu-item-id';
import { toOrderId } from '../system/ids/order-id';
import type { RestaurantId } from '../system/ids/restaurant-id';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { toCount } from '../system/math/math';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import { fail, succeed } from '../system/results/result';
import { Duration } from '../system/time/duration';
import type { FreeDishClaimFailure, IFreeDishClaim, IFreeDishReward } from './free-dish-reward';
import {
    checkFreeDishClaim,
    FREE_DISH_VALIDITY,
    freeDishExpiresAt,
    isFreeDishClaimable,
} from './free-dish-reward';
import { BenefitKind } from './promotion-benefit';
import { PromotionFailure } from './promotion-failure';
import { toPromotionId } from './promotion-id';
import { PromotionKind } from './promotion-kind';
import { PromotionScope } from './promotion-scope';
import type { IStackPart, IStackPrices } from './promotion-stack';
import { stackPromotions } from './promotion-stack';
import {
    TEST_CUSTOMER,
    TEST_NOW,
    TEST_ORDER,
    TEST_RESTAURANT,
    testDeal,
} from './promotions.testing';
import { toStampRewardId } from './stamp-reward-id';

const PIZZA = toMenuItemId('pizza-margherita');
const SALAD = toMenuItemId('salad');
const ORDER_ID = toOrderId('order-1');
const ONE_SECOND = Duration.ofSeconds(1);
const THIRTY_DAYS_IN_MINUTES = 30 * 24 * 60;
const OTHER_PLACE = toRestaurantId('zgara-e-agimit');

const REWARD: IFreeDishReward = {
    id: toStampRewardId('reward-1'),
    customerId: TEST_CUSTOMER,
    promotionId: toPromotionId('stamps'),
    restaurantId: TEST_RESTAURANT,
    menuItemId: PIZZA,
    earnedAt: TEST_NOW,
    usedByOrderId: null,
};

const CLAIM: IFreeDishClaim = {
    customerId: TEST_CUSTOMER,
    restaurantIds: [TEST_RESTAURANT],
    orderId: null,
    at: TEST_NOW,
};

const LAST_MOMENT = TEST_NOW.plus(FREE_DISH_VALIDITY).minus(ONE_SECOND);
const EXPIRED = TEST_NOW.plus(FREE_DISH_VALIDITY);

describe('a free-dish reward (U189)', () => {
    it('expires 30 days after it was earned', () => {
        const expiresAt = freeDishExpiresAt(REWARD);

        const thirtyDays = Duration.ofMinutes(THIRTY_DAYS_IN_MINUTES);
        const expected = TEST_NOW.plus(thirtyDays);
        expect(expiresAt).toEqual(expected);
    });

    it.each([
        ['unused, on its last moment', REWARD, LAST_MOMENT, true],
        ['unused, 30 days on', REWARD, EXPIRED, false],
        ['had by an order', { ...REWARD, usedByOrderId: ORDER_ID }, TEST_NOW, false],
    ])('can be claimed when %s: %s', (_name, reward, at, isExpected) => {
        const isClaimable = isFreeDishClaimable(reward, at);

        expect(isClaimable).toBe(isExpected);
    });
});

describe('claiming a free-dish reward (U189)', () => {
    const used = { ...REWARD, usedByOrderId: ORDER_ID };

    it.each<[string, IFreeDishReward | undefined, Partial<IFreeDishClaim>, FreeDishClaimFailure]>([
        ['none', undefined, {}, PromotionFailure.RewardNotFound],
        [
            "another customer's",
            REWARD,
            { customerId: toCustomerId('customer-2') },
            PromotionFailure.RewardNotFound,
        ],
        [
            'had on another order',
            used,
            { orderId: toOrderId('order-2') },
            PromotionFailure.RewardUsed,
        ],
        ['had, while pricing', used, {}, PromotionFailure.RewardUsed],
        ['30 days on', REWARD, { at: EXPIRED }, PromotionFailure.RewardExpired],
        [
            'from another restaurant',
            REWARD,
            { restaurantIds: [OTHER_PLACE] },
            PromotionFailure.RewardWrongRestaurant,
        ],
    ])('refuses one %s', (_name, reward, changes, code) => {
        const claim = { ...CLAIM, ...changes };

        const result = checkFreeDishClaim(reward, claim);

        const refused = fail(code);
        expect(result).toEqual(refused);
    });

    it.each<[string, IFreeDishReward, Partial<IFreeDishClaim>]>([
        ['on its last moment', REWARD, { at: LAST_MOMENT }],
        [
            'again by the order that had it, even 30 days on',
            used,
            { orderId: ORDER_ID, at: EXPIRED },
        ],
        ['on a combined order', REWARD, { restaurantIds: [OTHER_PLACE, TEST_RESTAURANT] }],
    ])('allows one %s', (_name, reward, changes) => {
        const claim = { ...CLAIM, ...changes };

        const result = checkFreeDishClaim(reward, claim);

        const allowed = succeed(reward);
        expect(result).toEqual(allowed);
    });
});

describe("a stamp card's free dish in the stack (U189)", () => {
    const card = testDeal({
        id: toPromotionId('stamps'),
        kind: PromotionKind.LoyaltyStamps,
        scope: PromotionScope.create({
            restaurants: Set([TEST_RESTAURANT]),
            categories: null,
            cities: null,
        }),
        stampsNeeded: toCount(5),
        benefit: { kind: BenefitKind.FreeDish, menuItemId: PIZZA },
    });
    /** A dish on a part: its price for one, and the total of its lines. */
    type DishOnPart = readonly [MenuItemId, number, number];
    /** An order of one part, from a restaurant, with its food and dishes. */
    const pricesOf = (
        restaurantId: RestaurantId,
        food: number,
        dishes: readonly DishOnPart[],
    ): IStackPrices => {
        const totals = dishes.map(([dish, , total]): [MenuItemId, Money] => [
            dish,
            toMoney(total),
        ]);
        const prices = dishes.map(([dish, price]): [MenuItemId, Money] => [dish, toMoney(price)]);
        const part: IStackPart = {
            place: { ...TEST_ORDER, restaurantId },
            foodTotal: toMoney(food),
            dishTotals: new Map(totals),
            dishPrices: new Map(prices),
        };
        return { parts: [part], deliveryBase: toMoney(150), deliverySurcharges: toMoney(0) };
    };
    const tenOff = testDeal({
        id: toPromotionId('ten-off'),
        kind: PromotionKind.SpendAndSave,
        benefit: {
            kind: BenefitKind.AmountOff,
            target: 'food',
            amount: toMoney(10),
        },
    });

    it.each<[string, IStackPrices, number[]]>([
        ['one of the dish', pricesOf(TEST_RESTAURANT, 1100, [[PIZZA, 600, 1200]]), [600]],
        [
            'a dish with options, at their price',
            pricesOf(TEST_RESTAURANT, 700, [[PIZZA, 700, 700]]),
            [700],
        ],
        ['no dish of it', pricesOf(TEST_RESTAURANT, 300, [[SALAD, 300, 300]]), []],
        ['its dish only from another place', pricesOf(OTHER_PLACE, 600, [[PIZZA, 600, 600]]), []],
    ])('takes off the price of %s', (_name, prices, expected) => {
        const automatic = List([tenOff]);

        const stack = stackPromotions(prices, automatic, null, card);

        const fromCard = stack.discounts.filter((each) => each.promotion.id === card.id);
        const amounts = fromCard.map((each) => each.amount).toArray();
        expect(amounts).toEqual(expected);
    });

    it('comes first, before every other deal', () => {
        const prices = pricesOf(TEST_RESTAURANT, 600, [[PIZZA, 600, 600]]);
        const automatic = List([tenOff]);

        const stack = stackPromotions(prices, automatic, null, card);

        const applied = stack.discounts.map((each) => [each.promotion.id, each.amount]).toArray();
        expect(applied).toEqual([['stamps', 600]]);
        expect(stack.foodLeft).toBe(0);
    });
});
