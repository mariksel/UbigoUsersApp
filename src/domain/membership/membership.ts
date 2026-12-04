import type { CustomerId } from '../account/customer-id';
import type { CardId } from '../payments/card-id';
import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import type { Instant } from '../system/time/instant';
import { plusTiraneCalendarMonths } from '../system/time/calendar-months';
import type { MembershipId } from './membership-id';
import { MEMBERSHIP_TRIAL } from './membership-terms';

/**
 * A customer's paid monthly membership (FND-78): what never changes once they join. A customer's
 * first membership starts with a 14-day free trial, and each customer has one trial ever; a later
 * one starts with its first paid month (FND-100). The paid months follow one after another from
 * the trial's end, each charged to the card at its start. What changes, the months paid, an unpaid
 * month and a cancellation, is its {@link MembershipVersion}.
 */
export class Membership {
    /** A membership. */
    static create(fields: FieldsOf<Membership>): Membership {
        return new Membership(
            fields.id,
            fields.customerId,
            fields.cardId,
            fields.joinedAt,
            fields.hasTrial,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The membership. */
        readonly id: MembershipId,
        /** The member. */
        readonly customerId: CustomerId,
        /** The saved card each month is charged to. */
        readonly cardId: CardId,
        /** When the customer joined, which starts the free trial or the first paid month. */
        readonly joinedAt: Instant,
        /** Whether it starts with the free trial: only the customer's first membership does. */
        readonly hasTrial: boolean,
    ) {
        Object.freeze(this);
    }

    /**
     * When the free trial ends and the first paid month starts: 14 days after joining, or on
     * joining for a membership with no trial.
     */
    trialEndsAt(): Instant {
        return this.hasTrial ? this.joinedAt.plus(MEMBERSHIP_TRIAL) : this.joinedAt;
    }

    /**
     * When a paid month starts, counted from 0 for the first, at the trial's end: each later one
     * on the same day of the month in Tirana, or the month's last day when it is shorter, always
     * counted from the first, so the day never drifts (U222).
     */
    monthStartsAt(index: Count): Instant {
        const trialEnd = this.trialEndsAt();
        return plusTiraneCalendarMonths(trialEnd, index);
    }
}
