import type { IPromotionOrder } from '../../domain/promotions/promotion-order';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';

/** A promo code typed at checkout, to check against an order before it is placed (FND-71). */
export interface ICheckCodeRequest {
    /** The code as typed; spaces around it and case do not matter. */
    readonly code: string;
    /** The order it would apply to. */
    readonly order: IPromotionOrder;
}

/**
 * A promo code applied to an order as it is placed, which counts as one of its uses (FND-71). An
 * order carries one code at most (FND-70).
 */
export interface IRedeemCodeRequest extends ICheckCodeRequest {
    /** The call's GUID: sending it again uses the code no more, and gives the same use (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** The order being placed. */
    readonly orderId: OrderId;
}
