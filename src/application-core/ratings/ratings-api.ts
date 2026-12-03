import type { Rating } from '../../domain/ratings/rating';
import type { RatingFailure } from '../../domain/ratings/rating-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { ReadOrderFailure } from '../orders/orders-api';
import type { Result } from '../../domain/system/results/result';
import type { IRateOrderRequest } from './rate-order-request';

/**
 * Why reading an order's rating failed: as reading the order does, when no one is signed in or
 * the order is not theirs.
 */
export type ReadRatingFailure = ReadOrderFailure;

/** Why an order could not be rated. */
export type RateOrderFailure = RatingFailure | ReadOrderFailure;

/**
 * The backend's ratings: rate a delivered order once, and read an order's rating
 * (docs/design/modules/ratings.md). The fake is `FakeRatingsApi`; the HTTP adapter comes in I04.
 */
export abstract class RatingsApi {
    /**
     * Rates a delivered order of the signed-in customer, once. A declined, cancelled or
     * unfinished order, one already rated, or a comment over 500 characters is refused.
     */
    abstract rateOrder(request: IRateOrderRequest): Promise<Result<Rating, RateOrderFailure>>;

    /** An order's rating, or undefined when it has none yet. */
    abstract ratingOf(orderId: OrderId): Promise<Result<Rating | undefined, ReadRatingFailure>>;
}
