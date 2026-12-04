/**
 * The kinds of notification, each with its own setting on the profile (REQ-PROF-4). Order and
 * driver events are order updates; money and membership, and group orders, have their own
 * (FND-100, answering U193).
 */
export const NotificationKind = {
    /** An order's status changed, or its driver wrote. */
    OrderUpdates: 'orderUpdates',
    /** Support replied in the chat. */
    SupportMessages: 'supportMessages',
    /** Credits, refunds and the membership. */
    MoneyAndMembership: 'moneyAndMembership',
    /** A friend joined the customer's group order, or its host placed it. */
    GroupOrders: 'groupOrders',
} as const;

/** One of the values of {@link NotificationKind}. */
export type NotificationKind = (typeof NotificationKind)[keyof typeof NotificationKind];
