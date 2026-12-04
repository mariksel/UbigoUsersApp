import { List, Set } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import type { IAddToDeliveryRequest } from '../../application-core/orders/delivery-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toCardId } from '../../domain/payments/card-id';
import type { Promotion } from '../../domain/promotions/promotion';
import { toPromotionPercent } from '../../domain/promotions/numbers';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionScope } from '../../domain/promotions/promotion-scope';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { testCode, testDeal } from '../../domain/promotions/promotions.testing';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import { StubSignedIn } from '../credits/signed-in.testing';
import { FakePromotionsApi } from '../promotions/fake-promotions-api';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { tirane } from './arrangements.testing';
import type { ITestCheckoutOf } from './checkout.testing';
import { checkoutOver } from './checkout.testing';
import { FRIES, testDeliveries } from './delivery-parts.testing';
import { BYREK, signIn } from './orders.testing';
import { PromotionsOrderPromotions } from './promotions-order-promotions';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;
const PETULLA = { ...BYREK, menuItemId: toMenuItemId('lulja-petulla') };
const CARD = { method: PaymentMethod.Card, cardId: toCardId('card-1') } as const;
const AT_ONE = tirane(13);
const AT_ONE_O_TWO = tirane(13, 2);
const AT_THREE = tirane(15);
const SETTLING_TURNS = 30;
const TWENTY_PERCENT = toPromotionPercent(20);
const OPENED: ITestDeals[] = [];

type ITestDeals = ITestCheckoutOf<PromotionsOrderPromotions>;

afterEach(async () => {
    const closing = OPENED.splice(0).map((test) => test.backend.close());
    await Promise.all(closing);
});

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

/** Where a promotion applies: one restaurant only. */
const atOnly = (restaurantId: RestaurantId): PromotionScope =>
    PromotionScope.create({ restaurants: Set([restaurantId]), categories: null, cities: null });

/** Kodra Burger Co.'s own automatic deal: 50 ALL off the food there. */
const KODRA_DEAL = testDeal({
    id: toPromotionId('kodra-50'),
    title: 'Kodra 50 off',
    scope: atOnly(KodraBurgerCo),
    benefit: { kind: BenefitKind.AmountOff, target: PromotionTarget.Food, amount: toMoney(50) },
});

/** The code SAVE100, 20% off the food at Byrektore Lulja only. */
const LULJA_CODE = testCode({
    scope: atOnly(ByrektoreLulja),
    benefit: { kind: BenefitKind.PercentOffFood, percent: TWENTY_PERCENT },
});

/**
 * An order of a byrek and a petulla (350 ALL) from Byrektore Lulja, placed by card at 13:00
 * with the code SAVE100, over the Promotions fake holding the promotions given.
 */
async function placedWithCode(promotions: List<Promotion>): Promise<{
    readonly test: ITestDeals;
    readonly placed: IOrderReceipt;
}> {
    const deliveries = testDeliveries(undefined, AT_ONE);
    const granted = succeed(null as never);
    const fake = new FakePromotionsApi({
        backend: deliveries.backend,
        signedIn: new StubSignedIn(),
        clock: deliveries.clock,
        random: new FixedRandomSource([0.25, 0.5, 0.75]),
        grants: { grant: (): Promise<typeof granted> => Promise.resolve(granted) },
        promotions,
    });
    const orderPromotions = new PromotionsOrderPromotions(fake);
    const test = checkoutOver(deliveries, orderPromotions);
    OPENED.push(test);
    await signIn(test);
    const result = await test.checkout.placeOrder({
        parts: [{ restaurantId: ByrektoreLulja, items: [BYREK, PETULLA] }],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: 'SAVE100',
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
        payment: CARD,
        idempotencyKey: toIdempotencyKey('order-1'),
    });
    return { test, placed: valueOf(result) };
}

/** Adds fries (250 ALL) from Kodra Burger Co. at 13:02, and lets the money settle. */
async function addFries(test: ITestDeals, placed: IOrderReceipt): Promise<IOrderReceipt> {
    test.clock.setTo(AT_ONE_O_TWO);
    const request: IAddToDeliveryRequest = {
        restaurantId: KodraBurgerCo,
        items: [FRIES],
        confirmedArrivalAt: AT_THREE,
        idempotencyKey: toIdempotencyKey('add-1'),
    };
    const added = await test.deliveries.addToDelivery(placed.bill.orderId, request);
    valueOf(added);
    await settle();
    const receipt = await test.checkout.receipt(placed.bill.orderId);
    return valueOf(receipt);
}

/** Each discount on a receipt now, by its promotion's title and amount. */
const discountsOf = (receipt: IOrderReceipt): readonly (readonly [string, number])[] =>
    receipt.priceParts.discounts
        .map((discount): readonly [string, number] => [discount.name, discount.amount])
        .toArray();

describe('promotions on items added to a placed order (FND-100, U163)', () => {
    it("apply the added restaurant's own automatic deals", async () => {
        const promotions = List([KODRA_DEAL, LULJA_CODE]);
        const { test, placed } = await placedWithCode(promotions);

        const receipt = await addFries(test, placed);

        const before = discountsOf(placed);
        const after = discountsOf(receipt);
        expect(before).toEqual([['SAVE100', 70]]);
        expect(after).toEqual([
            ['Kodra 50 off', 50],
            ['SAVE100', 70],
        ]);
    });

    it("do not extend the order's code to added items its conditions exclude", async () => {
        const promotions = List([LULJA_CODE]);
        const { test, placed } = await placedWithCode(promotions);

        const receipt = await addFries(test, placed);

        const food = receipt.priceParts.foodTotal;
        const discounts = discountsOf(receipt);
        expect(food).toBe(600);
        expect(discounts).toEqual([['SAVE100', 70]]);
    });
});
