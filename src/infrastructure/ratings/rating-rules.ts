import { OrderStatus } from '../../domain/orders/order-status';
import { RatingFailure } from '../../domain/ratings/rating-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';

/** Why the fake backend refuses to rate an order it found. */
export type RateableFailure =
    typeof RatingFailure.NotDelivered | typeof RatingFailure.AlreadyRated;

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
