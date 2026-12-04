import type { GroupOrderId } from '../../domain/group-orders/group-order-id';
import type { OrderStatus } from '../../domain/orders/order-status';
import type { DeliveryPart } from '../../domain/orders/parts/delivery-part';
import type { PartVersion } from '../../domain/orders/parts/part-version';
import type { PriceBreakdown } from '../../domain/orders/price-breakdown';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Instant } from '../../domain/system/time/instant';

/** One restaurant's part of a delivery as the backend gives it at a moment. */
export interface IPartSnapshot {
    /** What was ordered from the restaurant, which does not change. */
    readonly part: DeliveryPart;
    /**
     * Its status at that moment, and what came with it; null for Ubigo's products from a
     * warehouse, which have no status of their own and ride with the delivery (U161, U217).
     */
    readonly version: PartVersion | null;
}

/**
 * A delivery's parts at a moment (FND-55 to FND-62): each restaurant's part with its own status,
 * the order the driver collects them in, and the price of the parts still going ahead.
 */
export interface IDeliveryParts {
    /** The order, which counts as one however many parts it has (FND-64). */
    readonly orderId: OrderId;
    /** Each part, in the order placed then added. */
    readonly parts: readonly IPartSnapshot[];
    /**
     * The restaurants of the parts still going ahead, in the order the driver collects from
     * them: the shortest route (FND-56, FND-100).
     */
    readonly stopOrder: readonly RestaurantId[];
    /**
     * The parts still going ahead: their items, and the delivery fee worked out again from the
     * first of them, as FND-59 says when a part drops.
     */
    readonly prices: PriceBreakdown;
    /** When it should be delivered, while in progress; null once it has ended. */
    readonly estimatedDeliveryAt: Instant | null;
    /** The moment this view is of. */
    readonly asOf: Instant;
}

/**
 * A placed group order as its members follow it, read only (FND-75, U231, U233): the order it
 * was placed as, its status, when it should arrive, and each restaurant's part with its status.
 */
export interface IGroupOrderProgress {
    /** The group order. */
    readonly groupOrderId: GroupOrderId;
    /** The order the host placed it as. */
    readonly orderId: OrderId;
    /** The order's status now. */
    readonly status: OrderStatus;
    /** When it should be delivered, while in progress; null once it has ended. */
    readonly estimatedDeliveryAt: Instant | null;
    /** Each part, in the order placed then added, with its status. */
    readonly parts: readonly IPartSnapshot[];
    /** The moment this view is of. */
    readonly asOf: Instant;
}

/** What adding another restaurant to a placed delivery would cost, and when it would arrive. */
export interface IAddOnQuote {
    /** The part that would be added, at the menu's current prices. */
    readonly part: DeliveryPart;
    /** The delivery's prices with it. */
    readonly prices: PriceBreakdown;
    /** When the delivery would arrive with it. */
    readonly estimatedDeliveryAt: Instant;
    /** When the delivery is planned to arrive without it. */
    readonly currentDeliveryAt: Instant;
    /**
     * Whether it makes the delivery more than 5 minutes later, so the customer must confirm the
     * new arrival before it is added; up to 5 minutes later it is added without asking, and the
     * new time is shown (FND-60, FND-100).
     */
    readonly shouldConfirm: boolean;
}
