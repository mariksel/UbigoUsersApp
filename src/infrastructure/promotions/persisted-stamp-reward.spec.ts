import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import type { IPersistedStampReward } from './persisted-stamp-reward';
import {
    fromPersistedStampReward,
    isPersistedStampReward,
    toPersistedStampReward,
} from './persisted-stamp-reward';
import { STAMP_REWARDS_STORE } from './promotions-stores';

describe('a free-dish reward as stored', () => {
    const record: IPersistedStampReward = {
        schemaVersion: 1,
        id: 'reward-1',
        customerId: 'customer-1',
        promotionId: 'kodra-stamps',
        restaurantId: 'kodra-burger-co',
        menuItemId: 'kodra-classic-burger',
        earnedAt: '2026-12-03T12:00:00.000Z',
        usedByOrderId: 'order-1',
    };

    it('reads back as it was written', () => {
        const reward = fromPersistedStampReward(record);
        const written = toPersistedStampReward(reward);

        expect(written).toEqual(record);
        const isValid = isPersistedStampReward(record);
        expect(isValid).toBe(true);
    });

    it.each<[string, unknown]>([
        ['another schema version', { ...record, schemaVersion: 2 }],
        ['an ID that is not text', { ...record, menuItemId: 7 }],
        ['an earned time that is not a time', { ...record, earnedAt: 'soon' }],
        ['an order that is not text', { ...record, usedByOrderId: 1 }],
        ['not an object', 'reward'],
    ])('is refused with %s', (_name, value) => {
        const isValid = isPersistedStampReward(value);

        expect(isValid).toBe(false);
    });

    it('starts empty, and after a reset', () => {
        const seeded = STAMP_REWARDS_STORE.seed({ now: MANUAL_CLOCK_START });

        expect(seeded).toEqual([]);
        const key = STAMP_REWARDS_STORE.keyOf(record);
        expect(key).toBe('reward-1');
    });
});
