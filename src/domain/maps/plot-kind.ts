/** What fills a plot between streets. */
export const PlotKind = {
    /** A block of buildings. */
    Block: 'block',
    /** A park. */
    Park: 'park',
} as const;

/** One of the values of {@link PlotKind}. */
export type PlotKind = (typeof PlotKind)[keyof typeof PlotKind];
