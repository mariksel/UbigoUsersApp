import type { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type {
    AddTipFailure,
    CheckoutQuoteFailure,
    PlaceCheckoutFailure,
} from '../../application-core/orders/checkout-api';
import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IOrderReceipt } from '../../application-core/orders/order-receipt';
import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import type { IAddTipRequest } from '../../application-core/orders/tip-request';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { CreditFailure } from '../../domain/credits/credit-failure';
import type { OrderLine } from '../../domain/orders/order-line';
import { OrderFailure } from '../../domain/orders/order-failure';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { OrderStatus } from '../../domain/orders/order-status';
import { TipPaidWith } from '../../domain/orders/pricing/after-delivery-tip';
import type { PaymentChoice } from '../../domain/orders/pricing/payment-choice';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import type { CheckoutQuote } from '../../domain/orders/pricing/checkout-quote';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { TipPercent } from '../../domain/orders/pricing/tip-percent';
import { ScheduleFailure } from '../../domain/orders/schedule-failure';
import { toCardId } from '../../domain/payments/card-id';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { PromotionFailure } from '../../domain/promotions/promotion-failure';
import { toPromotionId } from '../../domain/promotions/promotion-id';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { toCount } from '../../domain/system/math/math';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { SampleRestaurantId, SampleShopId } from '../restaurants/sample-restaurants';
import type { ITestCheckout } from './checkout.testing';
import { testCheckout } from './checkout.testing';
import { arrangements, PICKUP, slotAt, tirane } from './arrangements.testing';
import { ORDER_BILLS_STORE } from './order-bills-store';
import { BYREK, PEPPERONI, placing, QOFTE, signIn, SOMEONE_ELSE } from './orders.testing';

/** 10:20 in Tirana, before Pizzeria Vesa opens at 11:00. */
const TWENTY_PAST_TEN = tirane(10, 20);
/** The 11:00 slot, as Pizzeria Vesa opens: its 20 minutes of cooking cannot be done by then. */
const ELEVEN = slotAt(11);
const lek = toMoney;
const CARD_ID = toCardId('card-1');
const CARD: PaymentChoice = { method: PaymentMethod.Card, cardId: CARD_ID };
const CASH: PaymentChoice = { method: PaymentMethod.Cash, payWith: null };
const AN_HOUR = Duration.ofMinutes(60);
const AFTER_ANSWER = Duration.ofSeconds(46);
const TEN_HOURS = Duration.ofMinutes(600);
const ONE = toCount(1);
const TEN = toCount(10);
const SETTLING_TURNS = 30;

const SAVE_200: IPriceDiscount = {
    promotionId: toPromotionId('save-200'),
    name: 'Save 200',
    promoCode: 'SAVE200',
    target: PromotionTarget.Food,
    amount: lek(200),
};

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

/** Checkout's fields for an order of one restaurant, as the Orders fake's tests place it. */
function oneRestaurant(order: IPlaceOrderRequest): CheckoutFields {
    const { restaurantId, items, deliveryAddress, noteForRestaurant, idempotencyKey } = order;
    return {
        parts: [{ restaurantId, items }],
        deliveryAddress,
        noteForRestaurant,
        idempotencyKey,
    };
}

/** A checkout of Pizzeria Vesa's two pepperoni pizzas, 2,500 ALL with a 150 ALL fee. */
function checkingOut(
    fields: Partial<IPlaceCheckoutRequest> = {},
    key = 'key-1',
): IPlaceCheckoutRequest {
    const order = placing(SampleRestaurantId.PizzeriaVesa, [PEPPERONI], key);
    return {
        parts: [{ restaurantId: order.restaurantId, items: order.items }],
        deliveryAddress: order.deliveryAddress,
        noteForRestaurant: order.noteForRestaurant,
        idempotencyKey: order.idempotencyKey,
        promoCode: null,
        tip: { kind: TipKind.None },
        creditsToUse: lek(0),
        payment: CASH,
        ...fields,
    };
}

async function signedIn(): Promise<ITestCheckout> {
    const test = testCheckout();
    await signIn(test);
    return test;
}

