import { List, Set } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { OrderFailure } from '../../domain/orders/order-failure';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toCardId } from '../../domain/payments/card-id';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionKind } from '../../domain/promotions/promotion-kind';
import { PromotionScope } from '../../domain/promotions/promotion-scope';
import { testDeal } from '../../domain/promotions/promotions.testing';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import { toStampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OptionId } from '../../domain/restaurants/option-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { StubSignedIn } from '../credits/signed-in.testing';
import { FakePromotionsApi } from '../promotions/fake-promotions-api';
import { STAMP_REWARDS_STORE } from '../promotions/promotions-stores';
import { SAMPLE_PROMOTIONS, SamplePromotionId } from '../promotions/sample-promotions';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { ITestCheckoutOf } from './checkout.testing';
import { checkoutOver } from './checkout.testing';
import { FRIES, testDeliveries } from './delivery-parts.testing';
import { QOFTE, signIn } from './orders.testing';
import { PromotionsOrderPromotions } from './promotions-order-promotions';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const { KodraBurgerCo, ZgaraEAgimit } = SampleRestaurantId;
const ONION_RINGS = toMenuItemId('kodra-onion-rings');
const TAVE_KOSI = toMenuItemId('agimi-tave-kosi');
const CLASSIC_BURGER = toMenuItemId('kodra-classic-burger');
const MEDIUM = toOptionId('cooking-medium');
const SWEET_POTATO_FRIES = toOptionId('side-sweet-potato-fries');
const CHEESE = toOptionId('add-on-cheese');
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: toCardId('card-1') };
const AFTER_ANSWER = Duration.ofSeconds(46);
const AN_HOUR = Duration.ofMinutes(60);
const SETTLING_TURNS = 30;
const OPENED: ITestFreeDish[] = [];

afterEach(async () => {
    const closing = OPENED.splice(0).map((test) => test.backend.close());
    await Promise.all(closing);
});

/** A stamp card of a restaurant whose one stamp earns a dish. */
const stampCard = (id: string, restaurantId: RestaurantId, menuItemId: MenuItemId): Promotion =>
    testDeal({
        id: toPromotionId(id),
        kind: PromotionKind.LoyaltyStamps,
        title: 'Free dish',
        stampsNeeded: toCount(1),
        scope: PromotionScope.create({
            restaurants: Set([restaurantId]),
            categories: null,
            cities: null,
        }),
        benefit: { kind: BenefitKind.FreeDish, menuItemId },
    });

type ITestFreeDish = ITestCheckoutOf<PromotionsOrderPromotions>;

/** Lets every queued step of the fakes, and the storage under them, finish. */
async function settle(): Promise<void> {
    for (let turn = 0; turn < SETTLING_TURNS; turn += 1) {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
    }
}

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

/** Kodra's and Zgara's test stamp cards, each of whose one stamp earns a dish with no options. */
const TEST_STAMP_CARDS = List([
    stampCard('kodra-stamps', KodraBurgerCo, ONION_RINGS),
    stampCard('zgara-stamps', ZgaraEAgimit, TAVE_KOSI),
]);
/** Enough deliveries to complete any sample stamp card once. */
const DELIVERIES_FOR_A_CARD = 5;

/**
 * Checkout over the Promotions fake, the demo customer signed in with a free dish earned from a
 * restaurant's stamp card, completed by as many delivered orders as it takes.
 */
async function withReward(
    restaurantId: RestaurantId = KodraBurgerCo,
    promotions: List<Promotion> = TEST_STAMP_CARDS,
): Promise<{
    readonly test: ITestFreeDish;
    readonly rewardId: StampRewardId;
}> {
    const deliveries = testDeliveries();
    const granted = succeed(null as never);
    const fake = new FakePromotionsApi({
        backend: deliveries.backend,
        signedIn: new StubSignedIn(),
        clock: deliveries.clock,
        random: new FixedRandomSource([0.25, 0.5, 0.75]),
        grants: { grant: (): Promise<typeof granted> => Promise.resolve(granted) },
        promotions,
    });
    const seam = new PromotionsOrderPromotions(fake);
    const test = checkoutOver(deliveries, seam);
    OPENED.push(test);
    await signIn(test);
    const store = test.backend.store(STAMP_REWARDS_STORE);
    for (let count = 0; count < DELIVERIES_FOR_A_CARD; count += 1) {
        await fake.recordDelivered({
            orderId: toOrderId(`delivered-${count}`),
            customerId: DEMO_CUSTOMER_ID,
            restaurantIds: [restaurantId],
        });
    }
    const rewards = await store.getAll();
    return { test, rewardId: toStampRewardId(rewards[0]!.id) };
}

/** Fries from Kodra Burger Co., paid by card, claiming a reward. */
function friesClaiming(
    rewardId: StampRewardId | null,
    fields: Partial<IPlaceCheckoutRequest> = {},
    optionIds: readonly OptionId[] = [],
): IPlaceCheckoutRequest {
    const freeDishReward = rewardId === null ? null : { rewardId, optionIds };
    return {
        parts: [{ restaurantId: KodraBurgerCo, items: [FRIES] }],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
        payment: CARD,
        idempotencyKey: toIdempotencyKey('free-dish-1'),
        freeDishReward,
        ...fields,
    };
}

/** The order a reward was had by, as stored. */
async function usedBy(test: ITestFreeDish, rewardId: StampRewardId): Promise<string | null> {
    const stored = await test.backend.store(STAMP_REWARDS_STORE).get(rewardId);
    return stored?.usedByOrderId ?? null;
}

