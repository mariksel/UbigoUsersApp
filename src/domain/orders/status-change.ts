import type { Instant } from '../system/time/instant';
import type { OrderStatus } from './order-status';

/** One change of an order's status, with its time, which the history and receipt show. */
export interface IStatusChange {
    /** The status the order had from then. */
    readonly status: OrderStatus;
    /** When it changed. */
    readonly at: Instant;
}
