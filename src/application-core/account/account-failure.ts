/** Why the backend refused a call about the signed-in customer's account. */
export const AccountFailure = {
    /**
     * No one is signed in, or the session has ended, such as by Demo's control: the app signs the
     * customer out and asks them to sign in again.
     */
    SessionEnded: 'session.ended',
    /** The account cannot be deleted while one of its orders is in progress (REQ-PROF-7). */
    OrderActive: 'account.orderActive',
} as const;

/** One of the values of {@link AccountFailure}. */
export type AccountFailure = (typeof AccountFailure)[keyof typeof AccountFailure];
