/** Why the credit ledger refused a grant, a spend or a return. */
export const CreditFailure = {
    /** A spend or grant of no credits: credits are spent in an amount the customer chooses. */
    NoAmount: 'credits.noAmount',
    /** More credits than the order's total: credits pay at most the whole total (FND-67). */
    OverOrderTotal: 'credits.overOrderTotal',
    /** More credits than the customer's balance of unexpired credits (FND-67, FND-68). */
    NotEnough: 'credits.notEnough',
    /** No spend of the signed-in customer has this ID. */
    SpendNotFound: 'credits.spendNotFound',
    /** The spend has already come back, under another idempotency key. */
    AlreadyReturned: 'credits.alreadyReturned',
    /** More credits back than are still spent of a spend. */
    MoreThanSpent: 'credits.moreThanSpent',
    /** No grant has this ID. */
    GrantNotFound: 'credits.grantNotFound',
} as const;

/** One of the values of {@link CreditFailure}. */
export type CreditFailure = (typeof CreditFailure)[keyof typeof CreditFailure];
