import { List, Set } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import { Cuisine } from '../restaurants/cuisine';
import { toMenuItemId } from '../restaurants/menu-item-id';
import { toMinuteOfDay } from '../restaurants/numbers';
import { City } from '../system/albania/city';
import type { RestaurantId } from '../system/ids/restaurant-id';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import { toPromoCodeText, toPromotionPercent } from './numbers';
import { placeOffersOf } from './offer-summary';
import type { ICodeCheck } from './promo-code-check';
import { checkPromoCode, usesFailureOf } from './promo-code-check';
import { CodeAudience } from './promo-code-terms';
import type { Promotion } from './promotion';
import type { PromotionBenefit } from './promotion-benefit';
import { BenefitKind, isBenefitValid, isDeliveryFeeOnly } from './promotion-benefit';
import { PromotionFailure } from './promotion-failure';
import { AUTOMATIC_KINDS, isAutomaticKind, PromotionKind } from './promotion-kind';
import type { IPromotionOrder } from './promotion-order';
import { PromotionScope } from './promotion-scope';
import { PromotionTarget } from './promotion-target';
import {
    TEST_CUSTOMER,
    TEST_NOW,
    TEST_ORDER,
    TEST_RESTAURANT,
    testCode,
    testDeal,
    testTerms,
} from './promotions.testing';
import { TimeOfDayWindow } from './time-of-day-window';
import type { IStackPart, IStackPrices } from './promotion-stack';
import { stackPromotions } from './promotion-stack';
import { addStamp } from './stamp-card';
import { toPromotionId } from './promotion-id';

const HOUR = Duration.ofMinutes(60);
const ONLY_HERE = PromotionScope.create({
    restaurants: Set([TEST_RESTAURANT]),
    categories: null,
    cities: null,
});
const FREE_DISH: PromotionBenefit = {
    kind: BenefitKind.FreeDish,
    menuItemId: toMenuItemId('pizza-margherita'),
};
const STAMP_CARD = testDeal({
    kind: PromotionKind.LoyaltyStamps,
    scope: ONLY_HERE,
    stampsNeeded: toCount(5),
    benefit: FREE_DISH,
});
const OTHER_RESTAURANT = toRestaurantId('zgara-e-agimit');
const FREE_DELIVERY: PromotionBenefit = { kind: BenefitKind.FreeDelivery };

/** Tirana's hours, as minutes of the day. */
const window = (fromHour: number, untilHour: number): TimeOfDayWindow =>
    TimeOfDayWindow.create({
        from: toMinuteOfDay(fromHour * 60),
        until: toMinuteOfDay(untilHour * 60),
    });

/** The order with changes. */
const orderWith = (changes: Partial<IPromotionOrder>): IPromotionOrder => ({
    ...TEST_ORDER,
    ...changes,
});

/** A check of a code against an order, unused so far. */
const checkOf = (changes: Partial<ICodeCheck> = {}): ICodeCheck => ({
    order: TEST_ORDER,
    customerId: TEST_CUSTOMER,
    uses: { total: toCount(0), byCustomer: toCount(0) },
    at: TEST_NOW,
    ...changes,
});

describe("promotions' numbers", () => {
    it.each([0, 101, 2.5])('refuse a rate of %s', (value) => {
        const make = (): number => toPromotionPercent(value);

        expect(make).toThrow(RangeError);
    });

    it.each([1, 100])('take a rate of %i', (value) => {
        const percent = toPromotionPercent(value);

        expect(percent).toBe(value);
    });

    it('match a code without regard to spaces around it or case', () => {
        const text = toPromoCodeText('  Save100 ');

        expect(text).toBe('SAVE100');
    });
});

