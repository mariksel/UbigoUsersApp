/** What a driver rides. Every driver in the first release rides a scooter. */
export const Vehicle = {
    /** A scooter. */
    Scooter: 'scooter',
} as const;

/** One of the values of {@link Vehicle}. */
export type Vehicle = (typeof Vehicle)[keyof typeof Vehicle];
