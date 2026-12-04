import { describe, expect, it } from 'vitest';

import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IAddToDeliveryRequest } from '../../application-core/orders/delivery-request';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { CreditFailure } from '../../domain/credits/credit-failure';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toCardId } from '../../domain/payments/card-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { required } from '../../domain/system/validation/required';
import { NO_MONEY } from '../../domain/system/money/money';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail } from '../../domain/system/results/result';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { ISettling } from './bill-settling';
import { giveBackAddition, payAddition, recordDelivered, repriceBill } from './bill-settling';
import type { IOrderPromotionsRequest } from './order-promotions';
import type { ITestCheckout } from './checkout.testing';
import { CardEventKind, MemoryPromotions, testCheckout } from './checkout.testing';
import { FRIES } from './delivery-parts.testing';
import type { IPartNow } from './order-now';
import { orderPartsAt } from './order-now';
import { BYREK, signIn } from './orders.testing';
import type { IStoredOrder } from './persisted-order';
import { NO_EXTRAS } from './persisted-order-extras';
import type { IStoredBill } from './persisted-order-bill';
import { storedBillOf } from './persisted-order-bill';
import { ORDER_BILLS_STORE } from './order-bills-store';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: toCardId('card-1') };

/** Promotions that refuse every order, with its code or without. */
class RefusingPromotions extends MemoryPromotions {
    override discountsFor(
        _request: IOrderPromotionsRequest,
        _placedOrderId: OrderId | null,
    ): ReturnType<MemoryPromotions['discountsFor']> {
        const refused = fail(PromotionFailure.CodeUnknown);
        return Promise.resolve(refused);
    }
}

/** An order of a byrek from Lulja, paid by card, with fries from Kodra if asked. */
function byrek(key: string, isWithFries = false): IPlaceCheckoutRequest {
    const fries = isWithFries ? [{ restaurantId: KodraBurgerCo, items: [FRIES] }] : [];
    return {
        parts: [{ restaurantId: ByrektoreLulja, items: [BYREK] }, ...fries],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: NO_MONEY,
        payment: CARD,
        idempotencyKey: toIdempotencyKey(key),
    };
}

interface IPlacedBill {
    readonly test: ITestCheckout;
    readonly settling: ISettling;
    readonly stored: IStoredBill;
    readonly order: IStoredOrder;
    readonly parts: readonly IPartNow[];
}

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

/** An order placed from checkout, as bill settling reads it, with its parts now. */
async function placedOn(
    test: ITestCheckout,
    request: IPlaceCheckoutRequest,
): Promise<IPlacedBill> {
    const result = await test.checkout.placeOrder(request);
    const orderId = valueOf(result).bill.orderId;
    const record = await test.backend.store(ORDER_BILLS_STORE).get(orderId);
    const persisted = required(record, 'the bill');
    const stored = storedBillOf(persisted);
    const found = await test.orders.storedOrder(orderId);
    const order = required(found, 'the order');
    const delivery = await test.deliveries.deliveryOf(order);
    const now = test.clock.now();
    const parts = orderPartsAt(order, delivery, NO_EXTRAS, now);
    const { cards, credits, membership, promotions } = test;
    const services = { cards, credits, membership, promotions };
    const random = new FixedRandomSource([0.2, 0.4, 0.6, 0.8]);
    return { test, settling: { services, random }, stored, order, parts };
}

async function placedBill(isWithFries = false): Promise<IPlacedBill> {
    const test = testCheckout();
    await signIn(test);
    const request = byrek('bill-1', isWithFries);
    return placedOn(test, request);
}

/** Adds fries from Kodra, with the credits chosen for it. */
function addingFries(creditsToUse: number): IAddToDeliveryRequest {
    return {
        restaurantId: KodraBurgerCo,
        items: [FRIES],
        confirmedArrivalAt: null,
        idempotencyKey: toIdempotencyKey('add-1'),
        creditsToUse: toMoney(creditsToUse),
    };
}

/** The bill a test settles, from the order placed. */
type BillOf = (placed: IPlacedBill) => IStoredBill;
/** The parts a test settles with, from the order placed. */
type PartsOf = (placed: IPlacedBill) => readonly IPartNow[];

const asPlaced: BillOf = (placed) => placed.stored;
const unpriced: BillOf = (placed) => ({ ...placed.stored, pricing: null });
const alreadyRecorded: BillOf = (placed) => ({
    ...placed.stored,
    deliveredAt: placed.test.clock.now(),
});
const partsNow: PartsOf = (placed) => placed.parts;
const noParts: PartsOf = () => [];