describe('the kinds of promotion', () => {
    it.each([
        [PromotionKind.PromoCode, false],
        [PromotionKind.RestaurantDeal, true],
        [PromotionKind.Delivery, true],
        [PromotionKind.FirstOrder, true],
        [PromotionKind.SpendAndSave, true],
        [PromotionKind.Campaign, true],
        [PromotionKind.Combo, true],
        [PromotionKind.LoyaltyStamps, false],
    ])('count %s as automatic: %s', (kind, isExpected) => {
        const isAutomatic = isAutomaticKind(kind);

        expect(isAutomatic).toBe(isExpected);
    });

    it('list six automatic kinds', () => {
        expect(AUTOMATIC_KINDS).toHaveLength(6);
    });
});

describe("a promotion's benefit", () => {
    it.each<[string, PromotionBenefit, boolean]>([
        [
            'an amount off',
            { kind: BenefitKind.AmountOff, target: PromotionTarget.Food, amount: toMoney(1) },
            true,
        ],
        [
            'no amount off',
            { kind: BenefitKind.AmountOff, target: PromotionTarget.Food, amount: toMoney(0) },
            false,
        ],
        [
            'a percentage off',
            { kind: BenefitKind.PercentOffFood, percent: toPromotionPercent(10) },
            true,
        ],
        ['free delivery', FREE_DELIVERY, true],
        ['cashback', { kind: BenefitKind.Cashback, percent: toPromotionPercent(5) }, true],
        ['a reward', { kind: BenefitKind.CreditsReward, amount: toMoney(200) }, true],
        ['no reward', { kind: BenefitKind.CreditsReward, amount: toMoney(0) }, false],
        [
            'dishes off',
            {
                kind: BenefitKind.PercentOffDishes,
                menuItemIds: Set([toMenuItemId('dish-1')]),
                percent: toPromotionPercent(10),
            },
            true,
        ],
        [
            'no dishes off',
            {
                kind: BenefitKind.PercentOffDishes,
                menuItemIds: Set<ReturnType<typeof toMenuItemId>>(),
                percent: toPromotionPercent(10),
            },
            false,
        ],
        ['a free dish', FREE_DISH, true],
    ])('is valid for %s: %s', (_case, benefit, isExpected) => {
        const isValid = isBenefitValid(benefit);

        expect(isValid).toBe(isExpected);
    });

    it.each<[string, PromotionBenefit, boolean]>([
        ['free delivery', FREE_DELIVERY, true],
        [
            'an amount off the fee',
            {
                kind: BenefitKind.AmountOff,
                target: PromotionTarget.DeliveryFee,
                amount: toMoney(50),
            },
            true,
        ],
        [
            'an amount off the food',
            { kind: BenefitKind.AmountOff, target: PromotionTarget.Food, amount: toMoney(50) },
            false,
        ],
        [
            'a percentage off the food',
            { kind: BenefitKind.PercentOffFood, percent: toPromotionPercent(10) },
            false,
        ],
    ])('comes off the delivery fee only for %s: %s', (_case, benefit, isExpected) => {
        const isFeeOnly = isDeliveryFeeOnly(benefit);

        expect(isFeeOnly).toBe(isExpected);
    });
});

describe("a promotion's scope", () => {
    it('refuses a limit with no values', () => {
        const make = (): PromotionScope =>
            PromotionScope.create({ restaurants: Set(), categories: null, cities: null });

        expect(make).toThrow(RangeError);
    });

    it.each([
        [
            'another restaurant',
            { restaurants: Set([OTHER_RESTAURANT]) },
            PromotionFailure.WrongRestaurant,
        ],
        ['another category', { categories: Set([Cuisine.Sushi]) }, PromotionFailure.WrongCategory],
        ['another city', { cities: Set([City.Durres]) }, PromotionFailure.WrongCity],
        ['this restaurant', { restaurants: Set([TEST_RESTAURANT]) }, undefined],
        [
            'this category and city',
            { categories: Set([Cuisine.Pizza]), cities: Set([City.Tirana]) },
            undefined,
        ],
    ])('limited to %s gives %s', (_case, limits, expected) => {
        const scope = PromotionScope.create({
            restaurants: null,
            categories: null,
            cities: null,
            ...limits,
        });

        const failure = scope.failureFor(TEST_ORDER);

        expect(failure).toBe(expected);
    });

    it('takes in every place when it has no limits', () => {
        const isIncluded = PromotionScope.everywhere.includes(TEST_ORDER);

        expect(isIncluded).toBe(true);
    });
});

