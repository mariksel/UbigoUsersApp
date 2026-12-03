import type { List } from 'immutable';

import type { Address } from '../../domain/addresses/address';
import type { AddressId } from '../../domain/addresses/address-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { SavedAddress } from '../../domain/addresses/saved-address';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AddressesFailure } from './addresses-failure';

/** Why the saved addresses could not be listed. */
export type ListAddressesFailure = typeof AddressesFailure.SignInRequired | NetworkFailure;

/** Why an address could not be saved, or joined to the account. */
export type SaveAddressFailure =
    | typeof AddressesFailure.SignInRequired
    | typeof AddressesFailure.OutsideCities
    | NetworkFailure;

/** Why a saved address could not be changed. */
export type EditAddressFailure =
    | typeof AddressesFailure.SignInRequired
    | typeof AddressesFailure.OutsideCities
    | typeof AddressesFailure.NotFound
    | NetworkFailure;

/** Why a saved address could not be removed. */
export type RemoveAddressFailure =
    typeof AddressesFailure.SignInRequired | typeof AddressesFailure.NotFound | NetworkFailure;

/**
 * The backend's saved addresses of the signed-in customer: list, add, edit, remove (REQ-ADDR-7,
 * REQ-ADDR-8), and join those added on the device before sign-in (REQ-ADDR-9). An address outside
 * the 16 cities is refused (REQ-ADDR-5). An order in progress keeps the copy it was placed with,
 * so its address may be edited or removed. The fake is `FakeAddressesApi`
 * (docs/design/modules/addresses.md).
 */
export abstract class AddressesApi {
    /** The signed-in customer's saved addresses, oldest first. */
    abstract listAddresses(): Promise<Result<List<SavedAddress>, ListAddressesFailure>>;

    /** Saves a new address. Saving again with the same key returns the address saved first. */
    abstract addAddress(
        address: Address,
        idempotencyKey: IdempotencyKey,
    ): Promise<Result<SavedAddress, SaveAddressFailure>>;

    /** Changes a saved address's details. */
    abstract updateAddress(
        id: AddressId,
        address: Address,
    ): Promise<Result<SavedAddress, EditAddressFailure>>;

    /** Removes a saved address. */
    abstract removeAddress(id: AddressId): Promise<Result<null, RemoveAddressFailure>>;

    /**
     * Adds the addresses kept on the device before sign-in to the account, except those already
     * saved there and any outside the 16 cities, and gives every saved address after.
     */
    abstract joinAddresses(
        addresses: List<Address>,
    ): Promise<Result<List<SavedAddress>, SaveAddressFailure>>;
}
