import { describe, expect, it } from 'vitest';

import { CreditFailure } from '../../domain/credits/credit-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import type { TipChoice } from '../../domain/orders/pricing/tip-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { TipPercent } from '../../domain/orders/pricing/tip-percent';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toMoney } from '../../domain/system/money/numbers';
import type { IPricePartsInput } from './price-parts-rules';
import { pricePartsOf, tipAmountOf } from './price-parts-rules';
import type { IPricedStop } from './pricing-rules';
import {
    deliveryFeeNow,
    deliveryFeeOf,
    percentRoundedUp,
    serviceFeeOf,
    tipOptionsOf,
} from './pricing-rules';

const lek = toMoney;
const VESA = toRestaurantId('vesa');
const LULJA = toRestaurantId('lulja');
const FIKU = toRestaurantId('fiku');
const UBIGO = toRestaurantId('ubigo');
const FOOD = lek(1234);
const BIG_FOOD = lek(2000);

function stop(restaurantId = VESA, food = 300, normalFee = 150): IPricedStop {
    return {
        restaurantId,
        isUbigoWarehouse: restaurantId === UBIGO,
        foodTotal: lek(food),
        normalDeliveryFee: lek(normalFee),
    };
}

const VESA_STOP = stop(VESA, 300, 150);
const LULJA_STOP = stop(LULJA, 200, 100);
const FIKU_STOP = stop(FIKU, 100, 200);
const UBIGO_STOP = stop(UBIGO, 120, 0);

/** A fee's base restaurant, normal fee, whether it is free, and its surcharges' total. */
function partsOf(fee: DeliveryFee): readonly unknown[] {
    return [fee.baseRestaurantId, fee.normalFee, fee.isFreeForMember, fee.surchargesTotal()];
}

describe('the delivery fee', () => {
    it("is the restaurant's normal fee for one restaurant", () => {
        const fee = deliveryFeeOf([VESA_STOP], Fulfilment.Delivery, false);

        const found = partsOf(fee);

        expect(found).toEqual([VESA, 150, false, 0]);
    });

    it('adds 100 ALL for each extra restaurant or shop, 200 for three', () => {
        const fee = deliveryFeeOf([VESA_STOP, LULJA_STOP, FIKU_STOP], Fulfilment.Delivery, false);

        const surcharged = fee.surcharges.map((surcharge) => surcharge.restaurantId).toArray();

        expect(surcharged).toEqual([LULJA, FIKU]);
        expect([fee.surchargesTotal(), fee.charged()]).toEqual([200, 350]);
    });

    it('adds nothing for a Ubigo warehouse stop', () => {
        const fee = deliveryFeeOf([VESA_STOP, UBIGO_STOP], Fulfilment.Delivery, false);

        const found = partsOf(fee);

        expect(found).toEqual([VESA, 150, false, 0]);
    });

    it('is the flat 100 ALL for Ubigo products alone', () => {
        const fee = deliveryFeeOf([UBIGO_STOP], Fulfilment.Delivery, false);

        const found = partsOf(fee);

        expect(found).toEqual([UBIGO, 100, false, 0]);
    });

    it('is nothing for pickup', () => {
        const fee = deliveryFeeOf([VESA_STOP], Fulfilment.Pickup, true);

        const found = partsOf(fee);

        expect(found).toEqual([null, 0, false, 0]);
    });

    it.each([
        ['at 700 ALL is not free', 700, false],
        ['just above 700 ALL is free', 701, true],
    ])('for a member, a food total %s', (_name, food, isFree) => {
        const big = stop(VESA, food);

        const fee = deliveryFeeOf([big], Fulfilment.Delivery, true);

        expect(fee.isFreeForMember).toBe(isFree);
    });

    it('keeps the surcharges for a member, with Ubigo products counted in the food', () => {
        const fee = deliveryFeeOf(
            [VESA_STOP, LULJA_STOP, stop(UBIGO, 201)],
            Fulfilment.Delivery,
            true,
        );

        const amounts = [fee.baseCharged(), fee.charged(), fee.memberSaving()];

        expect(amounts).toEqual([0, 100, 150]);
    });

    it.each([
        ['at 700 ALL is not free', 700, false],
        ['above 700 ALL is free', 701, true],
    ])("for a member's Ubigo products alone, a total %s", (_name, food, isFree) => {
        const products = stop(UBIGO, food);

        const fee = deliveryFeeOf([products], Fulfilment.Delivery, true);

        expect(fee.isFreeForMember).toBe(isFree);
    });

    it('is free for no one who is not a member', () => {
        const big = stop(VESA, 5000);

        const fee = deliveryFeeOf([big], Fulfilment.Delivery, false);

        expect(fee.isFreeForMember).toBe(false);
    });

    it('needs a stop', () => {
        const pricing = (): DeliveryFee => deliveryFeeOf([], Fulfilment.Delivery, false);

        expect(pricing).toThrow(Error);
    });
});

