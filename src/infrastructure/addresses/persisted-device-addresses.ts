import { List } from 'immutable';

import type { IDeviceAddresses } from '../../application-core/addresses/device-addresses';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IPersistedRecord, IStoreDefinition } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import type { IPersistedSavedAddress } from './persisted-saved-address';
import {
    fromPersistedSavedAddress,
    isPersistedSavedAddress,
    toPersistedSavedAddress,
} from './persisted-saved-address';

/** The schema version the `current-address` store's record is written at. */
export const DEVICE_ADDRESSES_SCHEMA_VERSION = 1;
/** The key of the one record the store holds. */
export const DEVICE_ADDRESSES_KEY = 'device';

/** The device's addresses, as the device's `current-address` store keeps them, in one record. */
export interface IPersistedDeviceAddresses extends IPersistedRecord {
    /** Always {@link DEVICE_ADDRESSES_KEY}. */
    readonly key: typeof DEVICE_ADDRESSES_KEY;
    /** The current address, or null before one is set. */
    readonly current: IPersistedSavedAddress | null;
    /** The addresses added before sign-in, oldest first. */
    readonly addedBeforeSignIn: readonly IPersistedSavedAddress[];
}

/** Whether a stored value is the device's addresses as this release writes them. */
function isPersistedDeviceAddresses(value: unknown): value is IPersistedDeviceAddresses {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === DEVICE_ADDRESSES_SCHEMA_VERSION &&
        value['key'] === DEVICE_ADDRESSES_KEY &&
        (value['current'] === null || isPersistedSavedAddress(value['current'])) &&
        Array.isArray(value['addedBeforeSignIn']) &&
        value['addedBeforeSignIn'].every(isPersistedSavedAddress)
    );
}

/**
 * The device's `current-address` store (docs/design/data/persistence.md#data-ownership): the
 * current address and those added before sign-in. Empty at first and after a reset, kept at
 * sign-out; an unreadable record is dropped.
 */
export const DEVICE_ADDRESSES_STORE: IStoreDefinition<IPersistedDeviceAddresses> = {
    database: StorageDatabase.Device,
    name: 'current-address',
    schemaVersion: DEVICE_ADDRESSES_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.key,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedDeviceAddresses,
};

/** The device's addresses as they are kept. */
export function toPersistedDeviceAddresses(
    addresses: IDeviceAddresses,
): IPersistedDeviceAddresses {
    return {
        schemaVersion: DEVICE_ADDRESSES_SCHEMA_VERSION,
        key: DEVICE_ADDRESSES_KEY,
        current: addresses.current === null ? null : toPersistedSavedAddress(addresses.current),
        addedBeforeSignIn: addresses.addedBeforeSignIn.map(toPersistedSavedAddress).toArray(),
    };
}

/** The kept device addresses, as the app uses them. */
export function fromPersistedDeviceAddresses(
    persisted: IPersistedDeviceAddresses,
): IDeviceAddresses {
    const current =
        persisted.current === null ? null : fromPersistedSavedAddress(persisted.current);
    const addedBeforeSignIn = List(persisted.addedBeforeSignIn).map(fromPersistedSavedAddress);
    return Object.freeze({ current, addedBeforeSignIn });
}
