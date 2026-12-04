/**
 * Goods sold only to customers aged 18 or over (FND-87): an item of either kind is marked 18+
 * wherever it is served. The customer confirms their age when ordering, and the driver checks ID
 * at handover.
 */
export const RestrictedGoods = {
    Alcohol: 'alcohol',
    Tobacco: 'tobacco',
} as const;

/** One of the values of {@link RestrictedGoods}. */
export type RestrictedGoods = (typeof RestrictedGoods)[keyof typeof RestrictedGoods];
