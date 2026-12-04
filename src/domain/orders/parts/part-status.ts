/**
 * Where one restaurant's part of a delivery is, as the tracking screen shows it beside the others
 * (FND-62, docs/design/modules/orders.md). A part of a single-restaurant order is the order.
 */
export const PartStatus = {
    /** Waiting for its restaurant to accept or decline it; the customer may cancel it. */
    Waiting: 'waiting',
    /** Accepted: the restaurant prepares it, timed to be ready as the driver arrives (FND-56). */
    Preparing: 'preparing',
    /** The driver has collected it. */
    PickedUp: 'pickedUp',
    /** Its restaurant declined it, with a reason; the rest of the delivery goes ahead (FND-59). */
    Declined: 'declined',
    /** Cancelled while it waited, or with the whole delivery (FND-61). */
    Cancelled: 'cancelled',
} as const;

/** One of the values of {@link PartStatus}. */
export type PartStatus = (typeof PartStatus)[keyof typeof PartStatus];

/** Whether a part with this status has dropped out of its delivery: declined or cancelled. */
export const hasPartDropped = (status: PartStatus): boolean =>
    status === PartStatus.Declined || status === PartStatus.Cancelled;
