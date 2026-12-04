/**
 * Why a sold-out prompt cannot be raised or answered (FND-77), each a dotted code the UI shows in
 * words from the text catalogue.
 */
export const SoldOutFailure = {
    /** The order has no such prompt. */
    PromptNotFound: 'order.soldOutPromptNotFound',
    /** The prompt was answered already, or its 5 minutes are up. */
    AlreadyAnswered: 'order.soldOutAnswered',
    /** The order has no such line, or the line is already removed or asked about. */
    LineNotFound: 'order.soldOutLineNotFound',
    /** The order has left the restaurant, or has ended, so nothing in it can be sold out. */
    TooLate: 'order.soldOutTooLate',
    /**
     * The restaurant's menu has no other item it can suggest: none available, or only 18+ items
     * for a customer who has not confirmed their age (U230).
     */
    NoSubstitute: 'order.soldOutNoSubstitute',
} as const;

/** One of the values of {@link SoldOutFailure}. */
export type SoldOutFailure = (typeof SoldOutFailure)[keyof typeof SoldOutFailure];
