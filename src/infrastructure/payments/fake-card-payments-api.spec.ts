import { afterEach, describe, expect, it } from 'vitest';

import type { IChargeRequest } from '../../application-core/payments/charge-request';
import type { IRefundRequest } from '../../application-core/payments/refund-request';
import type { ISaveCardRequest } from '../../application-core/payments/save-card-request';
import { toCustomerId } from '../../domain/account/customer-id';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { toCardId } from '../../domain/payments/card-id';
import type { CardRefund } from '../../domain/payments/card-refund';
import { toExpiryMonth, toExpiryYear } from '../../domain/payments/numbers';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import type { PaymentId } from '../../domain/payments/payment-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { toRefundId } from '../../domain/payments/refund-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { CARD_REFUNDS_STORE } from './card-refunds-store';
import { ANONYMISED_CUSTOMER_ID } from './fake-card-payments-api';
import type { ITestPayments, StorageFactory } from './payments.testing';
import { paymentsMadeIn, signIn, signOut, testPayments, valueOf } from './payments.testing';
import { DEMO_CARD_ID } from './sample-cards';
import { SAVED_CARDS_STORE } from './saved-cards-store';
import { testCardNumber } from './test-cards';

const DEMO_CARD = toCardId(DEMO_CARD_ID);
const OTHER_CUSTOMER = toCustomerId('other-customer');
const UNKNOWN_PAYMENT = toPaymentId('unknown-payment');
const ONE_MINUTE = Duration.ofMinutes(1);
const THIRTY_DAYS = Duration.ofMinutes(30 * 24 * 60);

/** A request to save a card, the test Mastercard unless told otherwise. */
const saveRequest = (
    cardNumber = testCardNumber('4444', ' '),
    key = 'save-1',
): ISaveCardRequest => ({
    cardNumber,
    expiryMonth: toExpiryMonth(8),
    expiryYear: toExpiryYear(2029),
    idempotencyKey: toIdempotencyKey(key),
});

const SAVE_MASTERCARD = saveRequest();
/** The refused test Visa typed with dashes, and a number that is no test card (FND-104). */
const REFUSED_VISA_NUMBER = testCardNumber('0002', '-');
const UNKNOWN_NUMBER = testCardNumber('1112', ' ');
const SAVE_REFUSED_VISA = saveRequest(REFUSED_VISA_NUMBER, 'save-2');
const SAVE_UNKNOWN_NUMBER = saveRequest(UNKNOWN_NUMBER, 'save-3');
/** The test Mastercard expiring at the end of November 2026, before the manual clock's start. */
const SAVE_EXPIRED_IN_NOVEMBER: ISaveCardRequest = {
    ...SAVE_MASTERCARD,
    expiryMonth: toExpiryMonth(11),
    expiryYear: toExpiryYear(2026),
};
/** The test Mastercard expiring at the end of December 2026, the manual clock's month. */
const SAVE_EXPIRING_THIS_MONTH: ISaveCardRequest = {
    ...SAVE_MASTERCARD,
    expiryMonth: toExpiryMonth(12),
    expiryYear: toExpiryYear(2026),
};

/** A request to charge a card, the demo card unless told otherwise, 1,200 ALL for an order. */
const chargeRequest = (cardId = DEMO_CARD, key = 'charge-1'): IChargeRequest => ({
    cardId,
    amount: toMoney(1200),
    purpose: PaymentPurpose.Order,
    idempotencyKey: toIdempotencyKey(key),
});

const CHARGE_DEMO_CARD = chargeRequest();

/** A request to refund some of a payment. */
const refundRequest = (paymentId: PaymentId, amount: number, key: string): IRefundRequest => ({
    paymentId,
    amount: toMoney(amount),
    idempotencyKey: toIdempotencyKey(key),
});

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Payments fake with the demo customer signed in. */
async function signedInPayments(factory?: StorageFactory): Promise<ITestPayments> {
    const test = testPayments(factory);
    OPENED.push(test.backend);
    await signIn(test);
    return test;
}

/** Charges the demo card 1,200 ALL, and gives the payment's ID. */
async function chargeDemoCard({ payments }: ITestPayments): Promise<PaymentId> {
    const charged = await payments.charge(CHARGE_DEMO_CARD);
    return valueOf(charged).id;
}

