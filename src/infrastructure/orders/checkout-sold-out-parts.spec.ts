import { describe, expect, it } from 'vitest';

import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IDeliveryParts } from '../../application-core/orders/delivery-parts';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartStatus } from '../../domain/orders/parts/part-status';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutFailure } from '../../domain/orders/sold-out-failure';
import { toCardId } from '../../domain/payments/card-id';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { tirane } from './arrangements.testing';
import type { ITestCheckout } from './checkout.testing';
import { testCheckout } from './checkout.testing';
import { FRIES } from './delivery-parts.testing';
import { FakeSoldOutApi } from './fake-sold-out-api';
import { BYREK, signIn } from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';

/** 13:00 in Tirana, when the delivery is placed. */
const AT_ONE = tirane(13);
/** 13:02, when the restaurants find items sold out. */
const AT_ONE_O_TWO = tirane(13, 2);
/** 13:06, before a prompt raised at 13:02 runs out. */
const AT_ONE_O_SIX = tirane(13, 6);
/** 13:07, when a prompt raised at 13:02 runs out. */
const AT_ONE_O_SEVEN = tirane(13, 7);
const SETTLING_TURNS = 30;

const { ByrektoreLulja, KodraBurgerCo } = SampleRestaurantId;
const CARD_ID = toCardId('card-1');
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: CARD_ID };
const BYREK_LINE = toCount(0);
const FRIES_LINE = toCount(1);
const MEAT_BYREK = toMenuItemId('lulja-byrek-meat');
const ONION_RINGS = toMenuItemId('kodra-onion-rings');

/** A promo code that takes 100 ALL off the food. */
const SAVE_100: IPriceDiscount = {
    promotionId: toPromotionId('save-100'),
    name: '100 ALL off',
    promoCode: 'SAVE100',
    target: PromotionTarget.Food,
    amount: toMoney(100),
};

interface ITestParts {
    readonly test: ITestCheckout;
    readonly soldOut: FakeSoldOutApi;
    readonly placed: IOrderReceipt;
    readonly orderId: OrderId;
}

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

/** A spinach byrek from Byrektore Lulja and fries from Kodra Burger Co., paid by card. */
function byrekAndFries(fields: Partial<IPlaceCheckoutRequest> = {}): IPlaceCheckoutRequest {
    return {
        parts: [
            { restaurantId: ByrektoreLulja, items: [BYREK] },
            { restaurantId: KodraBurgerCo, items: [FRIES] },
        ],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: 'SAVE100',
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
        payment: CARD,
        idempotencyKey: toIdempotencyKey('combined-1'),
        ...fields,
    };
}

/** The combined delivery placed at 13:00 from checkout, the code SAVE100 on it. */
async function placedDelivery(fields: Partial<IPlaceCheckoutRequest> = {}): Promise<ITestParts> {
    const test = testCheckout(undefined, AT_ONE);
    await signIn(test);
    test.promotions.codes = new Map([['SAVE100', SAVE_100]]);
    const random = new FixedRandomSource([0.1, 0.2, 0.3]);
    const { backend, clock, scheduler, orders, deliveries } = test;
    const soldOut = new FakeSoldOutApi(backend, clock, scheduler, random, orders, deliveries);
    const request = byrekAndFries(fields);
    const result = await test.checkout.placeOrder(request);
    const placed = valueOf(result);
    return { test, soldOut, placed, orderId: placed.bill.orderId };
}

/** Has a restaurant find one of the delivery's lines sold out at 13:02. */
async function raise(setUp: ITestParts, line: number, substitute: MenuItemId): Promise<void> {
    setUp.test.clock.setTo(AT_ONE_O_TWO);
    const lineIndex = toCount(line);
    const raised = await setUp.soldOut.raiseSoldOut(setUp.orderId, lineIndex, substitute);
    valueOf(raised);
}

/** Answers the prompt about a line, then lets the money settle. */
async function answer(setUp: ITestParts, line: number, answer: SoldOutAnswer): Promise<void> {
    const items = await setUp.soldOut.getSoldOutItems(setUp.orderId);
    const prompt = valueOf(items).prompts.find((each) => each.lineIndex === line);
    await setUp.soldOut.answerPrompt(setUp.orderId, prompt!.id, answer);
    await settle();
}

async function partsOf(setUp: ITestParts): Promise<IDeliveryParts> {
    const result = await setUp.test.deliveries.getDeliveryParts(setUp.orderId);
    return valueOf(result);
}

async function receiptOf(setUp: ITestParts): Promise<IOrderReceipt> {
    const result = await setUp.test.checkout.receipt(setUp.orderId);
    return valueOf(result);
}

/** The fries' part emptied: found sold out and removed at 13:02. */
async function friesRemoved(): Promise<ITestParts> {
    const setUp = await placedDelivery();
    await raise(setUp, FRIES_LINE, ONION_RINGS);
    await answer(setUp, FRIES_LINE, SoldOutAnswer.RemoveItem);
    return setUp;
}