describe('the delivery fee after a part drops', () => {
    const before = deliveryFeeOf([VESA_STOP, LULJA_STOP, FIKU_STOP], Fulfilment.Delivery, false);

    it('takes off the surcharge of a dropped extra restaurant', () => {
        const after = deliveryFeeNow(before, [VESA_STOP, FIKU_STOP], false);

        const found = partsOf(after);

        expect(found).toEqual([VESA, 150, false, 100]);
    });

    it('makes the next restaurant the base at its own fee when the first drops', () => {
        const after = deliveryFeeNow(before, [LULJA_STOP, FIKU_STOP], false);

        const found = partsOf(after);

        expect(found).toEqual([LULJA, 100, false, 100]);
    });

    it('may go up when the next restaurant costs more', () => {
        const after = deliveryFeeNow(before, [FIKU_STOP], false);

        const found = after.charged();

        expect(found).toBe(200);
    });

    it("keeps a member's free base free when the food falls to 700 ALL or below (U185)", () => {
        const memberFree = deliveryFeeOf([stop(VESA, 800), LULJA_STOP], Fulfilment.Delivery, true);

        const after = deliveryFeeNow(memberFree, [LULJA_STOP], true);

        const shown = [after.baseRestaurantId, after.isFreeForMember, after.charged()];
        expect(shown).toEqual([LULJA, true, 0]);
    });

    it('adds the surcharge of an added restaurant', () => {
        const kodra = toRestaurantId('kodra');
        const added = stop(kodra, 400, 120);
        const after = deliveryFeeNow(before, [VESA_STOP, LULJA_STOP, FIKU_STOP, added], false);

        expect([after.surcharges.size, after.charged()]).toEqual([3, 450]);
    });

    it('stays as it was for a pickup, which has no fee', () => {
        const none = DeliveryFee.none();

        const after = deliveryFeeNow(none, [LULJA_STOP], false);

        expect(after).toBe(none);
    });

    it.each([
        [false, 100],
        [true, 0],
    ])(
        'is the Ubigo-only flat fee once only Ubigo products remain, member %s (U205)',
        (isMember, charged) => {
            const products = stop(UBIGO, 800, 0);
            const after = deliveryFeeNow(before, [products], isMember);

            const fee = after.charged();
            expect(fee).toBe(charged);
        },
    );
});

describe('the service fee', () => {
    it.each([
        ['5% rounded up to the next 10 ALL', 940, 50],
        ['5% of an amount between tens', 1010, 60],
        ['at least 50 ALL', 300, 50],
        ['at least 50 ALL for nothing', 0, 50],
        ['exactly 200 ALL at 4,000 ALL', 4000, 200],
        ['at most 200 ALL', 4200, 200],
        ['just below the top', 3980, 200],
        ['between the bounds', 2340, 120],
    ])('is %s', (_name, food, fee) => {
        const foodTotal = lek(food);

        const amount = serviceFeeOf(foodTotal, Fulfilment.Delivery);

        expect(amount).toBe(fee);
    });

    it('is nothing for pickup', () => {
        const amount = serviceFeeOf(BIG_FOOD, Fulfilment.Pickup);

        expect(amount).toBe(0);
    });
});

