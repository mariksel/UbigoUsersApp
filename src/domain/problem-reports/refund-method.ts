/** How a refund for a problem is given back, as the customer chooses when reporting (FND-100). */
export const RefundMethod = {
    /** As credits, at once; always so for an order not paid by card (FND-82). */
    Credits: 'credits',
    /** Back to the card the order was paid with, in a few days. */
    Card: 'card',
} as const;

/** One of the values of {@link RefundMethod}. */
export type RefundMethod = (typeof RefundMethod)[keyof typeof RefundMethod];