type CheckoutFields = Partial<IPlaceCheckoutRequest>;
type QuoteResult = Result<CheckoutQuote, CheckoutQuoteFailure>;
type PlaceResult = Result<IOrderReceipt, PlaceCheckoutFailure>;

function quoting(test: ITestCheckout, fields: CheckoutFields = {}): Promise<QuoteResult> {
    const request = checkingOut(fields);
    return test.checkout.quote(request);
}

function placeCheckout(
    test: ITestCheckout,
    fields: CheckoutFields = {},
    key = 'key-1',
): Promise<PlaceResult> {
    const request = checkingOut(fields, key);
    return test.checkout.placeOrder(request);
}

async function placed(
    test: ITestCheckout,
    fields: CheckoutFields = {},
    key = 'key-1',
): Promise<IOrderReceipt> {
    const result = await placeCheckout(test, fields, key);
    return valueOf(result);
}

/** Places five orders, each under its own key. */
async function placeFive(test: ITestCheckout): Promise<void> {
    for (const key of ['a', 'b', 'c', 'd', 'e']) {
        await placed(test, {}, key);
    }
}

async function billCount(test: ITestCheckout): Promise<number> {
    const store = test.backend.store(ORDER_BILLS_STORE);
    const bills = await store.getAll();
    return bills.length;
}

