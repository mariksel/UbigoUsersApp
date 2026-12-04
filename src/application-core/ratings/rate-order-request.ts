import type { StarScore } from '../../domain/ratings/numbers';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';

/** The food stars a customer gives one restaurant an order came from (FND-63). */
export interface IRestaurantFoodScore {
    /** The restaurant. */
    readonly restaurantId: RestaurantId;
    /** Stars for its food, which count toward its public rating (FND-37). */
    readonly score: StarScore;
}

/** What a customer sends to rate a delivered order (REQ-AFT-6). */
export interface IRateOrderRequest {
    /** The order rated, which must be delivered and not rated yet. */
    readonly orderId: OrderId;
    /**
     * Stars for the food of each restaurant the order came from, one each: one for most orders,
     * one for each restaurant of a combined delivery (FND-63).
     */
    readonly foodScores: readonly IRestaurantFoodScore[];
    /** Stars for the delivery; `null` for a pickup order, which has none (FND-100). */
    readonly deliveryScore: StarScore | null;
    /** What the customer wrote, up to 500 characters; `null` or blank for nothing. */
    readonly comment: string | null;
    /**
     * The "Post as public review" switch, which is on by default: whether the comment is posted
     * as a review on the restaurant page; off, it stays private (FND-85).
     */
    readonly isPostedAsReview: boolean;
}
