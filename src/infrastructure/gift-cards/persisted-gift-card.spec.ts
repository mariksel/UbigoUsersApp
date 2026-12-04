import { describe, expect, it } from 'vitest';

import type { IPersistedGiftCard } from './persisted-gift-card';
import { isPersistedGiftCard } from './persisted-gift-card';

const GIFT_CARD: IPersistedGiftCard = {
    schemaVersion: 1,
    code: 'K7QM-2XPA-9RTD',
    giftCardId: 'gift-card-1',
    amount: 5000,
    buyerId: 'demo-customer',
    idempotencyKey: 'buy-1',
    paymentId: 'payment-1',
    boughtAt: '2026-12-03T12:00:00.000Z',
    redemption: {
        redeemedBy: 'friend',
        redeemedAt: '2026-12-04T12:00:00.000Z',
        idempotencyKey: 'redeem-1',
    },
};

describe('a stored gift card', () => {
    it('reads a gift card', () => {
        const isGiftCard = isPersistedGiftCard(GIFT_CARD);

        expect(isGiftCard).toBe(true);
    });

    it('reads a gift card not yet redeemed', () => {
        const record = { ...GIFT_CARD, redemption: null };

        const isGiftCard = isPersistedGiftCard(record);

        expect(isGiftCard).toBe(true);
    });

    it.each([
        ['schemaVersion', 2],
        ['code', 'k7qm-2xpa-9rtd'],
        ['code', 7],
        ['giftCardId', 'not an id'],
        ['amount', 1500],
        ['boughtAt', 'now'],
        ['redemption', 'yes'],
        ['redemption', { redeemedBy: 'friend', redeemedAt: 'now', idempotencyKey: 'r-1' }],
    ])('refuses a gift card whose %s is %j', (field, value) => {
        const record = { ...GIFT_CARD, [field]: value };

        const isGiftCard = isPersistedGiftCard(record);

        expect(isGiftCard).toBe(false);
    });
});