describe('a time-of-day window', () => {
    it('refuses one that ends before it starts', () => {
        const make = (): TimeOfDayWindow => window(14, 13);

        expect(make).toThrow(RangeError);
    });

    it.each([
        ['from its start', 13, 14, true],
        ['not at its end', 12, 13, false],
        ['not before its start', 14, 15, false],
    ])('holds a moment %s, on Tirana time', (_case, fromHour, untilHour, isExpected) => {
        const hours = window(fromHour, untilHour);

        const isIncluded = hours.includes(TEST_NOW);

        expect(isIncluded).toBe(isExpected);
    });
});

describe('a promotion', () => {
    it.each([
        ['no title', (): Promotion => testDeal({ title: ' ' })],
        [
            'an end before its start',
            (): Promotion => testDeal({ startsAt: TEST_NOW, endsAt: TEST_NOW }),
        ],
        ['code terms on a deal', (): Promotion => testDeal({ code: testTerms() })],
        ['a code without terms', (): Promotion => testCode({ code: null })],
        ['a code with hours', (): Promotion => testCode({ timeOfDay: window(9, 17) })],
        ['bad code terms', (): Promotion => testCode({}, { audience: CodeAudience.SentTo })],
        [
            'customers on a code for everyone',
            (): Promotion => testCode({}, { sentTo: Set([TEST_CUSTOMER]) }),
        ],
        [
            'a code that can never be used',
            (): Promotion => testCode({}, { totalUses: toCount(0) }),
        ],
        [
            'a stamp card without stamps',
            (): Promotion => testDeal({ kind: PromotionKind.LoyaltyStamps }),
        ],
        [
            'a stamp card of no stamps',
            (): Promotion =>
                testDeal({ kind: PromotionKind.LoyaltyStamps, stampsNeeded: toCount(0) }),
        ],
        ['stamps on a deal', (): Promotion => testDeal({ stampsNeeded: toCount(5) })],
        [
            'a stamp card for every restaurant',
            (): Promotion =>
                testDeal({
                    kind: PromotionKind.LoyaltyStamps,
                    stampsNeeded: toCount(5),
                    benefit: FREE_DISH,
                }),
        ],
        [
            'a stamp card rewarding an amount off',
            (): Promotion =>
                testDeal({
                    kind: PromotionKind.LoyaltyStamps,
                    scope: ONLY_HERE,
                    stampsNeeded: toCount(5),
                }),
        ],
        ['a free dish on a deal', (): Promotion => testDeal({ benefit: FREE_DISH })],
        [
            'a first-order offer of cashback',
            (): Promotion =>
                testDeal({
                    kind: PromotionKind.FirstOrder,
                    benefit: { kind: BenefitKind.Cashback, percent: toPromotionPercent(5) },
                }),
        ],
        [
            'no amount off',
            (): Promotion =>
                testDeal({
                    benefit: {
                        kind: BenefitKind.AmountOff,
                        target: PromotionTarget.Food,
                        amount: toMoney(0),
                    },
                }),
        ],
    ])('refuses %s', (_case, make) => {
        expect(make).toThrow(RangeError);
    });

    it.each([
        ['free delivery', FREE_DELIVERY],
        [
            'a percentage off',
            { kind: BenefitKind.PercentOffFood, percent: toPromotionPercent(20) },
        ],
        [
            'a fixed amount',
            { kind: BenefitKind.AmountOff, target: PromotionTarget.Food, amount: toMoney(150) },
        ],
    ] as const)('may be a first-order offer of %s', (_case, benefit) => {
        const offer = testDeal({ kind: PromotionKind.FirstOrder, benefit });

        expect(offer.benefit).toBe(benefit);
    });

    it.each([
        ['a free dish', FREE_DISH],
        ['credits', { kind: BenefitKind.CreditsReward, amount: toMoney(300) }],
    ] as const)('may be a stamp card for one restaurant, rewarding %s', (_case, benefit) => {
        const card = testDeal({
            kind: PromotionKind.LoyaltyStamps,
            scope: ONLY_HERE,
            stampsNeeded: toCount(5),
            benefit,
        });

        expect(card.benefit).toBe(benefit);
    });

    it.each([
        ['before its start', TEST_NOW.plus(HOUR), null, PromotionFailure.NotStarted],
        ['at its end', null, TEST_NOW, PromotionFailure.Ended],
        ['from its start', TEST_NOW, null, undefined],
        ['before its end', null, TEST_NOW.plus(HOUR), undefined],
    ])('is ruled out by its dates %s: %s', (_case, startsAt, endsAt, expected) => {
        const deal = testDeal({ startsAt, endsAt });

        const failure = deal.datesFailureAt(TEST_NOW);

        expect(failure).toBe(expected);
    });

    it.each([
        ['within its hours', window(13, 14), true],
        ['outside its hours', window(18, 22), false],
    ])('runs %s: %s', (_case, timeOfDay, isExpected) => {
        const campaign = testDeal({ kind: PromotionKind.Campaign, timeOfDay });

        const isRunning = campaign.isRunningAt(TEST_NOW);

        expect(isRunning).toBe(isExpected);
    });
});

