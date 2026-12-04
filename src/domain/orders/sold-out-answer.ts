/** How a sold-out prompt is answered (FND-77). */
export const SoldOutAnswer = {
    /** The customer approves the substitute the restaurant suggests. */
    ApproveSubstitute: 'approveSubstitute',
    /** The item is removed and the total reduced: the customer's answer, or no answer in time. */
    RemoveItem: 'removeItem',
    /** The customer cancels the order. */
    CancelOrder: 'cancelOrder',
} as const;

/** One of the values of {@link SoldOutAnswer}. */
export type SoldOutAnswer = (typeof SoldOutAnswer)[keyof typeof SoldOutAnswer];
