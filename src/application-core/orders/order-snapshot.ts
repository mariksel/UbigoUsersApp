import type { Order } from '../../domain/orders/order';
import type { OrderVersion } from '../../domain/orders/order-version';

/**
 * An order as the backend gives it at a moment: what was placed, which does not change, and its
 * version, which does.
 */
export interface IOrderSnapshot {
    /** What was placed: the restaurant, the items, the prices and the address. */
    readonly order: Order;
    /** Its status changes so far, and what came with them. */
    readonly version: OrderVersion;
}
