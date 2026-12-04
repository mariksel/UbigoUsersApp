/**
 * The quick choices for a tip, as percentages of the food total after promotions (FND-80,
 * FND-100).
 */
export const TipPercent = {
    /** 5% of the food total. */
    Five: 5,
    /** 10% of the food total. */
    Ten: 10,
    /** 15% of the food total. */
    Fifteen: 15,
} as const;

/** One of the values of {@link TipPercent}. */
export type TipPercent = (typeof TipPercent)[keyof typeof TipPercent];

const PERCENTS: readonly TipPercent[] = Object.values(TipPercent);

/** Every quick choice, from the smallest. */
export const TIP_PERCENTS: readonly TipPercent[] = Object.freeze(PERCENTS);
