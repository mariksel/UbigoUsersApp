import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import type { IPersistedOrderExtras } from './persisted-order-extras';
import { withAgeMarkedSubstitutes } from './age-mark-migration';
import { isPersistedOrderExtras, ORDER_EXTRAS_SCHEMA_VERSION } from './persisted-order-extras';

/** Version 1 to 2: an order gains the delay Demo can give its delivery, none before. */
const ADD_DELIVERY_DELAY: IStoreMigration = {
    fromVersion: 1,
    migrate: (record: StoredObject): StoredObject => ({ ...record, deliveryDelayMs: 0 }),
};

/** Version 2 to 3: a sold-out prompt keeps its substitute's 18+ mark, from the sample menus. */
const ADD_SUBSTITUTE_AGE_MARK: IStoreMigration = {
    fromVersion: 2,
    migrate: withAgeMarkedSubstitutes,
};

/**
 * The fake backend's `order-extras` store (docs/design/data/persistence.md): for each order placed
 * with choices, its arrangements (delivery or pickup, a slot, leave at the door, the confirmation
 * of age), the restaurant's sold-out prompts and its handover, keyed by order ID, beside the
 * `orders` store. An order with no record, such as the sample past order, was delivered as soon as
 * possible with none of them. It starts empty.
 */
export const ORDER_EXTRAS_STORE: IStoreDefinition<IPersistedOrderExtras> = Object.freeze({
    database: StorageDatabase.FakeBackend,
    name: 'order-extras',
    schemaVersion: ORDER_EXTRAS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record: IPersistedOrderExtras): string => record.orderId,
    seed: (): readonly IPersistedOrderExtras[] => [],
    migrations: [ADD_DELIVERY_DELAY, ADD_SUBSTITUTE_AGE_MARK],
    isRecord: isPersistedOrderExtras,
});
