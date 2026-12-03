import type { BrandedId } from '../../domain/system/ids/branded-id';
import { toBrandedId } from '../../domain/system/ids/branded-id';

/**
 * Whose saved addresses the fake backend is answering for: the signed-in customer's account, as
 * the backend knows it from the session the app sends. Addresses does not use Account, so the
 * fake names the account by this key, which is the customer's ID.
 */
export type AddressOwner = BrandedId<'AddressOwner'>;
/** Marks text as an address owner, which must be well formed. */
export const toAddressOwner = (value: string): AddressOwner => toBrandedId('AddressOwner', value);