describe('the automatic promotions an order gets', () => {
    it.each([
        ['a running deal', testDeal(), TEST_ORDER, true],
        ['a promo code', testCode(), TEST_ORDER, false],
        ['a stamp card', STAMP_CARD, TEST_ORDER, false],
        ['an ended deal', testDeal({ endsAt: TEST_NOW }), TEST_ORDER, false],
        [
            'a deal elsewhere',
            testDeal({
                scope: PromotionScope.create({
                    restaurants: Set([OTHER_RESTAURANT]),
                    categories: null,
                    cities: null,
                }),
            }),
            TEST_ORDER,
            false,
        ],
        [
            'a member deal, for a customer not a member',
            testDeal({ isMemberOnly: true }),
            TEST_ORDER,
            false,
        ],
        [
            'a member deal, for a member',
            testDeal({ isMemberOnly: true }),
            orderWith({ isMember: true }),
            true,
        ],
        [
            'spend X save Y, below X',
            testDeal({ kind: PromotionKind.SpendAndSave, minimumFoodTotal: toMoney(1001) }),
            TEST_ORDER,
            false,
        ],
        [
            'spend X save Y, at X',
            testDeal({ kind: PromotionKind.SpendAndSave, minimumFoodTotal: toMoney(1000) }),
            TEST_ORDER,
            true,
        ],
        [
            'a first-order offer, for a customer not new',
            testDeal({ kind: PromotionKind.FirstOrder }),
            TEST_ORDER,
            false,
        ],
        [
            'a first-order offer, for a new customer',
            testDeal({ kind: PromotionKind.FirstOrder }),
            orderWith({ isNewCustomer: true }),
            true,
        ],
    ])('include %s: %s', (_case, promotion, order, isExpected) => {
        const isFitting = promotion.fitsAutomatically(order, TEST_NOW);

        expect(isFitting).toBe(isExpected);
    });
});

