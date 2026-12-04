import type { CustomerId } from '../../domain/account/customer-id';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { isActiveStatus, OrderStatus } from '../../domain/orders/order-status';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import { statusAt } from './order-timeline';
import type { IStoredOrder } from './persisted-order';

/** The most orders a customer can have in progress at once (FND-64). */
export const MOST_ORDERS_IN_PROGRESS = 5;

/**
 * Whether an order counts toward its customer's limit at a moment (FND-64, FND-100, U152): while
 * it is in progress, until it is delivered, declined or cancelled. Each stored order is one
 * delivery, so a combined delivery counts once; delivery, pickup and a group order's host's order
 * all count. A scheduled order counts only once its restaurant accepts it.
 */
export function countsTowardLimit(
    stored: IStoredOrder,
    now: Instant,
    scheduled: ReadonlySet<OrderId>,
): boolean {
    const status = statusAt(stored.timeline, now);
    const isWaitingForSlot =
        scheduled.has(stored.order.id) && status === OrderStatus.AwaitingAcceptance;
    return isActiveStatus(status) && !isWaitingForSlot;
}

/** How many of a customer's orders count toward the limit at a moment. */
export const ordersInProgress = (
    all: readonly IStoredOrder[],
    customerId: CustomerId,
    now: Instant,
    scheduled: ReadonlySet<OrderId>,
): number =>
    all.filter(
        (stored) =>
            stored.order.customerId === customerId && countsTowardLimit(stored, now, scheduled),
    ).length;

/**
 * Whether a customer may place another order now: fewer than five are in progress (FND-64). The
 * scheduled orders are those placed for a slot, which count only once accepted (U152).
 */
export const hasRoomForAnotherOrder = (
    all: readonly IStoredOrder[],
    customerId: CustomerId,
    now: Instant,
    scheduled: ReadonlySet<OrderId>,
): boolean => ordersInProgress(all, customerId, now, scheduled) < MOST_ORDERS_IN_PROGRESS;

/**
 * Whether the limit of five applies to placing an order with its arrangements (FND-100, U210):
 * only to an order as soon as possible. A scheduled order can always be placed, and is accepted
 * even when that brings the orders in progress above five.
 */
export const isLimitedPlacing = (arrangements: OrderArrangements): boolean =>
    arrangements.slot === null;
