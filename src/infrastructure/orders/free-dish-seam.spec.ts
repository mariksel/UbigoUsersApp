import { List, Set } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import {
    MANUAL_CLOCK_START,
    ManualClock,
} from '../../application-core/system/time/manual-clock.testing';
import { OrderLine } from '../../domain/orders/order-line';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { FREE_DISH_VALIDITY } from '../../domain/promotions/free-dish-reward';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { PromotionScope } from '../../domain/promotions/promotion-scope';
import { testDeal } from '../../domain/promotions/promotions.testing';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import { toStampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { OTHER_CUSTOMER_ID, StubSignedIn, TEST_CUSTOMER_ID } from '../credits/signed-in.testing';
import type { IOrderPromotionsRequest } from './order-promotions';
import { PromotionsOrderPromotions } from './promotions-order-promotions';
import { DEMO_HOME_ADDRESS } from './sample-orders';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakePromotionsApi } from '../promotions/fake-promotions-api';
import { STAMP_REWARDS_STORE } from '../promotions/promotions-stores';

const { KodraBurgerCo, ByrektoreLulja } = SampleRestaurantId;
const BURGER = toMenuItemId('kodra-classic-burger');
const FRIES = toMenuItemId('kodra-fries');
const ORDER_ID = toOrderId('order-1');
const OTHER_ORDER_ID = toOrderId('order-2');
const ONE_SECOND = Duration.ofSeconds(1);
const KEY = toIdempotencyKey('k-1');
const NO_SUCH_REWARD = toStampRewardId('no-such-reward');
const OPENED: IndexedDbFakeBackendData[] = [];

/** Kodra Burger Co.'s stamp card: one delivered order earns a classic burger. */
const STAMP_CARD = testDeal({
    id: toPromotionId('kodra-stamps'),
    kind: PromotionKind.LoyaltyStamps,
    title: 'Free classic burger',
    stampsNeeded: toCount(1),
    scope: PromotionScope.create({
        restaurants: Set([KodraBurgerCo]),
        categories: null,
        cities: null,
    }),
    benefit: { kind: BenefitKind.FreeDish, menuItemId: BURGER },
});

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

interface ITestRewards {
    readonly fake: FakePromotionsApi;
    readonly seam: PromotionsOrderPromotions;
    readonly clock: ManualClock;
    readonly backend: IndexedDbFakeBackendData;
}

function rewards(): ITestRewards {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const clock = new ManualClock();
    const granted = succeed(null as never);
    const fake = new FakePromotionsApi({
        backend,
        signedIn: new StubSignedIn(),
        clock,
        random: new FixedRandomSource([0.1, 0.3, 0.5, 0.7, 0.9]),
        grants: { grant: (): Promise<typeof granted> => Promise.resolve(granted) },
        promotions: List([STAMP_CARD]),
    });
    return { fake, seam: new PromotionsOrderPromotions(fake), clock, backend };
}

/** Earns the test customer a free burger now, and gives its ID. */
async function earned(test: ITestRewards): Promise<StampRewardId> {
    const delivered = toOrderId('delivered-1');
    await test.fake.recordDelivered({
        orderId: delivered,
        customerId: TEST_CUSTOMER_ID,
        restaurantIds: [KodraBurgerCo],
    });
    const all = await test.backend.store(STAMP_REWARDS_STORE).getAll();
    return toStampRewardId(all[0]!.id);
}

/** One of a dish from a sample restaurant's menu. */
function lineOf(restaurantId: RestaurantId, menuItemId: MenuItemId): OrderLine {
    const item = sampleRestaurant(restaurantId)!.menu.item(menuItemId)!;
    return OrderLine.create({
        menuItemId,
        name: item.name,
        price: item.price,
        options: List(),
        quantity: toCount(1),
        isAgeRestricted: false,
    });
}

/** An order of fries and the free burger from Kodra, as the promotions read it. */
function friesAndBurger(
    freeDishReward: StampRewardId | null,
    restaurantId: RestaurantId = KodraBurgerCo,
): IOrderPromotionsRequest {
    const items = restaurantId === KodraBurgerCo ? [FRIES, BURGER] : [];
    const lines = items.map((item) => lineOf(restaurantId, item));
    return {
        customerId: TEST_CUSTOMER_ID,
        parts: [{ restaurant: sampleRestaurant(restaurantId)!.restaurant, lines: List(lines) }],
        deliveryFee: DeliveryFee.none(),
        deliveryAddress: DEMO_HOME_ADDRESS,
        promoCode: null,
        freeDishReward,
        isMember: false,
        earlierOrderCount: toCount(3),
        at: MANUAL_CLOCK_START,
    };
}

