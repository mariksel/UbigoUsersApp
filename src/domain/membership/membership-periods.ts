import { List } from 'immutable';

import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { Instant } from '../system/time/instant';
import type { Membership } from './membership';
import { MembershipState } from './membership-state';
import { MEMBERSHIP_RENEWAL_RETRY } from './membership-terms';
import type { MembershipVersion } from './membership-version';

/** When the next month to be paid starts: the month after the last one paid, or the first. */
export function nextMonthStartsAt(membership: Membership, version: MembershipVersion): Instant {
    const index = toCount(version.paidMonths.size);
    return membership.monthStartsAt(index);
}

/** When the retries of an unpaid month stop and the membership ends, if no retry was charged. */
export const retriesEndAt = (unpaidMonthAt: Instant): Instant =>
    unpaidMonthAt.plus(MEMBERSHIP_RENEWAL_RETRY);

/** The starts of the months from an index on that are due by now, before any cancellation. */
function monthsDueFrom(
    membership: Membership,
    cancelledAt: Instant | null,
    now: Instant,
    index: Count,
): List<Instant> {
    const startsAt = membership.monthStartsAt(index);
    const isAfterCancelling = cancelledAt !== null && !startsAt.isBefore(cancelledAt);
    if (startsAt.isAfter(now) || isAfterCancelling) {
        return List();
    }
    const next = toCount(index + 1);
    const later = monthsDueFrom(membership, cancelledAt, now, next);
    return later.unshift(startsAt);
}

/** Whether an unpaid month is no longer retried: cancelled, or its 3 days of retries are over. */
function hasStoppedRetrying(version: MembershipVersion, now: Instant): boolean {
    const { unpaidMonthAt, cancelledAt } = version;
    if (unpaidMonthAt === null) {
        return false;
    }
    const retriesEnd = retriesEndAt(unpaidMonthAt);
    return cancelledAt !== null || now.isAtOrAfter(retriesEnd);
}

/**
 * The months whose charge is due by now and not yet taken, oldest first: each paid month is
 * charged at its start (FND-78). An unpaid month comes first, retried until 3 days after its
 * start (FND-100). A cancelled membership is charged for no month starting after it was
 * cancelled, and its unpaid month is not retried.
 */
export function monthsDue(
    membership: Membership,
    version: MembershipVersion,
    now: Instant,
): List<Instant> {
    if (hasStoppedRetrying(version, now)) {
        return List();
    }
    const index = toCount(version.paidMonths.size);
    return monthsDueFrom(membership, version.cancelledAt, now, index);
}

/**
 * When the benefits end, or `null` while the membership goes on renewing. Cancelled, they last to
 * the end of the period it was cancelled in, the trial or the last paid month (FND-78, FND-100);
 * with a month unpaid, they last while its charge is retried, 3 days from its start (FND-100).
 */
export function benefitsEndAt(membership: Membership, version: MembershipVersion): Instant | null {
    if (version.cancelledAt !== null) {
        return nextMonthStartsAt(membership, version);
    }
    if (version.unpaidMonthAt !== null) {
        return retriesEndAt(version.unpaidMonthAt);
    }
    return null;
}

/** Whether the customer has the member's benefits at a moment: from joining until they end. */
export function isMemberAt(
    membership: Membership,
    version: MembershipVersion,
    at: Instant,
): boolean {
    const endsAt = benefitsEndAt(membership, version);
    const hasEnded = endsAt !== null && at.isAtOrAfter(endsAt);
    return at.isAtOrAfter(membership.joinedAt) && !hasEnded;
}

/** Where a membership that is not over stands at a moment. */
function currentStateAt(
    membership: Membership,
    version: MembershipVersion,
    now: Instant,
): MembershipState {
    if (version.cancelledAt !== null) {
        return MembershipState.Cancelled;
    }
    if (version.unpaidMonthAt !== null) {
        return MembershipState.RenewalRetrying;
    }
    const trialEnd = membership.trialEndsAt();
    return now.isBefore(trialEnd) ? MembershipState.Trial : MembershipState.Active;
}

/** Where a membership stands at a moment, once the months due by then are charged. */
export function membershipStateAt(
    membership: Membership,
    version: MembershipVersion,
    now: Instant,
): MembershipState {
    const endsAt = benefitsEndAt(membership, version);
    if (endsAt === null || now.isBefore(endsAt)) {
        return currentStateAt(membership, version, now);
    }
    return version.cancelledAt === null ? MembershipState.RenewalRefused : MembershipState.Ended;
}

/** Whether a membership is over at a moment: its benefits have ended, and it renews no more. */
export function isOverAt(
    membership: Membership,
    version: MembershipVersion,
    now: Instant,
): boolean {
    const state = membershipStateAt(membership, version, now);
    return state === MembershipState.Ended || state === MembershipState.RenewalRefused;
}
