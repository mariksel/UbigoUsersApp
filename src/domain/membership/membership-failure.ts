/**
 * Why the membership backend refused a call, each a dotted code the UI shows in words from the
 * text catalogue (docs/design/modules/membership.md). No one signed in fails with
 * `session.ended`, a card not saved with `payment.cardNotFound`, a first month refused with
 * `payment.cardRefused`, or not charged because the card has expired with `payment.cardExpired`
 * (U209), and the backend out of reach with `network.unavailable`.
 */
export const MembershipFailure = {
    /** The customer is a member already: their membership is not over. */
    AlreadyMember: 'membership.alreadyMember',
    /** The customer has no membership whose benefits still run. */
    NotMember: 'membership.notMember',
    /** The membership is cancelled already. */
    AlreadyCancelled: 'membership.alreadyCancelled',
} as const;

/** One of the values of {@link MembershipFailure}. */
export type MembershipFailure = (typeof MembershipFailure)[keyof typeof MembershipFailure];
