import { describe, expect, it } from 'vitest';

import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { HandoverFailure } from '../../domain/orders/handover-failure';
import { IdCheck } from '../../domain/orders/id-check';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { toCardId } from '../../domain/payments/card-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import { SampleShopId } from '../restaurants/sample-restaurants';
import { arrangements } from './arrangements.testing';
import type { ITestCheckout } from './checkout.testing';
import { testCheckout } from './checkout.testing';
import { FakeOrderArrangementsApi } from './fake-order-arrangements-api';
import { FakeSoldOutApi } from './fake-sold-out-api';
import { signIn } from './orders.testing';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const ONE = toCount(1);
const BEER_PRICE = 150;
const TOMATOES_PRICE = 180;
const BEER = { menuItemId: toMenuItemId('fiku-beer-0-5l'), optionIds: [], quantity: ONE };
const APPLES = { menuItemId: toMenuItemId('fiku-apples-1kg'), optionIds: [], quantity: ONE };
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: toCardId('card-1') };
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };
const AN_HOUR = Duration.ofMinutes(60);
const TWO_MINUTES = Duration.ofMinutes(2);
const TOMATOES = { menuItemId: toMenuItemId('fiku-tomatoes-1kg'), optionIds: [], quantity: ONE };
const BEER_ID = toMenuItemId('fiku-beer-0-5l');
const WINE_ID = toMenuItemId('fiku-red-wine-0-75l');
const FIRST_LINE = toCount(0);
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

/** A beer (18+) and a bag of apples from Market Fiku, the customer's age confirmed. */
function beerAndApples(payment: PaymentChoice): IPlaceCheckoutRequest {
    return {
        parts: [{ restaurantId: SampleShopId.MarketFiku, items: [BEER, APPLES] }],
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: toMoney(0),
        payment,
        idempotencyKey: toIdempotencyKey('order-1'),
        arrangements: arrangements({ isAgeConfirmed: true }),
    };
}

/**
 * The order placed, its ID check made to fail by Demo, and its receipt once it is handed over
 * and its money settled.
 */
async function handedOverWithoutId(payment: PaymentChoice): Promise<{
    readonly test: ITestCheckout;
    readonly placed: IOrderReceipt;
    readonly after: IOrderReceipt;
}> {
    const test = testCheckout();
    await signIn(test);
    const customers = new FakeSignedInCustomer(test.backend, test.sessions);
    const handover = new FakeOrderArrangementsApi(
        test.backend,
        test.clock,
        test.orders,
        customers,
    );
    const request = beerAndApples(payment);
    const result = await test.checkout.placeOrder(request);
    const placed = valueOf(result);
    const failing = await handover.failIdCheck(placed.bill.orderId);
    valueOf(failing);
    test.clock.advanceBy(AN_HOUR);
    await settle();
    const receipt = await test.checkout.receipt(placed.bill.orderId);
    return { test, placed, after: valueOf(receipt) };
}

describe('the money after a failed ID check (FND-87, FND-100, U176)', () => {
    it('refunds the 18+ items to the card on a card order', async () => {
        const { test, placed, after } = await handedOverWithoutId(CARD);

        const food = [placed.priceParts.foodTotal, after.priceParts.foodTotal];
        const net = test.cards.net();
        const toPay = [placed.priceParts.toPay(), after.priceParts.toPay()];
        expect(food[0]! - food[1]!).toBe(BEER_PRICE);
        expect(after.cardRefunded).toBe(toPay[0]! - toPay[1]!);
        expect(net).toBe(toPay[1]);
    });

    it('collects less cash on a cash order, charging nothing', async () => {
        const { test, placed, after } = await handedOverWithoutId(CASH);

        const food = [placed.priceParts.foodTotal, after.priceParts.foodTotal];
        const toPay = [placed.priceParts.toPay(), after.priceParts.toPay()];
        expect(food[0]! - food[1]!).toBe(BEER_PRICE);
        expect(toPay[1]).toBeLessThan(toPay[0]!);
        expect(test.cards.events).toEqual([]);
    });
});

interface ISubstituted {
    readonly test: ITestCheckout;
    readonly handover: FakeOrderArrangementsApi;
    readonly placed: IOrderReceipt;
}

/**
 * Apples and tomatoes from Market Fiku, the customer's age confirmed, paid by card; two minutes
 * on, the apples are found sold out with the substitute given, and the customer approves it.
 */
async function substitutedFor(
    substitute: typeof BEER_ID,
    isCardRefusing = false,
): Promise<ISubstituted> {
    const test = testCheckout();
    await signIn(test);
    const customers = new FakeSignedInCustomer(test.backend, test.sessions);
    const handover = new FakeOrderArrangementsApi(
        test.backend,
        test.clock,
        test.orders,
        customers,
    );
    const random = new FixedRandomSource([0.1, 0.2, 0.3]);
    const { backend, clock, scheduler, orders, deliveries } = test;
    const soldOut = new FakeSoldOutApi(backend, clock, scheduler, random, orders, deliveries);
    const request = {
        ...beerAndApples(CARD),
        parts: [{ restaurantId: SampleShopId.MarketFiku, items: [APPLES, TOMATOES] }],
    };
    const result = await test.checkout.placeOrder(request);
    const placed = valueOf(result);
    const { orderId } = placed.bill;
    test.clock.advanceBy(TWO_MINUTES);
    const raised = await soldOut.raiseSoldOut(orderId, FIRST_LINE, substitute);
    const prompt = valueOf(raised);
    test.cards.refusedCards = isCardRefusing ? ['card-1'] : [];
    await soldOut.answerPrompt(orderId, prompt.id, SoldOutAnswer.ApproveSubstitute);
    await settle();
    return { test, handover, placed };
}

describe('an approved 18+ substitute at the handover (FND-87, U176, U230)', () => {
    it('is ID-checked, and withheld and refunded to the card when the check fails', async () => {
        const { test, handover, placed } = await substitutedFor(BEER_ID);
        const { orderId } = placed.bill;
        const checking = await handover.getArrangements(orderId);

        const failing = await handover.failIdCheck(orderId);
        test.clock.advanceBy(AN_HOUR);
        await settle();

        const details = await handover.getArrangements(orderId);
        const receipt = await test.checkout.receipt(orderId);
        const withheld = valueOf(details)
            .withheldLines.map((line) => line.menuItemId)
            .toArray();
        const after = valueOf(receipt);
        const toPay = [placed.priceParts.toPay(), after.priceParts.toPay()];
        expect(valueOf(checking).idCheck).toBe(IdCheck.Pending);
        expect(failing.isOk).toBe(true);
        expect(withheld).toEqual([BEER_ID]);
        expect(after.priceParts.foodTotal).toBe(TOMATOES_PRICE);
        expect(after.cardRefunded).toBe(toPay[0]! - toPay[1]!);
    });

    it('is not checked once taken back for a card refusing what it costs more (U211)', async () => {
        const { handover, placed } = await substitutedFor(WINE_ID, true);
        const { orderId } = placed.bill;

        const failing = await handover.failIdCheck(orderId);

        expect(failing).toEqual({ isOk: false, code: HandoverFailure.NoIdCheck });
    });
});