describe('checking a promo code', () => {
    it('applies a code no condition stops', () => {
        const code = testCode();
        const check = checkOf();

        const result = checkPromoCode(code, check);

        expect(result).toEqual({ isOk: true, value: code });
    });

    it.each([
        [
            'not started',
            testCode({ startsAt: TEST_NOW.plus(HOUR) }),
            checkOf(),
            PromotionFailure.NotStarted,
        ],
        ['ended', testCode({ endsAt: TEST_NOW }), checkOf(), PromotionFailure.Ended],
        [
            'used up',
            testCode({}, { totalUses: toCount(3) }),
            checkOf({ uses: { total: toCount(3), byCustomer: toCount(0) } }),
            PromotionFailure.UsedUp,
        ],
        [
            'used up by the customer',
            testCode({}, { usesPerCustomer: toCount(1) }),
            checkOf({ uses: { total: toCount(1), byCustomer: toCount(1) } }),
            PromotionFailure.CustomerLimitReached,
        ],
        [
            'below its minimum',
            testCode({ minimumFoodTotal: toMoney(1500) }),
            checkOf(),
            PromotionFailure.BelowMinimum,
        ],
        [
            'for another restaurant',
            testCode({
                scope: PromotionScope.create({
                    restaurants: Set([OTHER_RESTAURANT]),
                    categories: null,
                    cities: null,
                }),
            }),
            checkOf(),
            PromotionFailure.WrongRestaurant,
        ],
        [
            'for another category',
            testCode({
                scope: PromotionScope.create({
                    restaurants: null,
                    categories: Set([Cuisine.Sushi]),
                    cities: null,
                }),
            }),
            checkOf(),
            PromotionFailure.WrongCategory,
        ],
        [
            'for another city',
            testCode({
                scope: PromotionScope.create({
                    restaurants: null,
                    categories: null,
                    cities: Set([City.Vlore]),
                }),
            }),
            checkOf(),
            PromotionFailure.WrongCity,
        ],
        [
            'for new customers only',
            testCode({}, { audience: CodeAudience.NewCustomers }),
            checkOf(),
            PromotionFailure.NewCustomersOnly,
        ],
        [
            'sent to others',
            testCode(
                {},
                { audience: CodeAudience.SentTo, sentTo: Set([toCustomerId('customer-9')]) },
            ),
            checkOf(),
            PromotionFailure.NotForCustomer,
        ],
        [
            'for members only',
            testCode({ isMemberOnly: true }),
            checkOf(),
            PromotionFailure.MembersOnly,
        ],
    ])('refuses a code %s, naming the condition', (_case, code, check, expected) => {
        const result = checkPromoCode(code, check);

        expect(result).toEqual({ isOk: false, code: expected });
    });

    it.each([
        [
            'a new customer',
            CodeAudience.NewCustomers,
            Set<ReturnType<typeof toCustomerId>>(),
            orderWith({ isNewCustomer: true }),
        ],
        ['a customer it was sent to', CodeAudience.SentTo, Set([TEST_CUSTOMER]), TEST_ORDER],
    ])('applies a code for %s', (_case, audience, sentTo, order) => {
        const code = testCode({}, { audience, sentTo });
        const check = checkOf({ order });

        const result = checkPromoCode(code, check);

        expect(result.isOk).toBe(true);
    });

    it('names the first condition that stops it, in the order FND-71 lists them', () => {
        const code = testCode({ endsAt: TEST_NOW, minimumFoodTotal: toMoney(5000) });
        const check = checkOf();

        const result = checkPromoCode(code, check);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.Ended });
    });

    it('applies a member-only code for a member', () => {
        const code = testCode({ isMemberOnly: true });
        const order = orderWith({ isMember: true });
        const check = checkOf({ order });

        const result = checkPromoCode(code, check);

        expect(result.isOk).toBe(true);
    });

    it('refuses to check a promotion that is not a code', () => {
        const deal = testDeal();
        const check = checkOf();

        const run = (): unknown => checkPromoCode(deal, check);

        expect(run).toThrow(RangeError);
    });

    it('finds no limit reached below the limits', () => {
        const terms = testTerms({ totalUses: toCount(2), usesPerCustomer: toCount(2) });

        const failure = usesFailureOf(terms, { total: toCount(1), byCustomer: toCount(1) });

        expect(failure).toBeUndefined();
    });
});

