/** Whether the device lets the app show push notifications. */
export const PushPermission = {
    /** It may; the fake always grants it. */
    Granted: 'granted',
    /** It may not. */
    Denied: 'denied',
} as const;

/** One of the values of {@link PushPermission}. */
export type PushPermission = (typeof PushPermission)[keyof typeof PushPermission];
