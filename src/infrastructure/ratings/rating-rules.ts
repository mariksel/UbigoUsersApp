import type { IRestaurantFoodScore } from '../../application-core/ratings/rate-order-request';
import { OrderStatus } from '../../domain/orders/order-status';
import type { StarScore } from '../../domain/ratings/numbers';
import { RatingFailure } from '../../domain/ratings/rating-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { IRatedOrder } from './rated-order';

/** Why the fake backend refuses to rate an order it found. */
export type RateableFailure =
    typeof RatingFailure.NotDelivered | typeof RatingFailure.AlreadyRated;

/** Why the fake backend refuses the scores of a rating. */
export type ScoresFailure =
    | typeof RatingFailure.RestaurantsMismatch
    | typeof RatingFailure.DeliveryScoreMissing
    | typeof RatingFailure.DeliveryScoreNotAllowed;

/**
 * The fake backend's rule for rating an order (docs/design/modules/ratings.md): only a delivered
 * order can be rated, and only once. Declined and cancelled orders, and those still on their way,
 * cannot.
 */
export function checkRateable(
    status: OrderStatus,
    isRated: boolean,
): Result<null, RateableFailure> {
    if (status !== OrderStatus.Delivered) {
        return fail(RatingFailure.NotDelivered);
    }
    if (isRated) {
        return fail(RatingFailure.AlreadyRated);
    }
    return succeed(null);
}

/** Whether food scores are one for each of an order's restaurants, and for no other. */
function isOneEach(order: IRatedOrder, foodScores: readonly IRestaurantFoodScore[]): boolean {
    const restaurantIds = foodScores.map(({ restaurantId }) => restaurantId);
    const scored = new Set(restaurantIds);
    return (
        scored.size === foodScores.length &&
        foodScores.length === order.restaurantIds.length &&
        order.restaurantIds.every((restaurantId) => scored.has(restaurantId))
    );
}

/**
 * The fake backend's rule for a rating's scores: food stars for each restaurant the order came
 * from, one each and for no other (FND-63), and delivery stars for a delivered order but none for
 * a pickup order (FND-100).
 */
export function checkScores(
    order: IRatedOrder,
    foodScores: readonly IRestaurantFoodScore[],
    deliveryScore: StarScore | null,
): Result<null, ScoresFailure> {
    if (!isOneEach(order, foodScores)) {
        return fail(RatingFailure.RestaurantsMismatch);
    }
    if (order.isPickup && deliveryScore !== null) {
        return fail(RatingFailure.DeliveryScoreNotAllowed);
    }
    if (!order.isPickup && deliveryScore === null) {
        return fail(RatingFailure.DeliveryScoreMissing);
    }
    return succeed(null);
}
