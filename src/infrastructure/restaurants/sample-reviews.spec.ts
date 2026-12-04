import { describe, expect, it } from 'vitest';

import { isPersistedReview } from './persisted-review';
import { sampleReviews } from './sample-reviews';

const REVIEWS = sampleReviews();

describe('the sample reviews', () => {
    it('are valid records, each about a sample order of its own', () => {
        const invalid = REVIEWS.filter((review) => !isPersistedReview(review));
        const orderIds = REVIEWS.map((review) => review.orderId);
        const orders = new Set(orderIds);

        expect(invalid).toEqual([]);
        expect(orders.size).toBe(REVIEWS.length);
    });

    it('include the demo customer’s own, as Demo C., one with the restaurant’s reply', () => {
        const own = REVIEWS.filter((review) => review.customerId === 'demo-customer');

        const names = own.map((review) => `${review.firstName} ${review.lastInitial}.`);
        const replied = own.filter((review) => review.reply !== null);

        expect(names).toEqual(['Demo C.', 'Demo C.']);
        expect(replied).toHaveLength(1);
    });

    it('include one by a customer who gave no name, and none hidden', () => {
        const unnamed = REVIEWS.filter((review) => review.firstName === null);
        const hidden = REVIEWS.filter((review) => review.isHidden);

        expect(unnamed).toHaveLength(1);
        expect(hidden).toEqual([]);
    });
});
