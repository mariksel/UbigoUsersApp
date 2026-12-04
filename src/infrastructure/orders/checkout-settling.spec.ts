import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import { GroupOrderFailure } from '../../domain/group-orders/group-order-failure';
import { toGroupOrderId } from '../../domain/group-orders/group-order-id';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartFailure } from '../../domain/orders/parts/part-failure';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { OrderBill } from '../../domain/orders/pricing/order-bill';
import { PriceParts } from '../../domain/orders/pricing/price-parts';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCardId } from '../../domain/payments/card-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { arrangements, slotAt, tirane } from './arrangements.testing';
import { settleMoney } from './bill-changes';
import type { ITestCheckout } from './checkout.testing';
import { testCheckout } from './checkout.testing';
import { FRIES } from './delivery-parts.testing';
import { statusAt } from './order-timeline';
import { BYREK, signIn } from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: toCardId('card-1') };
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };
const AN_HOUR = Duration.ofMinutes(60);
const FORTY_MINUTES = Duration.ofMinutes(40);
const SETTLING_TURNS = 30;
const ONE = toCount(1);
const TEN = toCount(10);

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

/** A checkout of byrek from Byrektore Lulja and fries from Kodra Burger Co., by card. */
function combined(fields: Partial<IPlaceCheckoutRequest> = {}): IPlaceCheckoutRequest {
    return {
        parts: [
            { restaurantId: ByrektoreLulja, items: [BYREK] },
            { restaurantId: KodraBurgerCo, items: [FRIES] },
        ],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
        payment: CARD,
        idempotencyKey: toIdempotencyKey('combined-1'),
        ...fields,
    };
}

async function signedIn(): Promise<ITestCheckout> {
    const onePm = tirane(13);
    const test = testCheckout(undefined, onePm);
    await signIn(test);
    return test;
}

async function receiptOf(test: ITestCheckout, placed: IOrderReceipt): Promise<IOrderReceipt> {
    const result = await test.checkout.receipt(placed.bill.orderId);
    return valueOf(result);
}

describe('placing a combined delivery from checkout', () => {
    it('places it through the Delivery Parts fake, paying once for both parts', async () => {
        const test = await signedIn();
        const request = combined();

        const result = await test.checkout.placeOrder(request);

        const receipt = valueOf(result);
        const parts = await test.deliveries.getDeliveryParts(receipt.bill.orderId);
        const restaurants = valueOf(parts).parts.map((part) => part.part.restaurantId);
        expect(restaurants).toEqual([ByrektoreLulja, KodraBurgerCo]);
        const net = test.cards.net();
        const toPay = receipt.bill.priceParts.toPay();
        expect(net).toBe(toPay);
    });

    it("marks a host's group order placed", async () => {
        const test = await signedIn();
        const groupOrderId = toGroupOrderId('group-1');

        const request = combined({ groupOrderId });
        const result = await test.checkout.placeOrder(request);

        const receipt = valueOf(result);

        expect(test.groups.placed).toEqual([
            [receipt.snapshot.order.customerId, groupOrderId, receipt.bill.orderId],
        ]);
    });

    it("refuses a host's group order that cannot be placed, charging nothing", async () => {
        const test = await signedIn();
        test.groups.checkRefusal = GroupOrderFailure.Closed;
        const request = combined({ groupOrderId: toGroupOrderId('group-1') });

        const result = await test.checkout.placeOrder(request);

        const page = await test.orders.listOrders({ pageNumber: ONE, pageSize: TEN });
        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
        expect(test.cards.events).toEqual([]);
        expect(valueOf(page).totalCount).toBe(1);
    });

    it('cancels the order and gives the money back when the group order closed meanwhile', async () => {
        const test = await signedIn();
        test.groups.markRefusal = GroupOrderFailure.Closed;
        const request = combined({ groupOrderId: toGroupOrderId('group-1') });

        const result = await test.checkout.placeOrder(request);
        await settle();

        const page = await test.orders.listOrders({ pageNumber: ONE, pageSize: TEN });
        const [placed] = valueOf(page).items;
        const status = placed?.version.status();
        expect(result).toEqual({ isOk: false, code: GroupOrderFailure.Closed });
        const net = test.cards.net();
        expect(status).toBe(OrderStatus.Cancelled);
        expect(net).toBe(0);
        expect(test.groups.placed).toEqual([]);
    });

    it('places it for Demo without using up "fail the next call"', async () => {
        const test = await signedIn();
        test.backend.failNextCall();

        const request = combined();
        const result = await test.checkout.placeOrderWithoutFailure(request);

        const isPlaced = result.isOk;
        const next = await test.checkout.placeOrder(request);
        expect([isPlaced, next.isOk]).toEqual([true, false]);
    });

    it('does not count a scheduled order toward the limit before it is accepted', async () => {
        const test = await signedIn();
        const slot = arrangements({ slot: slotAt(19) });

        const request = combined({ arrangements: slot });
        const result = await test.checkout.placeOrder(request);

        const receipt = valueOf(result);
        const scheduled = await test.orders.scheduledOrderIds();
        expect([...scheduled]).toEqual([receipt.bill.orderId]);
    });
});

