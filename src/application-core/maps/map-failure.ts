/** Why the map service could not answer for a position. */
export const MapFailure = {
    /** The position is outside the 16 cities Ubigo delivers in (REQ-ADDR-5). */
    OutsideCities: 'map.outsideCities',
    /** No route joins the two positions, such as from one city to another. */
    NoRoute: 'map.noRoute',
} as const;

/** One of the values of {@link MapFailure}. */
export type MapFailure = (typeof MapFailure)[keyof typeof MapFailure];
