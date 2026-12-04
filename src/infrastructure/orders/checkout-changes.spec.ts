import { describe, expect, it } from 'vitest';

import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import type { AddToDeliveryFailure } from '../../application-core/orders/delivery-parts-api';
import type { IDeliveryParts } from '../../application-core/orders/delivery-parts';
import type { IAddToDeliveryRequest } from '../../application-core/orders/delivery-request';
import { CreditFailure } from '../../domain/credits/credit-failure';
import { PartFailure } from '../../domain/orders/parts/part-failure';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { OrderStatus } from '../../domain/orders/order-status';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { toCardId } from '../../domain/payments/card-id';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail } from '../../domain/system/results/result';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { tirane } from './arrangements.testing';
import type { ITestCheckout } from './checkout.testing';
import { CardEventKind, testCheckout } from './checkout.testing';
import { FRIES } from './delivery-parts.testing';
import { FakeSoldOutApi } from './fake-sold-out-api';
import { BYREK, signIn } from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';

/** 13:00 in Tirana, when the order is placed. */
const AT_ONE = tirane(13);
/** 13:02, when an item is found sold out or added. */
const AT_ONE_O_TWO = tirane(13, 2);
/** 13:07, when the second prompt's 5 minutes run out. */
const AT_ONE_O_SEVEN = tirane(13, 7);
/** 13:08, after every prompt has run out. */
const AT_ONE_O_EIGHT = tirane(13, 8);
/** 15:00, the later arrival confirmed for an addition. */
const AT_THREE = tirane(15);
const REMOVE = SoldOutAnswer.RemoveItem;
const FIFTY = toMoney(50);
const NOTHING = toMoney(0);
const UNKNOWN_ORDER = toOrderId('no-such-order');

const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;
const CARD_ID = toCardId('card-1');
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: CARD_ID };
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };
const PETULLA = { ...BYREK, menuItemId: toMenuItemId('lulja-petulla') };
const MEAT_BYREK = toMenuItemId('lulja-byrek-meat');
const FIRST_LINE = toCount(0);
const SECOND_LINE = toCount(1);
const SIMIT = toMenuItemId('lulja-simit');
const SETTLING_TURNS = 30;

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

/** A spinach byrek (150 ALL) and a petulla (200 ALL) from Byrektore Lulja. */
function byrekAndPetulla(fields: Partial<IPlaceCheckoutRequest> = {}): IPlaceCheckoutRequest {
    return {
        parts: [{ restaurantId: ByrektoreLulja, items: [BYREK, PETULLA] }],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
        payment: CARD,
        idempotencyKey: toIdempotencyKey('order-1'),
        ...fields,
    };
}

interface ITestChanges {
    readonly test: ITestCheckout;
    readonly soldOut: FakeSoldOutApi;
    readonly placed: IOrderReceipt;
}

/** A promo code that takes 100 ALL off the food. */
const SAVE_100: IPriceDiscount = {
    promotionId: toPromotionId('save-100'),
    name: '100 ALL off',
    promoCode: 'SAVE100',
    target: PromotionTarget.Food,
    amount: toMoney(100),
};

/**
 * An order placed from checkout at 13:00, with the sold-out fake over the same storage; the
 * promo code SAVE100 applies when it is placed.
 */
async function placedOrder(fields: Partial<IPlaceCheckoutRequest> = {}): Promise<ITestChanges> {
    const test = testCheckout(undefined, AT_ONE);
    await signIn(test);
    test.promotions.codes = new Map([['SAVE100', SAVE_100]]);
    const random = new FixedRandomSource([0.1, 0.2, 0.3]);
    const soldOut = new FakeSoldOutApi(
        test.backend,
        test.clock,
        test.scheduler,
        random,
        test.orders,
        test.deliveries,
    );
    const request = byrekAndPetulla(fields);
    const result = await test.checkout.placeOrder(request);
    const placed = valueOf(result);
    return { test, soldOut, placed };
}

/** The order with its spinach byrek found sold out at 13:02, a meat byrek (180 ALL) instead. */
async function spinachSoldOut(fields: Partial<IPlaceCheckoutRequest> = {}): Promise<ITestChanges> {
    const setUp = await placedOrder(fields);
    setUp.test.clock.setTo(AT_ONE_O_TWO);
    const orderId = setUp.placed.bill.orderId;
    await setUp.soldOut.raiseSoldOut(orderId, FIRST_LINE, MEAT_BYREK);
    return setUp;
}

