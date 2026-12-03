import type { AddressId } from '../../domain/addresses/address-id';
import type { SavedAddress } from '../../domain/addresses/saved-address';
import type { IDeviceAddresses } from './device-addresses';

/**
 * The current address and the addresses added before sign-in, kept on the device across restarts
 * and at sign-out (REQ-SIGN-11), and emptied only by a reset (docs/design/data/persistence.md).
 * The implementation is `IndexedDbCurrentAddressStore`.
 */
export abstract class CurrentAddressStore {
    /** What the device keeps; nothing before an address is set, or when it could not be read. */
    abstract readDeviceAddresses(): Promise<IDeviceAddresses>;

    /** Makes an address the current one, as choosing it does. */
    abstract setCurrent(address: SavedAddress): Promise<void>;

    /** Keeps an address added before sign-in, or its new details when it is already kept. */
    abstract keepBeforeSignIn(address: SavedAddress): Promise<void>;

    /** Forgets an address added before sign-in. */
    abstract forgetBeforeSignIn(id: AddressId): Promise<void>;

    /** Forgets every address added before sign-in, once they have joined the account. */
    abstract forgetAllBeforeSignIn(): Promise<void>;
}
