import { List } from 'immutable';

import { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import type { IDeviceAddresses } from '../../application-core/addresses/device-addresses';
import type { AddressId } from '../../domain/addresses/address-id';
import type { SavedAddress } from '../../domain/addresses/saved-address';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IPersistedDeviceAddresses } from './persisted-device-addresses';
import {
    DEVICE_ADDRESSES_KEY,
    DEVICE_ADDRESSES_STORE,
    fromPersistedDeviceAddresses,
    toPersistedDeviceAddresses,
} from './persisted-device-addresses';

/** Nothing kept yet: no current address, and none added before sign-in. */
const NOTHING_KEPT: IDeviceAddresses = Object.freeze({
    current: null,
    addedBeforeSignIn: List<SavedAddress>(),
});

/**
 * The current address and the addresses added before sign-in, in the device database,
 * `ubigo-device`, store `current-address` (docs/design/data/persistence.md): device data, which
 * stays when the backend fakes go.
 */
export class IndexedDbCurrentAddressStore extends CurrentAddressStore {
    private readonly store: FakeStore<IPersistedDeviceAddresses>;

    constructor(backend: IndexedDbFakeBackendData) {
        super();
        this.store = backend.store(DEVICE_ADDRESSES_STORE);
    }

    async readDeviceAddresses(): Promise<IDeviceAddresses> {
        const persisted = await this.store.get(DEVICE_ADDRESSES_KEY);
        return persisted === undefined ? NOTHING_KEPT : fromPersistedDeviceAddresses(persisted);
    }

    async setCurrent(address: SavedAddress): Promise<void> {
        await this.change((kept) => ({ ...kept, current: address }));
    }

    async keepBeforeSignIn(address: SavedAddress): Promise<void> {
        await this.change((kept) => {
            const index = kept.addedBeforeSignIn.findIndex((saved) => saved.id === address.id);
            const addedBeforeSignIn =
                index === -1
                    ? kept.addedBeforeSignIn.push(address)
                    : kept.addedBeforeSignIn.set(index, address);
            return { ...kept, addedBeforeSignIn };
        });
    }

    async forgetBeforeSignIn(id: AddressId): Promise<void> {
        await this.change((kept) => ({
            ...kept,
            addedBeforeSignIn: kept.addedBeforeSignIn.filter((saved) => saved.id !== id),
        }));
    }

    async forgetAllBeforeSignIn(): Promise<void> {
        await this.change((kept) => ({ ...kept, addedBeforeSignIn: List() }));
    }

    /** Reads what is kept and writes what `change` makes of it, in one transaction. */
    private async change(change: (kept: IDeviceAddresses) => IDeviceAddresses): Promise<void> {
        await this.store.update(DEVICE_ADDRESSES_KEY, (persisted) => {
            const kept =
                persisted === undefined ? NOTHING_KEPT : fromPersistedDeviceAddresses(persisted);
            const changed = change(kept);
            return toPersistedDeviceAddresses(changed);
        });
    }
}
