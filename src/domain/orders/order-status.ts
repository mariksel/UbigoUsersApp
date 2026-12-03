import { unreachable } from '../system/validation/unreachable';

/**
 * Where an order is in its life, from waiting for the restaurant to its end
 * (docs/design/modules/orders.md). The customer sees each under its label from the text
 * catalogue: Waiting for the restaurant, Preparing, On the way, Delivered, Declined, Cancelled
 * (REQ-TRK-4).
 */
export const OrderStatus = {
    /** Placed, and waiting for the restaurant to accept or decline it; the customer may cancel. */
    AwaitingAcceptance: 'awaitingAcceptance',
    /** Accepted: the restaurant prepares it, and a driver rides to the restaurant. */
    Preparing: 'preparing',
    /** The driver has picked it up and rides to the address. */
    OnTheWay: 'onTheWay',
    /** Handed over and paid in cash. It ends the order. */
    Delivered: 'delivered',
    /** The restaurant declined it, with a reason. It ends the order. */
    Declined: 'declined',
    /** Cancelled by the customer while it waited, or by support after. It ends the order. */
    Cancelled: 'cancelled',
} as const;

/** One of the values of {@link OrderStatus}. */
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

const STATUSES: readonly OrderStatus[] = Object.values(OrderStatus);

/** Every status, in the order an order goes through them, then the two other ends. */
export const ORDER_STATUSES: readonly OrderStatus[] = Object.freeze(STATUSES);

/** Whether a status ends the order: delivered, declined or cancelled. */
export function isEndingStatus(status: OrderStatus): boolean {
    switch (status) {
        case OrderStatus.Delivered:
        case OrderStatus.Declined:
        case OrderStatus.Cancelled:
            return true;
        case OrderStatus.AwaitingAcceptance:
        case OrderStatus.Preparing:
        case OrderStatus.OnTheWay:
            return false;
        default:
            return unreachable(status);
    }
}

/** Whether an order with this status is still in progress, so it is listed first. */
export const isActiveStatus = (status: OrderStatus): boolean => !isEndingStatus(status);
