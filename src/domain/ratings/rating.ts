import type { OrderedMap } from 'immutable';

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
 * A customer's rating of a delivered order (REQ-AFT-6): 1 to 5 food stars for each restaurant
 * it came from, one for most orders and one each for a combined delivery (FND-63), 1 to 5 stars
 * for the delivery, none for a pickup order (FND-100), and an optional comment. It cannot be
 * changed once sent. Each food score counts toward its restaurant's public rating; the delivery
 * score does not (FND-37). The comment is posted as a public review only when the customer chose
 * so and the review was posted (FND-85).
 */
export class Rating {
    /**
     * A rating, whose scores must be 1 to 5, with a food score at least, and whose comment is
     * kept trimmed, up to 500, and is public only when there is one.
     */
    static create(fields: FieldsOf<Rating>): Rating {
        const { foodScores, deliveryScore, comment } = fields;
        const hasValidScores =
            !foodScores.isEmpty() &&
            foodScores.every(isStarScore) &&
            (deliveryScore === null || isStarScore(deliveryScore));
        if (!hasValidScores) {
            throw new RangeError(`Invalid scores: ${foodScores.join()} and ${deliveryScore}.`);
        }
        const checked = checkComment(comment);
        const isPublicWithout = fields.isCommentPublic && comment === null;
        if (!checked.isOk || checked.value !== comment || isPublicWithout) {
            throw new RangeError(
                'A comment is kept trimmed, non-empty, up to 500 characters, and public if any.',
            );
        }
        return new Rating(
            fields.orderId,
            foodScores,
            deliveryScore,
            comment,
            fields.isCommentPublic,
            fields.ratedAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The order rated. */
        readonly orderId: OrderId,
        /**
         * Stars for the food of each restaurant it came from, in the order's order, each counting
         * toward that restaurant's public rating.
         */
        readonly foodScores: OrderedMap<RestaurantId, StarScore>,
        /** Stars for the delivery; `null` for a pickup order, which has none (FND-100). */
        readonly deliveryScore: StarScore | null,
        /** What the customer wrote, trimmed; `null` when nothing. */
        readonly comment: string | null,
        /** Whether the comment was posted as a public review on the restaurant page (FND-85). */
        readonly isCommentPublic: boolean,
        /** When it was sent. */
        readonly ratedAt: Instant,
    ) {
        Object.freeze(this);
    }
}
