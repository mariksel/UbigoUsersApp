/** Whether the app may read the device's position. */
export const LocationPermission = {
    /** The customer allowed it. */
    Granted: 'granted',
    /** The customer refused it; the address is picked on the map instead. */
    Denied: 'denied',
} as const;

/** One of the values of {@link LocationPermission}. */
export type LocationPermission = (typeof LocationPermission)[keyof typeof LocationPermission];
