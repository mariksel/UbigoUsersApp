import type { List } from 'immutable';

import type { Address } from '../../domain/addresses/address';
import type { SavedAddress } from '../../domain/addresses/saved-address';

/*
 * The fake backend's rules for joining addresses (docs/design/modules/addresses.md): pure
 * functions, kept here because the backend owns them.
 */

/**
 * The addresses from the device that join an account at sign-in (REQ-ADDR-9): all but those the
 * account already has saved, and each place once.
 */
export function addressesToJoin(saved: List<SavedAddress>, joining: List<Address>): List<Address> {
    return joining.filter(
        (address, index) =>
            !saved.some((kept) => kept.address.isSamePlaceAs(address)) &&
            !joining.take(index).some((earlier) => earlier.isSamePlaceAs(address)),
    );
}