describe('pricing a bill again', () => {
    it('leaves a bill with nothing it was priced with as it is', async () => {
        const placed = await placedBill();
        const unpriced = { ...placed.stored, pricing: null };
        const now = placed.test.clock.now();

        const repriced = await repriceBill(placed.settling, unpriced, placed.order, [], now);

        expect(repriced).toEqual({ stored: undefined, isChargeRefused: false });
    });

    it('charges no delivery fee for pickup, refunding the difference to the card', async () => {
        const placed = await placedBill();
        const pricing = required(placed.stored.pricing, 'the pricing');
        const pickup = {
            ...placed.stored,
            pricing: { ...pricing, fulfilment: Fulfilment.Pickup },
        };
        const now = placed.test.clock.now();
        const placedTotal = placed.stored.bill.priceParts.total();

        const repriced = await repriceBill(
            placed.settling,
            pickup,
            placed.order,
            placed.parts,
            now,
        );

        const change = repriced.stored?.changes.at(-1);
        const refunded = change?.cardRefunds.map((refund) => refund.amount);
        const deliveryFee = change?.priceParts.deliveryFee.charged();
        const total = change?.priceParts.total() ?? placedTotal;
        expect(deliveryFee).toBe(0);
        expect(refunded).toEqual([placedTotal - total]);
    });

    it('leaves the bill as it is when the order cannot be priced, with its code or without', async () => {
        const placed = await placedBill();
        const refusing = new RefusingPromotions();
        const services = { ...placed.settling.services, promotions: refusing };
        const settling = { ...placed.settling, services };
        const now = placed.test.clock.now();

        const repriced = await repriceBill(
            settling,
            placed.stored,
            placed.order,
            placed.parts,
            now,
        );

        expect(repriced.stored).toBeUndefined();
    });
});

describe('paying for an addition', () => {
    it.each<[string, BillOf, PartsOf]>([
        ['a bill with nothing it was priced with', unpriced, partsNow],
        ['an order of no parts now', asPlaced, noParts],
        ['an order that costs no more', asPlaced, partsNow],
    ])('takes nothing for %s', async (_name, billOf, partsOf) => {
        const placed = await placedBill();
        const bill = billOf(placed);
        const parts = partsOf(placed);
        const now = placed.test.clock.now();
        const request = addingFries(0);

        const paid = await payAddition(placed.settling, bill, placed.order, parts, request, now);

        expect(paid).toEqual({ isOk: true, value: null });
        expect(placed.test.cards.events).toHaveLength(1);
    });

    it('refuses credits the customer does not have, charging nothing', async () => {
        const placed = await placedBill();
        const biggerOrder = byrek('bill-2', true);
        const bigger = await placedOn(placed.test, biggerOrder);
        const now = placed.test.clock.now();
        const request = addingFries(100);
        const { settling, stored, order } = placed;

        const paid = await payAddition(settling, stored, order, bigger.parts, request, now);

        const charges = placed.test.cards.events.filter((e) => e.kind === CardEventKind.Charge);
        expect(paid).toEqual({ isOk: false, code: CreditFailure.NotEnough });
        expect(charges).toHaveLength(2);
    });
});

describe('giving back what paid for an addition', () => {
    it('refunds its charge and returns its credits', async () => {
        const placed = await placedBill();
        placed.test.credits.balance = toMoney(300);
        const spent = await placed.test.credits.spend(placed.stored.customerId, {
            idempotencyKey: toIdempotencyKey('spend-1'),
            orderId: placed.stored.bill.orderId,
            amount: toMoney(100),
            orderTotal: toMoney(400),
        });
        const spendId = valueOf(spent);
        const paid = {
            charge: { id: toPaymentId('payment-9'), amount: toMoney(200) },
            spend: { id: spendId, amount: toMoney(100) },
        };

        await giveBackAddition(placed.settling, placed.stored.customerId, paid);

        const refunds = placed.test.cards.events.filter((e) => e.kind === CardEventKind.Refund);
        const amounts = refunds.map((refund) => refund.amount);
        expect(amounts).toEqual([200]);
        expect(placed.test.credits.balance).toBe(300);
    });

    it('gives back nothing for an addition that took nothing', async () => {
        const placed = await placedBill();
        const paid = { charge: null, spend: null };

        await giveBackAddition(placed.settling, placed.stored.customerId, paid);

        const spendId = toCreditSpendId('spend-1');
        const spent = placed.test.credits.spentOf(spendId);
        expect(placed.test.cards.events).toHaveLength(1);
        expect(spent).toBe(0);
    });
});

describe('recording a delivered order', () => {
    it.each<[string, BillOf]>([
        ['a bill with nothing it was priced with', unpriced],
        ['a bill already recorded', alreadyRecorded],
    ])('records nothing again for %s', async (_name, billOf) => {
        const placed = await placedBill();
        const bill = billOf(placed);
        const now = placed.test.clock.now();

        const recorded = await recordDelivered(
            placed.settling,
            bill,
            placed.order,
            placed.parts,
            now,
        );

        expect(recorded).toBe(bill);
        expect(placed.test.promotions.delivered).toEqual([]);
    });
});