describe("a restaurant's offers", () => {
    it('gives each promotion at it with who gets it and whether delivery is free', () => {
        const promotions = List([
            testDeal({ kind: PromotionKind.Delivery, benefit: FREE_DELIVERY }),
            testDeal({ isMemberOnly: true }),
            testDeal({ kind: PromotionKind.FirstOrder }),
        ]);

        const offers = placeOffersOf(promotions, TEST_ORDER, TEST_NOW);

        expect(offers).toEqual([
            { isMemberOnly: false, isNewCustomersOnly: false, isFreeDelivery: true },
            { isMemberOnly: true, isNewCustomersOnly: false, isFreeDelivery: false },
            { isMemberOnly: false, isNewCustomersOnly: true, isFreeDelivery: false },
        ]);
    });

    it('leaves out codes, stamp cards, ended promotions, and those elsewhere', () => {
        const elsewhere = PromotionScope.create({
            restaurants: Set([OTHER_RESTAURANT]),
            categories: null,
            cities: null,
        });
        const stampCard = testDeal({
            kind: PromotionKind.LoyaltyStamps,
            stampsNeeded: toCount(5),
            scope: ONLY_HERE,
            benefit: { kind: BenefitKind.CreditsReward, amount: toMoney(200) },
        });
        const promotions = List([
            testCode(),
            stampCard,
            testDeal({ endsAt: TEST_NOW }),
            testDeal({ scope: elsewhere }),
        ]);

        const offers = placeOffersOf(promotions, TEST_ORDER, TEST_NOW);

        expect(offers).toEqual([]);
    });
});