/** How many card payments the fake backend holds. */
async function paymentCount({ backend }: ITestPayments): Promise<number> {
    const made = await paymentsMadeIn(backend);
    return made.length;
}

/** The last four digits of the signed-in customer's saved cards, oldest first. */
async function savedLastFours({ payments }: ITestPayments): Promise<readonly string[]> {
    const listed = await payments.listCards();
    return valueOf(listed)
        .map((card) => card.lastFour)
        .toArray();
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the Payments fake: saved cards', () => {
    it("lists the demo customer's sample card: the test Visa ending 4242", async () => {
        const { payments } = await signedInPayments();

        const listed = await payments.listCards();

        const [card] = valueOf(listed);
        expect(card).toMatchObject({
            id: DEMO_CARD,
            cardBrand: 'visa',
            lastFour: '4242',
            expiryMonth: 12,
            expiryYear: 2030,
        });
    });

    it('saves a test card with its brand, last four digits and expiry', async () => {
        const { payments, clock } = await signedInPayments();

        const saved = await payments.saveCard(SAVE_MASTERCARD);

        expect(saved).toMatchObject({
            isOk: true,
            value: {
                cardBrand: 'mastercard',
                lastFour: '4444',
                expiryMonth: 8,
                expiryYear: 2029,
                savedAt: clock.now(),
            },
        });
    });

    it('never stores the card number', async () => {
        const { payments, backend } = await signedInPayments();

        await payments.saveCard(SAVE_MASTERCARD);

        const records = await backend.store(SAVED_CARDS_STORE).getAll();
        const stored = JSON.stringify(records);
        const firstTwelve = testCardNumber('4444').slice(0, -4);
        expect(stored).not.toContain(firstTwelve);
    });

    it('lists the saved cards oldest first', async () => {
        const test = await signedInPayments();
        test.clock.advanceBy(ONE_MINUTE);
        await test.payments.saveCard(SAVE_MASTERCARD);

        const lastFours = await savedLastFours(test);

        expect(lastFours).toEqual(['4242', '4444']);
    });

    it('refuses a number that is not a test card, saving nothing', async () => {
        const test = await signedInPayments();

        const saved = await test.payments.saveCard(SAVE_UNKNOWN_NUMBER);

        const lastFours = await savedLastFours(test);
        expect(saved).toEqual({ isOk: false, code: PaymentFailure.CardNumberInvalid });
        expect(lastFours).toEqual(['4242']);
    });

    it('refuses to save a card already expired, saving nothing (U223)', async () => {
        const test = await signedInPayments();

        const saving = await test.payments.saveCard(SAVE_EXPIRED_IN_NOVEMBER);

        const lastFours = await savedLastFours(test);
        expect(saving).toEqual({ isOk: false, code: PaymentFailure.CardExpired });
        expect(lastFours).toEqual(['4242']);
    });

    it('saves a card once for one idempotency key', async () => {
        const test = await signedInPayments();

        const first = await test.payments.saveCard(SAVE_MASTERCARD);
        const again = await test.payments.saveCard(SAVE_MASTERCARD);

        const lastFours = await savedLastFours(test);
        expect(again).toEqual(first);
        expect(lastFours).toEqual(['4242', '4444']);
    });

    it("does not list another customer's cards", async () => {
        const test = await signedInPayments();
        await signIn(test, OTHER_CUSTOMER);

        const lastFours = await savedLastFours(test);

        expect(lastFours).toEqual([]);
    });

    it('removes a saved card', async () => {
        const test = await signedInPayments();

        const removed = await test.payments.removeCard(DEMO_CARD);

        const lastFours = await savedLastFours(test);
        expect(removed).toEqual({ isOk: true, value: null });
        expect(lastFours).toEqual([]);
    });

    it('refuses to remove a card twice', async () => {
        const { payments } = await signedInPayments();
        await payments.removeCard(DEMO_CARD);

        const again = await payments.removeCard(DEMO_CARD);

        expect(again).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it("refuses to remove another customer's card", async () => {
        const test = await signedInPayments();
        await signIn(test, OTHER_CUSTOMER);

        const removed = await test.payments.removeCard(DEMO_CARD);

        expect(removed).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it("gives other fakes a customer's saved card, and nothing for another's", async () => {
        const { payments } = await signedInPayments();

        const own = await payments.savedCardOf(DEMO_CUSTOMER_ID, DEMO_CARD);
        const other = await payments.savedCardOf(OTHER_CUSTOMER, DEMO_CARD);

        expect(own?.lastFour).toBe('4242');
        expect(other).toBeUndefined();
    });
});

describe('the Payments fake: charges', () => {
    it('charges a saved card in full', async () => {
        const { payments, clock } = await signedInPayments();

        const charged = await payments.charge(CHARGE_DEMO_CARD);

        expect(charged).toMatchObject({
            isOk: true,
            value: {
                cardId: DEMO_CARD,
                cardBrand: 'visa',
                lastFour: '4242',
                amount: 1200,
                purpose: PaymentPurpose.Order,
                paidAt: clock.now(),
            },
        });
    });

    it('charges once for one idempotency key', async () => {
        const test = await signedInPayments();

        const first = await test.payments.charge(CHARGE_DEMO_CARD);
        const again = await test.payments.charge(CHARGE_DEMO_CARD);

        const count = await paymentCount(test);
        expect(again).toEqual(first);
        expect(count).toBe(1);
    });

    it('charges once when the same charge is sent twice at once', async () => {
        const test = await signedInPayments();

        const first = test.payments.charge(CHARGE_DEMO_CARD);
        const second = test.payments.charge(CHARGE_DEMO_CARD);
        await Promise.all([first, second]);

        const count = await paymentCount(test);
        expect(count).toBe(1);
    });

    it('refuses a card the provider refuses, charging nothing', async () => {
        const test = await signedInPayments();
        const saved = await test.payments.saveCard(SAVE_REFUSED_VISA);
        const refusedCard = chargeRequest(valueOf(saved).id);

        const charged = await test.payments.charge(refusedCard);

        const count = await paymentCount(test);
        expect(charged).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect(count).toBe(0);
    });

    it('refuses the next charge when told to, then charges again', async () => {
        const { payments } = await signedInPayments();
        payments.refuseNextCharge();

        const refused = await payments.charge(CHARGE_DEMO_CARD);
        const retried = await payments.charge(CHARGE_DEMO_CARD);

        expect(refused).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect(retried.isOk).toBe(true);
    });

    it('refuses a card whose expiry has passed since it was saved, charging nothing', async () => {
        const test = await signedInPayments();
        const saving = await test.payments.saveCard(SAVE_EXPIRING_THIS_MONTH);
        const card = valueOf(saving);
        const request = chargeRequest(card.id);
        test.clock.advanceBy(THIRTY_DAYS);

        const charged = await test.payments.charge(request);

        const count = await paymentCount(test);
        expect(charged).toEqual({ isOk: false, code: PaymentFailure.CardExpired });
        expect(count).toBe(0);
    });

    it('keeps listing a card that has expired since it was saved, marked expired', async () => {
        const test = await signedInPayments();
        await test.payments.saveCard(SAVE_EXPIRING_THIS_MONTH);
        test.clock.advanceBy(THIRTY_DAYS);

        const listed = await test.payments.listCards();

        const now = test.clock.now();
        const expired = valueOf(listed)
            .map((card) => card.isExpiredAt(now))
            .toArray();
        expect(expired).toEqual([false, true]);
    });

    it('charges a card through the last day of its expiry month', async () => {
        const test = await signedInPayments();
        const saving = await test.payments.saveCard(SAVE_EXPIRING_THIS_MONTH);
        const card = valueOf(saving);
        const request = chargeRequest(card.id);

        const charged = await test.payments.charge(request);

        expect(charged.isOk).toBe(true);
    });

    it('refuses a removed card', async () => {
        const { payments } = await signedInPayments();
        await payments.removeCard(DEMO_CARD);

        const charged = await payments.charge(CHARGE_DEMO_CARD);

        expect(charged).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it("refuses another customer's card", async () => {
        const test = await signedInPayments();
        await signIn(test, OTHER_CUSTOMER);

        const charged = await test.payments.charge(CHARGE_DEMO_CARD);

        expect(charged).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it('lets other fakes charge a customer with no one signed in', async () => {
        const test = await signedInPayments();
        await signOut(test);

        const charged = await test.payments.chargeCustomer(DEMO_CUSTOMER_ID, CHARGE_DEMO_CARD);

        expect(charged.isOk).toBe(true);
    });

    it('throws for a charge of nothing, which is a bug', async () => {
        const { payments } = await signedInPayments();
        const nothing = { ...CHARGE_DEMO_CARD, amount: toMoney(0) };

        const charging = payments.charge(nothing);

        await expect(charging).rejects.toThrow(RangeError);
    });
});

describe('the Payments fake: refunds', () => {
    it('refunds part of a payment, then the rest', async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const part = refundRequest(paymentId, 200, 'refund-1');
        const rest = refundRequest(paymentId, 1000, 'refund-2');

        const first = await test.payments.refund(part);
        const second = await test.payments.refund(rest);

        expect(first).toMatchObject({ isOk: true, value: { paymentId, amount: 200 } });
        expect(second).toMatchObject({ isOk: true, value: { paymentId, amount: 1000 } });
    });

    it('refuses to refund more than is left of a payment', async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const most = refundRequest(paymentId, 1000, 'refund-1');
        const tooMuch = refundRequest(paymentId, 201, 'refund-2');
        await test.payments.refund(most);

        const refunded = await test.payments.refund(tooMuch);

        expect(refunded).toEqual({ isOk: false, code: PaymentFailure.RefundTooLarge });
    });

    it('refunds once for one idempotency key', async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const request = refundRequest(paymentId, 700, 'refund-1');

        const first = await test.payments.refund(request);
        const again = await test.payments.refund(request);

        const read = await test.payments.paymentOf(paymentId);
        expect(again).toEqual(first);
        expect(valueOf(read).refundable).toBe(500);
    });

    it('reads a payment with its refunds, oldest first, and what is left', async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const first = refundRequest(paymentId, 100, 'refund-1');
        const second = refundRequest(paymentId, 300, 'refund-2');
        await test.payments.refund(first);
        test.clock.advanceBy(ONE_MINUTE);
        await test.payments.refund(second);

        const read = await test.payments.paymentOf(paymentId);

        const { payment, refunds, refundable } = valueOf(read);
        const amounts = refunds.map((refund) => refund.amount).toArray();
        expect(payment.id).toBe(paymentId);
        expect(amounts).toEqual([100, 300]);
        expect(refundable).toBe(800);
    });

    it("refuses to refund another customer's payment", async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const request = refundRequest(paymentId, 100, 'refund-1');
        await signIn(test, OTHER_CUSTOMER);

        const refunded = await test.payments.refund(request);

        expect(refunded).toEqual({ isOk: false, code: PaymentFailure.PaymentNotFound });
    });

    it("does not read another customer's payment", async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        await signIn(test, OTHER_CUSTOMER);

        const read = await test.payments.paymentOf(paymentId);

        expect(read).toEqual({ isOk: false, code: PaymentFailure.PaymentNotFound });
    });

    it('refuses to refund an unknown payment', async () => {
        const { payments } = await signedInPayments();
        const request = refundRequest(UNKNOWN_PAYMENT, 100, 'refund-1');

        const refunded = await payments.refund(request);

        expect(refunded).toEqual({ isOk: false, code: PaymentFailure.PaymentNotFound });
    });

    it('lets other fakes refund a customer with no one signed in', async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const request = refundRequest(paymentId, 100, 'refund-1');
        await signOut(test);

        const refunded = await test.payments.refundCustomer(DEMO_CUSTOMER_ID, request);

        expect(refunded.isOk).toBe(true);
    });
});

