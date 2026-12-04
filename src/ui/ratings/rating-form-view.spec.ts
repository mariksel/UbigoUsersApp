import { OrderedMap } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toStarScore } from '../../domain/ratings/numbers';
import { Rating } from '../../domain/ratings/rating';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { Instant } from '../../domain/system/time/instant';
import { ratingFormView, starRowView } from './rating-form-view';

describe('the rating form', () => {
    it('asks for five stars for the food and the delivery, none filled', () => {
        const view = ratingFormView(undefined);

        const labels = view.food.stars.map((star) => star.label);
        const filled = view.delivery.stars.filter((star) => star.isFilled);
        expect(view.isRated).toBe(false);
        expect(view.heading).toBe('Rate your order');
        expect(labels).toEqual([
            'Food: 1 star',
            'Food: 2 stars',
            'Food: 3 stars',
            'Food: 4 stars',
            'Food: 5 stars',
        ]);
        expect(filled).toEqual([]);
    });

    it('shows the rating given, with its comment', () => {
        const rating = Rating.create({
            orderId: toOrderId('order-1'),
            foodScores: OrderedMap([[toRestaurantId('pizzeria-vesa'), toStarScore(4)]]),
            deliveryScore: toStarScore(5),
            comment: 'Hot and quick.',
            isCommentPublic: false,
            ratedAt: Instant.ofEpochMilliseconds(0),
        });

        const view = ratingFormView(rating);

        expect(view.isRated).toBe(true);
        expect(view.heading).toBe('Your rating');
        expect(view.food.scoreLabel).toBe('Food: 4 out of 5');
        expect(view.comment).toBe('Hot and quick.');
    });

    it('fills the stars up to the score', () => {
        const row = starRowView('Delivery', 3);

        const filled = row.stars.map((star) => star.isFilled);
        expect(filled).toEqual([true, true, true, false, false]);
    });
});
