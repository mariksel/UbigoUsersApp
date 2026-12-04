import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../../domain/account/customer-id';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import type { AfterDeliveryTip } from '../../domain/orders/pricing/after-delivery-tip';
import { TipPaidWith } from '../../domain/orders/pricing/after-delivery-tip';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { OrderBill } from '../../domain/orders/pricing/order-bill';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { PriceParts } from '../../domain/orders/pricing/price-parts';
import { toCardId } from '../../domain/payments/card-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { Instant } from '../../domain/system/time/instant';
import type { IBillChange, IBillPricing } from './bill-changes';
import { ORDER_BILLS_STORE } from './order-bills-store';
import type { IStoredBill } from './persisted-order-bill';
import {
    isPersistedOrderBill,
    ORDER_BILLS_SCHEMA_VERSION,
    persistedOrderBill,
    storedBillOf,
} from './persisted-order-bill';

const lek = toMoney;
const AT = Instant.ofEpochMilliseconds(1_796_299_200_000);

const FEE = DeliveryFee.create({
    baseRestaurantId: toRestaurantId('vesa'),
    normalFee: lek(150),
    isFreeForMember: true,
    surcharges: List([{ restaurantId: toRestaurantId('lulja'), amount: lek(100) }]),
});

const PARTS = PriceParts.create({
    foodTotal: lek(1500),
    deliveryFee: FEE,
    serviceFee: lek(80),
    discounts: List([
        {
            promotionId: toPromotionId('save'),
            name: 'Save 100',
            promoCode: 'SAVE100',
            target: PromotionTarget.Food,
            amount: lek(100),
        },
    ]),
    tip: lek(70),
    creditsUsed: lek(300),
});

const PRICING: IBillPricing = {
    fulfilment: Fulfilment.Delivery,
    promoCode: 'SAVE200',
    isMember: true,
    earlierOrderCount: toCount(3),
    cardId: toCardId('card-1'),
};

const CHANGE: IBillChange = {
    key: toIdempotencyKey('change-1'),
    at: AT,
    priceParts: PARTS,
    charge: { id: toPaymentId('payment-2'), amount: lek(50) },
    spend: { id: toCreditSpendId('spend-2'), amount: lek(30) },
    cardRefunds: [{ id: toPaymentId('payment-1'), amount: lek(80) }],
    creditReturns: [{ id: toCreditSpendId('spend-1'), amount: lek(20) }],
};

const CARD_TIP: AfterDeliveryTip = {
    paidWith: TipPaidWith.Card,
    amount: lek(100),
    paymentId: toPaymentId('payment-2'),
    addedAt: AT,
};

const CREDITS_TIP: AfterDeliveryTip = {
    paidWith: TipPaidWith.Credits,
    amount: lek(100),
    spendId: toCreditSpendId('spend-2'),
    addedAt: AT,
};

function stored(
    tip: AfterDeliveryTip | null,
    method: PaymentMethod = PaymentMethod.Card,
): IStoredBill {
    const isCard = method === PaymentMethod.Card;
    const bill = OrderBill.create({
        orderId: toOrderId('order-1'),
        priceParts: PARTS,
        paymentMethod: method,
        cardPaymentId: isCard ? toPaymentId('payment-1') : null,
        payWith: isCard ? null : lek(2000),
        creditSpendId: toCreditSpendId('spend-1'),
        tipAfterDelivery: tip,
    });
    return {
        bill,
        customerId: toCustomerId('customer-1'),
        idempotencyKey: toIdempotencyKey('key-1'),
        tipKey: tip === null ? null : toIdempotencyKey('tip-1'),
        settledAt: tip === null ? AT : null,
        pricing: isCard ? PRICING : null,
        changes: isCard ? [CHANGE] : [],
        deliveredAt: isCard ? AT : null,
    };
}

describe('a stored bill', () => {
    it.each<[string, IStoredBill]>([
        ['a card bill with a card tip', stored(CARD_TIP)],
        ['a cash bill with a credits tip', stored(CREDITS_TIP, PaymentMethod.Cash)],
        ['a settled bill with no tip', stored(null)],
    ])('reads back as it was written: %s', (_name, original) => {
        const record = persistedOrderBill(original);

        const read = storedBillOf(record);

        const isRecord = isPersistedOrderBill(record);
        expect([isRecord, read]).toEqual([true, original]);
    });

    it.each<[string, Record<string, unknown>]>([
        ['an older schema version', { schemaVersion: 0 }],
        ['an unknown payment method', { paymentMethod: 'cheque' }],
        ['an amount that is not whole lek', { payWithLek: 1.5 }],
        ['a settled time that is not a time', { settledAt: 'soon' }],
        [
            'a card tip without a payment',
            { tipAfterDelivery: { paidWith: 'card', paymentId: null } },
        ],
        ['broken price parts', { priceParts: { foodTotalLek: -1 } }],
        ['an unknown fulfilment', { pricing: { fulfilment: 'drone' } }],
        ['a change without a key', { changes: [{ key: 7 }] }],
        ['a refund of no money', { changes: [{ cardRefunds: [{ amountLek: 0 }] }] }],
        ['a delivery time that is not a time', { deliveredAt: 'later' }],
        ['a discount off an unknown part', { priceParts: { discounts: [{ target: 'tip' }] } }],
        ['no object at all', { orderId: 7 }],
    ])('is refused with %s', (_name, change) => {
        const original = stored(CARD_TIP);
        const record = persistedOrderBill(original);
        const broken = mergeDeep(record, change);

        const isRecord = isPersistedOrderBill(broken);

        expect(isRecord).toBe(false);
    });

    it('is written at the current schema version', () => {
        const original = stored(null);

        const record = persistedOrderBill(original);

        expect(record.schemaVersion).toBe(ORDER_BILLS_SCHEMA_VERSION);
    });

    it('gains, from version 1, no pricing, no changes and no delivery recorded', () => {
        const bill = stored(CARD_TIP);
        const record = persistedOrderBill(bill);
        const entries = Object.entries(record);
        const kept = entries.filter(
            ([key]) => !['pricing', 'changes', 'deliveredAt'].includes(key),
        );
        const old = Object.fromEntries(kept);
        const migrate = ORDER_BILLS_STORE.migrations[0]?.migrate ?? ((value): unknown => value);

        const migrated = migrate({ ...old, schemaVersion: 1 });

        const read = storedBillOf({ ...record, pricing: null, changes: [], deliveredAt: null });
        expect(migrated).toMatchObject({ pricing: null, changes: [], deliveredAt: null });
        expect(read.changes).toEqual([]);
    });

    it('is refused when it is not an object', () => {
        const isRecord = isPersistedOrderBill('bill');

        expect(isRecord).toBe(false);
    });
});

/** A record with some fields changed, nested objects merged and arrays merged item by item. */
function mergeDeep(base: unknown, change: unknown): unknown {
    if (Array.isArray(base) && Array.isArray(change)) {
        return base.map((item, index) => mergeDeep(item, change[index]));
    }
    const isObject = (value: unknown): value is Record<string, unknown> =>
        typeof value === 'object' && value !== null && !Array.isArray(value);
    if (isObject(base) && isObject(change)) {
        const merged = Object.entries(change).map(([key, value]) => [
            key,
            mergeDeep(base[key], value),
        ]);
        return { ...base, ...Object.fromEntries(merged) };
    }
    return change === undefined ? base : change;
}
