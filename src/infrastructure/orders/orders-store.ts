import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition, IStoreMigration } from '../system/fake-backend/store-definition';
import { withAgeMarkedLines } from './age-mark-migration';
import type { IPersistedOrder } from './persisted-order';
import { isPersistedOrder, ORDERS_SCHEMA_VERSION } from './persisted-order';
import { sampleOrders } from './sample-orders';

/** Version 1 to 2: each line gains its 18+ mark, read from the sample menus (FND-87). */
const ADD_AGE_MARK: IStoreMigration = { fromVersion: 1, migrate: withAgeMarkedLines };

/**
 * The fake backend's `orders` store (docs/design/data/persistence.md): every customer's orders
 * with their timelines, keyed by order ID, seeded with the demo customer's delivered order.
 */
export const ORDERS_STORE: IStoreDefinition<IPersistedOrder> = Object.freeze({
    database: StorageDatabase.FakeBackend,
    name: 'orders',
    schemaVersion: ORDERS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record: IPersistedOrder): string => record.id,
    seed: sampleOrders,
    migrations: [ADD_AGE_MARK],
    isRecord: isPersistedOrder,
});