/** Places fries claiming a reward. */
function placedClaiming(test: ITestFreeDish, rewardId: StampRewardId): Promise<IOrderReceipt> {
    const request = friesClaiming(rewardId);
    return placed(test, request);
}

async function placed(
    test: ITestFreeDish,
    request: IPlaceCheckoutRequest,
): Promise<IOrderReceipt> {
    const result = await test.checkout.placeOrder(request);
    return valueOf(result);
}

describe('a free dish claimed at checkout (U189)', () => {
    it('adds the dish to its restaurant at 0 ALL', async () => {
        const { test, rewardId } = await withReward();

        const request = friesClaiming(rewardId);
        const result = await test.checkout.quote(request);

        const quote = valueOf(result);
        const dishes = quote.lines.map((line) => [line.menuItemId, line.price]).toArray();
        const discounts = quote.priceParts.discounts.map((each) => each.amount).toArray();
        expect(dishes).toEqual([
            [toMenuItemId('kodra-fries'), 250],
            [ONION_RINGS, 300],
        ]);
        expect(discounts).toEqual([300]);
        expect(quote.priceParts.foodTotal).toBe(550);
    });

    it('is had by the order once it is placed, once however often it is sent', async () => {
        const { test, rewardId } = await withReward();
        const request = friesClaiming(rewardId);

        const first = await placed(test, request);
        const again = await placed(test, request);

        const orderId = await usedBy(test, rewardId);
        expect(again.bill.orderId).toBe(first.bill.orderId);
        expect(orderId).toBe(first.bill.orderId);
    });

    it('cannot be claimed on another order once had', async () => {
        const { test, rewardId } = await withReward();
        await placedClaiming(test, rewardId);
        const other = friesClaiming(rewardId, { idempotencyKey: toIdempotencyKey('free-dish-2') });

        const result = await test.checkout.placeOrder(other);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.RewardUsed });
    });

    it('is refused on an order not from its restaurant', async () => {
        const { test, rewardId } = await withReward();
        const zgara = friesClaiming(rewardId, {
            parts: [{ restaurantId: ZgaraEAgimit, items: [QOFTE] }],
        });

        const result = await test.checkout.quote(zgara);

        expect(result).toEqual({ isOk: false, code: PromotionFailure.RewardWrongRestaurant });
    });

    it('comes back when the customer cancels before the restaurant accepts', async () => {
        const { test, rewardId } = await withReward();
        const receipt = await placedClaiming(test, rewardId);

        await test.orders.cancelOrder(receipt.bill.orderId);
        await settle();

        const orderId = await usedBy(test, rewardId);
        expect(orderId).toBeNull();
    });

    it('comes back when the restaurant declines', async () => {
        const { test, rewardId } = await withReward(ZgaraEAgimit);
        const zgara = friesClaiming(rewardId, {
            parts: [{ restaurantId: ZgaraEAgimit, items: [QOFTE] }],
        });
        await placed(test, zgara);
        const answered = test.clock.now().plus(AFTER_ANSWER);

        test.scheduler.advanceTo(answered);
        await settle();

        const orderId = await usedBy(test, rewardId);
        expect(orderId).toBeNull();
    });

    it('stays had once the order is delivered', async () => {
        const { test, rewardId } = await withReward();
        const receipt = await placedClaiming(test, rewardId);
        test.clock.advanceBy(AN_HOUR);

        await test.checkout.start();
        const read = await test.checkout.receipt(receipt.bill.orderId);

        const orderId = await usedBy(test, rewardId);
        const discounts = valueOf(read).priceParts.discounts.map((each) => each.amount);
        expect(orderId).toBe(receipt.bill.orderId);
        const amounts = discounts.toArray();
        expect(amounts).toEqual([300]);
    });
});

describe("the sample Kodra stamp card's classic burger (U214)", () => {
    it('is claimed with its required choices, its options that cost extra paid', async () => {
        const { test, rewardId } = await withReward(KodraBurgerCo, SAMPLE_PROMOTIONS);
        const options = [MEDIUM, SWEET_POTATO_FRIES, CHEESE];
        const request = friesClaiming(rewardId, {}, options);

        const result = await test.checkout.quote(request);

        const quote = valueOf(result);
        const burger = quote.lines.find((line) => line.menuItemId === CLASSIC_BURGER);
        const burgerPrice = burger?.linePrice();
        const food = quote.priceParts.foodAfterPromotions();
        const fromCard = quote.priceParts.discounts.filter(
            (each) => each.promotionId === SamplePromotionId.KodraStampCard,
        );
        const amounts = fromCard.map((each) => each.amount).toArray();
        expect(burgerPrice).toBe(870);
        expect(amounts).toEqual([650]);
        expect(food).toBe(470);
    });

    it('is had by the order placed with it', async () => {
        const { test, rewardId } = await withReward(KodraBurgerCo, SAMPLE_PROMOTIONS);
        const request = friesClaiming(rewardId, {}, [MEDIUM, SWEET_POTATO_FRIES]);

        const receipt = await placed(test, request);

        const orderId = await usedBy(test, rewardId);
        expect(orderId).toBe(receipt.bill.orderId);
    });

    it('is refused without its required choices, as any line would be', async () => {
        const { test, rewardId } = await withReward(KodraBurgerCo, SAMPLE_PROMOTIONS);
        const request = friesClaiming(rewardId, {}, [MEDIUM]);

        const result = await test.checkout.quote(request);

        expect(result).toEqual({ isOk: false, code: OrderFailure.ItemUnavailable });
    });
});
