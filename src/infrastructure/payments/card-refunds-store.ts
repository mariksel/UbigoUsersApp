import type { CustomerId } from '../../domain/account/customer-id';
import { CardRefund } from '../../domain/payments/card-refund';
import { toPaymentId } from '../../domain/payments/payment-id';
import { toRefundId } from '../../domain/payments/refund-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMoney } from '../../domain/system/money/numbers';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedCardRefund } from './persisted-card-refund';
import { CARD_REFUND_SCHEMA_VERSION, isPersistedCardRefund } from './persisted-card-refund';

/**
 * Version 1 to 2: a refund gains when it reached the card. One written before refunds arrived is
 * on its way, so it arrives 5 days after it was made, as any other (U216).
 */
export const ADD_REFUND_ARRIVAL: IStoreMigration = {
    fromVersion: 1,
    migrate: (record: StoredObject): StoredObject => ({ ...record, arrivedAt: null }),
};

/**
 * The fake backend's `card-refunds` store: every refund to a card, empty at first and after a
 * reset (docs/design/data/persistence.md#data-ownership).
 */
export const CARD_REFUNDS_STORE: IStoreDefinition<IPersistedCardRefund> = {
    database: StorageDatabase.FakeBackend,
    name: 'card-refunds',
    schemaVersion: CARD_REFUND_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.refundId,
    seed: () => [],
    migrations: [ADD_REFUND_ARRIVAL],
    isRecord: isPersistedCardRefund,
};

/** A refund as it is stored, with the customer and the key of the call that made it. */
export function toPersistedCardRefund(
    refund: CardRefund,
    customerId: CustomerId,
    idempotencyKey: IdempotencyKey,
): IPersistedCardRefund {
    const { arrivedAt } = refund;
    return {
        schemaVersion: CARD_REFUND_SCHEMA_VERSION,
        refundId: refund.id,
        paymentId: refund.paymentId,
        customerId,
        idempotencyKey,
        amount: refund.amount,
        refundedAt: toIsoTime(refund.refundedAt),
        arrivedAt: arrivedAt === null ? null : toIsoTime(arrivedAt),
    };
}

/** A stored refund as the domain's. */
export const fromPersistedCardRefund = (record: IPersistedCardRefund): CardRefund =>
    CardRefund.create({
        id: toRefundId(record.refundId),
        paymentId: toPaymentId(record.paymentId),
        amount: toMoney(record.amount),
        refundedAt: fromIsoTime(record.refundedAt),
        arrivedAt: record.arrivedAt === null ? null : fromIsoTime(record.arrivedAt),
    });
