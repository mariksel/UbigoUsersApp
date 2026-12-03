/** The two kinds of notification, each with its own setting on the profile (REQ-PROF-4). */
export const NotificationKind = {
    /** An order's status changed. */
    OrderUpdates: 'orderUpdates',
    /** Support replied in the chat. */
    SupportMessages: 'supportMessages',
} as const;

/** One of the values of {@link NotificationKind}. */
export type NotificationKind = (typeof NotificationKind)[keyof typeof NotificationKind];