describe('a part of a combined delivery emptied by sold-out items (U194)', () => {
    it("is cancelled on its own as the restaurant's doing", async () => {
        const setUp = await friesRemoved();

        const parts = await partsOf(setUp);

        const versions = parts.parts.map((part) => part.version);
        const statuses = versions.map((version) => version!.status);
        expect(statuses).toEqual([PartStatus.Preparing, PartStatus.Cancelled]);
        expect(versions[1]?.cancelledBy).toBe(CancelledBy.SoldOut);
        expect(parts.stopOrder).toEqual([ByrektoreLulja]);
    });

    it('leaves the rest of the delivery going ahead', async () => {
        const setUp = await friesRemoved();

        const result = await setUp.test.orders.getOrder(setUp.orderId);

        const version = valueOf(result).version;
        const status = version.status();
        expect(status).toBe(OrderStatus.Preparing);
        expect(version.cancelledBy).toBeNull();
    });

    it("refunds the part's food, surcharge and service fee to the card", async () => {
        const setUp = await friesRemoved();

        const receipt = await receiptOf(setUp);

        const placedTotal = setUp.placed.priceParts.total();
        const total = receipt.priceParts.total();
        const surcharges = receipt.priceParts.deliveryFee.surchargesTotal();
        expect(receipt.priceParts.foodTotal).toBe(150);
        expect(surcharges).toBe(0);
        expect(receipt.cardRefunded).toBe(placedTotal - total);
        expect(receipt.priceParts.serviceFee).toBeLessThanOrEqual(
            setUp.placed.priceParts.serviceFee,
        );
    });

    it("keeps the code's use while the rest goes ahead", async () => {
        const setUp = await friesRemoved();

        await receiptOf(setUp);

        expect(setUp.test.promotions.released).toEqual([]);
    });

    it('is cancelled only when its prompt runs out, unanswered', async () => {
        const setUp = await placedDelivery();
        await raise(setUp, FRIES_LINE, ONION_RINGS);

        setUp.test.clock.setTo(AT_ONE_O_SIX);
        const before = await partsOf(setUp);
        setUp.test.clock.setTo(AT_ONE_O_SEVEN);
        const after = await partsOf(setUp);

        expect(before.parts[1]?.version!.status).toBe(PartStatus.Preparing);
        expect(after.parts[1]?.version!.status).toBe(PartStatus.Cancelled);
        expect(after.parts[1]?.version!.cancelledBy).toBe(CancelledBy.SoldOut);
    });

    it('goes ahead again once its substitute is approved in time', async () => {
        const setUp = await placedDelivery();
        await raise(setUp, FRIES_LINE, ONION_RINGS);

        await answer(setUp, FRIES_LINE, SoldOutAnswer.ApproveSubstitute);
        setUp.test.clock.setTo(AT_ONE_O_SEVEN);

        const parts = await partsOf(setUp);
        expect(parts.parts[1]?.version!.status).toBe(PartStatus.Preparing);
        expect(parts.stopOrder).toContain(KodraBurgerCo);
    });
});

describe('every part of a combined delivery emptied by sold-out items (U194)', () => {
    it("cancels the order as the restaurant's doing and gives everything back", async () => {
        const setUp = await friesRemoved();
        await raise(setUp, BYREK_LINE, MEAT_BYREK);
        await answer(setUp, BYREK_LINE, SoldOutAnswer.RemoveItem);

        const result = await setUp.test.orders.getOrder(setUp.orderId);
        const receipt = await receiptOf(setUp);

        const version = valueOf(result).version;
        const status = version.status();
        const paid = setUp.placed.priceParts.toPay();
        expect(status).toBe(OrderStatus.Cancelled);
        expect(version.cancelledBy).toBe(CancelledBy.SoldOut);
        expect(receipt.cardRefunded).toBe(paid);
        expect(setUp.test.promotions.released).toEqual([setUp.orderId]);
    });
});

describe('cancelling from a prompt in a combined delivery (U175)', () => {
    it("cancels only the part holding the line, as the customer's", async () => {
        const setUp = await placedDelivery();
        await raise(setUp, FRIES_LINE, ONION_RINGS);

        await answer(setUp, FRIES_LINE, SoldOutAnswer.CancelOrder);

        const parts = await partsOf(setUp);
        const result = await setUp.test.orders.getOrder(setUp.orderId);
        const status = valueOf(result).version.status();
        expect(parts.parts[1]?.version!.cancelledBy).toBe(CancelledBy.Customer);
        expect(status).toBe(OrderStatus.Preparing);
    });
});

describe('finding an item sold out in a combined delivery', () => {
    it("suggests a substitute from the menu of the line's own restaurant", async () => {
        const setUp = await placedDelivery();
        setUp.test.clock.setTo(AT_ONE_O_TWO);

        const raised = await setUp.soldOut.raiseSoldOut(setUp.orderId, FRIES_LINE, ONION_RINGS);

        expect(valueOf(raised).substituteName).toBe('Onion rings');
    });

    it('is refused for a line of a part already cancelled', async () => {
        const setUp = await friesRemoved();
        await raise(setUp, BYREK_LINE, MEAT_BYREK);

        const raised = await setUp.soldOut.raiseSoldOut(setUp.orderId, FRIES_LINE, ONION_RINGS);

        expect(raised).toEqual({ isOk: false, code: SoldOutFailure.TooLate });
    });
});