/** Approves the substitute of the order's only prompt, and lets the money settle. */
async function approve(setUp: ITestChanges): Promise<void> {
    const orderId = setUp.placed.bill.orderId;
    const items = await setUp.soldOut.getSoldOutItems(orderId);
    const prompt = valueOf(items).prompts.first();
    const promptId = prompt!.id;
    await setUp.soldOut.answerPrompt(orderId, promptId, SoldOutAnswer.ApproveSubstitute);
    await settle();
}

async function receiptOf(setUp: ITestChanges): Promise<IOrderReceipt> {
    const result = await setUp.test.checkout.receipt(setUp.placed.bill.orderId);
    return valueOf(result);
}

describe('a dearer substitute on a card order (U175, U211)', () => {
    it('charges the card the difference when approved', async () => {
        const setUp = await spinachSoldOut();

        await approve(setUp);

        const receipt = await receiptOf(setUp);
        const charges = setUp.test.cards.events.filter(
            (event) => event.kind === CardEventKind.Charge,
        );
        const amounts = charges.map((event) => event.amount);
        expect(receipt.priceParts.foodTotal).toBe(380);
        const last = amounts.at(-1);
        expect(last).toBe(30);
    });

    it('removes the item instead when the card refuses the difference', async () => {
        const setUp = await spinachSoldOut();
        setUp.test.cards.refusedCards = [CARD_ID];

        await approve(setUp);

        const receipt = await receiptOf(setUp);
        const items = await setUp.soldOut.getSoldOutItems(setUp.placed.bill.orderId);
        const answer = valueOf(items).prompts.first()?.answer;
        expect(answer).toBe(SoldOutAnswer.RemoveItem);
        expect(receipt.priceParts.foodTotal).toBe(200);
        expect(receipt.cardRefunded).toBe(150);
    });

    it('adds the difference to the cash due on a cash order', async () => {
        const setUp = await spinachSoldOut({ payment: CASH });

        await approve(setUp);

        const receipt = await receiptOf(setUp);
        const toPay = receipt.priceParts.toPay();
        const placedToPay = receipt.bill.priceParts.toPay();
        expect(toPay).toBe(placedToPay + 30);
    });
});

describe('pricing an order again (U211)', () => {
    it('prices the promotions by the terms valid when it was placed', async () => {
        const setUp = await spinachSoldOut();

        await approve(setUp);

        const pricedAt = setUp.test.promotions.pricedAt.at(-1);
        expect(pricedAt).toEqual(AT_ONE);
    });

    it('drops a code that no longer qualifies from the new price', async () => {
        const setUp = await spinachSoldOut({ promoCode: 'SAVE100' });
        setUp.test.promotions.codes = new Map();

        await approve(setUp);

        const receipt = await receiptOf(setUp);
        const codes = receipt.priceParts.discounts.map((discount) => discount.promoCode);
        const codeList = codes.toArray();
        expect(codeList).toEqual([]);
        expect(receipt.priceParts.foodTotal).toBe(380);
    });

    it('keeps the tip at the amount chosen', async () => {
        const tip = { kind: TipKind.Custom, amount: toMoney(70) } as const;
        const setUp = await spinachSoldOut({ tip });

        await approve(setUp);

        const receipt = await receiptOf(setUp);
        expect(receipt.priceParts.tip).toBe(70);
    });
});

/** Finds the petulla sold out too, a simit suggested instead, and gives the answers in turn. */
async function bothSoldOut(setUp: ITestChanges, answers: readonly SoldOutAnswer[]): Promise<void> {
    const orderId = setUp.placed.bill.orderId;
    await setUp.soldOut.raiseSoldOut(orderId, SECOND_LINE, SIMIT);
    const items = await setUp.soldOut.getSoldOutItems(orderId);
    const prompts = valueOf(items).prompts.toArray();
    for (const [index, answer] of answers.entries()) {
        const promptId = prompts[index]!.id;
        await setUp.soldOut.answerPrompt(orderId, promptId, answer);
    }
    await settle();
}

