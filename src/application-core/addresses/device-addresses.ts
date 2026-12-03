import type { List } from 'immutable';

import type { SavedAddress } from '../../domain/addresses/saved-address';

/** What the device keeps of the customer's addresses, signed in or not. */
export interface IDeviceAddresses {
    /** The address discovery and checkout use: the last one chosen; null before one is set. */
    readonly current: SavedAddress | null;
    /** The addresses added before sign-in, which join the account at sign-in (REQ-ADDR-9). */
    readonly addedBeforeSignIn: List<SavedAddress>;
}