/** Has an order of fries and the burger claim a reward as it is placed. */
function redeemed(
    test: ITestRewards,
    rewardId: StampRewardId,
    orderId: OrderId = ORDER_ID,
): Promise<Result<null, `${string}.${string}`>> {
    const request = friesAndBurger(rewardId);
    return test.seam.redeem(request, orderId, KEY);
}

/** The discounts on an order of fries and the burger, claiming a reward or none. */
function discountsOn(
    test: ITestRewards,
    rewardId: StampRewardId | null,
    placedOrderId: OrderId | null = null,
    restaurantId: RestaurantId = KodraBurgerCo,
): Promise<Result<readonly IPriceDiscount[], `${string}.${string}`>> {
    const request = friesAndBurger(rewardId, restaurantId);
    return test.seam.discountsFor(request, placedOrderId);
}

describe('a free-dish stamp reward earned (U189)', () => {
    it('is kept with when it was earned, to claim on the card', async () => {
        const test = rewards();
        const rewardId = await earned(test);

        const read = await test.fake.customerPromotions();

        const card = read.isOk ? read.value.stampCards.first() : undefined;
        const dish = card?.freeDishes.first();
        expect(card?.freeDishesEarned).toBe(1);
        expect(dish).toMatchObject({
            id: rewardId,
            customerId: TEST_CUSTOMER_ID,
            restaurantId: KodraBurgerCo,
            menuItemId: BURGER,
            usedByOrderId: null,
        });
        expect(dish?.earnedAt).toEqual(MANUAL_CLOCK_START);
    });

    it('is no longer on the card 30 days after it was earned', async () => {
        const test = rewards();
        await earned(test);
        test.clock.advanceBy(FREE_DISH_VALIDITY);

        const read = await test.fake.customerPromotions();

        const card = read.isOk ? read.value.stampCards.first() : undefined;
        expect(card?.freeDishesEarned).toBe(0);
        expect(card?.freeDishes.size).toBe(0);
    });

    it('lists the soonest to expire first', async () => {
        const test = rewards();
        const first = await earned(test);
        test.clock.advanceBy(ONE_SECOND);
        await test.fake.recordDelivered({
            orderId: toOrderId('delivered-2'),
            customerId: TEST_CUSTOMER_ID,
            restaurantIds: [KodraBurgerCo],
        });

        const read = await test.fake.customerPromotions();

        const dishes = read.isOk ? read.value.stampCards.first()?.freeDishes : undefined;
        expect(dishes?.size).toBe(2);
        expect(dishes?.first()?.id).toBe(first);
    });
});

/** A way of claiming a reward, in a test's own setting. */
type Claiming = (test: ITestRewards, rewardId: StampRewardId) => Promise<unknown>;

describe('claiming a free dish at checkout (U189)', () => {
    it('gives the dish and its restaurant, to add to the order', async () => {
        const test = rewards();
        const rewardId = await earned(test);

        const claimed = await test.seam.freeDishToClaim(
            TEST_CUSTOMER_ID,
            rewardId,
            [KodraBurgerCo],
            null,
        );

        const expected = succeed({ restaurantId: KodraBurgerCo, menuItemId: BURGER });
        expect(claimed).toEqual(expected);
    });

    it('takes the price of one dish off, at 0 ALL', async () => {
        const test = rewards();
        const rewardId = await earned(test);

        const discounts = await discountsOn(test, rewardId);

        const found = discounts.isOk ? discounts.value : [];
        expect(found).toEqual([
            {
                promotionId: STAMP_CARD.id,
                name: 'Free classic burger',
                promoCode: null,
                target: 'food',
                amount: 650,
            },
        ]);
    });

    it.each<[string, Claiming]>([
        [
            PromotionFailure.RewardNotFound,
            (test): Promise<unknown> =>
                test.seam.freeDishToClaim(TEST_CUSTOMER_ID, NO_SUCH_REWARD, [], null),
        ],
        [
            PromotionFailure.RewardNotFound,
            (test, id): Promise<unknown> =>
                test.seam.freeDishToClaim(OTHER_CUSTOMER_ID, id, [KodraBurgerCo], null),
        ],
        [
            PromotionFailure.RewardWrongRestaurant,
            (test, id): Promise<unknown> => discountsOn(test, id, null, ByrektoreLulja),
        ],
        [
            PromotionFailure.RewardExpired,
            (test, id): Promise<unknown> => {
                test.clock.advanceBy(FREE_DISH_VALIDITY);
                return discountsOn(test, id);
            },
        ],
        [
            PromotionFailure.RewardUsed,
            async (test, id): Promise<unknown> => {
                await redeemed(test, id);
                return discountsOn(test, id, OTHER_ORDER_ID);
            },
        ],
    ])('is refused as %s', async (code, claim) => {
        const test = rewards();
        const rewardId = await earned(test);

        const result = await claim(test, rewardId);

        expect(result).toEqual({ isOk: false, code });
    });
});

