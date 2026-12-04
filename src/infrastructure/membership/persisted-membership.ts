import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes memberships at. */
export const MEMBERSHIP_SCHEMA_VERSION = 1;

/** A paid month as the fake backend stores it, inside its membership. */
export interface IPersistedPaidMonth {
    /** When the month starts, as ISO-8601 UTC. */
    readonly startsAt: string;
    /** The card payment that paid for it. */
    readonly paymentId: string;
}

/**
 * A membership as the fake backend stores it, in the `memberships` store, keyed by its member:
 * the customer's latest (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedMembership extends IPersistedRecord {
    /** The member, which is the record's key. */
    readonly customerId: string;
    /** The membership. */
    readonly membershipId: string;
    /** The key of the call that joined. */
    readonly idempotencyKey: string;
    /** The saved card each month is charged to. */
    readonly cardId: string;
    /** When the customer joined, as ISO-8601 UTC. */
    readonly joinedAt: string;
    /** Whether it starts with the free trial: only the customer's first membership does. */
    readonly hasTrial: boolean;
    /** The months paid so far, oldest first. */
    readonly paidMonths: readonly IPersistedPaidMonth[];
    /** When the month the card refused to pay for starts, as ISO-8601 UTC; null for none. */
    readonly unpaidMonthAt: string | null;
    /** When the member cancelled, as ISO-8601 UTC; null while not cancelled. */
    readonly cancelledAt: string | null;
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);
const isIsoOrNull = (value: unknown): boolean => value === null || isIsoTime(value);

/** Whether a stored value is a paid month. */
const isPaidMonth = (value: unknown): value is IPersistedPaidMonth =>
    isStoredObject(value) && isIsoTime(value['startsAt']) && isId(value['paymentId']);

/** Whether a stored value is a membership of this release's schema version. */
export function isPersistedMembership(value: unknown): value is IPersistedMembership {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === MEMBERSHIP_SCHEMA_VERSION &&
        ['customerId', 'membershipId', 'idempotencyKey', 'cardId'].every((key) =>
            isId(value[key]),
        ) &&
        isIsoTime(value['joinedAt']) &&
        typeof value['hasTrial'] === 'boolean' &&
        Array.isArray(value['paidMonths']) &&
        value['paidMonths'].every(isPaidMonth) &&
        isIsoOrNull(value['unpaidMonthAt']) &&
        isIsoOrNull(value['cancelledAt'])
    );
}