describe('stacking promotions in the order FND-100 sets', () => {
    const dish = toMenuItemId('dish-1');
    const otherPlace = toRestaurantId('other-place');
    const part = (restaurantId: RestaurantId, food: number, dishTotal = 0): IStackPart => ({
        place: { ...TEST_ORDER, restaurantId },
        foodTotal: toMoney(food),
        dishTotals: new Map([[dish, toMoney(dishTotal)]]),
        dishPrices: new Map([[dish, toMoney(dishTotal)]]),
    });
    const prices: IStackPrices = {
        parts: [part(TEST_ORDER.restaurantId, 1000, 450)],
        deliveryBase: toMoney(150),
        deliverySurcharges: toMoney(0),
    };
    const off = (
        id: string,
        amount: number,
        kind: PromotionKind = PromotionKind.SpendAndSave,
    ): Promotion =>
        testDeal({
            id: toPromotionId(id),
            kind,
            benefit: {
                kind: BenefitKind.AmountOff,
                target: PromotionTarget.Food,
                amount: toMoney(amount),
            },
        });

    it('applies item deals, then order deals, then the code, each on what is left', () => {
        const order = off('order-deal', 300);
        const combo = off('combo', 600, PromotionKind.Combo);
        const code = testCode({
            benefit: {
                kind: BenefitKind.AmountOff,
                target: PromotionTarget.Food,
                amount: toMoney(500),
            },
        });
        const automatic = List([order, combo]);

        const stack = stackPromotions(prices, automatic, code);

        const applied = stack.discounts.map((discount) => [
            discount.promotion.id,
            discount.amount,
        ]);
        const appliedList = applied.toArray();
        expect(appliedList).toEqual([
            ['combo', 600],
            ['order-deal', 300],
            ['code-1', 100],
        ]);
        expect(stack.foodLeft).toBe(0);
    });

    it('lowers only the delivery fee with delivery discounts, never below 0', () => {
        const cheaper = testDeal({
            id: toPromotionId('cheaper'),
            kind: PromotionKind.Delivery,
            benefit: {
                kind: BenefitKind.AmountOff,
                target: PromotionTarget.DeliveryFee,
                amount: toMoney(100),
            },
        });
        const free = testDeal({
            id: toPromotionId('free'),
            kind: PromotionKind.Delivery,
            benefit: FREE_DELIVERY,
        });
        const automatic = List([cheaper, free]);

        const stack = stackPromotions(prices, automatic, null);

        const applied = stack.discounts.map((discount) => [discount.target, discount.amount]);
        const appliedList = applied.toArray();
        expect(appliedList).toEqual([
            [PromotionTarget.DeliveryFee, 100],
            [PromotionTarget.DeliveryFee, 50],
        ]);
        expect(stack.deliveryLeft).toBe(0);
        expect(stack.foodLeft).toBe(1000);
    });

    it('prices percentages to the nearest 10 ALL, and leaves out cashback (U187)', () => {
        const percent = testDeal({
            id: toPromotionId('percent'),
            benefit: {
                kind: BenefitKind.PercentOffDishes,
                menuItemIds: Set([dish]),
                percent: toPromotionPercent(10),
            },
        });
        const food = testDeal({
            id: toPromotionId('food'),
            kind: PromotionKind.SpendAndSave,
            benefit: { kind: BenefitKind.PercentOffFood, percent: toPromotionPercent(15) },
        });
        const cashback = testDeal({
            id: toPromotionId('cashback'),
            benefit: { kind: BenefitKind.Cashback, percent: toPromotionPercent(5) },
        });
        const automatic = List([percent, food, cashback]);

        const stack = stackPromotions(prices, automatic, null);

        const amounts = stack.discounts.map((discount) => discount.amount).toArray();
        expect(amounts).toEqual([50, 140]);
        expect(stack.foodLeft).toBe(810);
    });

    it("applies a promotion limited to some restaurants only to their parts' food (U188)", () => {
        const limited = testDeal({
            id: toPromotionId('limited'),
            scope: PromotionScope.create({
                restaurants: Set([otherPlace]),
                categories: null,
                cities: null,
            }),
            benefit: { kind: BenefitKind.PercentOffFood, percent: toPromotionPercent(50) },
        });
        const combined: IStackPrices = {
            ...prices,
            parts: [part(TEST_ORDER.restaurantId, 1000), part(otherPlace, 300)],
            deliverySurcharges: toMoney(100),
        };

        const automatic = List([limited]);
        const stack = stackPromotions(combined, automatic, null);

        const amounts = stack.discounts.map((discount) => discount.amount).toArray();
        expect(amounts).toEqual([150]);
        const partsLeft = stack.partsLeft.toArray();
        expect(partsLeft).toEqual([1000, 150]);
    });

    it('takes only the base fee off with free delivery, keeping the surcharges (U186)', () => {
        const free = testDeal({
            id: toPromotionId('free'),
            kind: PromotionKind.Delivery,
            benefit: FREE_DELIVERY,
        });
        const combined: IStackPrices = { ...prices, deliverySurcharges: toMoney(200) };

        const automatic = List([free]);
        const stack = stackPromotions(combined, automatic, null);

        expect([stack.baseLeft, stack.deliveryLeft]).toEqual([0, 200]);
    });

    it('leaves out a discount once nothing is left to take it off', () => {
        const big = off('big', 2000);
        const more = off('more', 100);
        const automatic = List([big, more]);

        const stack = stackPromotions(prices, automatic, null);

        const amounts = stack.discounts.map((discount) => discount.amount).toArray();
        expect(amounts).toEqual([1000]);
    });
});

describe('a stamp card', () => {
    it.each([
        [0, 5, 1, false],
        [3, 5, 4, false],
        [4, 5, 0, true],
    ])(
        'with %i of %i stamps has %i after one more, earning the reward: %s',
        (stamps, needed, expected, isEarned) => {
            const [had, cardNeeds] = [toCount(stamps), toCount(needed)];

            const stamped = addStamp(had, cardNeeds);

            expect(stamped).toEqual({ stamps: expected, isRewardEarned: isEarned });
        },
    );
});