describe('a free dish had by an order (U189)', () => {
    it('stays on the order as it is priced again, even after 30 days', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        await redeemed(test, rewardId);
        test.clock.advanceBy(FREE_DISH_VALIDITY);

        const discounts = await discountsOn(test, null, ORDER_ID);

        const amounts = discounts.isOk ? discounts.value.map((each) => each.amount) : [];
        expect(amounts).toEqual([650]);
    });

    it('is had once, however often the same order claims it', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        const request = friesAndBurger(rewardId);

        const first = await test.seam.redeem(request, ORDER_ID, KEY);
        const again = await test.seam.redeem(request, ORDER_ID, KEY);

        const stored = await test.backend.store(STAMP_REWARDS_STORE).get(rewardId);
        expect([first, again]).toEqual([succeed(null), succeed(null)]);
        expect(stored?.usedByOrderId).toBe(ORDER_ID);
    });

    it('is not had when the code with it is refused', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        const request = { ...friesAndBurger(rewardId), promoCode: 'NO-SUCH-CODE' };

        const result = await test.seam.redeem(request, ORDER_ID, KEY);

        const stored = await test.backend.store(STAMP_REWARDS_STORE).get(rewardId);
        expect(result).toEqual({ isOk: false, code: PromotionFailure.CodeUnknown });
        expect(stored?.usedByOrderId).toBeNull();
    });

    it('can be claimed again once given back', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        await redeemed(test, rewardId);

        await test.seam.releaseReward(ORDER_ID);
        await test.seam.releaseReward(ORDER_ID);

        const claimed = await test.seam.freeDishToClaim(
            TEST_CUSTOMER_ID,
            rewardId,
            [KodraBurgerCo],
            OTHER_ORDER_ID,
        );
        expect(claimed.isOk).toBe(true);
    });

    it('is shared over the lines of its dish for refunds (U201)', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        await redeemed(test, rewardId);

        const placed = friesAndBurger(null);
        const deals = await test.seam.itemDealsOnLines(placed, ORDER_ID);

        expect(deals).toEqual([[0, 650]]);
    });

    it('puts nothing on the lines of an order whose claim is refused', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        test.clock.advanceBy(FREE_DISH_VALIDITY);
        const request = friesAndBurger(rewardId);

        const deals = await test.seam.itemDealsOnLines(request, null);

        expect(deals).toEqual([[0, 0]]);
    });

    it('takes nothing off once its dish is off the order', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        await redeemed(test, rewardId);
        const request = friesAndBurger(null);
        const withoutBurger = {
            ...request,
            parts: request.parts.map((part) => ({ ...part, lines: part.lines.take(1) })),
        };

        const discounts = await test.seam.discountsFor(withoutBurger, ORDER_ID);

        const none = succeed([]);
        expect(discounts).toEqual(none);
    });
});

describe('the money a free dish is worth', () => {
    it('is the price of one, not every unit of the dish', async () => {
        const test = rewards();
        const rewardId = await earned(test);
        const request = friesAndBurger(rewardId);
        const another = lineOf(KodraBurgerCo, BURGER);
        const twoBurgers = {
            ...request,
            parts: request.parts.map((part) => ({ ...part, lines: part.lines.push(another) })),
        };

        const discounts = await test.seam.discountsFor(twoBurgers, null);

        const amounts = discounts.isOk ? discounts.value.map((each) => each.amount) : [];
        expect(amounts).toEqual([toMoney(650)]);
    });
});
