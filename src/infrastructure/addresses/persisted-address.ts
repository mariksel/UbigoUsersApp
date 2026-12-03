import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IPersistedRecord, IStoreDefinition } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import type { IPersistedSavedAddress } from './persisted-saved-address';
import { isPersistedSavedAddress } from './persisted-saved-address';

/** The schema version the `addresses` store's records are written at. */
export const ADDRESS_SCHEMA_VERSION = 1;

/** A customer's saved address, as the fake backend's `addresses` store keeps it. */
export interface IPersistedAddress extends IPersistedRecord, IPersistedSavedAddress {
    /** Whose it is: the customer's ID. */
    readonly owner: string;
    /** The key it was saved with, or null for one joined from the device or seeded. */
    readonly idempotencyKey: string | null;
    /** When it was saved, ISO-8601 UTC, which orders the list. */
    readonly savedAt: string;
}

/**
 * The demo customer's Home (docs/design/integrations/fake-backend.md#sample-data): Rruga Myslym
 * Shyri 24, Tirana, apartment 5, 2nd floor, as in the mockups. The owner is the demo customer's ID
 * in the Account fake's sample data.
 */
const DEMO_HOME: IPersistedAddress = {
    schemaVersion: ADDRESS_SCHEMA_VERSION,
    addressId: 'demo-home',
    owner: 'demo-customer',
    idempotencyKey: null,
    savedAt: '2026-11-01T09:05:00.000Z',
    latitude: 41.32209,
    longitude: 19.81264,
    city: 'Tirana',
    street: 'Rruga Myslym Shyri',
    houseNumber: '24',
    floor: '2nd floor',
    apartment: '5',
    instructions: null,
    label: 'Home',
};

const isId = (value: unknown): value is string =>
    typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a saved address as this release writes it. */
function isPersistedAddress(value: unknown): value is IPersistedAddress {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === ADDRESS_SCHEMA_VERSION &&
        isId(value['owner']) &&
        (value['idempotencyKey'] === null || isId(value['idempotencyKey'])) &&
        isIsoTime(value['savedAt']) &&
        isPersistedSavedAddress(value)
    );
}

/**
 * The fake backend's `addresses` store (docs/design/data/persistence.md#data-ownership): each
 * customer's saved addresses, seeded with the demo customer's Home.
 */
export const ADDRESSES_STORE: IStoreDefinition<IPersistedAddress> = {
    database: StorageDatabase.FakeBackend,
    name: 'addresses',
    schemaVersion: ADDRESS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (address) => address.addressId,
    seed: () => [DEMO_HOME],
    migrations: [],
    isRecord: isPersistedAddress,
};
