/**
 * Why the ratings backend refused to rate an order it found. An order not found, or no one signed
 * in, fails as reading the order from Orders does.
 */
export const RatingFailure = {
    /** The order is not delivered: it is still on its way, or was declined or cancelled. */
    NotDelivered: 'rating.notDelivered',
    /** The order has been rated already, and a rating cannot be changed. */
    AlreadyRated: 'rating.alreadyRated',
    /** The comment is longer than 500 characters. */
    CommentTooLong: 'rating.commentTooLong',
    /**
     * The food scores are not one for each restaurant the order came from: one is missing, given
     * twice, or for a restaurant the order is not from (FND-63).
     */
    RestaurantsMismatch: 'rating.restaurantsMismatch',
    /** A delivered order's rating has no delivery score. */
    DeliveryScoreMissing: 'rating.deliveryScoreMissing',
    /** A pickup order's rating has a delivery score, which it cannot have (FND-100). */
    DeliveryScoreNotAllowed: 'rating.deliveryScoreNotAllowed',
} as const;

/** One of the values of {@link RatingFailure}. */
export type RatingFailure = (typeof RatingFailure)[keyof typeof RatingFailure];