describe('an order emptied by sold-out items (U194)', () => {
    it('is cancelled as sold out once the customer removes its last item', async () => {
        const setUp = await spinachSoldOut();

        await bothSoldOut(setUp, [REMOVE, REMOVE]);

        const receipt = await receiptOf(setUp);
        const { version } = receipt.snapshot;
        const status = version.status();
        expect(status).toBe(OrderStatus.Cancelled);
        expect(version.cancelledBy).toBe(CancelledBy.SoldOut);
    });

    it('gives everything back, the card and the code use', async () => {
        const setUp = await spinachSoldOut({ promoCode: 'SAVE100' });

        await bothSoldOut(setUp, [REMOVE, REMOVE]);

        const receipt = await receiptOf(setUp);
        const orderId = setUp.placed.bill.orderId;
        const paid = setUp.placed.bill.priceParts.toPay();
        const net = setUp.test.cards.net();
        expect(receipt.cardRefunded).toBe(paid);
        expect(net).toBe(0);
        expect(setUp.test.promotions.released).toContain(orderId);
    });

    it('is cancelled when the 5 minutes run out with no answer', async () => {
        const setUp = await spinachSoldOut();
        await bothSoldOut(setUp, []);
        setUp.test.clock.setTo(AT_ONE_O_EIGHT);

        const receipt = await receiptOf(setUp);

        const { version } = receipt.snapshot;
        const status = version.status();
        const cancelledAt = version.changedTo(OrderStatus.Cancelled);
        expect(status).toBe(OrderStatus.Cancelled);
        expect(version.cancelledBy).toBe(CancelledBy.SoldOut);
        expect(cancelledAt).toEqual(AT_ONE_O_SEVEN);
    });

    it('goes ahead once a substitute is approved after all', async () => {
        const setUp = await spinachSoldOut();

        await bothSoldOut(setUp, [REMOVE, SoldOutAnswer.ApproveSubstitute]);
        setUp.test.clock.setTo(AT_ONE_O_EIGHT);

        const receipt = await receiptOf(setUp);
        const { version } = receipt.snapshot;
        const status = version.status();
        expect(status).toBe(OrderStatus.Preparing);
        expect(version.cancelledBy).toBeNull();
    });

    it('stays cancelled by the customer when cancelled from a prompt', async () => {
        const setUp = await spinachSoldOut();

        await bothSoldOut(setUp, [REMOVE, SoldOutAnswer.CancelOrder]);

        const receipt = await receiptOf(setUp);
        expect(receipt.snapshot.version.cancelledBy).toBe(CancelledBy.Customer);
    });
});

/** Fries (250 ALL) from Kodra Burger Co., added to the order at 13:02. */
function addingFries(fields: Partial<IAddToDeliveryRequest> = {}): IAddToDeliveryRequest {
    return {
        restaurantId: KodraBurgerCo,
        items: [FRIES],
        confirmedArrivalAt: AT_THREE,
        idempotencyKey: toIdempotencyKey('add-1'),
        ...fields,
    };
}

/** Adds the fries at 13:02, and lets the money settle. */
async function addFries(
    setUp: ITestChanges,
    fields: Partial<IAddToDeliveryRequest> = {},
): Promise<AddResult> {
    setUp.test.clock.setTo(AT_ONE_O_TWO);
    const request = addingFries(fields);
    const result = await setUp.test.deliveries.addToDelivery(setUp.placed.bill.orderId, request);
    await settle();
    return result;
}

type AddResult = Result<IDeliveryParts, AddToDeliveryFailure>;

/** What the receipt's total went up by since the order was placed. */
const extraOf = (receipt: IOrderReceipt): number =>
    receipt.priceParts.total() - receipt.bill.priceParts.total();

