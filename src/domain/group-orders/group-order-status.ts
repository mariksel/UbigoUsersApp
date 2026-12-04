/** Where a group order is (FND-100). */
export const GroupOrderStatus = {
    /** Its link works: friends join and everyone edits their own items. */
    Open: 'open',
    /** The host placed it as an order; members see its status, read-only. */
    Placed: 'placed',
    /** The host cancelled it; members see so, read-only. */
    Cancelled: 'cancelled',
} as const;

/** One of the values of {@link GroupOrderStatus}. */
export type GroupOrderStatus = (typeof GroupOrderStatus)[keyof typeof GroupOrderStatus];
