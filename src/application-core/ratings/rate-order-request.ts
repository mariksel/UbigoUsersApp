import type { StarScore } from '../../domain/ratings/numbers';
import type { OrderId } from '../../domain/system/ids/order-id';

/** What a customer sends to rate a delivered order (REQ-AFT-6). */
export interface IRateOrderRequest {
    /** The order rated, which must be delivered and not rated yet. */
    readonly orderId: OrderId;
    /** Stars for the food, which count toward the restaurant's public rating (FND-37). */
    readonly foodScore: StarScore;
    /** Stars for the delivery. */
    readonly deliveryScore: StarScore;
    /** What the customer wrote, up to 500 characters; `null` or blank for nothing. */
    readonly comment: string | null;
}
