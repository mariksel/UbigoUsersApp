/** Why the Tracking fake's Demo control could not move a driver on. */
export const TrackingFailure = {
    /** The order has no driver riding: none assigned yet, or the order has ended. */
    NoDriverRiding: 'tracking.noDriverRiding',
} as const;

/** One of the values of {@link TrackingFailure}. */
export type TrackingFailure = (typeof TrackingFailure)[keyof typeof TrackingFailure];
