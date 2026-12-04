import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCreditSpendId } from '../../credits/credit-spend-id';
import { toCardId } from '../../payments/card-id';
import { toPaymentId } from '../../payments/payment-id';
import { toPromotionId } from '../../promotions/promotion-id';
import { PromotionTarget } from '../../promotions/promotion-target';
import { deepFrozen } from '../../system/classes/deep-freeze.testing';
import { toOrderId } from '../../system/ids/order-id';
import type { RestaurantId } from '../../system/ids/restaurant-id';
import { toRestaurantId } from '../../system/ids/restaurant-id';
import { toCount } from '../../system/math/math';
import { toMoney } from '../../system/money/numbers';
import { Duration } from '../../system/time/duration';
import { Instant } from '../../system/time/instant';
import { toMenuItemId } from '../../restaurants/menu-item-id';
import { OrderLine } from '../order-line';
import type { AfterDeliveryTip } from './after-delivery-tip';
import { TipPaidWith } from './after-delivery-tip';
import { CheckoutQuote } from './checkout-quote';
import { DeliveryFee } from './delivery-fee';
import { OrderBill } from './order-bill';
import type { PaymentChoice } from './payment-choice';
import { PaymentMethod } from './payment-choice';
import type { IPriceDiscount } from './price-discount';
import { PriceParts } from './price-parts';
import type { IStopSurcharge } from './stop-surcharge';
import { TIP_PERCENTS, TipPercent } from './tip-percent';

const lek = toMoney;
const VESA = toRestaurantId('vesa');
const LULJA = toRestaurantId('lulja');
const MIRA = toRestaurantId('mira');
const ORDER_ID = toOrderId('order-1');
const ADDED_AT = Instant.ofEpochMilliseconds(1_796_299_200_000);
const CARD_ID = toCardId('card-1');

const surcharge = (restaurantId = LULJA): IStopSurcharge => ({
    restaurantId,
    amount: lek(100),
});

function fee(normal = 150, isFree = false, extras = List([surcharge()])): DeliveryFee {
    return DeliveryFee.create({
        baseRestaurantId: VESA,
        normalFee: lek(normal),
        isFreeForMember: isFree,
        surcharges: extras,
    });
}

function discount(
    target: PromotionTarget,
    amount: number,
    code: string | null = null,
): IPriceDiscount {
    return {
        promotionId: toPromotionId(`promo-${amount}`),
        name: 'A deal',
        promoCode: code,
        target,
        amount: lek(amount),
    };
}

const FOOD_OFF = discount(PromotionTarget.Food, 100);
const DELIVERY_OFF = discount(PromotionTarget.DeliveryFee, 50);

function parts(
    creditsUsed = 0,
    discounts: readonly IPriceDiscount[] = [FOOD_OFF, DELIVERY_OFF],
): PriceParts {
    return PriceParts.create({
        foodTotal: lek(1000),
        deliveryFee: fee(),
        serviceFee: lek(50),
        discounts: List(discounts),
        tip: lek(100),
        creditsUsed: lek(creditsUsed),
    });
}

function bill(
    payment: PaymentChoice,
    fields: Partial<Parameters<typeof OrderBill.create>[0]> = {},
): OrderBill {
    return OrderBill.create({
        orderId: ORDER_ID,
        priceParts: parts(),
        paymentMethod: payment.method,
        cardPaymentId: payment.method === PaymentMethod.Card ? toPaymentId('payment-1') : null,
        payWith: null,
        creditSpendId: null,
        tipAfterDelivery: null,
        ...fields,
    });
}

const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: CARD_ID };
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };

const CARD_TIP: AfterDeliveryTip = {
    paidWith: TipPaidWith.Card,
    amount: lek(200),
    paymentId: toPaymentId('payment-2'),
    addedAt: ADDED_AT,
};

describe('a delivery fee', () => {
    it('charges its base and surcharges', () => {
        const surcharges = List([surcharge(LULJA), surcharge(MIRA)]);
        const delivery = fee(150, false, surcharges);

        const amounts = [
            delivery.baseCharged(),
            delivery.surchargesTotal(),
            delivery.charged(),
            delivery.memberSaving(),
        ];

        expect(amounts).toEqual([150, 200, 350, 0]);
    });

    it("leaves out a member's free base, but not the surcharges", () => {
        const delivery = fee(150, true);

        const amounts = [delivery.baseCharged(), delivery.charged(), delivery.memberSaving()];

        expect(amounts).toEqual([0, 100, 150]);
    });

    it('is nothing for pickup', () => {
        const none = DeliveryFee.none();

        expect([none.baseRestaurantId, none.charged(), none.surcharges.size]).toEqual([
            null,
            0,
            0,
        ]);
    });

    it.each<[string, RestaurantId | null, number, readonly IStopSurcharge[]]>([
        ['a fee without a base', null, 100, []],
        ['a surcharge for the base', VESA, 150, [surcharge(VESA)]],
        ['one stop surcharged twice', VESA, 150, [surcharge(), surcharge()]],
    ])('refuses %s', (_name, baseRestaurantId, normal, stops) => {
        const making = (): DeliveryFee =>
            DeliveryFee.create({
                baseRestaurantId,
                normalFee: lek(normal),
                isFreeForMember: false,
                surcharges: List(stops),
            });

        expect(making).toThrow(RangeError);
    });
});

