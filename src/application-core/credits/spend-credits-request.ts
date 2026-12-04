import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';

/**
 * A spend of the signed-in customer's credits on an order, made only when the customer turned on
 * "Use credits", in the amount they chose (FND-67).
 */
export interface ISpendCreditsRequest {
    /** The call's GUID: sending it again spends nothing more, and gives the same spend (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** The order the credits pay for, or a tip on it after delivery (FND-80). */
    readonly orderId: OrderId;
    /** How much the customer chose to spend, above 0. */
    readonly amount: Money;
    /**
     * What the credits may pay at most: the order's whole total, food, delivery fee, surcharges,
     * service fee and tip (FND-67, FND-100), or the tip added after delivery.
     */
    readonly orderTotal: Money;
}
