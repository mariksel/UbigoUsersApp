import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { Instant } from '../system/time/instant';
import type { IPaidMonth } from './paid-month';

/**
 * What changes about a membership: the months paid so far, oldest first, the month whose charge
 * the card refused and which is being retried, and its cancellation.
 */
export class MembershipVersion {
    /** A version. */
    static create(fields: FieldsOf<MembershipVersion>): MembershipVersion {
        return new MembershipVersion(fields.paidMonths, fields.unpaidMonthAt, fields.cancelledAt);
    }

    declare private readonly brand: never;

    private constructor(
        /** The months paid so far, oldest first. */
        readonly paidMonths: List<IPaidMonth>,
        /**
         * When the month the card refused to pay for starts, while it is retried or once the
         * membership ended for it; `null` when no month is unpaid.
         */
        readonly unpaidMonthAt: Instant | null,
        /** When the member cancelled; `null` while not cancelled. */
        readonly cancelledAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** This version with a month paid, which is no longer unpaid if it was. */
    withPaidMonth(month: IPaidMonth): MembershipVersion {
        const paidMonths = this.paidMonths.push(month);
        return MembershipVersion.create({
            paidMonths,
            unpaidMonthAt: null,
            cancelledAt: this.cancelledAt,
        });
    }

    /** This version with the month starting at a moment unpaid: the card refused its charge. */
    withUnpaidMonth(monthStartsAt: Instant): MembershipVersion {
        return MembershipVersion.create({
            paidMonths: this.paidMonths,
            unpaidMonthAt: monthStartsAt,
            cancelledAt: this.cancelledAt,
        });
    }

    /** This version cancelled at a moment. */
    cancelled(at: Instant): MembershipVersion {
        return MembershipVersion.create({
            paidMonths: this.paidMonths,
            unpaidMonthAt: this.unpaidMonthAt,
            cancelledAt: at,
        });
    }
}
