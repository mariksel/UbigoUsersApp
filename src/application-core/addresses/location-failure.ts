/** Why the device's position could not be read. */
export const LocationFailure = {
    /** The customer did not allow the app to read it. */
    Denied: 'location.denied',
    /** The device could not tell where it is. */
    Unavailable: 'location.unavailable',
} as const;

/** One of the values of {@link LocationFailure}. */
export type LocationFailure = (typeof LocationFailure)[keyof typeof LocationFailure];
