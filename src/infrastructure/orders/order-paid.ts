import type { List } from 'immutable';

import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';

/** What a customer paid for an order, as a refund for a problem with it reads it (U201). */
export interface IOrderPaid {
    /**
     * What each line placed with the order was paid, by its place in the order: its price after
     * the item-level promotions on it.
     */
    readonly linesPaid: List<Money>;
    /**
     * The most a review of a problem with it may approve: its food total plus its delivery fee,
     * as it was paid, after promotions.
     */
    readonly mostRefund: Money;
}

/**
 * What customers paid for their orders, as the Problem Reports fake reads it on the backend's
 * side, with no session (FND-100, U201). The Checkout fake gives it.
 */
export interface IPaidOrders {
    /** What was paid for an order, or undefined for no such order. */
    paidFor(orderId: OrderId): Promise<IOrderPaid | undefined>;
}
