import { List } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import { Membership } from '../../domain/membership/membership';
import { toMembershipId } from '../../domain/membership/membership-id';
import { MembershipVersion } from '../../domain/membership/membership-version';
import type { IPaidMonth } from '../../domain/membership/paid-month';
import { toCardId } from '../../domain/payments/card-id';
import { toPaymentId } from '../../domain/payments/payment-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedMembership, IPersistedPaidMonth } from './persisted-membership';
import { isPersistedMembership, MEMBERSHIP_SCHEMA_VERSION } from './persisted-membership';

/**
 * The fake backend's `memberships` store: each customer's latest membership, which a new one
 * replaces once it is over, empty at first and after a reset
 * (docs/design/data/persistence.md#data-ownership).
 */
export const MEMBERSHIPS_STORE: IStoreDefinition<IPersistedMembership> = {
    database: StorageDatabase.FakeBackend,
    name: 'memberships',
    schemaVersion: MEMBERSHIP_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.customerId,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedMembership,
};

/** A membership as the fake keeps it: the record's parts and the key of the call that joined. */
export interface IStoredMembership {
    /** What never changes. */
    readonly membership: Membership;
    /** The months paid, and any cancellation or refusal. */
    readonly version: MembershipVersion;
    /** The key of the call that joined. */
    readonly idempotencyKey: IdempotencyKey;
}

const toPersistedMonth = (month: IPaidMonth): IPersistedPaidMonth => ({
    startsAt: toIsoTime(month.startsAt),
    paymentId: month.paymentId,
});

const fromPersistedMonth = (record: IPersistedPaidMonth): IPaidMonth => ({
    startsAt: fromIsoTime(record.startsAt),
    paymentId: toPaymentId(record.paymentId),
});

const isoOrNull = (moment: MembershipVersion['cancelledAt']): string | null =>
    moment === null ? null : toIsoTime(moment);

const momentOrNull = (text: string | null): MembershipVersion['cancelledAt'] =>
    text === null ? null : fromIsoTime(text);

/** A membership as it is stored. */
export function toPersistedMembership(stored: IStoredMembership): IPersistedMembership {
    const { membership, version } = stored;
    return {
        schemaVersion: MEMBERSHIP_SCHEMA_VERSION,
        customerId: membership.customerId,
        membershipId: membership.id,
        idempotencyKey: stored.idempotencyKey,
        cardId: membership.cardId,
        joinedAt: toIsoTime(membership.joinedAt),
        hasTrial: membership.hasTrial,
        paidMonths: version.paidMonths.map(toPersistedMonth).toArray(),
        unpaidMonthAt: isoOrNull(version.unpaidMonthAt),
        cancelledAt: isoOrNull(version.cancelledAt),
    };
}

/** A stored membership as the fake keeps it. */
export function fromPersistedMembership(record: IPersistedMembership): IStoredMembership {
    const membership = Membership.create({
        id: toMembershipId(record.membershipId),
        customerId: toCustomerId(record.customerId),
        cardId: toCardId(record.cardId),
        joinedAt: fromIsoTime(record.joinedAt),
        hasTrial: record.hasTrial,
    });
    const months = record.paidMonths.map(fromPersistedMonth);
    const version = MembershipVersion.create({
        paidMonths: List(months),
        unpaidMonthAt: momentOrNull(record.unpaidMonthAt),
        cancelledAt: momentOrNull(record.cancelledAt),
    });
    const idempotencyKey = toIdempotencyKey(record.idempotencyKey);
    return { membership, version, idempotencyKey };
}
