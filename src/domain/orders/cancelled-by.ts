/**
 * Who cancelled an order: the customer, only while it waited for the restaurant, or support,
 * after it was accepted (FND-16).
 */
export const CancelledBy = {
    /** The customer, while the order waited for the restaurant. */
    Customer: 'customer',
    /** Support, after the restaurant accepted: "Cancelled by support". */
    Support: 'support',
} as const;

/** One of the values of {@link CancelledBy}. */
export type CancelledBy = (typeof CancelledBy)[keyof typeof CancelledBy];
