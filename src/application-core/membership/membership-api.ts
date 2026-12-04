import type { MembershipFailure } from '../../domain/membership/membership-failure';
import type { PaymentFailure } from '../../domain/payments/payment-failure';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { AccountFailure } from '../account/account-failure';
import type { IJoinMembershipRequest } from './join-membership-request';
import type { IMembershipSnapshot } from './membership-snapshot';

/** Why the signed-in customer's membership could not be read. */
export type ReadMembershipFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/** Why the customer could not join. */
export type JoinMembershipFailure =
    | ReadMembershipFailure
    | typeof MembershipFailure.AlreadyMember
    | typeof PaymentFailure.CardNotFound
    | typeof PaymentFailure.CardRefused
    | typeof PaymentFailure.CardExpired;

/** Why the membership could not be cancelled. */
export type CancelMembershipFailure =
    | ReadMembershipFailure
    | typeof MembershipFailure.NotMember
    | typeof MembershipFailure.AlreadyCancelled;

/**
 * The backend's memberships (docs/design/modules/membership.md): join with a saved card, the
 * first time with a 14-day free trial, renew monthly for 1,500 ALL charged to that card, retrying
 * a refused charge for 3 days, cancel with the benefits lasting to the end of the period, and
 * whether the customer is a member at a moment, which the price's free delivery and member-only
 * deals read (FND-78, FND-100). The fake is `FakeMembershipApi`; the HTTP adapter comes in I04.
 */
export abstract class MembershipApi {
    /**
     * The signed-in customer's membership as it stands now, or undefined when they never
     * joined. Months due by now are charged first.
     */
    abstract membership(): Promise<Result<IMembershipSnapshot | undefined, ReadMembershipFailure>>;

    /**
     * Joins the signed-in customer, who must not be a member already. A customer's first
     * membership starts the free trial, charging nothing until it ends; a later one charges its
     * first month at once, and a refused charge makes no membership. A card whose expiry has
     * passed is refused either way (U227). Joining again with the same idempotency key gives the
     * membership already started.
     */
    abstract join(
        request: IJoinMembershipRequest,
    ): Promise<Result<IMembershipSnapshot, JoinMembershipFailure>>;

    /** Cancels the signed-in customer's membership; its benefits last to the end of the period. */
    abstract cancel(): Promise<Result<IMembershipSnapshot, CancelMembershipFailure>>;

    /** Whether the signed-in customer has the member's benefits at a moment. */
    abstract isMemberAt(at: Instant): Promise<Result<boolean, ReadMembershipFailure>>;
}
