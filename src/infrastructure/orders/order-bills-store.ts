import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import type { IPersistedOrderBill } from './persisted-order-bill';
import { isPersistedOrderBill, ORDER_BILLS_SCHEMA_VERSION } from './persisted-order-bill';

/**
 * Version 1 to 2: a bill gains what it was priced with, unknown for one placed before, so it is
 * never priced again; no changes; and no delivery recorded, as none was recorded before.
 */
const ADD_CHANGES: IStoreMigration = {
    fromVersion: 1,
    migrate: (record: StoredObject): StoredObject => ({
        ...record,
        pricing: null,
        changes: [],
        deliveredAt: null,
    }),
};

/**
 * The fake backend's `order-bills` store (docs/design/data/persistence.md): how each order placed
 * from checkout is paid, keyed by order ID, beside the `orders` store. It starts empty: an order
 * placed before checkout had price parts, such as the sample past order, has no bill, and its
 * receipt is read from the order itself.
 */
export const ORDER_BILLS_STORE: IStoreDefinition<IPersistedOrderBill> = Object.freeze({
    database: StorageDatabase.FakeBackend,
    name: 'order-bills',
    schemaVersion: ORDER_BILLS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record: IPersistedOrderBill): string => record.orderId,
    seed: (): readonly IPersistedOrderBill[] => [],
    migrations: [ADD_CHANGES],
    isRecord: isPersistedOrderBill,
});
