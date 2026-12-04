import { CancelledBy } from '../../domain/orders/cancelled-by';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { withAgeMarkedLines } from './age-mark-migration';
import type { IPersistedDelivery } from './persisted-delivery';
import { DELIVERY_PARTS_SCHEMA_VERSION, isPersistedDelivery } from './persisted-delivery';

/** A version 1 part with who cancelled it: only the customer could, so it is theirs if any. */
function partWithCanceller(part: unknown): unknown {
    if (!isStoredObject(part)) {
        return part;
    }
    const isCancelled = part['cancelledAt'] !== null && part['cancelledAt'] !== undefined;
    return { ...part, cancelledBy: isCancelled ? CancelledBy.Customer : null };
}

/**
 * Version 1 to 2: each part gains who cancelled it (U194). Before, only the customer cancelled a
 * part on its own, so a cancelled part is the customer's; a record without parts stays as it
 * is, for the store's check to refuse.
 */
const ADD_PART_CANCELLER: IStoreMigration = {
    fromVersion: 1,
    migrate: (record: StoredObject): StoredObject => {
        const parts = record['parts'];
        return Array.isArray(parts) ? { ...record, parts: parts.map(partWithCanceller) } : record;
    },
};

/** Version 2 to 3: each part's lines gain their 18+ mark, read from the sample menus (FND-87). */
const ADD_AGE_MARK: IStoreMigration = {
    fromVersion: 2,
    migrate: (record: StoredObject): StoredObject => {
        const parts = record['parts'];
        if (!Array.isArray(parts)) {
            return record;
        }
        const marked = parts.map((part: unknown) =>
            isStoredObject(part) ? withAgeMarkedLines(part) : part,
        );
        return { ...record, parts: marked };
    },
};

/**
 * The fake backend's `delivery-parts` store (docs/design/data/persistence.md): the parts and
 * route of each order that has more than one restaurant, or had another added after placing,
 * keyed by order ID. A single-restaurant order has no record; its one part is read from the
 * order itself. It starts empty: no sample data holds a combined delivery yet.
 */
export const DELIVERY_PARTS_STORE: IStoreDefinition<IPersistedDelivery> = Object.freeze({
    database: StorageDatabase.FakeBackend,
    name: 'delivery-parts',
    schemaVersion: DELIVERY_PARTS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record: IPersistedDelivery): string => record.orderId,
    seed: (): readonly IPersistedDelivery[] => [],
    migrations: [ADD_PART_CANCELLER, ADD_AGE_MARK],
    isRecord: isPersistedDelivery,
});