describe('settling when a part drops', () => {
    it('refunds the card the difference when a part is declined (U147)', async () => {
        const test = await signedIn();
        const request = combined();
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);

        const answered = await test.deliveries.answerPartNow(
            placed.bill.orderId,
            KodraBurgerCo,
            false,
        );
        await settle();

        const receipt = await receiptOf(test, placed);
        const before = placed.bill.priceParts.total();
        const after = receipt.priceParts.total();
        expect(answered.isOk).toBe(true);
        expect(after).toBeLessThan(before);
        expect(receipt.cardRefunded).toBe(before - after);
        const net = test.cards.net();
        expect(net).toBe(after);
    });

    it('gives everything back, and the code use, when every part drops (U167)', async () => {
        const test = await signedIn();
        const request = combined();
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);
        const { orderId } = placed.bill;

        await test.deliveries.answerPartNow(orderId, KodraBurgerCo, false);
        await test.deliveries.answerPartNow(orderId, ByrektoreLulja, false);
        await settle();

        const receipt = await receiptOf(test, placed);
        const net = test.cards.net();
        expect(net).toBe(0);
        const paid = placed.bill.priceParts.toPay();
        expect(receipt.cardRefunded).toBe(paid);
        expect(test.promotions.released).toContain(orderId);
    });

    it('refuses to answer for a part that answered already, or none', async () => {
        const test = await signedIn();
        const request = combined();
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);
        const { orderId } = placed.bill;
        await test.deliveries.answerPartNow(orderId, KodraBurgerCo, true);

        const again = await test.deliveries.answerPartNow(orderId, KodraBurgerCo, true);
        const vesa = SampleRestaurantId.PizzeriaVesa;
        const unknown = await test.deliveries.answerPartNow(orderId, vesa, true);

        expect(again).toEqual({ isOk: false, code: PartFailure.PartNotWaiting });
        expect(unknown).toEqual({ isOk: false, code: PartFailure.PartNotFound });
    });
});

describe('settling a cash order paid partly with credits', () => {
    it('lowers the cash due first, and returns credits only beyond it (U148)', async () => {
        const test = await signedIn();
        test.credits.balance = toMoney(5000);
        const quoting = combined();
        const quote = await test.checkout.quote(quoting);
        const total = valueOf(quote).priceParts.total();
        const request = combined({ payment: CASH, creditsToUse: total });
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);

        await test.deliveries.answerPartNow(placed.bill.orderId, KodraBurgerCo, false);
        await settle();

        const receipt = await receiptOf(test, placed);
        const after = receipt.priceParts.total();
        const spendId = placed.bill.creditSpendId;
        const stillSpent = spendId === null ? undefined : test.credits.spentOf(spendId);
        expect(receipt.creditsReturned).toBe(total - after);
        expect(stillSpent).toBe(after);
        const toPay = receipt.priceParts.toPay();
        expect(toPay).toBe(0);
    });
});

describe('the money of a bill as its total changes', () => {
    const bill = (method: PaymentChoice['method']): OrderBill => {
        const parts = PriceParts.create({
            foodTotal: toMoney(1000),
            deliveryFee: DeliveryFee.none(),
            discounts: List(),
            serviceFee: toMoney(0),
            tip: toMoney(0),
            creditsUsed: toMoney(200),
        });
        return OrderBill.create({
            orderId: toOrderId('order-1'),
            priceParts: parts,
            paymentMethod: method,
            cardPaymentId: method === PaymentMethod.Card ? toPaymentId('payment-1') : null,
            payWith: null,
            creditSpendId: toCreditSpendId('spend-1'),
            tipAfterDelivery: null,
        });
    };

    it.each([
        [PaymentMethod.Card, 1100, [200, [], [], 100]],
        [PaymentMethod.Card, 700, [200, [{ id: 'payment-1', amount: 300 }], [], 0]],
        [
            PaymentMethod.Card,
            150,
            [150, [{ id: 'payment-1', amount: 800 }], [{ id: 'spend-1', amount: 50 }], 0],
        ],
        [PaymentMethod.Cash, 150, [150, [], [{ id: 'spend-1', amount: 50 }], 0]],
    ])('settles a %s bill at a new total of %i', (method, total, expected) => {
        const paid = bill(method);
        const newTotal = toMoney(total);
        const settled = settleMoney(paid, [], newTotal);

        const shown = [
            settled.creditsUsed,
            settled.cardRefunds,
            settled.creditReturns,
            settled.toCharge,
        ];
        expect(shown).toEqual(expected);
    });
});

describe('recording a delivered order', () => {
    it('tells the promotions once, with its food after promotions (U168)', async () => {
        const test = await signedIn();
        const request = combined();
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);
        test.clock.advanceBy(AN_HOUR);

        await test.checkout.start();
        await test.checkout.start();

        const food = placed.bill.priceParts.foodAfterPromotions();
        expect(test.promotions.delivered).toEqual([[placed.bill.orderId, food]]);
    });
});

describe("Demo's late delivery", () => {
    it('makes the arrival later while the latest estimate stays', async () => {
        const test = await signedIn();
        const request = combined();
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);
        const { orderId } = placed.bill;
        const estimate = await test.orders.latestEstimateOf(orderId);

        const delayed = await test.orders.delayDelivery(orderId, FORTY_MINUTES);

        const stored = await test.orders.storedOrder(orderId);
        const latest = await test.orders.latestEstimateOf(orderId);
        expect(delayed.isOk).toBe(true);
        expect(latest).toEqual(estimate);
        const expected = estimate?.plus(FORTY_MINUTES);
        expect(stored?.timeline.deliveredAt).toEqual(expected);
    });

    it('is refused once the order is delivered, or for no such order', async () => {
        const test = await signedIn();
        const request = combined();
        const placing = await test.checkout.placeOrder(request);
        const placed = valueOf(placing);
        const twoHours = AN_HOUR.plus(AN_HOUR);
        test.clock.advanceBy(twoHours);
        const stored = await test.orders.storedOrder(placed.bill.orderId);
        const now = test.clock.now();
        const status = stored === undefined ? undefined : statusAt(stored.timeline, now);

        const late = await test.orders.delayDelivery(placed.bill.orderId, FORTY_MINUTES);

        expect(status).toBe(OrderStatus.Delivered);
        expect(late).toEqual({ isOk: false, code: OrderFailure.CannotDelay });
    });
});
