import { describe, expect, it } from 'vitest';

import { upgradedRecord } from '../system/fake-backend/record-upgrade';
import { isPersistedRating } from './persisted-rating';
import { fromPersistedRating } from './ratings-store';
import { RATINGS_STORE } from './ratings-store';

/** A version 1 rating, as an earlier release stored it. */
const VERSION_ONE = {
    schemaVersion: 1,
    orderId: 'demo-order-1',
    customerId: 'demo-customer',
    restaurantId: 'kodra-burger-co',
    foodScore: 5,
    deliveryScore: 4,
    comment: 'Hot and quick',
    ratedAt: '2026-12-03T18:00:00.000Z',
};

/** The same rating as this release stores it. */
const VERSION_TWO = {
    schemaVersion: 2,
    orderId: 'demo-order-1',
    customerId: 'demo-customer',
    foodScores: [{ restaurantId: 'kodra-burger-co', foodScore: 5 }],
    deliveryScore: 4,
    comment: 'Hot and quick',
    isCommentPublic: false,
    ratedAt: '2026-12-03T18:00:00.000Z',
};

describe('a stored rating', () => {
    it("reads an earlier release's rating, its food score its restaurant's and kept private", () => {
        const upgraded = upgradedRecord(VERSION_ONE, RATINGS_STORE);

        expect(upgraded).toEqual({ record: VERSION_TWO, wasMigrated: true });
    });

    it('reads a pickup rating with no delivery stars', () => {
        const pickup = { ...VERSION_TWO, deliveryScore: null };

        const rating = fromPersistedRating(pickup);

        expect(rating.deliveryScore).toBeNull();
    });

    it('cannot read an earlier rating with no restaurant', () => {
        const broken = { ...VERSION_ONE, restaurantId: undefined };

        const upgraded = upgradedRecord(broken, RATINGS_STORE);

        expect(upgraded).toBeUndefined();
    });

    it.each<[string, unknown, boolean]>([
        ['a rating', VERSION_TWO, true],
        ['a pickup rating, with no delivery score', { ...VERSION_TWO, deliveryScore: null }, true],
        ['a rating with no comment', { ...VERSION_TWO, comment: null }, true],
        [
            'a combined delivery rating',
            {
                ...VERSION_TWO,
                foodScores: [
                    { restaurantId: 'kodra-burger-co', foodScore: 5 },
                    { restaurantId: 'pizzeria-vesa', foodScore: 3 },
                ],
            },
            true,
        ],
        ['no food scores', { ...VERSION_TWO, foodScores: [] }, false],
        [
            'a food score out of range',
            { ...VERSION_TWO, foodScores: [{ restaurantId: 'x', foodScore: 6 }] },
            false,
        ],
        ['food scores that are not a list', { ...VERSION_TWO, foodScores: 'none' }, false],
        ['no public flag', { ...VERSION_TWO, isCommentPublic: undefined }, false],
        ['a delivery score out of range', { ...VERSION_TWO, deliveryScore: 0 }, false],
        ['an earlier version', VERSION_ONE, false],
        ['no object', 'rating', false],
    ])('reads %s as a stored rating: %s', (_case, value, isExpected) => {
        const isRating = isPersistedRating(value);

        expect(isRating).toBe(isExpected);
    });
});
