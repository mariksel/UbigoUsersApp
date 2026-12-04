import type { FieldsOf } from '../system/classes/fields-of';
import type { Money } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import type { PaymentId } from './payment-id';
import type { RefundId } from './refund-id';

const ARRIVAL_DAYS = 5;
const MINUTES_PER_DAY = 1440;

/**
 * How long a refund to a card takes to arrive after it is made: 5 days on the clock (U216). Until
 * then it is on its way.
 */
export const CARD_REFUND_ARRIVAL: Duration = Duration.ofMinutes(ARRIVAL_DAYS * MINUTES_PER_DAY);

/** A new refund's fields: it has not arrived yet. */
export type NewCardRefund = Omit<FieldsOf<CardRefund>, 'arrivedAt'>;

/**
 * Some or all of a card payment given back to the card it was charged to (FND-82, FND-100). A
 * payment can have several, which together never come to more than it. It is on its way when
 * made, and arrives 5 days later (U216), or sooner when Demo says so.
 */
export class CardRefund {
    /** A refund, whose amount must be above 0, arriving no earlier than it was made. */
    static create(fields: FieldsOf<CardRefund>): CardRefund {
        const { arrivedAt, refundedAt } = fields;
        if (fields.amount <= 0 || (arrivedAt !== null && arrivedAt.isBefore(refundedAt))) {
            throw new RangeError(`Invalid refund of ${fields.amount}.`);
        }
        return new CardRefund(fields.id, fields.paymentId, fields.amount, refundedAt, arrivedAt);
    }

    /** A refund just made, on its way to the card. */
    static createNew(fields: NewCardRefund): CardRefund {
        return CardRefund.create({ ...fields, arrivedAt: null });
    }

    declare private readonly brand: never;

    private constructor(
        /** The refund. */
        readonly id: RefundId,
        /** The payment it gives back some of. */
        readonly paymentId: PaymentId,
        /** How much it gives back, above 0. */
        readonly amount: Money,
        /** When it was made. */
        readonly refundedAt: Instant,
        /** When it reached the card; null while it is on its way (U216). */
        readonly arrivedAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** When it is due to reach the card: 5 days after it was made (U216). */
    dueAt(): Instant {
        return this.refundedAt.plus(CARD_REFUND_ARRIVAL);
    }

    /** Whether it has reached the card. */
    hasArrived(): boolean {
        return this.arrivedAt !== null;
    }

    /** This refund arrived at a moment, no earlier than it was made; as it is once arrived. */
    arrived(at: Instant): CardRefund {
        if (this.arrivedAt !== null) {
            return this;
        }
        return CardRefund.create({ ...this.fields(), arrivedAt: at });
    }

    private fields(): FieldsOf<CardRefund> {
        const { id, paymentId, amount, refundedAt, arrivedAt } = this;
        return { id, paymentId, amount, refundedAt, arrivedAt };
    }
}