describe('percentages', () => {
    it.each([
        [470, 10, 50],
        [400, 10, 40],
        [401, 10, 50],
        [0, 15, 0],
        [999, 5, 50],
    ])('of %i at %i%% round up to %i', (amount, percent, expected) => {
        const money = lek(amount);

        const rounded = percentRoundedUp(money, percent);

        expect(rounded).toBe(expected);
    });
});

describe('tips', () => {
    it('offer 5, 10 and 15% of the food after promotions, rounded up', () => {
        const options = tipOptionsOf(FOOD, Fulfilment.Delivery);

        expect(options).toEqual([
            { percent: 5, amount: 70 },
            { percent: 10, amount: 130 },
            { percent: 15, amount: 190 },
        ]);
    });

    it('are not offered for pickup', () => {
        const options = tipOptionsOf(FOOD, Fulfilment.Pickup);

        expect(options).toEqual([]);
    });

    it.each<[string, TipChoice, number]>([
        ['no tip', { kind: TipKind.None }, 0],
        ['a quick choice', { kind: TipKind.Percent, percent: TipPercent.Ten }, 130],
        ['a custom amount', { kind: TipKind.Custom, amount: lek(75) }, 75],
    ])('come to the amount of %s', (_name, choice, amount) => {
        const tip = tipAmountOf(choice, FOOD, Fulfilment.Delivery);

        expect(tip).toEqual({ isOk: true, value: amount });
    });

    it('refuse a tip on a pickup order', () => {
        const choice: TipChoice = { kind: TipKind.Custom, amount: lek(75) };

        const tip = tipAmountOf(choice, FOOD, Fulfilment.Pickup);

        expect(tip).toEqual({ isOk: false, code: OrderFailure.TipNotOffered });
    });

    it('take no tip on a pickup order', () => {
        const tip = tipAmountOf({ kind: TipKind.None }, FOOD, Fulfilment.Pickup);

        expect(tip).toEqual({ isOk: true, value: 0 });
    });
});

describe('price parts', () => {
    const fee = deliveryFeeOf([VESA_STOP], Fulfilment.Delivery, false);
    const foodOff: IPriceDiscount = {
        promotionId: toPromotionId('deal'),
        name: 'Pizza deal',
        promoCode: null,
        target: PromotionTarget.Food,
        amount: lek(500),
    };

    function input(fields: Partial<IPricePartsInput> = {}): IPricePartsInput {
        return {
            fulfilment: Fulfilment.Delivery,
            foodTotal: lek(2000),
            deliveryFee: fee,
            discounts: [foodOff],
            tip: { kind: TipKind.Percent, percent: TipPercent.Ten },
            creditsToUse: lek(0),
            ...fields,
        };
    }

    it('take the service fee and tip from the food after promotions', () => {
        const given = input();

        const result = pricePartsOf(given);

        const parts = result.isOk ? result.value : undefined;
        expect([parts?.serviceFee, parts?.tip, parts?.total()]).toEqual([80, 150, 1880]);
    });

    it('let credits pay everything, the service fee and tip included', () => {
        const given = input({ creditsToUse: lek(1880) });

        const result = pricePartsOf(given);

        const parts = result.isOk ? result.value : undefined;
        expect([parts?.creditsUsed, parts?.toPay()]).toEqual([1880, 0]);
    });

    it('refuse credits above the total', () => {
        const given = input({ creditsToUse: lek(1881) });

        const result = pricePartsOf(given);

        expect(result).toEqual({ isOk: false, code: CreditFailure.OverOrderTotal });
    });

    it('refuse a tip for pickup', () => {
        const pickup = input({
            fulfilment: Fulfilment.Pickup,
            deliveryFee: DeliveryFee.none(),
            discounts: [],
        });

        const result = pricePartsOf(pickup);

        expect(result).toEqual({ isOk: false, code: OrderFailure.TipNotOffered });
    });

    it('have no service fee or tip for pickup', () => {
        const pickup = input({
            fulfilment: Fulfilment.Pickup,
            deliveryFee: DeliveryFee.none(),
            tip: { kind: TipKind.None },
        });

        const result = pricePartsOf(pickup);

        const parts = result.isOk ? result.value : undefined;
        expect([parts?.serviceFee, parts?.tip, parts?.total()]).toEqual([0, 0, 1500]);
    });
});