describe('quoting at checkout', () => {
    it('lists every price part, with the tip choices', async () => {
        const test = await signedIn();

        const result = await quoting(test);

        const quote = valueOf(result);
        const parts = quote.priceParts;
        const amounts = [
            parts.foodTotal,
            parts.deliveryFee.charged(),
            parts.serviceFee,
            parts.total(),
            parts.toPay(),
        ];
        expect(amounts).toEqual([2500, 150, 130, 2780, 2780]);
        const options = quote.tipOptions.toArray();
        expect(options).toEqual([
            { percent: 5, amount: 130 },
            { percent: 10, amount: 250 },
            { percent: 15, amount: 380 },
        ]);
        expect(quote.restaurantName).toBe('Pizzeria Vesa');
    });

    it("makes a member's base delivery fee free above 700 ALL", async () => {
        const test = await signedIn();
        test.membership.isMember = true;

        const result = await quoting(test);

        const fee = valueOf(result).priceParts.deliveryFee;
        const shown = [fee.isFreeForMember, fee.charged(), fee.memberSaving()];
        expect(shown).toEqual([true, 0, 150]);
    });

    it('applies a promo code, taking the service fee and tip from the food after it', async () => {
        const test = await signedIn();
        test.promotions.codes = new Map([['SAVE200', SAVE_200]]);
        const tip = { kind: TipKind.Percent, percent: TipPercent.Ten } as const;

        const result = await quoting(test, { promoCode: 'SAVE200', tip });

        const parts = valueOf(result).priceParts;
        const shown = [parts.foodAfterPromotions(), parts.serviceFee, parts.tip];
        expect(shown).toEqual([2300, 120, 230]);
    });

    it.each<[string, CheckoutFields, string]>([
        ['a promo code that does not apply', { promoCode: 'NOPE' }, PromotionFailure.CodeUnknown],
        ['more credits than the balance', { creditsToUse: lek(501) }, CreditFailure.NotEnough],
        ['credits above the total', { creditsToUse: lek(481) }, CreditFailure.OverOrderTotal],
        [
            'an item from another restaurant',
            { parts: [{ restaurantId: SampleRestaurantId.PizzeriaVesa, items: [BYREK] }] },
            OrderFailure.ItemUnavailable,
        ],
        ['no restaurant', { parts: [] }, OrderFailure.NoItems],
    ])('refuses %s', async (_name, fields, code) => {
        const test = await signedIn();
        test.credits.balance = lek(500);
        const order = placing();
        const cheap = { ...oneRestaurant(order), ...fields };

        const result = await quoting(test, cheap);

        expect(result).toEqual({ isOk: false, code: code });
    });

    it('refuses a customer who is not signed in', async () => {
        const test = testCheckout();

        const result = await quoting(test);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('refuses a closed restaurant', async () => {
        const lateAtNight = MANUAL_CLOCK_START.plus(TEN_HOURS);
        const test = testCheckout(undefined, lateAtNight);
        await signIn(test);

        const result = await quoting(test);

        expect(result).toEqual({ isOk: false, code: OrderFailure.RestaurantClosed });
    });

    it('honours "fail the next call"', async () => {
        const test = await signedIn();
        test.backend.failNextCall();

        const result = await quoting(test);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('placing from checkout', () => {
    it('spends the credits chosen and leaves the rest to pay in cash', async () => {
        const test = await signedIn();
        test.credits.balance = lek(1000);

        const receipt = await placed(test, { creditsToUse: lek(780) });

        const { bill, snapshot } = receipt;
        const status = snapshot.version.status();
        const shown = [bill.priceParts.creditsUsed, bill.cashDue(), bill.cardCharged()];
        expect(shown).toEqual([780, 2000, 0]);
        expect(test.credits.balance).toBe(220);
        expect(status).toBe(OrderStatus.AwaitingAcceptance);
        expect(snapshot.order.id).toBe(bill.orderId);
    });

    it('adds a checkout tip to the cash due', async () => {
        const test = await signedIn();
        const tip = { kind: TipKind.Custom, amount: lek(100) } as const;

        const receipt = await placed(test, { tip });

        const cashDue = receipt.bill.cashDue();
        expect(cashDue).toBe(2880);
    });

    it('charges a card in full for what the credits leave', async () => {
        const test = await signedIn();
        test.credits.balance = lek(500);

        const receipt = await placed(test, { creditsToUse: lek(500), payment: CARD });

        const shown = [receipt.bill.cardCharged(), receipt.bill.cashDue(), test.cards.net()];
        expect(shown).toEqual([2280, 0, 2280]);
    });

    it('charges a pickup order to a card in the app, with no fees (U145)', async () => {
        const test = await signedIn();

        const receipt = await placed(test, { arrangements: PICKUP, payment: CARD });

        const shown = [receipt.bill.cardCharged(), receipt.bill.cashDue(), test.cards.net()];
        expect(shown).toEqual([2500, 0, 2500]);
    });

    it('has the driver collect nothing when credits cover everything', async () => {
        const test = await signedIn();
        test.credits.balance = lek(5000);

        const receipt = await placed(test, { creditsToUse: lek(2780), payment: CARD });

        const cashDue = receipt.bill.cashDue();
        expect([cashDue, receipt.bill.cardPaymentId]).toEqual([0, null]);
        expect(test.cards.events).toEqual([]);
    });

    it('makes one order, one charge and one spend for one key', async () => {
        const test = await signedIn();
        test.credits.balance = lek(1000);
        const fields: CheckoutFields = { creditsToUse: lek(100), payment: CARD };

        const first = await placed(test, fields);
        const second = await placed(test, fields);

        const bills = await billCount(test);
        const spends = test.credits.spendCount();
        expect(second.bill.orderId).toBe(first.bill.orderId);
        expect([test.cards.events.length, spends, bills]).toEqual([1, 1, 1]);
    });

    it('counts the promo code once', async () => {
        const test = await signedIn();
        test.promotions.codes = new Map([['SAVE200', SAVE_200]]);

        await placed(test, { promoCode: 'SAVE200' });
        const receipt = await placed(test, { promoCode: 'SAVE200' });

        const discounts = receipt.bill.priceParts.discounts.toArray();
        expect(test.promotions.redeemed).toEqual(['key-1']);
        expect(discounts).toEqual([SAVE_200]);
    });

    it('makes nothing, and gives the credits back, when the card is refused', async () => {
        const test = await signedIn();
        test.credits.balance = lek(1000);
        test.cards.refusedCards = [CARD_ID];

        const result = await placeCheckout(test, { creditsToUse: lek(300), payment: CARD });

        const bills = await billCount(test);
        expect(result).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect([test.credits.balance, bills]).toEqual([1000, 0]);
    });

    it('makes nothing when the card is unknown', async () => {
        const test = await signedIn();
        test.cards.unknownCards = [CARD_ID];

        const result = await placeCheckout(test, { payment: CARD });

        expect(result).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it('makes nothing, and gives the credits back, when the card has expired (U209)', async () => {
        const test = await signedIn();
        test.credits.balance = lek(1000);
        test.cards.expiredCards = [CARD_ID];

        const result = await placeCheckout(test, { creditsToUse: lek(300), payment: CARD });

        const bills = await billCount(test);
        const page = await test.orders.listOrders({ pageNumber: ONE, pageSize: TEN });
        expect(result).toEqual({ isOk: false, code: PaymentFailure.CardExpired });
        expect([test.credits.balance, bills, valueOf(page).totalCount]).toEqual([1000, 0, 1]);
        expect(test.cards.events).toEqual([]);
    });

    it('refuses a tip on a pickup order, which offers none (U150)', async () => {
        const test = await signedIn();
        const tip = { kind: TipKind.Custom, amount: lek(100) } as const;
        const pickup = { arrangements: PICKUP, tip, payment: CARD };

        const quoted = await quoting(test, pickup);
        const result = await placeCheckout(test, pickup);

        const bills = await billCount(test);
        expect(quoted).toEqual({ isOk: false, code: OrderFailure.TipNotOffered });
        expect(result).toEqual({ isOk: false, code: OrderFailure.TipNotOffered });
        expect([bills, test.cards.events.length]).toEqual([0, 0]);
    });

    it('gives the card and credits back when the code no longer applies', async () => {
        const test = await signedIn();
        test.credits.balance = lek(1000);
        test.promotions.isRedeemRefused = true;

        const result = await placeCheckout(test, { creditsToUse: lek(300), payment: CARD });

        const net = test.cards.net();
        expect(result).toEqual({ isOk: false, code: PromotionFailure.UsedUp });
        expect([net, test.credits.balance]).toEqual([0, 1000]);
    });

    it.each<[string, number | null, boolean]>([
        ['less than the cash due', 2779, false],
        ['the cash due', 2780, true],
        ['no amount', null, true],
    ])('with cash, takes paying with %s: %s', async (_name, payWith, isTaken) => {
        const test = await signedIn();
        const payment: PaymentChoice = {
            method: PaymentMethod.Cash,
            payWith: payWith === null ? null : lek(payWith),
        };

        const result = await placeCheckout(test, { payment });

        expect(result.isOk).toBe(isTaken);
    });

    it('keeps the change the driver brings', async () => {
        const test = await signedIn();
        const payment: PaymentChoice = { method: PaymentMethod.Cash, payWith: lek(3000) };

        const receipt = await placed(test, { payment });

        const change = receipt.bill.changeDue();
        expect(change).toBe(220);
    });

    it('refuses a slot the kitchen cannot reach, as too soon (U208)', async () => {
        const test = testCheckout(undefined, TWENTY_PAST_TEN);
        await signIn(test);
        const atOpening = arrangements({ slot: ELEVEN });

        const result = await placeCheckout(test, { arrangements: atOpening });

        expect(result).toEqual({ isOk: false, code: ScheduleFailure.TooSoon });
    });

    it('places a scheduled order while five are in progress (U210)', async () => {
        const test = await signedIn();
        await placeFive(test);
        const later = arrangements({ slot: slotAt(15) });

        const scheduled = await placeCheckout(test, { arrangements: later }, 'f');

        expect(scheduled.isOk).toBe(true);
    });

    it('refuses a sixth order in progress, until one ends', async () => {
        const test = await signedIn();
        await placeFive(test);

        const sixth = await placeCheckout(test, {}, 'f');
        test.clock.advanceBy(AN_HOUR);
        const later = await placeCheckout(test, {}, 'g');

        expect(sixth).toEqual({ isOk: false, code: OrderFailure.TooManyInProgress });
        expect(later.isOk).toBe(true);
    });

    it('refuses a customer who is not signed in', async () => {
        const test = testCheckout();

        const result = await placeCheckout(test);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('honours "fail the next call", placing nothing', async () => {
        const test = await signedIn();
        test.backend.failNextCall();

        const result = await placeCheckout(test);

        const bills = await billCount(test);
        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(bills).toBe(0);
    });

    it('keeps the bill through a restart', async () => {
        const test = await signedIn();
        const tip = { kind: TipKind.Custom, amount: lek(50) } as const;
        const receipt = await placed(test, { tip });
        const reopened = testCheckout(test.factory);
        await signIn(reopened);

        const result = await reopened.checkout.receipt(receipt.bill.orderId);

        expect(valueOf(result).bill.priceParts.tip).toBe(50);
    });

    it('forgets every bill at a reset', async () => {
        const test = await signedIn();
        await placed(test);

        await test.backend.reset();

        const bills = await billCount(test);
        expect(bills).toBe(0);
    });
});

describe('giving the money back', () => {
    it('refunds the card and returns the credits when the restaurant declines', async () => {
        const test = await signedIn();
        test.credits.balance = lek(500);
        const zgaraOrder = placing(SampleRestaurantId.ZgaraEAgimit, [QOFTE]);
        const zgara = oneRestaurant(zgaraOrder);
        const receipt = await placed(test, { ...zgara, creditsToUse: lek(100), payment: CARD });
        const answered = test.clock.now().plus(AFTER_ANSWER);

        test.scheduler.advanceTo(answered);
        await settle();

        const store = test.backend.store(ORDER_BILLS_STORE);
        const stored = await store.get(receipt.bill.orderId);
        const net = test.cards.net();
        expect([net, test.credits.balance]).toEqual([0, 500]);
        expect(stored?.settledAt).not.toBeNull();
    });

    it('refunds the card when the customer cancels', async () => {
        const test = await signedIn();
        const receipt = await placed(test, { payment: CARD });

        await test.orders.cancelOrder(receipt.bill.orderId);
        await settle();

        const net = test.cards.net();
        expect(net).toBe(0);
    });

    it('keeps the money of a delivered order', async () => {
        const test = await signedIn();
        await placed(test, { payment: CARD });
        test.clock.advanceBy(AN_HOUR);

        await test.checkout.start();

        const net = test.cards.net();
        expect(net).toBe(2780);
    });
});

describe('18+ items at checkout (FND-87)', () => {
    const beer = { menuItemId: toMenuItemId('fiku-beer-0-5l'), optionIds: [], quantity: ONE };
    const apples = { menuItemId: toMenuItemId('fiku-apples-1kg'), optionIds: [], quantity: ONE };
    const fiku = { parts: [{ restaurantId: SampleShopId.MarketFiku, items: [beer, apples] }] };

    it('carry their mark on the quote and the order lines', async () => {
        const test = await signedIn();
        const confirmed = { ...fiku, arrangements: arrangements({ isAgeConfirmed: true }) };

        const quoted = await quoting(test, confirmed);
        const receipt = await placed(test, confirmed);

        const order = await test.orders.getOrder(receipt.bill.orderId);
        const marksOf = (lines: List<OrderLine>): readonly boolean[] =>
            lines.map((line) => line.isAgeRestricted).toArray();
        const quotedLines = valueOf(quoted).lines;
        const orderLines = valueOf(order).order.lines;
        const marks = [quotedLines, orderLines].map(marksOf);
        expect(marks).toEqual([
            [true, false],
            [true, false],
        ]);
    });
});

describe('the receipt', () => {
    it('reads an order placed without checkout as paid in cash', async () => {
        const test = await signedIn();
        const request = placing();
        const placedOrder = await test.orders.placeOrder(request);
        const order = valueOf(placedOrder);

        const result = await test.checkout.receipt(order.order.id);

        const parts = valueOf(result).bill.priceParts;
        const shown = [parts.foodTotal, parts.deliveryFee.charged(), parts.serviceFee];
        expect(shown).toEqual([150, 100, 0]);
    });

    it("refuses another customer's order", async () => {
        const test = await signedIn();
        const receipt = await placed(test);
        await signIn(test, SOMEONE_ELSE);

        const result = await test.checkout.receipt(receipt.bill.orderId);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });

    it('honours "fail the next call", then reads as before', async () => {
        const test = await signedIn();
        const receipt = await placed(test);
        test.backend.failNextCall();

        const failed = await test.checkout.receipt(receipt.bill.orderId);
        const again = await test.checkout.receipt(receipt.bill.orderId);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(valueOf(again).bill).toEqual(receipt.bill);
    });
});

describe('a tip after delivery', () => {
    function tipFor(
        test: ITestCheckout,
        orderReceipt: IOrderReceipt,
        fields: Partial<IAddTipRequest> = {},
    ): Promise<Result<IOrderReceipt, AddTipFailure>> {
        const request: IAddTipRequest = {
            orderId: orderReceipt.bill.orderId,
            amount: lek(200),
            payment: { paidWith: TipPaidWith.Card, cardId: CARD_ID },
            idempotencyKey: toIdempotencyKey('tip-1'),
            ...fields,
        };
        return test.checkout.addTip(request);
    }

    async function delivered(test: ITestCheckout): Promise<IOrderReceipt> {
        const receipt = await placed(test);
        test.clock.advanceBy(AN_HOUR);
        return receipt;
    }

    it('is charged to the card and shown on the receipt', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);

        const result = await tipFor(test, receipt);

        const { bill } = valueOf(result);
        const shown = [bill.tips(), test.cards.net()];
        expect(shown).toEqual([200, 200]);
    });

    it('can be paid with credits', async () => {
        const test = await signedIn();
        test.credits.balance = lek(300);
        const receipt = await delivered(test);

        const result = await tipFor(test, receipt, { payment: { paidWith: TipPaidWith.Credits } });

        expect(valueOf(result).bill.tipAfterDelivery?.paidWith).toBe(TipPaidWith.Credits);
        expect(test.credits.balance).toBe(100);
    });

    it('is added once for one key', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);

        await tipFor(test, receipt);
        const again = await tipFor(test, receipt);

        const tips = valueOf(again).bill.tips();
        expect([tips, test.cards.events.length]).toEqual([200, 1]);
    });

    it('is taken once per order', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);
        await tipFor(test, receipt);
        const otherKey = toIdempotencyKey('tip-2');

        const second = await tipFor(test, receipt, { idempotencyKey: otherKey });

        expect(second).toEqual({ isOk: false, code: OrderFailure.TipAlreadyAdded });
    });

    it('waits for the delivery', async () => {
        const test = await signedIn();
        const receipt = await placed(test);

        const result = await tipFor(test, receipt);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotDelivered });
    });

    it('refuses a tip of nothing', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);

        const result = await tipFor(test, receipt, { amount: lek(0) });

        expect(result).toEqual({ isOk: false, code: OrderFailure.TipEmpty });
    });

    it.each<[string, (test: ITestCheckout) => void, Partial<IAddTipRequest>, string]>([
        [
            'a refused card',
            (test: ITestCheckout): void => {
                test.cards.refusedCards = [CARD_ID];
            },
            {},
            PaymentFailure.CardRefused,
        ],
        [
            'too few credits',
            (): void => undefined,
            { payment: { paidWith: TipPaidWith.Credits } },
            CreditFailure.NotEnough,
        ],
    ])('refuses %s', async (_name, arrange, fields, code) => {
        const test = await signedIn();
        const receipt = await delivered(test);
        arrange(test);

        const result = await tipFor(test, receipt, fields);

        expect(result).toEqual({ isOk: false, code: code });
    });

    it('refuses an order of someone else', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);
        await signIn(test, SOMEONE_ELSE);

        const result = await tipFor(test, receipt);

        expect(result).toEqual({ isOk: false, code: OrderFailure.NotFound });
    });

    it('honours "fail the next call"', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);
        test.backend.failNextCall();

        const result = await tipFor(test, receipt);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('refuses a customer who is not signed in', async () => {
        const test = await signedIn();
        const receipt = await delivered(test);
        await test.sessions.clearSession();

        const result = await tipFor(test, receipt);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });
});
