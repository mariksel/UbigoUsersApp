import type { CustomerId } from '../account/customer-id';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import type { OrderId } from '../system/ids/order-id';
import type { Instant } from '../system/time/instant';
import type { PromotionId } from './promotion-id';

/**
 * One use of a promo code: the order it was applied to when placed, which counts toward the
 * code's limits on uses (FND-71). An order carries one code at most (FND-70).
 */
export interface IPromoCodeUse {
    /** The code's promotion. */
    readonly promotionId: PromotionId;
    /** The customer who used it. */
    readonly customerId: CustomerId;
    /** The order it was applied to. */
    readonly orderId: OrderId;
    /** The key of the call that used it, so a retry uses it no more (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** When it was used. */
    readonly usedAt: Instant;
}
