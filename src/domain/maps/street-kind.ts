/** How a street is drawn, and how much it carries. */
export const StreetKind = {
    /** A main road, drawn wide, such as Rruga e Kavajës. */
    Main: 'main',
    /** A side street of the grid. */
    Side: 'side',
} as const;

/** One of the values of {@link StreetKind}. */
export type StreetKind = (typeof StreetKind)[keyof typeof StreetKind];
