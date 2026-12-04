import { describe, expect, it } from 'vitest';

import type { IPersistedMembership } from './persisted-membership';
import { isPersistedMembership } from './persisted-membership';

const MEMBERSHIP: IPersistedMembership = {
    schemaVersion: 1,
    customerId: 'demo-customer',
    membershipId: 'membership-1',
    idempotencyKey: 'join-1',
    cardId: 'card-1',
    joinedAt: '2026-12-03T12:00:00.000Z',
    hasTrial: true,
    paidMonths: [{ startsAt: '2026-12-17T12:00:00.000Z', paymentId: 'payment-1' }],
    unpaidMonthAt: '2027-01-17T12:00:00.000Z',
    cancelledAt: '2026-12-20T12:00:00.000Z',
};

describe('a stored membership', () => {
    it('reads a membership', () => {
        const isMembership = isPersistedMembership(MEMBERSHIP);

        expect(isMembership).toBe(true);
    });

    it.each([
        ['schemaVersion', 2],
        ['customerId', 'not an id'],
        ['cardId', null],
        ['joinedAt', 'today'],
        ['paidMonths', 'none'],
        ['paidMonths', [{ startsAt: 'later', paymentId: 'payment-1' }]],
        ['paidMonths', [{ startsAt: '2026-12-17T12:00:00.000Z', paymentId: 3 }]],
        ['hasTrial', 'yes'],
        ['unpaidMonthAt', 'soon'],
        ['cancelledAt', 5],
    ])('refuses a membership whose %s is %j', (field, value) => {
        const record = { ...MEMBERSHIP, [field]: value };

        const isMembership = isPersistedMembership(record);

        expect(isMembership).toBe(false);
    });
});