describe('price parts', () => {
    it('add up to a total, less the credits', () => {
        const made = parts(300);
        const price = deepFrozen(made);

        const amounts = [
            price.foodAfterPromotions(),
            price.deliveryAfterPromotions(),
            price.total(),
            price.toPay(),
        ];

        expect(amounts).toEqual([900, 200, 1250, 950]);
    });

    it('sum the discounts of each part', () => {
        const price = parts(0, [FOOD_OFF, discount(PromotionTarget.Food, 30), DELIVERY_OFF]);

        const off = [
            price.discountsOn(PromotionTarget.Food),
            price.discountsOn(PromotionTarget.DeliveryFee),
        ];

        expect(off).toEqual([130, 50]);
    });

    it('take other credits, up to the whole total', () => {
        const price = parts();
        const wholeTotal = lek(1250);

        const covered = price.withCredits(wholeTotal);

        expect([covered.creditsUsed, covered.toPay()]).toEqual([1250, 0]);
    });

    it.each<[string, () => PriceParts]>([
        ['credits above the total', (): PriceParts => parts(1251)],
        [
            'a food discount above the food',
            (): PriceParts => parts(0, [discount(PromotionTarget.Food, 1001)]),
        ],
        [
            'a delivery discount above the fee',
            (): PriceParts => parts(0, [discount(PromotionTarget.DeliveryFee, 251)]),
        ],
        ['a discount of nothing', (): PriceParts => parts(0, [discount(PromotionTarget.Food, 0)])],
        [
            'two promo codes',
            (): PriceParts =>
                parts(0, [
                    discount(PromotionTarget.Food, 10, 'SAVE10'),
                    discount(PromotionTarget.Food, 20, 'SAVE20'),
                ]),
        ],
    ])('refuse %s', (_name, making) => {
        expect(making).toThrow(RangeError);
    });
});

describe("an order's bill", () => {
    it('collects the rest in cash, and gives the change', () => {
        const paid = bill(CASH, { payWith: lek(2000) });

        const amounts = [paid.cashDue(), paid.cardCharged(), paid.changeDue()];

        expect(amounts).toEqual([1250, 0, 750]);
    });

    it('collects nothing in cash for a card', () => {
        const paid = bill(CARD);

        const amounts = [paid.cashDue(), paid.cardCharged(), paid.changeDue()];

        expect(amounts).toEqual([0, 1250, null]);
    });

    it('adds a tip after delivery to the tips', () => {
        const paid = bill(CASH);

        const tipped = paid.withTipAfterDelivery(CARD_TIP);

        expect([paid.tips(), tipped.tips()]).toEqual([100, 300]);
        expect(tipped.tipAfterDelivery).toBe(CARD_TIP);
    });

    it('takes one tip after delivery', () => {
        const tipped = bill(CASH).withTipAfterDelivery(CARD_TIP);

        const tippingAgain = (): OrderBill => tipped.withTipAfterDelivery(CARD_TIP);

        expect(tippingAgain).toThrow(RangeError);
    });

    it('needs no card payment when credits cover a card order', () => {
        const covered = parts(1250);

        const paid = bill(CARD, {
            priceParts: covered,
            cardPaymentId: null,
            creditSpendId: toCreditSpendId('spend-1'),
        });

        expect([paid.cardCharged(), paid.cashDue()]).toEqual([0, 0]);
    });

    it.each<[string, () => OrderBill]>([
        ['a card order with no payment', (): OrderBill => bill(CARD, { cardPaymentId: null })],
        [
            'a cash order with a card payment',
            (): OrderBill => bill(CASH, { cardPaymentId: toPaymentId('p') }),
        ],
        ['a card order paying with cash', (): OrderBill => bill(CARD, { payWith: lek(2000) })],
        ['cash that does not cover the rest', (): OrderBill => bill(CASH, { payWith: lek(1249) })],
        ['credits used with no spend', (): OrderBill => bill(CASH, { priceParts: parts(100) })],
        [
            'a spend with no credits used',
            (): OrderBill => bill(CASH, { creditSpendId: toCreditSpendId('s') }),
        ],
    ])('refuses %s', (_name, making) => {
        expect(making).toThrow(RangeError);
    });
});

describe('a checkout quote', () => {
    const line = OrderLine.create({
        menuItemId: toMenuItemId('pizza'),
        name: 'Pizza',
        price: lek(500),
        options: List(),
        quantity: toCount(2),
        isAgeRestricted: false,
    });

    function quote(lines: readonly OrderLine[] = [line], earliest = 25): CheckoutQuote {
        return CheckoutQuote.create({
            restaurantId: VESA,
            restaurantName: 'Pizzeria Vesa',
            lines: List(lines),
            priceParts: parts(),
            tipOptions: List([{ percent: TipPercent.Five, amount: lek(50) }]),
            earliestDelivery: Duration.ofMinutes(earliest),
            latestDelivery: Duration.ofMinutes(35),
        });
    }

    it('keeps lines that make its food total', () => {
        const made = quote();

        expect([made.restaurantName, made.lines.size, made.tipOptions.size]).toEqual([
            'Pizzeria Vesa',
            1,
            1,
        ]);
    });

    it.each<[string, () => CheckoutQuote]>([
        ['no lines', (): CheckoutQuote => quote([])],
        ['lines that do not make the food total', (): CheckoutQuote => quote([line, line])],
        ['an earliest time after the latest', (): CheckoutQuote => quote([line], 40)],
    ])('refuses %s', (_name, making) => {
        expect(making).toThrow(RangeError);
    });
});

describe('tip percentages', () => {
    it('are 5, 10 and 15', () => {
        expect(TIP_PERCENTS).toEqual([5, 10, 15]);
    });
});
