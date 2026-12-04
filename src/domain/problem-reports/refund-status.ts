/** Where a problem report's refund is (FND-82, FND-100). */
export const RefundStatus = {
    /** Ubigo has not reviewed the report yet. */
    AwaitingReview: 'awaitingReview',
    /** The refund was given: as credits, or back to the card. */
    Refunded: 'refunded',
} as const;

/** One of the values of {@link RefundStatus}. */
export type RefundStatus = (typeof RefundStatus)[keyof typeof RefundStatus];
