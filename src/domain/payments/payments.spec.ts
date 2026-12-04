import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toMoney } from '../system/money/numbers';
import { Instant } from '../system/time/instant';
import { CardBrand } from './card-brand';
import { toCardId } from './card-id';
import { CardPayment } from './card-payment';
import { CARD_REFUND_ARRIVAL, CardRefund } from './card-refund';
import {
    isCardLastFour,
    isExpiryMonth,
    isExpiryYear,
    toCardLastFour,
    toExpiryMonth,
    toExpiryYear,
} from './numbers';
import { PaymentFailure } from './payment-failure';
import { toPaymentId } from './payment-id';
import { PaymentPurpose } from './payment-purpose';
import { checkRefund, refundableAmount } from './refundable';
import { toRefundId } from './refund-id';
import { SavedCard } from './saved-card';

const AT = Instant.ofEpochMilliseconds(1_796_299_200_000);
const CARD_ID = toCardId('card-1');
const PAYMENT_ID = toPaymentId('payment-1');

const CARD_FIELDS = {
    id: CARD_ID,
    cardBrand: CardBrand.Visa,
    lastFour: toCardLastFour('4242'),
    expiryMonth: toExpiryMonth(12),
    expiryYear: toExpiryYear(2030),
    savedAt: AT,
};

const PAYMENT_FIELDS = {
    id: PAYMENT_ID,
    cardId: CARD_ID,
    cardBrand: CardBrand.Visa,
    lastFour: toCardLastFour('4242'),
    amount: toMoney(1000),
    purpose: PaymentPurpose.Order,
    paidAt: AT,
};

const PAYMENT = CardPayment.create(PAYMENT_FIELDS);

/** A refund of the payment. */
const refundOf = (amount: number, id = 'refund-1'): CardRefund =>
    CardRefund.createNew({
        id: toRefundId(id),
        paymentId: PAYMENT_ID,
        amount: toMoney(amount),
        refundedAt: AT,
    });

describe("a card's numbers", () => {
    it.each([
        [1, true],
        [12, true],
        [0, false],
        [13, false],
        [1.5, false],
    ])('takes %s as an expiry month: %s', (value, isExpected) => {
        const isMonth = isExpiryMonth(value);

        expect(isMonth).toBe(isExpected);
    });

    it.each([
        [2000, true],
        [2099, true],
        [1999, false],
        [2100, false],
        [30, false],
    ])('takes %s as an expiry year: %s', (value, isExpected) => {
        const isYear = isExpiryYear(value);

        expect(isYear).toBe(isExpected);
    });

    it.each([
        ['4242', true],
        ['424', false],
        ['42424', false],
        ['42a4', false],
    ])('takes "%s" as the last four digits: %s', (value, isExpected) => {
        const isLastFour = isCardLastFour(value);

        expect(isLastFour).toBe(isExpected);
    });

    it('makes the numbers it takes', () => {
        const month = toExpiryMonth(6);
        const year = toExpiryYear(2031);
        const lastFour = toCardLastFour('0002');

        expect([month, year, lastFour]).toEqual([6, 2031, '0002']);
    });

    it.each([
        ['month', (): unknown => toExpiryMonth(13)],
        ['year', (): unknown => toExpiryYear(1999)],
        ['last four digits', (): unknown => toCardLastFour('42')],
    ])('throws for a malformed %s, which is a bug', (_, make) => {
        expect(make).toThrow(RangeError);
    });
});

describe('a saved card', () => {
    it('keeps its brand, last four digits and expiry', () => {
        const card = SavedCard.create(CARD_FIELDS);

        const isFrozen = Object.isFrozen(card);
        expect(card).toMatchObject({ cardBrand: 'visa', lastFour: '4242', expiryYear: 2030 });
        expect(isFrozen).toBe(true);
    });

    it('refuses malformed fields, which are a bug', () => {
        const fields = { ...CARD_FIELDS, expiryMonth: 13 as never };

        const making = (): SavedCard => SavedCard.create(fields);

        expect(making).toThrow(RangeError);
    });
});

