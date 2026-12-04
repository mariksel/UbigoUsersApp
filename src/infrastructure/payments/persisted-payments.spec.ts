import { describe, expect, it } from 'vitest';

import { upgradedRecord } from '../system/fake-backend/record-upgrade';
import { CARD_REFUNDS_STORE } from './card-refunds-store';
import { isPersistedCardPayment } from './persisted-card-payment';
import type { IPersistedCardPayment } from './persisted-card-payment';
import { isPersistedCardRefund } from './persisted-card-refund';
import type { IPersistedCardRefund } from './persisted-card-refund';
import { isPersistedSavedCard } from './persisted-saved-card';
import { sampleSavedCards } from './sample-cards';

const [SAMPLE_CARD] = sampleSavedCards();

const PAYMENT: IPersistedCardPayment = {
    schemaVersion: 1,
    paymentId: 'payment-1',
    customerId: 'demo-customer',
    idempotencyKey: 'charge-1',
    cardId: 'card-1',
    cardBrand: 'visa',
    lastFour: '4242',
    amount: 1200,
    purpose: 'order',
    paidAt: '2026-12-03T12:00:00.000Z',
};

const REFUND: IPersistedCardRefund = {
    schemaVersion: 2,
    refundId: 'refund-1',
    paymentId: 'payment-1',
    customerId: 'demo-customer',
    idempotencyKey: 'refund-key-1',
    amount: 200,
    refundedAt: '2026-12-03T12:00:00.000Z',
    arrivedAt: null,
};

describe('a stored saved card', () => {
    it('reads the sample card', () => {
        const isCard = isPersistedSavedCard(SAMPLE_CARD);

        expect(isCard).toBe(true);
    });

    it.each([
        ['schemaVersion', 2],
        ['cardId', 'not an id'],
        ['customerId', 7],
        ['idempotencyKey', ''],
        ['cardBrand', 'amex'],
        ['lastFour', '42'],
        ['lastFour', 4242],
        ['expiryMonth', 13],
        ['expiryMonth', '12'],
        ['expiryYear', 1999],
        ['expiryYear', null],
        ['outcome', 'maybe'],
        ['savedAt', 'yesterday'],
    ])('refuses a card whose %s is %s', (field, value) => {
        const record = { ...SAMPLE_CARD, [field]: value };

        const isCard = isPersistedSavedCard(record);

        expect(isCard).toBe(false);
    });

    it('refuses what is not an object', () => {
        const isCard = isPersistedSavedCard('card');

        expect(isCard).toBe(false);
    });
});

describe('a stored card payment', () => {
    it('reads a payment', () => {
        const isPayment = isPersistedCardPayment(PAYMENT);

        expect(isPayment).toBe(true);
    });

    it.each([
        ['schemaVersion', 2],
        ['paymentId', 'not an id'],
        ['idempotencyKey', null],
        ['cardBrand', 'amex'],
        ['lastFour', 4242],
        ['lastFour', '42424'],
        ['amount', 0],
        ['amount', 1.5],
        ['purpose', 'lottery'],
        ['paidAt', 'now'],
    ])('refuses a payment whose %s is %s', (field, value) => {
        const record = { ...PAYMENT, [field]: value };

        const isPayment = isPersistedCardPayment(record);

        expect(isPayment).toBe(false);
    });
});

describe('a stored card refund', () => {
    it('reads a refund', () => {
        const isRefund = isPersistedCardRefund(REFUND);

        expect(isRefund).toBe(true);
    });

    it.each([
        ['schemaVersion', 1],
        ['refundId', 'not an id'],
        ['paymentId', null],
        ['amount', -1],
        ['refundedAt', 3],
        ['arrivedAt', 'soon'],
    ])('refuses a refund whose %s is %s', (field, value) => {
        const record = { ...REFUND, [field]: value };

        const isRefund = isPersistedCardRefund(record);

        expect(isRefund).toBe(false);
    });
});

describe('an old stored card refund', () => {
    it('reads a refund that arrived', () => {
        const record = { ...REFUND, arrivedAt: '2026-12-08T12:00:00.000Z' };

        const isRefund = isPersistedCardRefund(record);

        expect(isRefund).toBe(true);
    });

    it('loads a refund of schema version 1 as on its way (U216)', () => {
        const versionOne = {
            schemaVersion: 1,
            refundId: REFUND.refundId,
            paymentId: REFUND.paymentId,
            customerId: REFUND.customerId,
            idempotencyKey: REFUND.idempotencyKey,
            amount: REFUND.amount,
            refundedAt: REFUND.refundedAt,
        };

        const upgraded = upgradedRecord(versionOne, CARD_REFUNDS_STORE);

        expect(upgraded).toEqual({ record: REFUND, wasMigrated: true });
    });
});
