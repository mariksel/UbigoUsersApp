/** The driver's ID check at handover, for an order with 18+ items (FND-87). */
export const IdCheck = {
    /** There is no check: the order holds no 18+ items, or ended without a handover. */
    NotNeeded: 'notNeeded',
    /** The check comes at handover. */
    Pending: 'pending',
    /** The customer showed ID, and the 18+ items were handed over. */
    Passed: 'passed',
    /** The customer showed no ID, so the 18+ items were not handed over. */
    Failed: 'failed',
} as const;

/** One of the values of {@link IdCheck}. */
export type IdCheck = (typeof IdCheck)[keyof typeof IdCheck];
