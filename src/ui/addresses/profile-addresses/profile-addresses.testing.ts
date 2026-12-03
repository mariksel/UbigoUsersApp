import type { List } from 'immutable';

import { AddressesApi } from '../../../application-core/addresses/addresses-api';
import type { ListAddressesFailure } from '../../../application-core/addresses/addresses-api';
import { AddressesFailure } from '../../../application-core/addresses/addresses-failure';
import type { SavedAddress } from '../../../domain/addresses/saved-address';
import { fail } from '../../../domain/system/results/result';
import type { Result } from '../../../domain/system/results/result';

/** The saved addresses of no one signed in. */
function signedOutAddresses(): Promise<Result<List<SavedAddress>, ListAddressesFailure>> {
    const signedOut = fail(AddressesFailure.SignInRequired);
    return Promise.resolve(signedOut);
}

/** What the profile's saved addresses need to open in a test of the routes: no one signed in. */
export const PROFILE_ADDRESSES_PROVIDERS = [
    { provide: AddressesApi, useValue: { listAddresses: signedOutAddresses } },
] as const;