const FIVE_DAYS = Duration.ofMinutes(5 * 24 * 60);
const UNKNOWN_REFUND = toRefundId('unknown-refund');

/** Refunds 200 ALL of a new payment, and gives the refund. */
async function refundSome(test: ITestPayments, key = 'refund-1'): Promise<CardRefund> {
    const paymentId = await chargeDemoCard(test);
    const request = refundRequest(paymentId, 200, key);
    const refunded = await test.payments.refund(request);
    return valueOf(refunded);
}

/** A refund as the fake now holds it, read through its payment. */
async function refundNow({ payments }: ITestPayments, refund: CardRefund): Promise<CardRefund> {
    const read = await payments.paymentOf(refund.paymentId);
    const found = valueOf(read).refunds.find((each) => each.id === refund.id);
    return found!;
}

/** Waits for the work a wake-up queued, which runs before any later call. */
async function settled({ payments }: ITestPayments): Promise<void> {
    await payments.arriveRefundNow(UNKNOWN_REFUND);
}

describe('the Payments fake: a refund arriving (U216)', () => {
    it('is on its way when made, due 5 days later', async () => {
        const test = await signedInPayments();
        const now = test.clock.now();

        const refund = await refundSome(test);

        const due = now.plus(FIVE_DAYS);
        const dueAt = refund.dueAt();
        const isArrived = refund.hasArrived();
        expect(isArrived).toBe(false);
        expect(dueAt).toEqual(due);
        expect(test.scheduler.waitingCount).toBe(1);
    });

    it('has not arrived a minute before its 5 days are over', async () => {
        const test = await signedInPayments();
        const refund = await refundSome(test);
        const almost = Duration.ofMinutes(5 * 24 * 60 - 1);

        test.scheduler.advanceBy(almost);
        await settled(test);

        const held = await refundNow(test, refund);
        const isArrived = held.hasArrived();
        expect(isArrived).toBe(false);
        expect(test.scheduler.waitingCount).toBe(1);
    });

    it('arrives when the Scheduler wakes the fake at its due moment', async () => {
        const test = await signedInPayments();
        const refund = await refundSome(test);
        const dueAt = refund.dueAt();

        test.scheduler.advanceBy(FIVE_DAYS);
        await settled(test);

        const held = await refundNow(test, refund);
        expect(held.arrivedAt).toEqual(dueAt);
        expect(test.scheduler.waitingCount).toBe(0);
    });

    it('wakes for each refund in turn, the soonest first', async () => {
        const test = await signedInPayments();
        const first = await refundSome(test, 'refund-1');
        test.clock.advanceBy(ONE_MINUTE);
        const second = await refundSome(test, 'refund-2');
        const firstDue = first.dueAt();
        const secondDue = second.dueAt();

        test.scheduler.advanceTo(firstDue);
        await settled(test);
        const between = await refundNow(test, second);
        test.scheduler.advanceBy(ONE_MINUTE);
        await settled(test);

        const last = await refundNow(test, second);
        expect(between.arrivedAt).toBeNull();
        expect(last.arrivedAt).toEqual(secondDue);
    });

    it('arrives at once when Demo asks, and the wake-up is called off', async () => {
        const test = await signedInPayments();
        const refund = await refundSome(test);
        test.clock.advanceBy(ONE_MINUTE);
        const now = test.clock.now();

        const arrived = await test.payments.arriveRefundNow(refund.id);

        const held = await refundNow(test, refund);
        expect(valueOf(arrived).arrivedAt).toEqual(now);
        expect(held.arrivedAt).toEqual(now);
        expect(test.scheduler.waitingCount).toBe(0);
    });

    it('leaves a refund that arrived as it was when Demo asks again', async () => {
        const test = await signedInPayments();
        const refund = await refundSome(test);
        const first = await test.payments.arriveRefundNow(refund.id);
        test.clock.advanceBy(ONE_MINUTE);

        const again = await test.payments.arriveRefundNow(refund.id);

        expect(again).toEqual(first);
    });

    it('names an unknown refund Demo asks to arrive', async () => {
        const { payments } = await signedInPayments();

        const arrived = await payments.arriveRefundNow(UNKNOWN_REFUND);

        expect(arrived).toEqual({ isOk: false, code: PaymentFailure.RefundNotFound });
    });

    it('marks refunds due while the app was closed as arrived when started', async () => {
        const first = await signedInPayments();
        const refund = await refundSome(first);
        const dueAt = refund.dueAt();
        await first.backend.close();
        const reopenedAt = dueAt.plus(ONE_MINUTE);
        const clock = new ManualClock(reopenedAt);
        const second = testPayments(first.factory, clock);
        OPENED.push(second.backend);
        await signIn(second);

        await second.payments.start();

        const held = await refundNow(second, refund);
        expect(held.arrivedAt).toEqual(dueAt);
        expect(second.scheduler.waitingCount).toBe(0);
    });

    it('keeps waiting for a refund on its way across a restart', async () => {
        const first = await signedInPayments();
        const refund = await refundSome(first);
        await first.backend.close();
        const second = await signedInPayments(first.factory);

        await second.payments.start();

        const held = await refundNow(second, refund);
        expect(held.arrivedAt).toBeNull();
        expect(second.scheduler.waitingCount).toBe(1);
    });

    it('calls the wake-up off at a reset, which forgets the refunds', async () => {
        const test = await signedInPayments();
        await refundSome(test);

        await test.backend.reset();
        await settled(test);

        expect(test.scheduler.waitingCount).toBe(0);
    });
});

