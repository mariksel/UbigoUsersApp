/**
 * Who cancelled an order: the customer, only while it waited for the restaurant, or support,
 * after it was accepted (FND-16); or the restaurant, when removing sold-out items left the order
 * or one restaurant's part of it empty (FND-100, U194).
 */
export const CancelledBy = {
    /** The customer, while the order waited for the restaurant. */
    Customer: 'customer',
    /** Support, after the restaurant accepted: "Cancelled by support". */
    Support: 'support',
    /**
     * The restaurant, when removing a sold-out item, by the customer's answer or after the 5
     * minutes, left the order or its part empty: "Cancelled, sold out" (U194).
     */
    SoldOut: 'soldOut',
} as const;

/** One of the values of {@link CancelledBy}. */
export type CancelledBy = (typeof CancelledBy)[keyof typeof CancelledBy];
