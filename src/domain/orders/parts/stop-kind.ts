/**
 * What a driver collects from at a stop of a delivery: a restaurant or shop, or one of Ubigo's
 * own warehouses, which is a free extra stop (FND-86, FND-97).
 */
export const StopKind = {
    /** A restaurant or shop: one of the three a delivery may combine (FND-57). */
    Restaurant: 'restaurant',
    /** A Ubigo warehouse: outside the three and the 2 km rule, with no surcharge (FND-97). */
    Warehouse: 'warehouse',
} as const;

/** One of the values of {@link StopKind}. */
export type StopKind = (typeof StopKind)[keyof typeof StopKind];
