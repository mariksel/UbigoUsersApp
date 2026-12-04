import { OrderedMap } from 'immutable';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import type {
    DeleteReviewFailure,
    EditReviewFailure,
    RateOrderFailure,
    ReadRatingFailure,
} from '../../../application-core/ratings/ratings-api';
import { RatingsApi } from '../../../application-core/ratings/ratings-api';
import { toStarScore } from '../../../domain/ratings/numbers';
import { Rating } from '../../../domain/ratings/rating';
import type { Review } from '../../../domain/restaurants/review';
import { toOrderId } from '../../../domain/system/ids/order-id';
import { toRestaurantId } from '../../../domain/system/ids/restaurant-id';
import type { Result } from '../../../domain/system/results/result';
import { succeed } from '../../../domain/system/results/result';
import { Instant } from '../../../domain/system/time/instant';
import { RatingForm } from './rating-form';

const ORDER_ID = toOrderId('order-1');

/** Ratings that answer with one rating, or none. */
class StubRatingsApi extends RatingsApi {
    constructor(private readonly rating: Rating | undefined) {
        super();
    }

    rateOrder(): Promise<Result<Rating, RateOrderFailure>> {
        const notUsed = new Error('Not used until I03.');
        return Promise.reject(notUsed);
    }

    ratingOf(): Promise<Result<Rating | undefined, ReadRatingFailure>> {
        const read = succeed(this.rating);
        return Promise.resolve(read);
    }

    editReview(): Promise<Result<Review, EditReviewFailure>> {
        const notUsed = new Error('Not used until I03.');
        return Promise.reject(notUsed);
    }

    deleteReview(): Promise<Result<null, DeleteReviewFailure>> {
        const notUsed = new Error('Not used until I03.');
        return Promise.reject(notUsed);
    }
}

async function render(rating: Rating | undefined): Promise<HTMLElement> {
    TestBed.configureTestingModule({
        providers: [{ provide: RatingsApi, useValue: new StubRatingsApi(rating) }],
    });
    const fixture = TestBed.createComponent(RatingForm);
    fixture.componentRef.setInput('orderId', ORDER_ID);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe('the rating form', () => {
    it('shows the stars, the comment and the send button, all inactive', async () => {
        const element = await render(undefined);

        const starButtons = element.querySelectorAll<HTMLButtonElement>('.star-button');
        const stars = Array.from(starButtons);
        const send = element.querySelector<HTMLButtonElement>('button[appButton]');
        expect(stars).toHaveLength(10);
        const isEveryDisabled = stars.every((star) => star.disabled);
        expect(isEveryDisabled).toBe(true);
        const firstLabel = stars[0]?.getAttribute('aria-label');
        expect(firstLabel).toBe('Food: 1 star');
        const commentField = element.querySelector('app-text-field');
        expect(commentField).not.toBeNull();
        expect(send?.disabled).toBe(true);
        const sendText = send?.textContent.trim();
        expect(sendText).toBe('Send rating');
    });

    it('shows the rating already given instead', async () => {
        const rating = Rating.create({
            orderId: ORDER_ID,
            foodScores: OrderedMap([[toRestaurantId('pizzeria-vesa'), toStarScore(4)]]),
            deliveryScore: toStarScore(5),
            comment: 'Hot and quick.',
            isCommentPublic: false,
            ratedAt: Instant.ofEpochMilliseconds(0),
        });

        const element = await render(rating);

        const rows = element.querySelectorAll('.stars');
        const labels = Array.from(rows).map((row) => row.getAttribute('aria-label'));
        expect(element.querySelector('h2')?.textContent).toBe('Your rating');
        expect(labels).toEqual(['Food: 4 out of 5', 'Delivery: 5 out of 5']);
        expect(element.querySelector('.comment')?.textContent).toBe('Hot and quick.');
        const starButton = element.querySelector('.star-button');
        expect(starButton).toBeNull();
    });
});
