import type { Rating } from '../../domain/ratings/rating';
import type { OrderFailure } from '../../domain/orders/order-failure';
import type { RatingFailure } from '../../domain/ratings/rating-failure';
import type { Review } from '../../domain/restaurants/review';
import type { ReviewFailure } from '../../domain/restaurants/review-failure';
import type { ReviewId } from '../../domain/restaurants/review-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { ReadOrderFailure } from '../orders/orders-api';
import type { Result } from '../../domain/system/results/result';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { IEditReviewRequest } from './edit-review-request';
import type { IRateOrderRequest } from './rate-order-request';

/**
 * Why reading an order's rating failed: as reading the order does, when no one is signed in or
 * the order is not theirs.
 */
export type ReadRatingFailure = ReadOrderFailure;

/** Why an order could not be rated. */
export type RateOrderFailure = RatingFailure | ReadOrderFailure;

/** No one is signed in, as reading an order fails with `session.ended`. */
export type ReviewSessionFailure = Exclude<
    ReadOrderFailure,
    typeof OrderFailure.NotFound | NetworkFailure
>;

/**
 * Why a review could not be deleted: no one signed in, no such review served, another
 * customer's, or the backend out of reach.
 */
export type DeleteReviewFailure =
    | ReviewSessionFailure
    | typeof ReviewFailure.NotFound
    | typeof ReviewFailure.NotAuthor
    | NetworkFailure;

/** Why a review could not be edited: as deleting it, or a blank or too long comment. */
export type EditReviewFailure =
    DeleteReviewFailure | typeof ReviewFailure.CommentEmpty | typeof RatingFailure.CommentTooLong;

/**
 * The backend's ratings: rate a delivered order once, read an order's rating, and let the
 * customer edit or delete their public reviews (docs/design/modules/ratings.md). The fake is
 * `FakeRatingsApi`; the HTTP adapter comes in I04.
 */
export abstract class RatingsApi {
    /**
     * Rates a delivered order of the signed-in customer, once, with food stars for each of its
     * restaurants (FND-63), and posts the comment as a public review when the customer chose so
     * (FND-85). A declined, cancelled or unfinished order, one already rated, a comment over 500
     * characters, food scores that are not one for each of its restaurants, or a delivery score
     * missing, or given for a pickup order (FND-100), is refused.
     */
    abstract rateOrder(request: IRateOrderRequest): Promise<Result<Rating, RateOrderFailure>>;

    /** An order's rating, or undefined when it has none yet. */
    abstract ratingOf(orderId: OrderId): Promise<Result<Rating | undefined, ReadRatingFailure>>;

    /**
     * Changes the comment and food stars of one of the signed-in customer's public reviews, at
     * any time; it is then shown as Edited, keeps the restaurant's reply, and the restaurant's
     * public rating counts the new stars instead of the old (U221). A blank comment, or one over
     * 500 characters, is refused.
     */
    abstract editReview(request: IEditReviewRequest): Promise<Result<Review, EditReviewFailure>>;

    /**
     * Deletes one of the signed-in customer's public reviews, at any time, with any reply; the
     * restaurant's public rating no longer counts its stars (U221).
     */
    abstract deleteReview(reviewId: ReviewId): Promise<Result<null, DeleteReviewFailure>>;
}