/** A call of the port, made for a test. */
type Call = (test: ITestPayments) => Promise<Result<unknown, FailureCode>>;

const REFUND_UNKNOWN = refundRequest(UNKNOWN_PAYMENT, 1, 'refund-1');

/** Each call of the port, by name. */
/** A port's answer, as the calls below give it. */
type Answer = Promise<Result<unknown, FailureCode>>;

const CALLS: readonly (readonly [string, Call])[] = [
    ['listCards', (test): Answer => test.payments.listCards()],
    ['saveCard', (test): Answer => test.payments.saveCard(SAVE_MASTERCARD)],
    ['removeCard', (test): Answer => test.payments.removeCard(DEMO_CARD)],
    ['charge', (test): Answer => test.payments.charge(CHARGE_DEMO_CARD)],
    ['refund', (test): Answer => test.payments.refund(REFUND_UNKNOWN)],
    ['paymentOf', (test): Answer => test.payments.paymentOf(UNKNOWN_PAYMENT)],
];

describe('the Payments fake: every call', () => {
    it.each(CALLS)('fails with session.ended when no one is signed in: %s', async (_, call) => {
        const test = testPayments();
        OPENED.push(test.backend);

        const result = await call(test);

        expect(result).toEqual({ isOk: false, code: 'session.ended' });
    });

    it.each(CALLS)('fails the next call when Demo says so: %s', async (_, call) => {
        const test = await signedInPayments();
        test.backend.failNextCall();

        const failed = await call(test);
        const answered = await test.payments.listCards();

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(answered.isOk).toBe(true);
    });
});