describe('items added to a placed order (U158, U163)', () => {
    it("charges the order's card the difference", async () => {
        const setUp = await placedOrder();

        const result = await addFries(setUp);

        const receipt = await receiptOf(setUp);
        expect(result.isOk).toBe(true);
        expect(receipt.priceParts.foodTotal).toBe(600);
        const net = setUp.test.cards.net();
        const toPay = receipt.priceParts.toPay();
        expect(net).toBe(toPay);
    });

    it('puts the credits chosen toward it, and charges the card the rest', async () => {
        const setUp = await placedOrder();
        setUp.test.credits.balance = toMoney(1000);

        await addFries(setUp, { creditsToUse: toMoney(100) });

        const receipt = await receiptOf(setUp);
        const charges = setUp.test.cards.events.map((event) => event.amount);
        expect(receipt.priceParts.creditsUsed).toBe(100);
        const last = charges.at(-1);
        const extra = extraOf(receipt);
        expect(last).toBe(extra - 100);
        expect(setUp.test.credits.balance).toBe(900);
    });

    it('adds it to the cash due on a cash order', async () => {
        const setUp = await placedOrder({ payment: CASH });

        await addFries(setUp);

        const receipt = await receiptOf(setUp);
        expect(setUp.test.cards.events).toEqual([]);
        const toPay = receipt.priceParts.toPay();
        const placedToPay = receipt.bill.priceParts.toPay();
        const extra = extraOf(receipt);
        expect(toPay).toBe(placedToPay + extra);
    });

    it("keeps the order's promo code on the new price", async () => {
        const setUp = await placedOrder({ promoCode: 'SAVE100' });

        await addFries(setUp);

        const receipt = await receiptOf(setUp);
        const codes = receipt.priceParts.discounts.map((discount) => discount.promoCode);
        const codeList = codes.toArray();
        expect(codeList).toEqual(['SAVE100']);
    });

    it('adds nothing when the card refuses, and gives the credits back', async () => {
        const setUp = await placedOrder();
        setUp.test.credits.balance = toMoney(1000);
        setUp.test.cards.refusedCards = [CARD_ID];

        const result = await addFries(setUp, { creditsToUse: toMoney(100) });

        const receipt = await receiptOf(setUp);
        const parts = await setUp.test.deliveries.getDeliveryParts(setUp.placed.bill.orderId);
        expect(result).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect(valueOf(parts).parts).toHaveLength(1);
        const total = receipt.priceParts.total();
        const placedTotal = receipt.bill.priceParts.total();
        expect(total).toBe(placedTotal);
        expect(setUp.test.credits.balance).toBe(1000);
    });

    it.each([
        ['unknown', 'unknownCards', PaymentFailure.CardNotFound],
        ['expired', 'expiredCards', PaymentFailure.CardExpired],
    ] as const)('adds nothing when the card is %s', async (_name, cards, code) => {
        const setUp = await placedOrder();
        setUp.test.cards[cards] = [CARD_ID];

        const result = await addFries(setUp);

        const parts = await setUp.test.deliveries.getDeliveryParts(setUp.placed.bill.orderId);
        const receipt = await receiptOf(setUp);
        expect(result).toEqual({ isOk: false, code });
        expect(valueOf(parts).parts).toHaveLength(1);
        const totals = [receipt.priceParts.total(), receipt.bill.priceParts.total()];
        expect(totals[0]).toBe(totals[1]);
    });

    it('spends no credits, and is not refused for want of an amount, when none are chosen', async () => {
        const setUp = await placedOrder();
        setUp.test.credits.balance = toMoney(1000);

        const result = await addFries(setUp, { creditsToUse: NOTHING });

        const receipt = await receiptOf(setUp);
        expect(result.isOk).toBe(true);
        expect(setUp.test.credits.balance).toBe(1000);
        expect(receipt.priceParts.creditsUsed).toBe(0);
    });

    it('refuses credits beyond what the addition costs', async () => {
        const setUp = await placedOrder();
        setUp.test.credits.balance = toMoney(5000);

        const result = await addFries(setUp, { creditsToUse: toMoney(2000) });

        expect(result).toEqual({ isOk: false, code: CreditFailure.OverOrderTotal });
    });

    it('pays once for a retried addition', async () => {
        const setUp = await placedOrder();
        await addFries(setUp);
        const charged = setUp.test.cards.events.length;

        const retry = await addFries(setUp);

        expect(retry.isOk).toBe(true);
        expect(setUp.test.cards.events).toHaveLength(charged);
    });

    it('gives the payment back when the addition cannot be made after all', async () => {
        const setUp = await placedOrder();
        const orderId = setUp.placed.bill.orderId;
        const refusing = (): Promise<Result<never, typeof PartFailure.CannotAddOn>> => {
            const refused = fail(PartFailure.CannotAddOn);
            return Promise.resolve(refused);
        };
        const order = await setUp.test.orders.storedOrder(orderId);
        const delivery = await setUp.test.deliveries.deliveryOf(order!);
        const request = addingFries();

        const result = await setUp.test.checkout.payAndAdd(order!, delivery, request, refusing);

        expect(result).toEqual({ isOk: false, code: PartFailure.CannotAddOn });
        const net = setUp.test.cards.net();
        const paid = setUp.placed.bill.priceParts.toPay();
        expect(net).toBe(paid);
    });
});

describe('what was paid for an order, for a problem refund (U201)', () => {
    it('gives each line at its price, and the food and delivery as paid', async () => {
        const setUp = await placedOrder();
        const orderId = setUp.placed.bill.orderId;

        const paid = await setUp.test.checkout.paidFor(orderId);

        const parts = setUp.placed.bill.priceParts;
        const food = parts.foodAfterPromotions();
        const delivery = parts.deliveryAfterPromotions();
        const lines = paid?.linesPaid.toArray();
        expect(lines).toEqual([150, 200]);
        expect(paid?.mostRefund).toBe(food + delivery);
    });

    it('takes off each line its share of the item-level deals', async () => {
        const setUp = await placedOrder();
        const orderId = setUp.placed.bill.orderId;
        setUp.test.promotions.lineDeals = [[FIFTY, NOTHING]];

        const paid = await setUp.test.checkout.paidFor(orderId);

        const lines = paid?.linesPaid.toArray();
        expect(lines).toEqual([100, 200]);
    });

    it('knows nothing of an order it does not have', async () => {
        const setUp = await placedOrder();

        const paid = await setUp.test.checkout.paidFor(UNKNOWN_ORDER);

        expect(paid).toBeUndefined();
    });
});