describe("a saved card's expiry", () => {
    const card = SavedCard.create(CARD_FIELDS);

    it.each<[string, string, boolean]>([
        ['during its expiry month', '2030-12-31T22:59:59.999Z', false],
        ['once its expiry month ends in Tirana', '2030-12-31T23:00:00.000Z', true],
        ['in an earlier year', '2029-12-31T12:00:00.000Z', false],
        ['in a later year, whatever the month', '2031-01-15T12:00:00.000Z', true],
    ])('is read %s: expired %s', (_case, iso, isExpired) => {
        const epochMilliseconds = Date.parse(iso);
        const now = Instant.ofEpochMilliseconds(epochMilliseconds);

        const hasExpired = card.isExpiredAt(now);

        expect(hasExpired).toBe(isExpired);
    });

    it('has passed in a later month of its expiry year', () => {
        const fields = { ...CARD_FIELDS, expiryMonth: toExpiryMonth(6) };
        const card = SavedCard.create(fields);
        const julyMilliseconds = Date.parse('2030-07-01T12:00:00.000Z');
        const july = Instant.ofEpochMilliseconds(julyMilliseconds);

        const hasExpired = card.isExpiredAt(july);

        expect(hasExpired).toBe(true);
    });
});

describe('a card payment and its refunds', () => {
    it('keeps what it paid for, and which card paid', () => {
        expect(PAYMENT).toMatchObject({ amount: 1000, purpose: 'order', lastFour: '4242' });
    });

    it.each([0, -5])('refuses a payment of %s, which is a bug', (amount) => {
        const making = (): CardPayment =>
            CardPayment.create({ ...PAYMENT_FIELDS, amount: amount as never });

        expect(making).toThrow(RangeError);
    });

    it('refuses a refund of nothing, which is a bug', () => {
        const making = (): CardRefund => refundOf(0);

        expect(making).toThrow(RangeError);
    });

    it('is on its way when made, due 5 days later (U216)', () => {
        const refund = refundOf(200);

        const due = AT.plus(CARD_REFUND_ARRIVAL);
        const dueAt = refund.dueAt();
        expect([refund.hasArrived(), refund.arrivedAt]).toEqual([false, null]);
        expect(dueAt).toEqual(due);
        expect(CARD_REFUND_ARRIVAL.milliseconds).toBe(5 * 24 * 60 * 60 * 1000);
    });

    it('arrives at a moment, as a new refund, then stays arrived', () => {
        const refund = refundOf(200);
        const later = AT.plus(CARD_REFUND_ARRIVAL);

        const arrived = refund.arrived(AT);
        const again = arrived.arrived(later);

        expect([refund.hasArrived(), arrived.hasArrived()]).toEqual([false, true]);
        expect(arrived.arrivedAt).toEqual(AT);
        expect(again).toBe(arrived);
    });

    it('refuses an arrival before the refund was made, which is a bug', () => {
        const refund = refundOf(200);
        const before = Instant.ofEpochMilliseconds(AT.epochMilliseconds - 1);

        const arriving = (): CardRefund => refund.arrived(before);

        expect(arriving).toThrow(RangeError);
    });

    it('leaves the whole payment to refund when nothing was refunded', () => {
        const left = refundableAmount(PAYMENT, []);

        expect(left).toBe(1000);
    });

    it('leaves the payment less its refunds to refund', () => {
        const first = refundOf(300);
        const second = refundOf(200, 'refund-2');
        const refunds = List.of(first, second);

        const left = refundableAmount(PAYMENT, refunds);

        expect(left).toBe(500);
    });

    it.each([
        [700, true],
        [701, false],
    ])('allows refunding %s after 300 was refunded: %s', (amount, isAllowed) => {
        const refunds = [refundOf(300)];
        const asked = toMoney(amount);

        const checked = checkRefund(PAYMENT, refunds, asked);

        expect(checked.isOk).toBe(isAllowed);
    });

    it('names the failure when a refund is too large', () => {
        const asked = toMoney(1001);

        const checked = checkRefund(PAYMENT, [], asked);

        expect(checked).toEqual({ isOk: false, code: PaymentFailure.RefundTooLarge });
    });
});