describe('the Payments fake: deleting an account', () => {
    it('deletes the saved cards and anonymises the payments and refunds, at once', async () => {
        const test = await signedInPayments();
        const paymentId = await chargeDemoCard(test);
        const refund = refundRequest(paymentId, 200, 'refund-1');
        await test.payments.refund(refund);

        await test.payments.eraseCustomer(DEMO_CUSTOMER_ID);

        const cards = await test.backend.store(SAVED_CARDS_STORE).getAll();
        const payments = await paymentsMadeIn(test.backend);
        const refunds = await test.backend.store(CARD_REFUNDS_STORE).getAll();
        const owners = [...payments, ...refunds].map((record) => record.customerId);
        expect(cards).toEqual([]);
        expect(owners).toEqual([ANONYMISED_CUSTOMER_ID, ANONYMISED_CUSTOMER_ID]);
        expect(payments[0]?.amount).toBe(1200);
    });

    it("leaves another customer's cards and payments alone", async () => {
        const test = await signedInPayments();
        await chargeDemoCard(test);

        await test.payments.eraseCustomer(OTHER_CUSTOMER);

        const cards = await test.backend.store(SAVED_CARDS_STORE).getAll();
        const payments = await paymentsMadeIn(test.backend);
        expect(cards).toHaveLength(1);
        expect(payments[0]?.customerId).toBe(DEMO_CUSTOMER_ID);
    });
});

