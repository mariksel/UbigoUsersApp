import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import type { Instant } from '../system/time/instant';
import type { StarScore } from './numbers';
import { isStarScore } from './numbers';
import { RatingFailure } from './rating-failure';

/** The longest comment a rating can have, in characters. */
export const COMMENT_MAX_LENGTH = 500;

/**
 * A comment as it is kept: trimmed, and `null` when nothing is left; or a typed failure when it is
 * longer than 500 characters.
 */
export function checkComment(
    text: string | null,
): Result<string | null, typeof RatingFailure.CommentTooLong> {
    const trimmed = text?.trim() ?? '';
    if (trimmed.length > COMMENT_MAX_LENGTH) {
        return fail(RatingFailure.CommentTooLong);
    }
    return succeed(trimmed === '' ? null : trimmed);
}

/**
 * A customer's rating of a delivered order: 1 to 5 stars for the food and for the delivery, and
 * an optional comment (REQ-AFT-6). It cannot be changed once sent. Its food score counts toward
 * the restaurant's public rating; the delivery score and the comment do not (FND-37).
 */
export class Rating {
    /** A rating, whose scores must be 1 to 5 and whose comment is kept trimmed, up to 500. */
    static create(fields: FieldsOf<Rating>): Rating {
        const { foodScore, deliveryScore, comment } = fields;
        if (!isStarScore(foodScore) || !isStarScore(deliveryScore)) {
            throw new RangeError(`Invalid scores: ${foodScore} and ${deliveryScore}.`);
        }
        const checked = checkComment(comment);
        if (!checked.isOk || checked.value !== comment) {
            throw new RangeError(
                'A comment is kept trimmed, non-empty, and up to 500 characters.',
            );
        }
        return new Rating(
            fields.orderId,
            fields.restaurantId,
            foodScore,
            deliveryScore,
            comment,
            fields.ratedAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The order rated. */
        readonly orderId: OrderId,
        /** The restaurant that prepared it, whose public rating the food score counts toward. */
        readonly restaurantId: RestaurantId,
        /** Stars for the food. */
        readonly foodScore: StarScore,
        /** Stars for the delivery. */
        readonly deliveryScore: StarScore,
        /** What the customer wrote, trimmed; `null` when nothing. Not shown to other customers. */
        readonly comment: string | null,
        /** When it was sent. */
        readonly ratedAt: Instant,
    ) {
        Object.freeze(this);
    }
}
