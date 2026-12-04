import type { Membership } from '../../domain/membership/membership';
import {
    benefitsEndAt,
    membershipStateAt,
    nextMonthStartsAt,
} from '../../domain/membership/membership-periods';
import type { MembershipState } from '../../domain/membership/membership-state';
import type { MembershipVersion } from '../../domain/membership/membership-version';
import type { Instant } from '../../domain/system/time/instant';

/** A membership as it stands at a moment, with what the membership page shows. */
export interface IMembershipSnapshot {
    /** What never changes. */
    readonly membership: Membership;
    /** The months paid, and any cancellation or refusal. */
    readonly version: MembershipVersion;
    /** Where it stands. */
    readonly state: MembershipState;
    /** When the benefits end; `null` while it goes on renewing. */
    readonly benefitsEndAt: Instant | null;
    /**
     * When the card is next charged; `null` once cancelled, while a refused month is retried, or
     * once over.
     */
    readonly renewsAt: Instant | null;
}

/** A membership as it stands at a moment, once the months due by then are charged. */
export function membershipSnapshotAt(
    membership: Membership,
    version: MembershipVersion,
    now: Instant,
): IMembershipSnapshot {
    const endsAt = benefitsEndAt(membership, version);
    const renewsAt = endsAt === null ? nextMonthStartsAt(membership, version) : null;
    const state = membershipStateAt(membership, version, now);
    return { membership, version, state, benefitsEndAt: endsAt, renewsAt };
}