describe('the Payments fake: storage', () => {
    it('keeps cards and payments across a restart', async () => {
        const first = await signedInPayments();
        const saved = await first.payments.saveCard(SAVE_MASTERCARD);
        const paymentId = await chargeDemoCard(first);
        await first.backend.close();

        const second = await signedInPayments(first.factory);
        const listed = await second.payments.listCards();
        const read = await second.payments.paymentOf(paymentId);

        const card = valueOf(listed).last();
        const savedCard = valueOf(saved);
        expect(card).toEqual(savedCard);
        expect(valueOf(read).payment.amount).toBe(1200);
    });

    it('restores the sample card and forgets payments at a reset', async () => {
        const test = await signedInPayments();
        await chargeDemoCard(test);
        await test.payments.removeCard(DEMO_CARD);

        await test.backend.reset();
        await signIn(test);

        const lastFours = await savedLastFours(test);
        const count = await paymentCount(test);
        expect(lastFours).toEqual(['4242']);
        expect(count).toBe(0);
    });

    it('forgets a refusal asked for, at a reset', async () => {
        const test = await signedInPayments();
        test.payments.refuseNextCharge();

        await test.backend.reset();
        await signIn(test);

        const charged = await test.payments.charge(CHARGE_DEMO_CARD);
        expect(charged.isOk).toBe(true);
    });
});
