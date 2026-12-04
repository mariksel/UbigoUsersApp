/** Where a membership stands at a moment (FND-78). */
export const MembershipState = {
    /** In the free trial, which renews into the first paid month unless cancelled. */
    Trial: 'trial',
    /** In a paid month, which renews into the next unless cancelled. */
    Active: 'active',
    /**
     * The card refused the month now due; the charge is retried for 3 days from the month's
     * start, and the benefits last meanwhile (FND-100).
     */
    RenewalRetrying: 'renewalRetrying',
    /** Cancelled, its benefits lasting to the end of the period it was cancelled in. */
    Cancelled: 'cancelled',
    /** Over: it was cancelled and its last period has ended. */
    Ended: 'ended',
    /** Over: no retry of a refused month was charged within 3 days of the month's start. */
    RenewalRefused: 'renewalRefused',
} as const;

/** One of the values of {@link MembershipState}. */
export type MembershipState = (typeof MembershipState)[keyof typeof MembershipState];
