import type { OrderStatus } from '../../domain/orders/order-status';
import type { Instant } from '../../domain/system/time/instant';
import type { IOrderSnapshot } from './order-snapshot';

/**
 * A change of one of the signed-in customer's orders, as the backend pushes it: the status it
 * changed to, and when. Placing an order is not a change; every later status is.
 */
export interface IOrderChange {
    /** The status the order changed to. */
    readonly status: OrderStatus;
    /** When it changed. */
    readonly at: Instant;
    /**
     * Whether it changed while no one was watching, such as while the app was closed, and is told
     * only now: the app lists it, but raises no banner for it.
     */
    readonly isCatchUp: boolean;
    /** The order as it is now, which may have moved on since. */
    readonly snapshot: IOrderSnapshot;
}
