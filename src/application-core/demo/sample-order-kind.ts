/** The kinds of sample order the demo controls place, besides the mockups' order. */
export const SampleOrderKind = {
    /** A combined delivery from two restaurants (FND-55). */
    Combined: 'combined',
    /** An order scheduled for a slot later today (FND-73). */
    Scheduled: 'scheduled',
    /** An order collected at the counter (FND-74). */
    Pickup: 'pickup',
} as const;

/** One of the values of {@link SampleOrderKind}. */
export type SampleOrderKind = (typeof SampleOrderKind)[keyof typeof SampleOrderKind];

/** The kinds, in the order the demo page offers them. */
export const SAMPLE_ORDER_KINDS: readonly SampleOrderKind[] = Object.values(SampleOrderKind);
