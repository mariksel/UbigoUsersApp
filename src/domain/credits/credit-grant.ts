import { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import { addMoney, NO_MONEY } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Instant } from '../system/time/instant';
import { lessMoney } from './amounts';
import { daysOf, EXPIRING_SOON_DAYS, EXPIRY_REMINDER_DAYS, expiryOf } from './credit-expiry';
import type { CreditGrantId } from './credit-grant-id';
import type { CreditSource } from './credit-source';

/** What a new grant is made from; its expiry and what is left of it follow from these. */
export interface INewCreditGrant {
    /** Its ID. */
    readonly id: CreditGrantId;
    /** The key of the call that granted it; null for sample data. */
    readonly idempotencyKey: IdempotencyKey | null;
    /** Where it came from. */
    readonly source: CreditSource;
    /** How much was granted, above 0. */
    readonly amount: Money;
    /** When it was earned. */
    readonly earnedAt: Instant;
}

/**
 * One amount of credits a customer earned at once, with its source, and what is left of it
 * (FND-66). It expires 12 months after it was earned, whatever its source; from then on what is
 * left of it no longer counts (FND-68).
 */
export class CreditGrant {
    /**
     * A grant from its fields. The amount must be above 0, what is left of it no more than the
     * amount, and its expiry not before it was earned.
     */
    static create(fields: FieldsOf<CreditGrant>): CreditGrant {
        const { id, amount, remaining, earnedAt, expiresAt } = fields;
        if (amount <= 0 || remaining > amount) {
            throw new RangeError(`Grant ${id} needs an amount above 0, and no more left than it.`);
        }
        if (expiresAt.isBefore(earnedAt)) {
            throw new RangeError(`Grant ${id} cannot expire before it was earned.`);
        }
        return new CreditGrant(
            id,
            fields.idempotencyKey,
            fields.source,
            amount,
            earnedAt,
            expiresAt,
            remaining,
        );
    }

    /** A grant as it is earned: all of it left, expiring 12 months later (FND-68). */
    static createNew(fields: INewCreditGrant): CreditGrant {
        const expiresAt = expiryOf(fields.earnedAt);
        return CreditGrant.create({ ...fields, expiresAt, remaining: fields.amount });
    }

    declare private readonly brand: never;

    private constructor(
        /** Which grant it is. */
        readonly id: CreditGrantId,
        /** The key of the call that granted it, so a retry grants nothing more; null if none. */
        readonly idempotencyKey: IdempotencyKey | null,
        /** Where it came from. */
        readonly source: CreditSource,
        /** How much was granted. */
        readonly amount: Money,
        /** When it was earned. */
        readonly earnedAt: Instant,
        /** When it expires: from this moment, what is left of it no longer counts. */
        readonly expiresAt: Instant,
        /** How much of it is left: not spent, or spent and come back. */
        readonly remaining: Money,
    ) {
        Object.freeze(this);
    }

    /** Whether it has expired by a moment: at its expiry or after. */
    isExpiredAt(moment: Instant): boolean {
        return moment.isAtOrAfter(this.expiresAt);
    }

    /**
     * Whether it is shown as expiring soon at a moment: credits left, not yet expired, and
     * expiring within 30 days (FND-100).
     */
    isExpiringSoonAt(moment: Instant): boolean {
        const soonSpan = daysOf(EXPIRING_SOON_DAYS);
        const soon = this.expiresAt.minus(soonSpan);
        return this.availableAt(moment) > 0 && moment.isAtOrAfter(soon);
    }

    /**
     * When the customer is reminded that it expires: 30 days and 7 days before (FND-100). The
     * Notifications module sends the reminders, for grants with credits left then.
     */
    reminderMoments(): List<Instant> {
        const reminders = EXPIRY_REMINDER_DAYS.map((days) => {
            const before = daysOf(days);
            return this.expiresAt.minus(before);
        });
        return List(reminders);
    }

    /** What of it can be spent at a moment: what is left, or nothing once it has expired. */
    availableAt(moment: Instant): Money {
        return this.isExpiredAt(moment) ? NO_MONEY : this.remaining;
    }

    /** The grant with an amount taken from what is left, which must not be more than that. */
    taking(amount: Money): CreditGrant {
        const remaining = lessMoney(this.remaining, amount);
        return CreditGrant.create({ ...this.fields(), remaining });
    }

    /**
     * The grant with an amount spent from it come back, with its original expiry, as if never
     * spent (FND-69). It cannot come to more than was granted.
     */
    restoring(amount: Money): CreditGrant {
        const remaining = addMoney(this.remaining, amount);
        return CreditGrant.create({ ...this.fields(), remaining });
    }

    /** The grant expiring at another moment, which must not be before it was earned. */
    expiringAt(moment: Instant): CreditGrant {
        return CreditGrant.create({ ...this.fields(), expiresAt: moment });
    }

    private fields(): FieldsOf<CreditGrant> {
        return {
            id: this.id,
            idempotencyKey: this.idempotencyKey,
            source: this.source,
            amount: this.amount,
            earnedAt: this.earnedAt,
            expiresAt: this.expiresAt,
            remaining: this.remaining,
        };
    }
}

/**
 * The order grants are spent in: the closest to expiry first (FND-68); then the earliest earned,
 * then by ID, so the order is always the same.
 */
export function bySpendingOrder(first: CreditGrant, second: CreditGrant): number {
    const byExpiry = first.expiresAt.epochMilliseconds - second.expiresAt.epochMilliseconds;
    if (byExpiry !== 0) {
        return byExpiry;
    }
    const byEarned = first.earnedAt.epochMilliseconds - second.earnedAt.epochMilliseconds;
    if (byEarned !== 0) {
        return byEarned;
    }
    return first.id.localeCompare(second.id);
}
