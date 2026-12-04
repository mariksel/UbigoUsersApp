import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Instant } from '../system/time/instant';
import type { Stars } from './numbers';
import type { ReviewId } from './review-id';
import type { ReviewReply } from './review-reply';
import type { ReviewerName } from './reviewer-name';

/**
 * A public review on a restaurant's page (FND-85): a rating's comment the customer chose to post,
 * with their first name and last initial, or none for a customer who has given no name, the date
 * and the food stars they gave that restaurant, and the restaurant's reply when it has one.
 * Ratings sends it and Restaurants keeps it, as it keeps the star average (FND-99). Ubigo can
 * hide an abusive review, which is then no longer served. Its customer can change its comment
 * and stars, which marks it Edited and keeps the reply, or delete it, at any time (U221).
 */
export class Review {
    /**
     * A review from its fields, whose comment must be trimmed and not blank, and which cannot be
     * edited before it was posted.
     */
    static create(fields: FieldsOf<Review>): Review {
        const { id, comment, postedAt, editedAt } = fields;
        if (comment === '' || comment.trim() !== comment) {
            throw new RangeError(`Review ${id} needs a comment, kept trimmed.`);
        }
        if (editedAt?.isBefore(postedAt) === true) {
            throw new RangeError(`Review ${id} cannot be edited before it was posted.`);
        }
        return new Review(
            id,
            fields.restaurantId,
            fields.reviewer,
            fields.stars,
            comment,
            postedAt,
            editedAt,
            fields.reply,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which review it is. */
        readonly id: ReviewId,
        /** The restaurant it is about. */
        readonly restaurantId: RestaurantId,
        /**
         * Who wrote it: their first name and last initial; `null` for a customer who has given no
         * name, whom the restaurant page shows as "Ubigo customer" (FND-100, U196).
         */
        readonly reviewer: ReviewerName | null,
        /** The food stars the customer gave the restaurant. */
        readonly stars: Stars,
        /** What the customer wrote, trimmed. */
        readonly comment: string,
        /** When it was posted: when the customer sent the rating. */
        readonly postedAt: Instant,
        /**
         * When its customer last changed its comment or stars, which shows it as Edited (U221);
         * `null` when never.
         */
        readonly editedAt: Instant | null,
        /** The restaurant's reply, or `null` before it replies. */
        readonly reply: ReviewReply | null,
    ) {
        Object.freeze(this);
    }
}
